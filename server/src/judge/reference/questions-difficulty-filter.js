const questions = require('./questions-data'); // disediakan judge
const express = require('express');
const router = express.Router();

const DIFFICULTIES = ['easy', 'medium', 'hard'];

router.get('/questions', (req, res) => {
  const { difficulty } = req.query;
  const published = questions.filter((q) => q.is_published === true);
  if (difficulty === undefined) return res.json(published);
  if (typeof difficulty !== 'string' || !DIFFICULTIES.includes(difficulty)) {
    return res.status(400).json({ error: 'difficulty harus easy, medium, atau hard' });
  }
  return res.json(published.filter((q) => q.difficulty === difficulty));
});

module.exports = router;
