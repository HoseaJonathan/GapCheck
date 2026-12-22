import { JUDGE0_LANGUAGE_ID, SESSION_DURATION_SECONDS } from '../config.js';
import { HttpError } from '../errors.js';
import { countedSubmissions } from '../analytics.js';
import { nextLevel, passesExam } from '../learning.js';
import { classify, scoreSubmission } from '../scoring.js';
import { judgeRef, JudgeUnavailableError } from '../judge/index.js';
import AssessmentSession from '../models/AssessmentSession.js';
import Question from '../models/Question.js';
import Submission from '../models/Submission.js';
import User from '../models/User.js';
import { examLevelFor, retakeFor } from './progression.js';
import { listExam, listPublished, toSafeQuestion } from './questions.js';

// Every function takes `now` last so tests and the seed can pin the clock.

const deadlineOf = (session) => new Date(new Date(session.started_at).getTime() + SESSION_DURATION_SECONDS * 1000);

function remainingSeconds(session, now) {
  const elapsed = Math.floor((now - new Date(session.started_at)) / 1000);
  return Math.max(0, SESSION_DURATION_SECONDS - elapsed);
}

/** Safe questions in question_ids order; ids whose question was deleted are skipped. */
async function sessionQuestions(session) {
  const docs = await Question.find({ _id: { $in: session.question_ids } }).lean();
  const byId = new Map(docs.map((q) => [String(q._id), q]));
  return session.question_ids.map((id) => byId.get(String(id))).filter(Boolean).map(toSafeQuestion);
}

/** The learner's own exam picks, so a resumed exam shows them. Nothing says whether one is right. */
async function examPicks(session) {
  const [mcqs, subs] = await Promise.all([
    Question.find({ _id: { $in: session.question_ids }, type: 'mcq' }).select('type').lean(),
    Submission.find({ session_id: session._id }).select('question_id answer submitted_at').lean(),
  ]);
  const ids = new Set(mcqs.map((q) => String(q._id)));
  return Object.fromEntries(countedSubmissions(session, mcqs, subs)
    .filter((s) => ids.has(String(s.question_id)))
    .map((s) => [String(s.question_id), s.answer]));
}

async function resume(session, now) {
  return {
    session, questions: await sessionQuestions(session), remaining_seconds: remainingSeconds(session, now), created: false,
    ...(session.kind === 'final' && { answers: await examPicks(session) }),
  };
}

/**
 * Lazy timeout (A7): there is no cron, so whichever request touches an
 * overdue session finishes it. The finish is stamped at the deadline, not at
 * `now`, so a late visit never inflates elapsed_seconds past the limit.
 */
export async function expireIfDue(session, now = new Date()) {
  const deadline = deadlineOf(session);
  if (now < deadline) return false;
  try {
    await finishSession(session, deadline);
  } catch (err) {
    // A parallel request expired it first; the session is just as expired.
    if (!(err instanceof HttpError && err.reason === 'session_finished')) throw err;
  }
  return true;
}

/**
 * Grades an exam that has run out before anything reports the level or the
 * attempts, so a learner never reads "your exam is open" after the time is up.
 */
export async function expireOverdueExam(userId, now = new Date()) {
  const open = await AssessmentSession.findOne({ user_id: userId, status: 'in_progress', kind: 'final' });
  if (open) await expireIfDue(open, now);
}

/**
 * Resumes the open session if there is one, otherwise opens a new one over the
 * published diagnostic questions, or over the learner's final exam. `created`
 * tells the route 201 from 200.
 *
 * The kind is decided here by the retake rule, never by the client, so a
 * learner cannot open an exam early by asking for one. The rule only
 * gates new sessions: an open session is always resumable, so answers already
 * given are never stranded behind a lock.
 */
export async function startSession(userId, now = new Date()) {
  const open = await AssessmentSession.findOne({ user_id: userId, status: 'in_progress' });
  if (open && !(await expireIfDue(open, now))) return resume(open, now);

  const retake = await retakeFor(userId);
  // The whole verdict is sent under `retake` (same shape as on /overview): `reason` already carries the error code.
  if (!retake.allowed) throw new HttpError(403, 'retake_locked', { retake });
  const { kind } = retake;

  const examLevel = kind === 'final' ? await examLevelFor(userId) : null;
  const published = examLevel ? await listExam(examLevel) : await listPublished();
  // A database that was never given the exam bank: refuse instead of opening an empty, unpassable sitting.
  if (examLevel && published.length === 0) throw new HttpError(409, 'exam_unavailable');
  let session;
  try {
    session = await AssessmentSession.create({
      user_id: userId, kind, started_at: now, question_ids: published.map((q) => q._id),
      ...(examLevel && { exam_level: examLevel }),
    });
  } catch (err) {
    // The partial unique index rejected a second open session: a parallel request won, so resume its session.
    if (err?.code !== 11000) throw err;
    const winner = await AssessmentSession.findOne({ user_id: userId, status: 'in_progress' });
    if (!winner) throw err;
    return resume(winner, now);
  }
  return { session, questions: published.map(toSafeQuestion), remaining_seconds: remainingSeconds(session, now), created: true };
}

const stripWhitespace = (s) => s.replace(/\s/g, '');

/**
 * The starter template is never sent to the judge: it is graded as Wrong Answer
 * with no case passed. Judging it would only produce confusing crashes ("x is
 * not a function"), and fakeJudge0 would accept a long template outright.
 * Whitespace is ignored so reindenting or a different line ending does not
 * turn the template into an answer.
 */
