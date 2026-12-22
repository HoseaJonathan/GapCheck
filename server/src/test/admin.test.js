import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

import AssessmentSession from '../models/AssessmentSession.js';
import LearningPath from '../models/LearningPath.js';
import Module from '../models/Module.js';
import Progress from '../models/Progress.js';
import Question from '../models/Question.js';
import Submission from '../models/Submission.js';
import User from '../models/User.js';
import { seed } from '../seed/seed.js';
import { setupTestDb, login } from './helpers.js';

const { app } = setupTestDb(seed);
const auth = (token) => ({ Authorization: `Bearer ${token}` });

describe('admin (dev/demo account)', () => {
  let admin;
  let hosea;

  before(async () => {
    admin = await login(app, 'admin@gapcheck.test');
    hosea = await login(app, 'hosea@gapcheck.test');
  });

  const setLevel = (token, level) => request(app).patch('/admin/level').set(auth(token)).send({ level });
  const pathModules = async (level) => {
    const path = await LearningPath.findOne({ level }).lean();
    return Module.find({ path_id: path._id }).sort({ order: 1 }).lean();
  };

  it('login flags the admin, and only the admin', async () => {
    const res = await request(app).post('/auth/login').send({ email: 'admin@gapcheck.test', password: 'password123' });
    assert.equal(res.body.user.is_admin, true);
    const me = await request(app).get('/me').set(auth(hosea));
    assert.equal(me.body.is_admin, false);
  });

  it('every module on every path is open, including ones a learner has locked', async () => {
    for (const level of ['new', 'beginner', 'intermediate']) {
      assert.equal((await setLevel(admin, level)).status, 200);
      const res = await request(app).get('/modules').set(auth(admin));
      assert.ok(res.body.modules.length > 0, level);
      assert.ok(res.body.modules.every((m) => !m.locked), level);
    }
    const last = (await pathModules('beginner')).at(-1);
    const opened = await request(app).get(`/modules/${last._id}`).set(auth(admin));
    assert.equal(opened.body.module.locked, false);
    assert.ok(opened.body.module.body.length > 0);
    assert.equal((await request(app).post(`/modules/${last._id}/start`).set(auth(admin))).status, 200);
    // The same module stays locked for a learner.
    const learner = await request(app).get(`/modules/${last._id}`).set(auth(hosea));
    assert.equal(learner.body.module.locked, true);
  });

  it('quiz items carry the key and explanation for the admin only', async () => {
    const mod = (await pathModules('beginner'))[0];
    const asAdmin = (await request(app).get(`/modules/${mod._id}`).set(auth(admin))).body.module;
    assert.ok(asAdmin.quiz.every((q) => q.correct_answer && q.explanation));
    const asLearner = JSON.stringify((await request(app).get(`/modules/${mod._id}`).set(auth(hosea))).body);
    assert.equal(asLearner.includes('correct_answer'), false);
  });

  it('switching level: 400 for an unknown level, 403 for a learner', async () => {
    assert.equal((await setLevel(admin, 'expert')).status, 400);
    assert.equal((await setLevel(admin, undefined)).status, 400);
    const res = await setLevel(hosea, 'intermediate');
    assert.equal(res.status, 403);
    assert.equal(res.body.reason, 'admin_only');
    const doc = await User.findOne({ email: 'hosea@gapcheck.test' }).lean();
    assert.equal(doc.level, 'beginner');
    assert.equal(doc.simulated_level ?? null, null);
  });

  it('a learner whose document somehow carries simulated_level is not simulated', async () => {
    // Defence in depth: levelsOf() reads the field for admins only.
    await User.updateOne({ email: 'hosea@gapcheck.test' }, { $set: { simulated_level: 'intermediate' } });
    try {
      const overview = (await request(app).get('/overview').set(auth(hosea))).body;
      assert.equal(overview.simulated_level, null);
      assert.equal(overview.effective_level, 'beginner');
      const beginner = await LearningPath.findOne({ level: 'beginner' }).lean();
      assert.deepEqual(overview.path_steps.map((s) => s.topic), beginner.steps.map((s) => s.topic));
      const me = (await request(app).get('/me').set(auth(hosea))).body;
      assert.equal(me.simulated_level, null);
      // And the intermediate path stays preview only for them.
      assert.equal((await request(app).get('/paths/intermediate').set(auth(hosea))).body.path.access, 'preview');
    } finally {
      await User.updateOne({ email: 'hosea@gapcheck.test' }, { $set: { simulated_level: null } });
    }
  });

  it('a retake is never locked for the admin, even right after a finished session', async () => {
    const user = await User.findOne({ email: 'admin@gapcheck.test' });
    await AssessmentSession.create({
      user_id: user._id, kind: 'diagnostic', status: 'finished', question_ids: [],
      started_at: new Date(), finished_at: new Date(),
      result: { earned: 0, possible: 290, percentage: 0, level: 'new' },
    });
    const res = await request(app).post('/sessions').set(auth(admin));
    assert.ok(res.status === 200 || res.status === 201, `status ${res.status}`);
    assert.equal(res.body.kind ?? res.body.session?.kind, 'final');
    assert.equal(res.body.session.exam_level, user.simulated_level ?? user.level);
    // hosea's retake is still locked by the normal rule.
    assert.equal((await request(app).post('/sessions').set(auth(hosea))).status, 403);
  });
});

