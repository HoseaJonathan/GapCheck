import { ADMIN_ENABLED } from '../config.js';
import { LEVELS } from '../learning.js';
import User from '../models/User.js';

/** Whether a loaded user document gets the admin bypasses; always false in production. */
export const isAdminUser = (user) => ADMIN_ENABLED && user?.role === 'admin';

/**
 * The three levels a user document carries, kept apart on purpose:
 *   actual    — user.level, written only by finishSession() from a real sitting
 *   simulated — the admin level simulator's pick; always null for a learner,
 *               and for everyone when ADMIN_ENABLED is off
 *   effective — what picks the learning path and level-dependent presentation
 * Diagnostic score, classification, history and retake eligibility never read
 * `effective`: they stay on the real data.
 */
export function levelsOf(user) {
  const actual = user?.level ?? null;
  const simulated = isAdminUser(user) && LEVELS.includes(user.simulated_level) ? user.simulated_level : null;
  return { actual, simulated, effective: simulated ?? actual };
}

export const effectiveLevel = (user) => levelsOf(user).effective;

export async function isAdmin(userId) {
  return isAdminUser(await User.findById(userId).select('role').lean());
}