function isUnchangedTemplate(code, question) {
  return typeof code === 'string' && typeof question.base_code === 'string'
    && stripWhitespace(code) === stripWhitespace(question.base_code);
}

function templateRun(question) {
  const cases = (question.test_cases || []).map((c) => ({ name: c.name, passed: false, runtime_ms: 0 }));
  return {
    verdict: 'Wrong Answer', runtime_ms: 0, memory_kb: 0, passed_cases: 0, total_cases: cases.length,
    cases, error_message: null, judge0_tokens: [],
  };
}

/** Grades one answer inside a session; checks run in a fixed order so each failure has one reason. */
export async function recordSubmission(userId, body, now = new Date()) {
  const { session_id, question_id, submitted_code, answer } = body || {};

  const session = await AssessmentSession.findById(session_id);
  if (!session) throw new HttpError(404, 'unknown_session');
  // Ownership before status, so another user's session reveals nothing about its state.
  if (String(session.user_id) !== String(userId)) throw new HttpError(403, 'forbidden_session');
  if (session.status === 'finished') throw new HttpError(409, 'session_finished');
  if (await expireIfDue(session, now)) throw new HttpError(409, 'session_expired');
  if (!session.question_ids.some((id) => String(id) === String(question_id))) {
    throw new HttpError(400, 'question_not_in_session');
  }

  const question = await Question.findById(question_id).select('+correct_answer').lean();
  if (!question) throw new HttpError(404, 'unknown_question');

  let run;
  if (question.type === 'mcq') {
    run = { verdict: answer === question.correct_answer ? 'Accepted' : 'Wrong Answer', runtime_ms: 0, memory_kb: 0, cases: [] };
  } else if (isUnchangedTemplate(submitted_code, question)) {
    run = templateRun(question);
  } else {
    try {
      run = await judgeRef.judge(question, submitted_code);
    } catch (err) {
      // Not a verdict: nothing is stored, so the score is untouched and the student can send it again.
      if (err instanceof JudgeUnavailableError) throw new HttpError(503, 'judge_unavailable');
      throw err;
    }
  }
  // Hidden case names reveal what they probe, so only visible per-case results are kept;
  // the judge reports cases in test_cases order, hence the match by index. Counts still include them.
  run.cases = run.cases.filter((_, i) => !question.test_cases?.[i]?.is_hidden);

  const record = {
    user_id: userId, question_id: question._id, session_id: session._id,
    submitted_code, answer, language_id: question.type === 'code' ? JUDGE0_LANGUAGE_ID : undefined, ...run, submitted_at: now,
  };
  record.points_earned = scoreSubmission(record, question);
  // Judging takes seconds: the timer or "Selesai" may have finished the session meanwhile.
  // Its score is already fixed then, so storing this row would make Result and the gap analysis disagree.
  const current = await AssessmentSession.findById(session._id).select('status').lean();
  if (current?.status !== 'in_progress') throw new HttpError(409, 'session_finished');
  const stored = await Submission.create(record);
  if (!(question.type === 'mcq' && question.exam_level)) return stored;
  // An exam can be retaken without limit, so no response may let the answer key be probed.
  const { _id, question_id: qid, session_id: sid, answer: given, submitted_at } = stored;
  return { _id, question_id: qid, session_id: sid, answer: given, submitted_at };
}

/**
 * Scores the session from what is stored, not from in-memory state, so the
 * seed can insert submissions directly and still finish through here.
 */
export async function finishSession(session, now = new Date()) {
  if (session.status !== 'in_progress') throw new HttpError(409, 'session_finished');

  // No is_published filter: a question unpublished mid-session still counts toward the snapshot.
  const [questions, subs] = await Promise.all([
    Question.find({ _id: { $in: session.question_ids } }).select('+correct_answer').lean(),
    Submission.find({ session_id: session._id }).lean(),
  ]);
  const score = classify(countedSubmissions(session, questions, subs), questions);
  const elapsed = Math.floor((now - new Date(session.started_at)) / 1000);
  const result = { earned: score.earnedPoints, possible: score.possiblePoints, percentage: score.percentage, level: score.level };

  // An exam is passed or failed; the diagnostic bands do not apply to it.
  let promotion = null;
  if (session.kind === 'final') {
    result.passed = passesExam(score.earnedPoints, score.possiblePoints);
    const { level } = await User.findById(session.user_id).select('level').lean();
    // Only the exam of the learner's own level moves them, so a level never goes
    // down and an admin sitting a simulated level's exam keeps their own.
    const next = nextLevel(session.exam_level);
    if (result.passed && next && level === session.exam_level) promotion = next;
    result.level = promotion ?? level;
  }

  // Conditional on in_progress so two finishes racing each other cannot both write a result.
  const finished = await AssessmentSession.findOneAndUpdate(
    { _id: session._id, status: 'in_progress' },
    {
      $set: {
        status: 'finished',
        finished_at: now,
        elapsed_seconds: Math.min(elapsed, SESSION_DURATION_SECONDS),
        result,
      },
    },
    { new: true },
  );
  if (!finished) throw new HttpError(409, 'session_finished');

  if (finished.kind === 'final') {
    // Conditional on the old level, so the step up happens at most once.
    if (promotion) await User.updateOne({ _id: finished.user_id, level: finished.exam_level }, { $set: { level: promotion } });
    return finished;
  }

  const userUpdate = { level: score.level };
  if (finished.kind === 'diagnostic') userUpdate.diagnostic_status = true;
  await User.updateOne({ _id: finished.user_id }, { $set: userUpdate });

  return finished;
}
