import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { answerPuzzle, getPuzzle } from '../services/puzzle.js';

const router = Router();

router.get('/puzzle', requireAuth, async (req, res) => {
  res.json(await getPuzzle(req.user.sub));
});

router.post('/puzzle/answer', requireAuth, async (req, res) => {
  res.json(await answerPuzzle(req.user.sub, req.body?.key));
});

export default router;
