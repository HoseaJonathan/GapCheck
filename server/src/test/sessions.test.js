import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

import User from '../models/User.js';
import Question from '../models/Question.js';
import AssessmentSession from '../models/AssessmentSession.js';
import LearningPath from '../models/LearningPath.js';
import Module from '../models/Module.js';
import Submission from '../models/Submission.js';
import { scoreSubmission } from '../scoring.js';
import { seed } from '../seed/seed.js';
import { questions as bank } from '../seed/data/questions.js';
import { setupTestDb, login } from './helpers.js';
import { judgeRef, JudgeUnavailableError } from '../judge/index.js';
import { JUDGE0_LANGUAGE_ID } from '../config.js';

const SLUGS = bank.map((q) => q.slug);
// Every MCQ is answered with its own key; wrongKey is any other option.
const keyOf = (slug) => bank.find((q) => q.slug === slug).correct_answer;
const wrongKey = (slug) => bank.find((q) => q.slug === slug).options.find((o) => o.key !== keyOf(slug)).key;

// "Submission kanonik" for code questions: [verdict, passed_cases]. MCQs are all answered correctly.
const CANONICAL_RUNS = {
  'filter-active-users': ['Accepted', 4],
  'toggle-class': ['Accepted', 4],
  'array-utils': ['Wrong Answer', 2],
  'promise-all-prices': ['Wrong Answer', 0],
  'group-by-key': ['Accepted', 5],
  'questions-difficulty-filter': ['Time Limit Exceeded', 1],
  'retry-with-backoff': ['Wrong Answer', 0],
  'async-error-middleware': ['Runtime Error', 0],
};

const { app } = setupTestDb(seed);

const auth = (token) => ({ Authorization: `Bearer ${token}` });
const bySlug = async (slug) => Question.findOne({ slug }).lean();

async function start(token, kind = 'diagnostic') {
  return request(app).post('/sessions').set(auth(token)).send({ kind });
}

async function submit(token, body) {
  return request(app).post('/submit').set(auth(token)).send(body);
}

async function finish(token, sessionId) {
  return request(app).post(`/sessions/${sessionId}/finish`).set(auth(token));
}

