import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

import LearningPath from '../models/LearningPath.js';
import Module from '../models/Module.js';
import Progress from '../models/Progress.js';
import PuzzleAttempt from '../models/PuzzleAttempt.js';
import User from '../models/User.js';
import { puzzleDate, shiftDate } from '../puzzle.js';
import { answerPuzzle, getPuzzle } from '../services/puzzle.js';
import { seed } from '../seed/seed.js';
import { setupTestDb, login } from './helpers.js';

const { app } = setupTestDb(seed);

const auth = (token) => ({ Authorization: `Bearer ${token}` });

// Keys and explanations may only appear once the day's puzzle is answered.
const assertNoKeys = (body) => {
  const json = JSON.stringify(body);
  assert.equal(json.includes('correct_answer'), false);
  assert.equal(json.includes('explanation'), false);
};

const rejectsWith = (promise, status, reason) =>
  assert.rejects(promise, (e) => e.status === status && e.reason === reason);

// Beginner path modules by order: beginner[1] is order 1 (hosea completed it in the seed).
const beginner = [];
let userNo = 0;

/** A learner of its own, so tests that write today's row never share one. */
async function freshUser(completed = [beginner[1]], extra = {}) {
  userNo += 1;
  const user = await User.create({
    username: `puzzle${userNo}`, email: `puzzle${userNo}@gapcheck.test`, password_hash: 'x', ...extra,
  });
  for (const mod of completed) {
    await Progress.create({
      user_id: user._id, module_id: mod._id, state: 'completed', percent_complete: 100, completed_at: new Date(),
    });
  }
  return user._id;
}

const keyOf = async (row) => {
  const mod = await Module.findById(row.module_id).select('+quiz.correct_answer').lean();
  return mod.quiz[row.item_index].correct_answer;
};
const wrongKeyOf = async (row) => {
  const mod = await Module.findById(row.module_id).select('+quiz.correct_answer').lean();
  const item = mod.quiz[row.item_index];
  return item.options.find((o) => o.key !== item.correct_answer).key;
};

// Called from each describe's before: a top-level before runs ahead of setupTestDb's seed.
async function loadBeginner() {
  if (beginner.length) return;
  const path = await LearningPath.findOne({ level: 'beginner' }).lean();
  const mods = await Module.find({ path_id: path._id }).sort({ order: 1 }).lean();
  for (const m of mods) beginner[m.order] = m;
}

describe('GET/POST /puzzle', () => {
  let hosea;
  let nadia;

  before(async () => {
    await loadBeginner();
    hosea = await login(app, 'hosea@gapcheck.test');
    nadia = await login(app, 'nadia@gapcheck.test');
  });

  it('nadia has no puzzle until a module is completed', async () => {
    const res = await request(app).get('/puzzle').set(auth(nadia));
    assert.equal(res.status, 200);
    assert.equal(res.body.puzzle, null);
    assert.equal(res.body.reason, 'no_completed_module');
    assert.equal(res.body.stats.streak_days, 0);
    assert.equal(res.body.stats.week_strip.length, 7);
  });

  it('hosea gets an item from his completed module only, without the key', async () => {
    const res = await request(app).get('/puzzle').set(auth(hosea));
    assert.equal(res.status, 200);
    const p = res.body.puzzle;
    assert.equal(String(p.module.id), String(beginner[1]._id));
    assert.equal(p.module.title, beginner[1].title);
    assert.equal(p.topic, beginner[1].topic);
    assert.equal(p.date, puzzleDate(new Date()));
    assert.equal(p.answered, false);
    assert.equal(p.bonus_points, 10);
    assert.ok(p.question.length > 0);
    assert.ok(p.options.length >= 2);
    assert.equal(res.body.reason, null);
    assertNoKeys(res.body);
  });

  it('a wrong answer earns 0 but counts for the streak', async () => {
    const { _id } = await User.findOne({ email: 'hosea@gapcheck.test' }).lean();
    const row = await PuzzleAttempt.findOne({ user_id: _id, date: puzzleDate(new Date()) }).lean();
    const ref = { date: row.date, module_id: String(row.module_id), item_index: row.item_index };
    const res = await request(app).post('/puzzle/answer').set(auth(hosea)).send({ key: await wrongKeyOf(row), ...ref });
    assert.equal(res.status, 200);
    const p = res.body.puzzle;
    assert.equal(p.answered, true);
    assert.equal(p.correct, false);
    assert.equal(p.earned_points, 0);
    assert.equal(p.correct_answer, await keyOf(row));
    assert.ok(p.explanation.length > 0);
    assert.equal(res.body.stats.streak_days, 1);
    assert.equal(res.body.stats.total_bonus_points, 0);
    assert.deepEqual(res.body.stats.recent, [{ date: row.date, topic: row.topic, correct: false }]);
  });

  it('answering twice is 409 already_answered', async () => {
    const res = await request(app).post('/puzzle/answer').set(auth(hosea)).send({ key: 'a' });
    assert.equal(res.status, 409);
    assert.equal(res.body.reason, 'already_answered');
  });

  it('after answering, GET shows the result', async () => {
    const res = await request(app).get('/puzzle').set(auth(hosea));
    assert.equal(res.body.puzzle.answered, true);
    assert.equal(res.body.puzzle.correct, false);
    assert.ok(res.body.puzzle.explanation);
  });

  it('answering with no puzzle today is 409 no_puzzle_today, also without a body', async () => {
    const res = await request(app).post('/puzzle/answer').set(auth(nadia));
    assert.equal(res.status, 409);
    assert.equal(res.body.reason, 'no_puzzle_today');
  });

  it('puzzle routes require a token', async () => {
    assert.equal((await request(app).get('/puzzle')).status, 401);
    assert.equal((await request(app).post('/puzzle/answer').send({ key: 'a' })).status, 401);
  });
});

