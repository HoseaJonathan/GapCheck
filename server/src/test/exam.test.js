import { describe, it, before, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

import User from '../models/User.js';
import Question from '../models/Question.js';
import LearningPath from '../models/LearningPath.js';
import Module from '../models/Module.js';
import Progress from '../models/Progress.js';
import AssessmentSession from '../models/AssessmentSession.js';
import Submission from '../models/Submission.js';
import { scoreSubmission } from '../scoring.js';
import { GAP_TOPIC_THRESHOLD } from '../config.js';
import { seed } from '../seed/seed.js';
import { examQuestions } from '../seed/data/exams/index.js';
import { hash, translateText } from '../../../client/src/i18n/content.js';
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

  it('resuming returns the learner their own picks, latest first and unmarked', async () => {
    await submit({ question_id: mcq._id, answer: RIGHT_KEY });
    await submit({ question_id: mcq._id, answer: WRONG_KEY });
    const res = await request(app).post('/sessions').set(auth(token));
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.answers, { [mcq._id]: WRONG_KEY });
    for (const hidden of ['verdict', 'points_earned', 'correct_answer']) {
      assert.equal(JSON.stringify(res.body).includes(hidden), false, hidden);
    }
  });

  it('exam English is served with the session, not shipped in the client dictionary', async () => {
    const res = await request(app).post('/sessions').set(auth(token));
    for (const q of res.body.questions) {
      const shown = [q.title, q.description, ...(q.requirements ?? [])];
      for (const text of shown) {
        assert.ok(res.body.translations?.[hash(text)], `${q.slug}: no English served for "${text}"`);
        assert.equal(translateText('en', text), text, `${q.slug}: "${text}" is in the client dictionary`);
      }
    }
  });

  it('a submitted exam title in the history comes with its English', async () => {
    const code = await Question.findOne({ slug: 'exam-beginner-view-model' }).lean();
    await submit({ question_id: code._id, submitted_code: code.base_code });
    const { body } = await get('/progress');
    assert.ok(body.recent_submissions.some((s) => s.question_title === code.title));
    assert.ok(body.translations?.[hash(code.title)]);
  });
});