describe('assessment sessions', () => {
  let hosea;
  let nadia;

  // Each test starts from no sessions, so the one-open-session rule never leaks between tests.
  beforeEach(async () => {
    await AssessmentSession.deleteMany({});
    await Submission.deleteMany({});
    await Question.updateMany({}, { $set: { is_published: true } });
    await User.updateMany({}, { $set: { level: null, diagnostic_status: false } });
    hosea = await login(app, 'hosea@gapcheck.test');
    nadia = await login(app, 'nadia@gapcheck.test');
  });

  it('start twice returns the same session', async () => {
    const first = await start(hosea);
    assert.equal(first.status, 201);
    assert.deepEqual(first.body.questions.map((q) => q.slug), SLUGS);
    assert.equal(first.body.remaining_seconds, 3600);

    const second = await start(hosea);
    assert.equal(second.status, 200);
    assert.equal(second.body.session._id, first.body.session._id);
    assert.deepEqual(second.body.questions.map((q) => q.slug), SLUGS);
  });

  it('concurrent starts create one session', async () => {
    const [a, b] = await Promise.all([start(hosea), start(hosea)]);
    assert.ok([200, 201].includes(a.status) && [200, 201].includes(b.status));
    assert.equal(a.body.session._id, b.body.session._id);
    const user = await User.findOne({ email: 'hosea@gapcheck.test' });
    assert.equal(await AssessmentSession.countDocuments({ status: 'in_progress', user_id: user._id }), 1);
  });

  it('the kind sent by the client is ignored', async () => {
    // Formerly a 400 invalid_kind; the server now decides the kind, so junk is simply not read.
    const res = await start(hosea, 'final-exam');
    assert.equal(res.status, 201);
    assert.equal(res.body.session.kind, 'diagnostic');
  });

  it('canonical answers then finish', async () => {
    const { body } = await start(hosea);
    const sessionId = body.session._id;
    const user = await User.findOne({ email: 'hosea@gapcheck.test' });

    for (const q of body.questions) {
      if (q.type === 'mcq') {
        const res = await submit(hosea, { session_id: sessionId, question_id: q._id, answer: keyOf(q.slug) });
        assert.equal(res.status, 201);
        assert.equal(res.body.verdict, 'Accepted');
        continue;
      }
      // fakeJudge0 is not deterministic, so canonical code runs go straight into the collection.
      const [verdict, passed_cases] = CANONICAL_RUNS[q.slug];
      const sub = {
        user_id: user._id, question_id: q._id, session_id: sessionId,
        verdict, passed_cases, total_cases: q.test_cases.length + q.hidden_case_count,
        submitted_at: new Date(),
      };
      sub.points_earned = scoreSubmission(sub, await bySlug(q.slug));
      await Submission.create(sub);
    }

    const res = await finish(hosea, sessionId);
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'finished');
    assert.deepEqual(res.body.result, { earned: 168, possible: 290, percentage: 57.93, level: 'beginner' });

    const after = await User.findById(user._id);
    assert.equal(after.level, 'beginner');
    assert.equal(after.diagnostic_status, true);
  });

  it('best submission counts', async () => {
    const { body } = await start(hosea);
    const sessionId = body.session._id;
    const e1 = await bySlug('var-let-const');
    const e2 = await bySlug('dom-query');

    const wrong = await submit(hosea, { session_id: sessionId, question_id: e1._id, answer: wrongKey('var-let-const') });
    assert.equal(wrong.body.verdict, 'Wrong Answer');
    assert.equal(wrong.body.points_earned, 0);
    await submit(hosea, { session_id: sessionId, question_id: e1._id, answer: keyOf('var-let-const') });
    // The reverse order too, so "latest submission wins" would fail this test.
    await submit(hosea, { session_id: sessionId, question_id: e2._id, answer: keyOf('dom-query') });
    await submit(hosea, { session_id: sessionId, question_id: e2._id, answer: wrongKey('dom-query') });

    const res = await finish(hosea, sessionId);
    assert.equal(res.body.result.earned, 20);
    assert.equal(res.body.result.possible, 290);
  });

  it("submit to another user's session", async () => {
    const { body } = await start(hosea);
    const e1 = await bySlug('var-let-const');

    const sub = await submit(nadia, { session_id: body.session._id, question_id: e1._id, answer: keyOf('var-let-const') });
    assert.equal(sub.status, 403);
    assert.equal(sub.body.reason, 'forbidden_session');

    const fin = await finish(nadia, body.session._id);
    assert.equal(fin.status, 403);
    assert.equal(fin.body.reason, 'forbidden_session');
  });

  it('submit with session_id "abc"', async () => {
    const e1 = await bySlug('var-let-const');
    const res = await submit(hosea, { session_id: 'abc', question_id: e1._id, answer: keyOf('var-let-const') });
    assert.equal(res.status, 404);
    assert.equal(res.body.reason, 'invalid_id');
  });

  it('submit after expiry', async () => {
    const { body } = await start(hosea);
    const sessionId = body.session._id;
    await AssessmentSession.updateOne(
      { _id: sessionId },
      { $set: { started_at: new Date(Date.now() - 3601 * 1000) } },
    );
    const e1 = await bySlug('var-let-const');

    const res = await submit(hosea, { session_id: sessionId, question_id: e1._id, answer: keyOf('var-let-const') });
    assert.equal(res.status, 409);
    assert.equal(res.body.reason, 'session_expired');

    const saved = await AssessmentSession.findById(sessionId);
    assert.equal(saved.status, 'finished');
    assert.equal(saved.elapsed_seconds, 3600);
    assert.equal(await Submission.countDocuments({ session_id: sessionId }), 0);
  });

  it('finish twice', async () => {
    const { body } = await start(hosea);
    assert.equal((await finish(hosea, body.session._id)).status, 200);

    const again = await finish(hosea, body.session._id);
    assert.equal(again.status, 409);
    assert.equal(again.body.reason, 'session_finished');
  });

  it('question not in session', async () => {
    // A question unpublished before the start is not in question_ids, although it exists.
    await Question.updateOne({ slug: 'dom-query' }, { $set: { is_published: false } });
    const { body } = await start(hosea);
    assert.equal(body.questions.length, 14);
    const e2 = await bySlug('dom-query');

    const res = await submit(hosea, { session_id: body.session._id, question_id: e2._id, answer: keyOf('dom-query') });
    assert.equal(res.status, 400);
    assert.equal(res.body.reason, 'question_not_in_session');
  });

  it('unpublished mid-session still scored', async () => {
    const { body } = await start(hosea);
    const e1 = await bySlug('var-let-const');
    await submit(hosea, { session_id: body.session._id, question_id: e1._id, answer: keyOf('var-let-const') });
    await Question.updateOne({ _id: e1._id }, { $set: { is_published: false } });

    const res = await finish(hosea, body.session._id);
    assert.equal(res.body.result.possible, 290);
    assert.equal(res.body.result.earned, 10);
  });

  it('responses never leak keys', async () => {
    const res = await start(hosea);
    assert.equal(res.body.questions.length, 15);
    for (const q of res.body.questions) {
      assert.equal('correct_answer' in q, false);
      for (const c of q.test_cases || []) assert.notEqual(c.is_hidden, true);
      if (q.type === 'code') assert.equal(q.hidden_case_count, 1);
    }

    const e1 = await bySlug('var-let-const');
    const sub = await submit(hosea, { session_id: res.body.session._id, question_id: e1._id, answer: keyOf('var-let-const') });
    assert.equal(sub.status, 201);
    assert.equal('correct_answer' in sub.body, false);
  });

  it('code submission responses never list the hidden case', async () => {
    const { body } = await start(hosea);
    const code = await bySlug('filter-active-users');
    const hidden = code.test_cases.find((c) => c.is_hidden);
    const visibleCount = code.test_cases.length - 1;

    const res = await submit(hosea, { session_id: body.session._id, question_id: code._id, submitted_code: 'x' });
    assert.equal(res.status, 201);
    assert.equal(res.body.total_cases, code.test_cases.length);
    assert.equal(res.body.cases.length, visibleCount);
    assert.ok(res.body.cases.every((c) => c.name !== hidden.name));

    const list = await request(app).get('/submissions').set(auth(hosea));
    const [stored] = list.body.submissions;
    assert.equal(stored.total_cases, code.test_cases.length);
    assert.equal(stored.cases.length, visibleCount);
    assert.ok(stored.cases.every((c) => c.name !== hidden.name));
  });

  it('unchanged starter code earns nothing', async () => {
    const { body } = await start(hosea);
    const q = body.questions.find((x) => x.slug === 'retry-with-backoff');
    // Long enough to pass fakeJudge0's length heuristic, so only the template check stops it.
    assert.ok(q.base_code.replace(/\s/g, '').length > 120);

    // Indentation and line endings differ from the template, which must not make it count as an answer.
    const submitted_code = `  ${q.base_code.replace(/\n/g, '\r\n')}\n\n`;
    let judged = 0;
    const realJudge = judgeRef.judge;
    judgeRef.judge = async (...args) => { judged += 1; return realJudge(...args); };
    try {
      const res = await submit(hosea, { session_id: body.session._id, question_id: q._id, submitted_code });
      assert.equal(res.status, 201);
      assert.equal(res.body.verdict, 'Wrong Answer');
      assert.equal(res.body.passed_cases, 0);
      assert.equal(res.body.points_earned, 0);
      assert.equal(res.body.error_message ?? null, null);
      // The template is never sent to the judge.
      assert.equal(judged, 0);
    } finally {
      judgeRef.judge = realJudge;
    }
  });

  it('judge unavailable -> 503 judge_unavailable and nothing stored', async () => {
    const { body } = await start(hosea);
    const q = body.questions.find((x) => x.slug === 'filter-active-users');
    const realJudge = judgeRef.judge;
    judgeRef.judge = async () => { throw new JudgeUnavailableError('down'); };
    try {
      const before = await Submission.countDocuments();
      const res = await submit(hosea, { session_id: body.session._id, question_id: q._id, submitted_code: 'module.exports = () => [];' });
      assert.equal(res.status, 503);
      assert.equal(res.body.reason, 'judge_unavailable');
      assert.equal(await Submission.countDocuments(), before);
    } finally {
      judgeRef.judge = realJudge;
    }
  });

  it('Judge0 tokens never reach the client (they unlock hidden stdin on Judge0)', async () => {
    const { body } = await start(hosea);
    const q = body.questions.find((x) => x.slug === 'filter-active-users');
    const realJudge = judgeRef.judge;
    judgeRef.judge = async () => ({
      verdict: 'Accepted', runtime_ms: 20, memory_kb: 30000, passed_cases: 4, total_cases: 4,
      cases: q.test_cases.map((c) => ({ name: c.name, passed: true, runtime_ms: 20 })), error_message: null,
      judge0_tokens: ['t1', 't2', 't3', 'hidden-token'], judge0_token: 'legacy-token',
    });
    try {
      const res = await submit(hosea, { session_id: body.session._id, question_id: q._id, submitted_code: 'x' });
      assert.equal(res.status, 201);
      const list = await request(app).get('/submissions').set(auth(hosea));
      for (const text of [JSON.stringify(res.body), JSON.stringify(list.body)]) {
        assert.ok(!text.includes('hidden-token'), 'judge0_tokens must not be sent');
        assert.ok(!text.includes('legacy-token'), 'judge0_token must not be sent');
        assert.ok(!text.includes('judge0_token'), 'no token field at all');
      }
    } finally {
      judgeRef.judge = realJudge;
    }
  });

  it('a session finished while the judge was running gets 409, and nothing is stored', async () => {
    const { body } = await start(hosea);
    const q = body.questions.find((x) => x.slug === 'filter-active-users');
    const realJudge = judgeRef.judge;
    judgeRef.judge = async (...args) => {
      // The timer or the "Selesai" button finishes the session while Judge0 is still grading.
      await finish(hosea, body.session._id);
      return realJudge(...args);
    };
    try {
      const res = await submit(hosea, { session_id: body.session._id, question_id: q._id, submitted_code: 'x'.repeat(200) });
      assert.equal(res.status, 409);
      assert.equal(res.body.reason, 'session_finished');
      assert.equal(await Submission.countDocuments({ session_id: body.session._id }), 0);
    } finally {
      judgeRef.judge = realJudge;
    }
  });

  it('code submissions store error_message, judge0_tokens and the configured language', async () => {
    const { body } = await start(hosea);
    const q = body.questions.find((x) => x.slug === 'filter-active-users');
    const realJudge = judgeRef.judge;
    judgeRef.judge = async () => ({
      verdict: 'Runtime Error', runtime_ms: 30, memory_kb: 31000, passed_cases: 0, total_cases: 4,
      cases: [{ name: 'empty array', passed: false, runtime_ms: 30 }], error_message: 'ReferenceError: x is not defined',
      judge0_tokens: ['t1', 't2'],
    });
    try {
      const res = await submit(hosea, { session_id: body.session._id, question_id: q._id, submitted_code: 'x' });
      assert.equal(res.status, 201);
      assert.equal(res.body.error_message, 'ReferenceError: x is not defined');
      const stored = await Submission.findById(res.body._id).select('+judge0_tokens').lean();
      assert.deepEqual(stored.judge0_tokens, ['t1', 't2']);
      assert.equal(stored.error_message, 'ReferenceError: x is not defined');
      assert.equal(stored.language_id, JUDGE0_LANGUAGE_ID);
    } finally {
      judgeRef.judge = realJudge;
    }
  });

  it('GET /submissions lists only my submissions, newest first', async () => {
    const mine = await start(hosea);
    const theirs = await start(nadia);
    const e1 = await bySlug('var-let-const');
    const e2 = await bySlug('dom-query');
    await submit(hosea, { session_id: mine.body.session._id, question_id: e1._id, answer: wrongKey('var-let-const') });
    await submit(hosea, { session_id: mine.body.session._id, question_id: e2._id, answer: keyOf('dom-query') });
    await submit(nadia, { session_id: theirs.body.session._id, question_id: e1._id, answer: keyOf('var-let-const') });

    const res = await request(app).get('/submissions').set(auth(hosea));
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.submissions.map((s) => String(s.question_id)), [String(e2._id), String(e1._id)]);
    assert.ok(res.body.verdicts.includes('Accepted'));
  });
});