describe('puzzle service', () => {
  before(loadBeginner);

  it('the same item comes back, even after another module is completed', async () => {
    const id = await freshUser();
    const first = await getPuzzle(id);
    await Progress.create({ user_id: id, module_id: beginner[2]._id, state: 'completed', percent_complete: 100 });
    const second = await getPuzzle(id);
    assert.equal(String(second.puzzle.module.id), String(first.puzzle.module.id));
    assert.equal(second.puzzle.question, first.puzzle.question);
  });

  it('two concurrent first GETs create one row', async () => {
    const id = await freshUser();
    const [a, b] = await Promise.all([getPuzzle(id), getPuzzle(id)]);
    assert.equal(await PuzzleAttempt.countDocuments({ user_id: id }), 1);
    assert.equal(a.puzzle.question, b.puzzle.question);
  });

  it('a right answer earns 10 and updates users.statistics', async () => {
    const id = await freshUser();
    await getPuzzle(id);
    const row = await PuzzleAttempt.findOne({ user_id: id }).lean();
    const res = await answerPuzzle(id, await keyOf(row));
    assert.equal(res.puzzle.correct, true);
    assert.equal(res.puzzle.earned_points, 10);
    assert.equal(res.stats.total_bonus_points, 10);
    assert.deepEqual(res.stats.bonus_by_topic, [{ topic: row.topic, points: 10 }]);
    const user = await User.findById(id).lean();
    assert.deepEqual({ ...user.statistics }, { streak_days: 1, bonus_points: 10 });
  });

  it('invalid keys are 400 invalid_option', async () => {
    const id = await freshUser();
    await getPuzzle(id);
    for (const key of [undefined, 5, 'z', '']) await rejectsWith(answerPuzzle(id, key), 400, 'invalid_option');
    assert.equal((await PuzzleAttempt.findOne({ user_id: id }).lean()).answered_at, null);
  });

  it('two concurrent answers grade once', async () => {
    const id = await freshUser();
    await getPuzzle(id);
    const key = await keyOf(await PuzzleAttempt.findOne({ user_id: id }).lean());
    const results = await Promise.allSettled([answerPuzzle(id, key), answerPuzzle(id, key)]);
    assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1);
    const rejected = results.find((r) => r.status === 'rejected');
    assert.equal(rejected.reason.reason, 'already_answered');
    assert.equal((await User.findById(id).lean()).statistics.bonus_points, 10);
  });

  it('streak counts consecutive answered days and skips opened-only days', async () => {
    const now = new Date('2030-01-10T03:00:00Z');
    const today = puzzleDate(now);
    const id = await freshUser();
    const row = (back, answered, correct = true) => ({
      user_id: id, date: shiftDate(today, -back), module_id: beginner[1]._id, item_index: 0, topic: beginner[1].topic,
      served_at: now, chosen: answered ? 'a' : null, correct: answered ? correct : null,
      bonus_points: answered && correct ? 10 : 0, answered_at: answered ? now : null,
    });
    await PuzzleAttempt.insertMany([row(1, true), row(2, true, false), row(3, false), row(4, true)]);
    const { stats } = await getPuzzle(id, { now });
    assert.equal(stats.streak_days, 2);
    assert.deepEqual(stats.week_strip, [false, false, true, false, true, true, false]);
    assert.equal(stats.total_bonus_points, 20);
    assert.deepEqual(stats.recent.map((r) => r.date), [shiftDate(today, -1), shiftDate(today, -2), shiftDate(today, -4)]);
    assert.ok(stats.next_reset_in_seconds > 0 && stats.next_reset_in_seconds <= 86400);
  });

  it('items shown in the last 14 days are not picked again', async () => {
    const now = new Date('2030-02-20T03:00:00Z');
    const today = puzzleDate(now);
    const id = await freshUser();
    const n = beginner[1].quiz.length;
    await PuzzleAttempt.insertMany(Array.from({ length: n - 1 }, (_, i) => ({
      user_id: id, date: shiftDate(today, -(i + 1)), module_id: beginner[1]._id, item_index: i,
      topic: beginner[1].topic, served_at: now, chosen: 'a', correct: false, answered_at: now,
    })));
    await getPuzzle(id, { now, rng: () => 0 });
    const picked = await PuzzleAttempt.findOne({ user_id: id, date: today }).lean();
    assert.equal(picked.item_index, n - 1);
  });

  it('stale statistics are corrected on read', async () => {
    const id = await freshUser([], { statistics: { streak_days: 7, bonus_points: 340 } });
    await getPuzzle(id);
    const user = await User.findById(id).lean();
    assert.deepEqual({ ...user.statistics }, { streak_days: 0, bonus_points: 0 });
  });

  it('an unanswered row pointing at a missing item is re-picked', async () => {
    const id = await freshUser();
    await getPuzzle(id);
    await PuzzleAttempt.updateOne({ user_id: id }, { $set: { item_index: 999 } });
    const { puzzle } = await getPuzzle(id);
    assert.ok(puzzle.question.length > 0);
    const row = await PuzzleAttempt.findOne({ user_id: id }).lean();
    assert.ok(row.item_index < beginner[1].quiz.length);
  });

  it('an answered row whose item is gone still counts, without question text', async () => {
    const id = await freshUser();
    await getPuzzle(id);
    const row = await PuzzleAttempt.findOne({ user_id: id }).lean();
    await answerPuzzle(id, await keyOf(row));
    await PuzzleAttempt.updateOne({ user_id: id }, { $set: { item_index: 999 } });
    const { puzzle, stats } = await getPuzzle(id);
    assert.equal(puzzle.answered, true);
    assert.equal(puzzle.question, null);
    assert.deepEqual(puzzle.options, []);
    assert.equal(stats.streak_days, 1);
  });

  it('an answer for a puzzle the learner did not see is 409 no_puzzle_today', async () => {
    // Tab opened on day D; another tab already created D+1's row; the old tab then submits.
    const id = await freshUser();
    const dayD = new Date('2030-03-01T16:58:00Z');
    const seen = (await getPuzzle(id, { now: dayD })).puzzle;
    const next = new Date('2030-03-01T17:01:00Z');
    await getPuzzle(id, { now: next });
    const ref = { date: seen.date, module_id: String(seen.module.id), item_index: seen.item_index };
    await rejectsWith(answerPuzzle(id, 'a', { now: next, ref }), 409, 'no_puzzle_today');
    const today = await PuzzleAttempt.findOne({ user_id: id, date: puzzleDate(next) }).lean();
    assert.equal(today.answered_at, null);
  });

  it('an answer whose item was re-picked meanwhile is 409 no_puzzle_today', async () => {
    const id = await freshUser();
    const seen = (await getPuzzle(id)).puzzle;
    const other = seen.item_index === 0 ? 1 : 0;
    await PuzzleAttempt.updateOne({ user_id: id }, { $set: { item_index: other } });
    const ref = { date: seen.date, module_id: String(seen.module.id), item_index: seen.item_index };
    await rejectsWith(answerPuzzle(id, 'a', { ref }), 409, 'no_puzzle_today');
  });

  it('the puzzle view names its item so the answer can refer to it', async () => {
    const id = await freshUser();
    const { puzzle } = await getPuzzle(id);
    const row = await PuzzleAttempt.findOne({ user_id: id }).lean();
    assert.equal(puzzle.item_index, row.item_index);
  });

  it('answering after midnight WIB is 409 no_puzzle_today', async () => {
    const id = await freshUser();
    await getPuzzle(id, { now: new Date('2030-01-01T16:59:00Z') });
    await rejectsWith(answerPuzzle(id, 'a', { now: new Date('2030-01-01T17:00:00Z') }), 409, 'no_puzzle_today');
  });
});
