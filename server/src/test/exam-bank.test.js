import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

import Question from '../models/Question.js';
import Submission from '../models/Submission.js';
import User from '../models/User.js';
import { seed } from '../seed/seed.js';
import { upsertExamQuestions } from '../seed/exam.js';
import { examMcq } from '../seed/data/exams/helpers.js';
import { examMcqIds, listExam, listPublished } from '../services/questions.js';
import { setupTestDb, login } from './helpers.js';

const probe = () => examMcq('new', {
  slug: 'exam-probe', title: 'p', difficulty: 'easy', bloom_level: 'remember', tags: ['dom'], description: 'p',
  options: [{ key: 'a', text: 'x' }, { key: 'b', text: 'y' }], correct_answer: 'a',
});

describe('exam bank', () => {
  const { app } = setupTestDb(seed);

  it('exam questions stay out of the diagnostic and GET /questions', async () => {
    const created = await Question.create(probe());
    try {
      const token = await login(app, 'hosea@gapcheck.test');
      const res = await request(app).get('/questions').set({ Authorization: `Bearer ${token}` });
      assert.equal(res.body.questions.length, 15);
      assert.ok((await listPublished()).every((q) => q.slug !== 'exam-probe'));
      assert.ok((await listExam('new')).some((q) => q.slug === 'exam-probe'));
      assert.ok((await listExam('beginner')).every((q) => q.slug !== 'exam-probe'));
      assert.ok((await examMcqIds()).map(String).includes(String(created._id)));
    } finally {
      await Question.deleteOne({ _id: created._id });
    }
  });

  it('upsertExamQuestions is repeatable and leaves other data alone', async () => {
    const before = [await User.countDocuments(), await Submission.countDocuments()];
    await upsertExamQuestions([probe()]);
    const count = await Question.countDocuments();
    await upsertExamQuestions([{ ...probe(), title: 'changed' }]);
    assert.equal(await Question.countDocuments(), count);
    assert.equal((await Question.findOne({ slug: 'exam-probe' }).lean()).title, 'changed');
    assert.deepEqual([await User.countDocuments(), await Submission.countDocuments()], before);
    await Question.deleteOne({ slug: 'exam-probe' });
  });
});
