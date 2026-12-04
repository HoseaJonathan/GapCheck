import { Router } from 'express';
import { HttpError } from '../errors.js';
import { LEVELS } from '../learning.js';
import { requireAuth } from '../middleware/auth.js';
import User from '../models/User.js';
import { isAdminUser, levelsOf } from '../services/admin.js';

const router = Router();

/**
 * Dev/demo only: the admin level simulator. Sets which level's experience the
 * admin previews; `level: null` ends the simulation. Writes simulated_level and
 * nothing else: user.level, sessions, submissions and progress are never touched,
 * so the admin's real diagnostic result survives any number of switches.
 */
router.patch('/admin/level', requireAuth, async (req, res) => {
  const user = await User.findById(req.user.sub).lean();
  if (!user) throw new HttpError(401, 'unknown_user');
  if (!isAdminUser(user)) throw new HttpError(403, 'admin_only');
  const { level } = req.body ?? {};
  if (level !== null && !LEVELS.includes(level)) throw new HttpError(400, 'invalid_level');
  await User.updateOne({ _id: user._id }, { $set: { simulated_level: level } });
  const { actual, simulated, effective } = levelsOf({ ...user, simulated_level: level });
  res.json({ actual_level: actual, simulated_level: simulated, effective_level: effective });
});

export default router;
