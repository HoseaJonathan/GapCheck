/**
 * Gap Check — pure learning rules: module gating, quiz grading and retake
 * eligibility.
 *
 * Like scoring.js and analytics.js: no database access, no framework imports.
 * Ids may be ObjectIds or strings, so they are always compared through
 * String(). `progress` is a Map<String(module_id), { state, completed_at? }>
 * belonging to one user.
 */
import { FINAL_EXAM_PASS_THRESHOLD, QUIZ_PASS_THRESHOLD } from './config.js';

/** Path levels in ascending order; an index is the level's rank. */
export const LEVELS = ['new', 'beginner', 'intermediate'];

/**
 * What access a learner has to a path (spec A5b).
 *   current — their own level, gated sequentially by `requires`
 *   review  — below their level: already passed, so open for revisiting
 *   preview — above their level, or they have no level yet: the path overview
 *             is readable, its modules cannot be opened or started
 */
export function pathAccess(userLevel, pathLevel) {
  const mine = LEVELS.indexOf(userLevel);
  const theirs = LEVELS.indexOf(pathLevel);
  if (mine < 0 || theirs < 0) return 'preview';
  if (theirs < mine) return 'review';
  return theirs === mine ? 'current' : 'preview';
}

/** The level a passed final exam moves a learner to; null from the top level. */
export function nextLevel(level) {
  const i = LEVELS.indexOf(level);
  return i < 0 ? null : LEVELS[i + 1] ?? null;
}

const levelLabel = (level) => level[0].toUpperCase() + level.slice(1);

/** Compared as a ratio of whole points, never the rounded percentage (as gradeQuiz does). */
export function passesExam(earned, possible) {
  return possible > 0 && earned / possible >= FINAL_EXAM_PASS_THRESHOLD;
}

/**
 * Where the learner stands with the final exam of `level`: locked until every
 * module of that path is completed, then open, then passed. Null without a level.
 * `passed` only shows for the top level, since a pass elsewhere moves the learner on.
 */
export function examStatus({ level, modules, progress, passedExamLevels }) {
  if (!level) return null;
  if (passedExamLevels.includes(level)) return { level, state: 'passed', modules_left: 0 };
  const left = modules.filter((m) => !isCompleted(progress, m)).length;
  // A path with no modules has nothing to complete, so its exam stays closed.
  return { level, state: modules.length > 0 && left === 0 ? 'open' : 'locked', modules_left: left };
}

/**
 * Which assessment the learner may start now: the diagnostic until they have
 * finished one, afterwards the final exam of their level when it is open.
 */
export function examEligibility({ level, finishedCount, modules, progress, passedExamLevels }) {
  if (finishedCount === 0 || !level) return { allowed: true, kind: 'diagnostic', reason: null };
  const locked = (reason) => ({ allowed: false, kind: 'final', reason });
  const status = examStatus({ level, modules, progress, passedExamLevels });
  if (status.state === 'open') return { allowed: true, kind: 'final', reason: null };
  if (status.state === 'passed') return locked(`Jalur ${levelLabel(level)} sudah selesai.`);
  if (modules.length === 0) return locked('Belum ada modul untuk jalur kamu.');
  return locked(`Selesaikan ${status.modules_left} modul lagi untuk membuka ujian akhir ${levelLabel(level)}.`);
}

const round2 = (n) => Number(n.toFixed(2));
const pad2 = (n) => String(n).padStart(2, '0');
// Dates are compared as timestamps so Date objects and ISO strings both work.
const time = (d) => new Date(d).getTime();
const isCompleted = (progress, module) => progress.get(String(module._id))?.state === 'completed';
const byOrder = (x, y) => x.order - y.order;

/**
 * A module is open when it has no prerequisite, when the prerequisite is
 * completed, or when the prerequisite is not among `modules` at all (a missing
 * prerequisite counts as met so a data gap can never lock a learner out).
 * `open` opens every module regardless of progress (the admin bypass).
 */
export function lockStates(modules, progress, { open = false } = {}) {
  const byId = new Map(modules.map((m) => [String(m._id), m]));
  const locks = new Map();
  for (const m of modules) {
    const prereq = m.requires == null ? null : byId.get(String(m.requires));
    const locked = !open && prereq != null && !isCompleted(progress, prereq);
    locks.set(String(m._id), {
      locked,
      unlock_rule: locked ? 'locked' : 'open',
      unlock_hint: locked ? `Lulus kuis modul ${pad2(prereq.order)} untuk membuka` : null,
    });
  }
  return locks;
}

