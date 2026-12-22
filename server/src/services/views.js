import { HttpError } from '../errors.js';
import { GAP_TOPIC_THRESHOLD } from '../config.js';
import { acceptanceRate, bloomBreakdown, narrative, scoreDeltas, sessionLabels, weakestAnswered } from '../analytics.js';
import { THRESHOLDS } from '../scoring.js';
import { puzzle } from '../data/puzzle.static.js';
import AssessmentSession from '../models/AssessmentSession.js';
import Progress from '../models/Progress.js';
import Submission from '../models/Submission.js';
import User from '../models/User.js';
import { examStatus, lockStates, nextModule } from '../learning.js';
import { calloutModule, loadLatestAnalysis } from './analysis.js';
import { OUTLINE, loadPath, progressMap, stepsWithCounts, withProgress } from './modules.js';
import { passedExamLevels, retakeFor } from './progression.js';
import { expireOverdueExam } from './sessions.js';
import { examMcqIds } from './questions.js';
import { isAdminUser, levelsOf } from './admin.js';

const INTERMEDIATE_THRESHOLD = THRESHOLDS.beginner + 1;
const BAND = { new: THRESHOLDS.new, beginner: THRESHOLDS.new + 1, intermediate: INTERMEDIATE_THRESHOLD };
// Same edges classify() uses. A stored snapshot keeps percentage and level, not the distance.
const NEXT_EDGE = { new: THRESHOLDS.new + 1, beginner: INTERMEDIATE_THRESHOLD };
const LEVEL_LABEL = { new: 'New', beginner: 'Beginner', intermediate: 'Intermediate' };

function pointsToNext({ percentage, level }) {
  const edge = NEXT_EDGE[level];
  return edge === undefined ? null : Number((edge - percentage).toFixed(1));
}

async function requireUser(userId) {
  const user = await User.findById(userId).lean();
  if (!user) throw new HttpError(401, 'unknown_user');
  return user;
}

/**
 * Finished diagnostic sittings (and old checkpoints), oldest first: the order
 * labels, deltas and the chart all assume. Exam scores are a different measure.
 */
const finishedSessions = (userId) =>
  AssessmentSession.find({ user_id: userId, status: 'finished', kind: { $ne: 'final' } })
    .sort({ started_at: 1, _id: 1 }).lean();

/** Finished final exams, oldest first. */
async function examAttempts(userId) {
  const rows = await AssessmentSession.find({ user_id: userId, status: 'finished', kind: 'final' })
    .sort({ started_at: 1, _id: 1 }).lean();
  return rows.map((s) => ({
    _id: s._id, exam_level: s.exam_level, percentage: s.result.percentage, passed: s.result.passed, taken_at: s.started_at,
  }));
}

/**
 * Topic accuracy with a callout on the weakest answered topic when it is a gap
 * and a module covers it. An unanswered topic never gets the callout: it scored
 * 0 without being measured. narrative() writes one gap sentence per gap topic in
 * the same order, so the sentence is found by the topic's index among the gaps.
 */
function topicsWithCallout(topics, story, modules, progress) {
  const weakest = weakestAnswered(topics);
  if (!weakest || weakest.accuracy >= GAP_TOPIC_THRESHOLD) return topics;
  const module = calloutModule(modules, lockStates(modules, progress), progress, weakest.topic);
  if (!module) return topics;
  const text = story.gaps[topics.filter((t) => t.accuracy < GAP_TOPIC_THRESHOLD).indexOf(weakest)];
  return topics.map((t) => (t === weakest ? { ...t, callout: { text, module_id: module._id } } : t));
}

/**
 * The headline numbers come from the result stored at finish (spec: a snapshot,
 * so editing the bank later never rewrites a past sitting). The per-difficulty
 * table stays live because the snapshot does not keep it. pointsToNextLevel is
 * rederived from the snapshot so it always matches the percentage shown.
 */
function snapshotScore(live, snap) {
  if (!snap?.level) return live;
  return {
    ...live,
    earnedPoints: snap.earned,
    possiblePoints: snap.possible,
    percentage: snap.percentage,
    level: snap.level,
    pointsToNextLevel: pointsToNext(snap),
  };
}

export async function getResult(userId) {
  const analysis = await loadLatestAnalysis(userId);
  if (!analysis) return { result: null };
  const { session, questions, best, topics } = analysis;
  const score = snapshotScore(analysis.score, session.result);

  const [user, { path, modules }] = await Promise.all([requireUser(userId), loadPath(score.level)]);
  const progress = await progressMap(userId, modules);
  const story = narrative(topics, score, user.level ?? score.level);

  return {
    ...score,
    session_id: session._id,
    topic_accuracy: topicsWithCallout(topics, story, modules, progress),
    bloom_levels: bloomBreakdown(questions, best, score.level),
    narrative: story,
    band: BAND,
    learning_path: path && { ...path, steps: stepsWithCounts(path, modules) },
    user: { level: user.level },
  };
}

