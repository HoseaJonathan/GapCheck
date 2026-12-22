import { Router } from 'express';
import { examTranslations } from '../i18n/exams.js';
import { requireAuth } from '../middleware/auth.js';
import { getOverview, getProgress } from '../services/views.js';

const router = Router();

router.get('/progress', requireAuth, async (req, res) => {
  const progress = await getProgress(req.user.sub);
  // Recent submissions name exam coding tasks, whose English is not in the client.
  res.json({ ...progress, translations: examTranslations(progress.recent_submissions) });
});

router.get('/overview', requireAuth, async (req, res) => {
  res.json(await getOverview(req.user.sub));
});

export default router;