describe('admin level simulator', () => {
  let token;
  let adminId;

  /** Everything the simulator must never touch, as one comparable snapshot. */
  async function realData() {
    const [user, sessions, submissions, progress] = await Promise.all([
      User.findById(adminId).select('level diagnostic_status').lean(),
      AssessmentSession.find({ user_id: adminId }).select('kind status result started_at').sort({ _id: 1 }).lean(),
      Submission.find({ user_id: adminId }).select('verdict points_earned').sort({ _id: 1 }).lean(),
      Progress.find({ user_id: adminId }).select('module_id state percent_complete').sort({ _id: 1 }).lean(),
    ]);
    return JSON.stringify({ user, sessions, submissions, progress });
  }

  before(async () => {
    await seed();
    token = await login(app, 'admin@gapcheck.test');
    const admin = await User.findOne({ email: 'admin@gapcheck.test' }).lean();
    adminId = admin._id;
    // A real sitting scored New with one answered (wrong) question, so there is
    // diagnostic data for the simulator to leave alone.
    const q = await Question.findOne({ slug: 'react-props-render' });
    const session = await AssessmentSession.create({
      user_id: adminId, kind: 'diagnostic', status: 'finished', question_ids: [q._id],
      started_at: new Date(), finished_at: new Date(),
      result: { earned: 0, possible: 20, percentage: 0, level: 'new' },
    });
    await Submission.create({ user_id: adminId, question_id: q._id, session_id: session._id, verdict: 'Wrong Answer', points_earned: 0 });
  });
  after(seed);

  const setLevel = (level) => request(app).patch('/admin/level').set(auth(token)).send({ level });
  const view = async (path) => (await request(app).get(path).set(auth(token))).body;

  it('each level previews its own path, recommendation, gating and Bloom locks', async () => {
    for (const level of ['new', 'beginner', 'intermediate']) {
      const res = await setLevel(level);
      assert.equal(res.status, 200);
      assert.deepEqual(res.body, { actual_level: 'new', simulated_level: level, effective_level: level });

      const path = await LearningPath.findOne({ level }).lean();
      const mods = await Module.find({ path_id: path._id }).sort({ order: 1 }).lean();
      const overview = await view('/overview');
      assert.equal(overview.effective_level, level);
      assert.equal(overview.actual_level, 'new');
      assert.deepEqual(overview.path_steps.map((s) => s.topic), path.steps.map((s) => s.topic));
      // Previewed as a learner of that level: the first module, the rest gated behind it.
      assert.equal(String(overview.next_up.module._id), String(mods[0]._id));
      assert.equal(overview.path_steps.reduce((n, s) => n + s.locked_count, 0) > 0, true, level);

      const progress = await view('/progress');
      assert.equal(progress.modules_total, mods.length);
      const evaluate = progress.bloom_levels.find((b) => b.level === 'evaluate');
      assert.equal(Boolean(evaluate.locked), level !== 'intermediate', level);

      const paths = (await view('/paths')).paths;
      assert.equal(paths.find((p) => p.current).level, level);
    }
  });

  it('the real diagnostic result, history, submissions and progress never move', async () => {
    const before = await realData();
    for (const level of ['intermediate', 'new', 'beginner', 'intermediate', null, 'beginner']) {
      assert.equal((await setLevel(level)).status, 200);
      for (const path of ['/overview', '/progress', '/result', '/me', '/paths', '/modules']) {
        assert.equal((await request(app).get(path).set(auth(token))).status, 200, path);
      }
      const progress = await view('/progress');
      assert.equal(progress.weighted_score, 0);
      assert.equal(progress.assessed_level, 'new');
      assert.equal(progress.actual_level, 'new');
      assert.equal(progress.sessions.length, 1);
      assert.equal(progress.topic_accuracy.find((t) => t.topic === 'react').accuracy, 0);
      assert.equal((await view('/result')).level, 'new');
    }
    assert.equal(await realData(), before);
  });

  it('null ends the simulation and returns to the real level', async () => {
    await setLevel('intermediate');
    const res = await setLevel(null);
    assert.deepEqual(res.body, { actual_level: 'new', simulated_level: null, effective_level: 'new' });
    const overview = await view('/overview');
    assert.equal(overview.simulated_level, null);
    assert.equal(overview.effective_level, 'new');
    // Without simulation the admin bypass is back: nothing on the overview reads as locked.
    assert.equal(overview.path_steps.every((s) => s.locked_count === 0), true);
    assert.equal((await view('/me')).simulated_level, null);
  });

  it('the admin keeps preview access to modules a simulated learner would have locked', async () => {
    await setLevel('intermediate');
    const path = await LearningPath.findOne({ level: 'intermediate' }).lean();
    const last = await Module.findOne({ path_id: path._id }).sort({ order: -1 }).lean();
    const opened = await view(`/modules/${last._id}`);
    assert.equal(opened.module.locked, false);
    assert.ok(opened.module.body.length > 0);
  });
});