export async function getProgress(userId) {
  await expireOverdueExam(userId);
  const user = await requireUser(userId);
  const levels = levelsOf(user);
  const [sessions, retake, { modules }, attempts, passed] = await Promise.all([
    finishedSessions(userId), retakeFor(userId), loadPath(levels.effective), examAttempts(userId), passedExamLevels(userId),
  ]);
  const progress = await progressMap(userId, modules);
  const exam = examStatus({ level: levels.effective, modules, progress, passedExamLevels: passed });

  if (sessions.length === 0) {
    return {
      weighted_score: null, ...levelFields(user), assessed_level: null,
      latest_session: null, breakdown_session_id: null, points_to_next_level: null,
      intermediate_threshold: INTERMEDIATE_THRESHOLD,
      band: BAND, topic_gap_threshold: GAP_TOPIC_THRESHOLD,
      delta_since_first: null, delta_since_previous: null,
      modules_completed: null, modules_total: null, modules_completed_other: null, acceptance_rate: null,
      sessions: [], topic_accuracy: [], bloom_levels: [], recent_submissions: [],
      retake, exam, exam_attempts: attempts,
    };
  }

  // Exam multiple-choice verdicts are never shown, not even folded into the acceptance rate.
  const shown = { user_id: userId, question_id: { $nin: await examMcqIds() } };
  const [analysis, verdicts, recent] = await Promise.all([
    loadLatestAnalysis(userId),
    Submission.find(shown).select('verdict').lean(),
    // _id breaks ties between submissions stored within the same millisecond.
    Submission.find(shown).sort({ submitted_at: -1, _id: -1 }).limit(10)
      .populate('question_id', 'title difficulty').lean(),
  ]);
  const modulesCompleted = [...progress.values()].filter((p) => p.state === 'completed').length;
  const completedEverywhere = await Progress.countDocuments({ user_id: userId, state: 'completed' });
  const labelled = sessionLabels(sessions);
  const latestSession = labelled.at(-1);
  const latest = latestSession.result;
  // Counts exist only when the latest sitting is the analysed one (a snapshot has no question set).
  const analysedLatest = analysis && String(analysis.session._id) === String(latestSession._id);

  return {
    weighted_score: latest.percentage,
    ...levelFields(user),
    // What the latest sitting scored: weighted_score and points_to_next_level belong
    // to it. The simulator never changes it.
    assessed_level: latest.level,
    latest_session: {
      _id: latestSession._id,
      label: latestSession.label,
      taken_at: latestSession.started_at,
      question_count: analysedLatest ? analysis.questions.length : null,
      answered_count: analysedLatest ? analysis.best.length : null,
    },
    // The sitting the topic and Bloom breakdowns come from; may be older than latest_session.
    breakdown_session_id: analysis?.session._id ?? null,
    points_to_next_level: pointsToNext(latest),
    intermediate_threshold: INTERMEDIATE_THRESHOLD,
    band: BAND,
    // Topics below this ratio are gaps: the same edge narrative() and the callout use.
    topic_gap_threshold: GAP_TOPIC_THRESHOLD,
    ...scoreDeltas(sessions),
    modules_completed: modulesCompleted,
    modules_total: modules.length,
    // Spec A4 keeps progress on a path the learner has left but does not count
    // it: review-path completions are reported apart so the headline stays the
    // learner's own path, and the work still shows somewhere.
    modules_completed_other: Math.max(0, completedEverywhere - modulesCompleted),
    acceptance_rate: acceptanceRate(verdicts),
    // delta_from_previous is null on the first sitting; rounded like scoreDeltas().
    sessions: labelled.map((s, i, all) => ({
      _id: s._id, kind: s.kind, label: s.label, percentage: s.result.percentage, taken_at: s.started_at,
      delta_from_previous: i === 0 ? null : Number((s.result.percentage - all[i - 1].result.percentage).toFixed(1)),
    })),
    // Snapshot-only history has no question set, so there is nothing to break down.
    topic_accuracy: analysis
      ? topicsWithCallout(analysis.topics, narrative(analysis.topics, analysis.score), modules, progress)
      : [],
    // Accuracy is the real sitting's; which levels are locked follows the effective level.
    bloom_levels: analysis ? bloomBreakdown(analysis.questions, analysis.best, levels.effective) : [],
    recent_submissions: recent.map((s) => ({
      _id: s._id,
      question_id: s.question_id?._id ?? null,
      question_title: s.question_id?.title ?? null,
      difficulty: s.question_id?.difficulty ?? null,
      session_id: s.session_id,
      verdict: s.verdict,
      runtime_ms: s.runtime_ms,
      memory_kb: s.memory_kb,
      passed_cases: s.passed_cases,
      total_cases: s.total_cases,
      points_earned: s.points_earned,
      submitted_at: s.submitted_at,
    })),
    retake, exam, exam_attempts: attempts,
  };
}

