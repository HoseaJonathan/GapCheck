import { HttpError } from '../errors.js';
import { examStatus, LEVELS, pathAccess } from '../learning.js';
import LearningPath from '../models/LearningPath.js';
import Module from '../models/Module.js';
import User from '../models/User.js';
import { effectiveLevel, isAdminUser } from './admin.js';
import { OUTLINE } from './modules.js';
import { moduleStatuses, passedExamLevels, progressMap } from './progression.js';

/** Card order on the Modules landing page: 01 New, 02 Beginner, 03 Intermediate. */
export { LEVELS };
const BLOOM = ['remember', 'understand', 'apply', 'analyze', 'evaluate', 'create'];

const minutes = (mods) => mods.reduce((sum, m) => sum + (m.estimated_minutes ?? 0), 0);

async function requireUser(userId) {
  const user = await User.findById(userId).lean();
  if (!user) throw new HttpError(401, 'unknown_user');
  return user;
}

/**
 * Access to a path (spec A5b): the learner's own level is `current`, levels
 * below it are `review` (open, so a past level can be revisited), levels above
 * are `preview` (overview only). A learner with no level yet previews every path.
 * The admin (dev/demo only) reaches every path; only the effective one (the
 * simulated level when the simulator is on) reads `current`.
 */
function accessFor(user, level) {
  if (isAdminUser(user)) return effectiveLevel(user) === level ? 'current' : 'review';
  return pathAccess(user.level, level);
}

/** The three landing cards with the caller's access state. */
export async function listPaths(userId) {
  const user = await requireUser(userId);
  const [paths, modules] = await Promise.all([
    LearningPath.find().select('level title description steps').lean(),
    Module.find().select('path_id topic estimated_minutes').lean(),
  ]);
  return LEVELS.flatMap((level, i) => {
    const path = paths.find((p) => p.level === level);
    if (!path) return [];
    const mods = modules.filter((m) => String(m.path_id) === String(path._id));
    const access = accessFor(user, level);
    return [{
      order: i + 1,
      level,
      title: path.title,
      description: path.description ?? '',
      // What the learner will study: the step titles with their module counts, in path order.
      steps: path.steps.map((s) => ({ title: s.title, module_count: mods.filter((m) => m.topic === s.topic).length })),
      module_count: mods.length,
      estimated_minutes: minutes(mods),
      access,
      current: access === 'current',
      locked: access === 'preview',
    }];
  });
}

/**
 * The overview shown before a path's first module: what it covers, its steps
 * with their modules and the caller's status, and every source the modules
 * cite. Readable for every level, including a preview path, whose modules come
 * back locked. 404 for an unknown level.
 */
export async function getPathOverview(userId, level) {
  if (!LEVELS.includes(level)) throw new HttpError(404, 'unknown_path');
  const user = await requireUser(userId);
  const path = await LearningPath.findOne({ level }).lean();
  if (!path) throw new HttpError(404, 'unknown_path');
  const access = accessFor(user, level);

  const modules = await Module.find({ path_id: path._id }).select(`${OUTLINE} references`).sort({ order: 1 }).lean();
  const statuses = await moduleStatuses(userId, modules);
  const outline = modules.map(({ references, ...m }) => ({ ...m, ...statuses.get(String(m._id)) }));

  // Modules on a topic that is not a step still appear, in their own group after the steps.
  const stepTopics = new Set(path.steps.map((s) => s.topic));
  const extra = outline.filter((m) => !stepTopics.has(m.topic));
  const steps = [
    ...path.steps.map((s) => ({ ...s, modules: outline.filter((m) => m.topic === s.topic) })),
    ...(extra.length ? [{ title: 'Lainnya', topic: null, reason: null, modules: extra }] : []),
  ];

  const sources = [...new Map(modules.flatMap((m) => m.references ?? []).map((r) => [r.url, r])).values()];
  const levels = modules.map((m) => BLOOM.indexOf(m.bloom_level)).filter((i) => i >= 0);
  // The learner continues at the first open module not yet completed (the same rule as next_up).
  const next = outline.find((m) => !m.locked && m.state !== 'completed') ?? null;

  // Only the learner's own path has an exam ahead of it.
  const exam = access === 'current'
    ? examStatus({ level, modules, progress: await progressMap(userId, modules), passedExamLevels: await passedExamLevels(userId) })
    : null;

  return {
    path: {
      exam,
      order: LEVELS.indexOf(level) + 1,
      level,
      access,
      title: path.title,
      description: path.description ?? '',
      overview: path.overview ?? '',
      outcomes: path.outcomes ?? [],
      module_count: modules.length,
      estimated_minutes: minutes(modules),
      bloom_from: levels.length ? BLOOM[Math.min(...levels)] : null,
      bloom_to: levels.length ? BLOOM[Math.max(...levels)] : null,
      steps,
      sources,
    },
    next_module: next && { _id: next._id, order: next.order, title: next.title, started: next.state === 'in_progress' },
  };
}
