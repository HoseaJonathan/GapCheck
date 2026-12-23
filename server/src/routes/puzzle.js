import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { answerPuzzle, getPuzzle } from '../services/puzzle.js';

const router = Router();

router.get('/puzzle', requireAuth, async (req, res) => {
  res.json(await getPuzzle(req.user.sub));
});

// The body names the item that was shown ({ key, date, module_id, item_index }); a mismatch is 409.
router.post('/puzzle/answer', requireAuth, async (req, res) => {
  const { key, date, module_id, item_index } = req.body ?? {};
  res.json(await answerPuzzle(req.user.sub, key, { ref: { date, module_id, item_index } }));
});

export default router;