/**
 * actual / simulated / effective levels as levelsOf() derives them. effective
 * picks the path, modules and Bloom locks; nothing scored reads it.
 */
function levelFields(user) {
  const { actual, simulated, effective } = levelsOf(user);
  return { actual_level: actual, simulated_level: simulated, effective_level: effective };
}

function headline(latest, exam) {
  if (!latest || !exam) return 'Mulai dengan asesmen diagnostik.';
  const label = LEVEL_LABEL[exam.level];
  if (exam.state === 'passed') return `Jalur ${label} sudah selesai.`;
  if (exam.state === 'open') return `Ujian akhir ${label} kamu sudah terbuka.`;
  if (exam.modules_left === 0) return 'Belum ada modul untuk jalur kamu.';
  return `Selesaikan ${exam.modules_left} modul lagi sebelum ujian akhir ${label}.`;
}

/**
 * The next module the gating lets the learner work on, or null when there is
 * no path, no module, or nothing left. It follows the path order instead of
 * jumping to the weakest topic, because a module on that topic may still be
 * locked. The reason names the topic only when the module is on it, so the
 * learner is never told a module covers a gap it does not cover.
 */
function nextUp(weakest, modules, progress, open) {
  const module = nextModule(modules, lockStates(modules, progress, { open }), progress);
  if (!module) return null;
  return {
    module: withProgress(module, progress),
    reason: module.topic === weakest
      ? `Dipilih karena topik ${weakest} adalah topik terlemah di diagnostik terakhir kamu.`
      : 'Modul berikutnya di jalur belajar kamu.',
  };
}

export async function getOverview(userId) {
  await expireOverdueExam(userId);
  const user = await requireUser(userId);
  const levels = levelsOf(user);
  const [sessions, analysis, { path, modules }, open, retake, passed] = await Promise.all([
    finishedSessions(userId),
    loadLatestAnalysis(userId),
    loadPath(levels.effective),
    Progress.find({ user_id: userId, state: 'in_progress' })
      .populate({ path: 'module_id', select: OUTLINE }).lean(),
    retakeFor(userId),
    passedExamLevels(userId),
  ]);
  const progress = await progressMap(userId, modules);
  const latest = sessions.at(-1)?.result ?? null;
  // The admin bypass opens every module. While simulating, the overview previews a
  // learner of that level instead, so it gates like one. Display only: module routes
  // keep the admin's open access, and nothing here is written.
  const gateOpen = isAdminUser(user) && !levels.simulated;
  const locks = lockStates(modules, progress, { open: gateOpen });
  const exam = examStatus({ level: levels.effective, modules, progress, passedExamLevels: passed });

  return {
    headline: headline(latest, exam),
    exam,
    weighted_score: latest?.percentage ?? null,
    band: BAND,
    ...levelFields(user),
    next_up: nextUp(weakestAnswered(analysis?.topics)?.topic, modules, progress, gateOpen),
    // A progress row whose module was deleted has nothing to show.
    in_progress: open
      .filter((p) => p.module_id)
      .map((p) => ({ ...p.module_id, progress_percent: p.percent_complete }))
      .sort((a, b) => a.order - b.order),
    // completed_count: modules of the step finished on this path, from the same progress rows next_up reads.
    path_steps: path
      ? stepsWithCounts(path, modules).map((step) => {
        const onStep = modules.filter((m) => m.topic === step.topic);
        return {
          ...step,
          completed_count: onStep.filter((m) => progress.get(String(m._id))?.state === 'completed').length,
          // Same gating as next_up, so the counts and the recommendation never disagree.
          locked_count: onStep.filter((m) => locks.get(String(m._id))?.locked).length,
        };
      })
      : [],
    puzzle: {
      date: puzzle.date, topic: puzzle.topic, bonus_points: puzzle.bonus_points,
      streak_days: puzzle.streak_days, week_strip: puzzle.week_strip, solved: puzzle.solved,
    },
    retake,
  };
}