describe('finishing a final exam', () => {
  let token;
  let user;
  let sessionId;
  let questions;

  const get = (path, as = token) => request(app).get(path).set(auth(as));
  const start = () => request(app).post('/sessions').set(auth(token));
  const finish = () => request(app).post(`/sessions/${sessionId}/finish`).set(auth(token));
  const levelNow = async () => (await User.findById(user._id).lean()).level;

  async function open(level) {
    await AssessmentSession.deleteMany({ user_id: user._id });
    await Submission.deleteMany({ user_id: user._id });
    await User.updateOne({ _id: user._id }, { $set: { level } });
    await completePath(user, level);
    // The exam comes after the diagnostic, so one finished sitting has to exist.
    await AssessmentSession.create({
      user_id: user._id, kind: 'diagnostic', status: 'finished', question_ids: [],
      started_at: new Date(), finished_at: new Date(), result: { earned: 0, possible: 10, percentage: 0, level },
    });
    const res = await start();
    assert.equal(res.body.session.kind, 'final');
    sessionId = res.body.session._id;
    questions = await Question.find({ _id: { $in: res.body.session.question_ids } }).select('+correct_answer').lean();
  }

  /**
   * Earns exactly `points`: right MCQ answers first, then code rows with partial credit
   * (30 cases, so every point value of a 30-point task is reachable). Rows are inserted
   * directly because fakeJudge0 is not deterministic.
   */
  async function answer(points) {
    let left = points;
    const ordered = [...questions].sort((a, b) => (a.type === 'mcq' ? 0 : 1) - (b.type === 'mcq' ? 0 : 1));
    for (const q of ordered) {
      if (left === 0) break;
      if (q.type === 'mcq' && left < q.points) continue;
      const got = Math.min(left, q.points);
      const row = {
        user_id: user._id, question_id: q._id, session_id: sessionId, submitted_at: new Date(),
        ...(q.type === 'mcq'
          ? { answer: q.correct_answer, verdict: 'Accepted' }
          : { verdict: got === q.points ? 'Accepted' : 'Wrong Answer', passed_cases: got, total_cases: q.points }),
      };
      row.points_earned = scoreSubmission(row, q);
      await Submission.create(row);
      left -= row.points_earned;
    }
    assert.equal(left, 0, 'points placed');
  }

  before(async () => {
    token = await login(app, 'hosea@gapcheck.test');
    user = await User.findOne({ email: 'hosea@gapcheck.test' }).lean();
  });
  beforeEach(() => open('beginner'));

  it('below 70% fails, keeps the level and allows an immediate retake', async () => {
    await answer(251);
    const { body } = await finish();
    assert.deepEqual(
      [body.result.earned, body.result.possible, body.result.passed, body.result.level],
      [251, 360, false, 'beginner'],
    );
    assert.equal(await levelNow(), 'beginner');
    assert.equal((await start()).status, 201);
  });

  it('70% passes and raises the level exactly once, even when finished twice at the same time', async () => {
    await answer(252);
    const [a, b] = await Promise.all([finish(), finish()]);
    assert.deepEqual([a.status, b.status].sort(), [200, 409]);
    const won = a.status === 200 ? a : b;
    assert.deepEqual([won.body.result.passed, won.body.result.level], [true, 'intermediate']);
    assert.equal(await levelNow(), 'intermediate');
  });

  it('time running out with nothing answered is an ordinary fail', async () => {
    await AssessmentSession.updateOne({ _id: sessionId }, { $set: { started_at: new Date(Date.now() - 3601_000) } });
    const res = await finish();
    assert.equal(res.status, 200);
    assert.deepEqual([res.body.result.earned, res.body.result.passed, res.body.result.level], [0, false, 'beginner']);
    assert.equal(await levelNow(), 'beginner');
  });

  it('an exam taken above the own level never moves the level', async () => {
    await answer(360);
    await User.updateOne({ _id: user._id }, { $set: { level: 'new' } });
    const res = await finish();
    assert.deepEqual([res.body.result.passed, res.body.result.level], [true, 'new']);
    assert.equal(await levelNow(), 'new');
  });

  const runOut = () => AssessmentSession.updateOne({ _id: sessionId }, { $set: { started_at: new Date(Date.now() - 3601_000) } });

  it('an overdue exam is graded as soon as the overview is opened', async () => {
    await answer(252);
    await runOut();
    const { body } = await get('/overview');
    assert.equal(body.actual_level, 'intermediate');
    assert.equal(body.exam.level, 'intermediate');
    assert.equal((await AssessmentSession.findById(sessionId).lean()).status, 'finished');
  });

  it('an overdue exam is listed as an attempt as soon as progress is opened', async () => {
    await answer(100);
    await runOut();
    const { body } = await get('/progress');
    assert.deepEqual(body.exam_attempts.map((a) => [a._id, a.passed]), [[sessionId, false]]);
  });

  it('passing Intermediate completes the path and closes the exam', async () => {
    await open('intermediate');
    await answer(320);
    const res = await finish();
    assert.deepEqual([res.body.result.passed, res.body.result.level], [true, 'intermediate']);
    assert.equal(await levelNow(), 'intermediate');
    const again = await start();
    assert.equal(again.status, 403);
    assert.equal(again.body.retake.reason, 'Jalur Intermediate sudah selesai.');
  });

  it('the exam result is per topic, links weak modules, and is private', async () => {
    assert.equal((await get(`/sessions/${sessionId}/result`)).body.reason, 'session_in_progress');
    await answer(150);
    await finish();
    const res = await get(`/sessions/${sessionId}/result`);
    assert.equal(res.status, 200);
    assert.equal(JSON.stringify(res.body).includes('correct_answer'), false);
    const { exam } = res.body;
    assert.deepEqual(
      [exam.exam_level, exam.earned, exam.possible, exam.passed, exam.level],
      ['beginner', 150, 360, false, 'beginner'],
    );
    assert.deepEqual(exam.topics.map((t) => t.topic).sort(), ['async', 'react', 'rest-api']);
    assert.ok(exam.topics.some((t) => t.modules.length > 0));
    for (const t of exam.topics) {
      assert.equal(t.accuracy < GAP_TOPIC_THRESHOLD, t.modules.length > 0, t.topic);
    }
    const nadia = await login(app, 'nadia@gapcheck.test');
    assert.equal((await get(`/sessions/${sessionId}/result`, nadia)).status, 403);
    const diagnostic = await AssessmentSession.create({
      user_id: user._id, kind: 'diagnostic', status: 'finished', question_ids: [],
      started_at: new Date(), finished_at: new Date(),
    });
    assert.equal((await get(`/sessions/${diagnostic._id}/result`)).body.reason, 'not_an_exam');
  });
});