/**
 * Every module of a preview path is locked, whatever the progress rows say.
 * The rule tells the client what would open it: the first diagnostic for a
 * learner without a level, otherwise a reassessment that reaches this level.
 */
export function previewLocks(modules, userLevel, pathLevel) {
  const lock = LEVELS.includes(userLevel)
    ? {
        locked: true,
        unlock_rule: 'level',
        unlock_hint: `Terbuka setelah asesmen menempatkan kamu di level ${pathLevel[0].toUpperCase()}${pathLevel.slice(1)}`,
      }
    : { locked: true, unlock_rule: 'diagnostic', unlock_hint: 'Kerjakan asesmen diagnostik untuk memulai modul ini' };
  return new Map(modules.map((m) => [String(m._id), lock]));
}

/** First module (by order) that is open and not yet completed, or null. */
export function nextModule(modules, locks, progress) {
  const sorted = [...modules].sort(byOrder);
  return (
    sorted.find((m) => !locks.get(String(m._id))?.locked && !isCompleted(progress, m)) ?? null
  );
}

/**
 * Grades one quiz attempt. Returns null for malformed answers (not an array,
 * wrong length, non-string element) or an empty quiz; callers map that to 400.
 * Passing compares the raw ratio, never the rounded score.
 */
export function gradeQuiz(items, answers) {
  if (!Array.isArray(answers) || !Array.isArray(items) || items.length === 0) return null;
  if (answers.length !== items.length) return null;
  if (!answers.every((a) => typeof a === 'string')) return null;
  const total = items.length;
  const correct_count = items.filter((item, i) => item.correct_answer === answers[i]).length;
  return {
    correct_count,
    total,
    score: round2(correct_count / total),
    passed: correct_count / total >= QUIZ_PASS_THRESHOLD,
  };
}

/** Modules grouped into path steps: topics in `steps` order, unknown topics last. */
function groupIntoSteps(modules, steps) {
  const groups = new Map();
  for (const m of [...modules].sort(byOrder)) {
    if (!groups.has(m.topic)) groups.set(m.topic, []);
    groups.get(m.topic).push(m);
  }
  const position = (topic) => {
    const i = steps.findIndex((s) => s.topic === topic);
    return i === -1 ? Infinity : i;
  };
  // Array.sort is stable, so unknown topics keep first-seen (module order) order.
  return [...groups.entries()]
    .sort(([t1], [t2]) => position(t1) - position(t2))
    .map(([topic, mods]) => ({ topic, title: steps.find((s) => s.topic === topic)?.title ?? topic, mods }));
}

/**
 * Whether the learner may start a new assessment. `sessions` are their finished
 * sessions; `modules` are the modules of their current level's path.
 *  1. No finished session yet: the diagnostic.
 *  2. Otherwise a checkpoint, once (a) some step became fully completed after
 *     the last assessment (modules passed earlier count toward the step but are
 *     not enough alone), or (b) the whole path is completed.
 *  3. Otherwise locked, pointing at the earliest step with unfinished modules,
 *     which is the one being worked on since gating is sequential.
 */
export function retakeEligibility({ sessions, modules, progress, steps }) {
  if (sessions.length === 0) return { allowed: true, kind: 'diagnostic', reason: null };
  if (modules.length === 0) {
    return { allowed: false, kind: 'checkpoint', reason: 'Belum ada modul untuk jalur kamu.' };
  }
  const allowed = { allowed: true, kind: 'checkpoint', reason: null };

  if (modules.every((m) => isCompleted(progress, m))) return allowed;

  const last = Math.max(...sessions.map((s) => time(s.finished_at)));
  const grouped = groupIntoSteps(modules, steps);
  const newlyCompleted = grouped.some(
    ({ mods }) =>
      mods.every((m) => isCompleted(progress, m)) &&
      Math.max(...mods.map((m) => time(progress.get(String(m._id)).completed_at ?? 0))) > last,
  );
  if (newlyCompleted) return allowed;

  const current = grouped.find(({ mods }) => mods.some((m) => !isCompleted(progress, m)));
  const n = current.mods.filter((m) => !isCompleted(progress, m)).length;
  return {
    allowed: false,
    kind: 'checkpoint',
    reason: `Selesaikan ${n} modul lagi di langkah ${current.title} untuk membuka asesmen ulang.`,
  };
}
