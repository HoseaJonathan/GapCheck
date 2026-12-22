import mongoose from 'mongoose';

import { HttpError } from '../errors.js';
import { lockStates, pathAccess, previewLocks, examEligibility } from '../learning.js';
import AssessmentSession from '../models/AssessmentSession.js';
import LearningPath from '../models/LearningPath.js';
import Module from '../models/Module.js';
import Progress from '../models/Progress.js';
import QuizAttempt from '../models/QuizAttempt.js';
import User from '../models/User.js';
import { effectiveLevel, isAdmin, isAdminUser } from './admin.js';

/**
 * Per-learner state of modules: progress rows, computed locks and quiz history.
 * Lives apart from services/modules.js (content) so modules.js can depend on it
 * without an import cycle; modules.js re-exports progressMap for its callers.
 */

/** The caller's progress rows for these modules, keyed by String(module _id). */
export async function progressMap(userId, modules) {
  if (modules.length === 0) return new Map();
  const rows = await Progress.find({ user_id: userId, module_id: { $in: modules.map((m) => m._id) } }).lean();
  return new Map(rows.map((p) => [String(p.module_id), p]));
}

/** Attempt count, best score and whether any attempt passed, keyed by String(module _id). */
async function quizSummaries(userId, modules) {
  if (modules.length === 0) return new Map();
  const rows = await QuizAttempt.aggregate([
    { $match: { user_id: userId, module_id: { $in: modules.map((m) => m._id) } } },
    // $max over booleans is true when any attempt passed (true sorts above false).
    { $group: { _id: '$module_id', attempts: { $sum: 1 }, best_score: { $max: '$score' }, passed: { $max: '$passed' } } },
  ]);
  return new Map(rows.map(({ _id, ...summary }) => [String(_id), summary]));
}

const NO_ATTEMPTS = { attempts: 0, best_score: null, passed: false };

/**
 * The caller's access to the path these modules belong to (spec A5b), with the
 * two levels it was decided from. Read here rather than at each call site:
 * list, detail, start and quiz all read module state through moduleStatuses,
 * so one check cannot be forgotten by one of them. An unknown user or path
 * yields a null access, which keeps the normal gating.
 */
async function pathStanding(userId, modules) {
  const none = { access: null };
  const pathId = modules[0]?.path_id;
  if (!pathId) return none;
  const [user, path] = await Promise.all([
    User.findById(userId).select('level simulated_level role').lean(),
    LearningPath.findById(pathId).select('level').lean(),
  ]);
  if (!user || !path?.level) return none;
  const level = effectiveLevel(user);
  return { access: pathAccess(level, path.level), userLevel: level, pathLevel: path.level };
}

/**
 * Everything a module card shows for one learner. `modules` must be one whole
 * path: locks are computed within it, so a prerequisite outside the list counts
 * as met (lockStates).
 */
export async function moduleStatuses(userId, modules) {
  // aggregate() does not cast like find() does, so the id is cast here.
  const uid = new mongoose.Types.ObjectId(String(userId));
  const [progress, quizzes, admin, { access, userLevel, pathLevel }] = await Promise.all([
    progressMap(uid, modules), quizSummaries(uid, modules), isAdmin(uid), pathStanding(uid, modules),
  ]);
  const locks = !admin && access === 'preview'
    ? previewLocks(modules, userLevel, pathLevel)
    : lockStates(modules, progress, { open: admin || access === 'review' });
  return new Map(modules.map((m) => {
    const id = String(m._id);
    const row = progress.get(id);
    return [id, {
      ...locks.get(id),
      state: row?.state ?? null,
      progress_percent: row?.percent_complete ?? 0,
      quiz_status: quizzes.get(id) ?? { ...NO_ATTEMPTS },
    }];
  }));
}

/**
 * The level whose final exam this learner sits. The admin takes the level the
 * simulator shows; everyone else their own, so a preview can never open an exam.
 */
export async function examLevelFor(userId) {
  const user = await User.findById(userId).select('level simulated_level role').lean();
  if (!user) return null;
  return isAdminUser(user) ? effectiveLevel(user) : user.level ?? null;
}

/** Levels whose final exam this learner has already passed. */
export async function passedExamLevels(userId) {
  return AssessmentSession.find({ user_id: userId, kind: 'final', status: 'finished', 'result.passed': true })
    .distinct('exam_level');
}

/**
 * Whether the learner may start a new assessment, and which kind: the diagnostic
 * once, then the final exam of their level. Every finished session counts, demo
 * snapshots included, since each one is a sitting the learner has had. The path
 * is looked up here rather than through modules.loadPath because modules.js
 * imports this file; only the fields the rule reads are loaded. The admin is
 * never locked and needs no completed modules.
 */
export async function retakeFor(userId) {
  const user = await User.findById(userId).select('level simulated_level role').lean();
  if (!user) throw new HttpError(401, 'unknown_user');
  const finishedCount = await AssessmentSession.countDocuments({ user_id: user._id, status: 'finished' });
  if (isAdminUser(user)) {
    return { allowed: true, kind: finishedCount && effectiveLevel(user) ? 'final' : 'diagnostic', reason: null };
  }
  const level = user.level ?? null;
  const path = level ? await LearningPath.findOne({ level }).select('_id').lean() : null;
  const modules = path ? await Module.find({ path_id: path._id }).select('order requires').sort({ order: 1 }).lean() : [];
  const [progress, passed] = await Promise.all([progressMap(user._id, modules), passedExamLevels(user._id)]);
  return examEligibility({ level, finishedCount, modules, progress, passedExamLevels: passed });
}
