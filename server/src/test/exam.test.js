import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

import User from '../models/User.js';
import Question from '../models/Question.js';
import LearningPath from '../models/LearningPath.js';
import Module from '../models/Module.js';
import Progress from '../models/Progress.js';
import { seed } from '../seed/seed.js';
import { examQuestions } from '../seed/data/exams/index.js';
import { setupTestDb, login } from './helpers.js';

const { app } = setupTestDb(seed);

const auth = (token) => ({ Authorization: `Bearer ${token}` });
const MCQ_SLUG = 'exam-beginner-m01-a';
const RIGHT_KEY = examQuestions.find((q) => q.slug === MCQ_SLUG).correct_answer;
const WRONG_KEY = examQuestions.find((q) => q.slug === MCQ_SLUG).options.find((o) => o.key !== RIGHT_KEY).key;

/** Marks every module of a level's path completed, which is what opens its final exam. */
async function completePath(user, level) {
  const path = await LearningPath.findOne({ level }).lean();
  const modules = await Module.find({ path_id: path._id }).lean();
  for (const m of modules) {
    await Progress.updateOne(
      { user_id: user._id, module_id: m._id },
      { $set: { state: 'completed', percent_complete: 100, completed_at: new Date() } },
      { upsert: true },
    );
  }
}

describe('final exam answers stay secret', () => {
  let token;
  let sessionId;
  let mcq;

  const get = (path) => request(app).get(path).set(auth(token));
  const submit = (body) => request(app).post('/submit').set(auth(token)).send({ session_id: sessionId, ...body });

  before(async () => {
    token = await login(app, 'hosea@gapcheck.test');
    await completePath(await User.findOne({ email: 'hosea@gapcheck.test' }).lean(), 'beginner');
    const res = await request(app).post('/sessions').set(auth(token));
    assert.equal(res.body.session.kind, 'final');
    sessionId = res.body.session._id;
    mcq = await Question.findOne({ slug: MCQ_SLUG }).lean();
  });

  it('an exam MCQ response says nothing about correctness', async () => {
    for (const answer of [RIGHT_KEY, WRONG_KEY]) {
      const res = await submit({ question_id: mcq._id, answer });
      assert.equal(res.status, 201);
      assert.deepEqual(Object.keys(res.body).sort(), ['_id', 'answer', 'question_id', 'session_id', 'submitted_at']);
    }
  });

  it('exam MCQ rows are absent from the history and do not move the acceptance rate', async () => {
    const rate = (await get('/progress')).body.acceptance_rate;
    await submit({ question_id: mcq._id, answer: RIGHT_KEY });
    const list = (await get('/submissions')).body.submissions;
    assert.ok(list.every((s) => String(s.question_id) !== String(mcq._id)));
    const progress = (await get('/progress')).body;
    assert.ok(progress.recent_submissions.every((s) => String(s.question_id) !== String(mcq._id)));
    assert.equal(progress.acceptance_rate, rate);
  });
});