describe('retake rule on POST /sessions', () => {
  let hosea;
  let nadia;
  let beginner;

  // The first describe wipes sessions and levels, so this one starts again from the seed.
  before(async () => {
    await seed();
    hosea = await login(app, 'hosea@gapcheck.test');
    nadia = await login(app, 'nadia@gapcheck.test');
    const path = await LearningPath.findOne({ level: 'beginner' }).lean();
    beginner = await Module.find({ path_id: path._id }).select('+quiz.correct_answer').sort({ order: 1 }).lean();
  });
  after(seed);

  // Opening the material page is what makes a module's quiz answerable (spec A5),
  // so the start call stands in for the learner opening it.
  const pass = async (token, mod) => {
    await request(app).post(`/modules/${mod._id}/start`).set(auth(token));
    return request(app).post(`/modules/${mod._id}/quiz/attempts`).set(auth(token))
      .send({ answers: mod.quiz.map((q) => q.correct_answer) });
  };

  // The cases below run in order: hosea is locked until the path is passed in the third one.
  it('hosea is locked until every module of the path is passed', async () => {
    const res = await start(hosea);
    assert.equal(res.status, 403);
    assert.equal(res.body.reason, 'retake_locked');
    assert.deepEqual(res.body.retake, {
      allowed: false,
      kind: 'final',
      reason: 'Selesaikan 8 modul lagi untuk membuka ujian akhir Beginner.',
    });
    const user = await User.findOne({ email: 'hosea@gapcheck.test' });
    assert.equal(await AssessmentSession.countDocuments({ user_id: user._id, status: 'in_progress' }), 0);
  });

  it('an open session is resumed even while new ones are locked', async () => {
    const user = await User.findOne({ email: 'hosea@gapcheck.test' });
    const published = await Question.find({ is_published: true, exam_level: null }).select('_id').lean();
    const open = await AssessmentSession.create({
      user_id: user._id, kind: 'checkpoint', started_at: new Date(), question_ids: published.map((q) => q._id),
    });
    try {
      const res = await start(hosea);
      assert.equal(res.status, 200);
      assert.equal(res.body.session._id, String(open._id));
    } finally {
      await AssessmentSession.deleteOne({ _id: open._id });
    }
  });

  it('completing the path opens that exam, with only its questions', async () => {
    for (const m of beginner.slice(1)) {
      const res = await pass(hosea, m);
      assert.equal(res.body.passed, true, `module ${m.order}`);
    }
    const overview = await request(app).get('/overview').set(auth(hosea));
    assert.deepEqual(overview.body.retake, { allowed: true, kind: 'final', reason: null });

    const res = await start(hosea, 'diagnostic');
    assert.equal(res.status, 201);
    assert.equal(res.body.session.kind, 'final');
    assert.equal(res.body.session.exam_level, 'beginner');
    assert.equal(res.body.questions.length, 24);
    assert.ok(res.body.questions.every((q) => q.exam_level === 'beginner' && !('correct_answer' in q)));
  });

  it('the first assessment is the diagnostic whatever the client asks, and the next is locked', async () => {
    const first = await start(nadia, 'final');
    assert.equal(first.status, 201);
    assert.equal(first.body.session.kind, 'diagnostic');
    assert.ok(first.body.questions.every((q) => q.exam_level === null));

    // No answers: she scores 0, lands on the new path and has passed none of its modules.
    const done = await finish(nadia, first.body.session._id);
    assert.equal(done.status, 200);
    assert.equal(done.body.result.level, 'new');

    const again = await start(nadia);
    assert.equal(again.status, 403);
    assert.equal(again.body.reason, 'retake_locked');
    assert.equal(again.body.retake.reason, 'Selesaikan 6 modul lagi untuk membuka ujian akhir New.');
  });

  it('a passed exam at the top level leaves nothing to take', async () => {
    const user = await User.findOneAndUpdate(
      { email: 'nadia@gapcheck.test' }, { $set: { level: 'intermediate' } }, { new: true },
    );
    await AssessmentSession.create({
      user_id: user._id, kind: 'final', exam_level: 'intermediate', status: 'finished', question_ids: [],
      started_at: new Date(), finished_at: new Date(),
      result: { earned: 320, possible: 320, percentage: 100, level: 'intermediate', passed: true },
    });
    const res = await start(nadia);
    assert.equal(res.status, 403);
    assert.equal(res.body.retake.reason, 'Jalur Intermediate sudah selesai.');
  });

  it('no exam questions in the database: 409 exam_unavailable and no session', async () => {
    await AssessmentSession.deleteMany({ status: 'in_progress' });
    await Question.deleteMany({ exam_level: 'beginner' });
    const res = await start(hosea);
    assert.equal(res.status, 409);
    assert.equal(res.body.reason, 'exam_unavailable');
    assert.equal(await AssessmentSession.countDocuments({ status: 'in_progress' }), 0);
  });
});
