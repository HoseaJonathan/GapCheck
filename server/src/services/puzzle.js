import { HttpError } from '../errors.js';
import { weakestAnswered } from '../analytics.js';
import Module from '../models/Module.js';
import Progress from '../models/Progress.js';
import PuzzleAttempt from '../models/PuzzleAttempt.js';
import User from '../models/User.js';
import {
  PUZZLE_BONUS, REPEAT_WINDOW_DAYS,
  itemKey, pickItem, puzzleDate, secondsUntilReset, shiftDate, streakDays, weekStrip,
} from '../puzzle.js';
import { loadLatestAnalysis } from './analysis.js';

/*
 * Daily Puzzle. Spec: docs/superpowers/specs/2026-12-23-daily-puzzle-design.md.
 *
 * The day's item is picked once, when the puzzle is first opened that day, and kept
 * as a puzzle_attempts row; later reads return that row, so the item never changes
 * mid-day. Streak and bonus are derived from the answered rows and mirrored into
 * users.statistics. None of this touches classify(): bonus is motivation, not level.
 */

const RECENT_LIMIT = 7;
// Naming the hidden fields in an inclusive projection returns them (no '+' needed, and no path collision).
const ITEM_FIELDS = 'title topic quiz.question quiz.options quiz.correct_answer quiz.explanation';

const loadModule = (id) => Module.findById(id).select(ITEM_FIELDS).lean();

/** Quiz items of every module the learner completed, as { module_id, item_index, topic }. */
async function buildPool(userId) {
  const done = await Progress.find({ user_id: userId, state: 'completed' }).select('module_id').lean();
  if (done.length === 0) return [];
  const mods = await Module.find({ _id: { $in: done.map((p) => p.module_id) } }).select('topic quiz.question').lean();
  return mods.flatMap((m) => (m.quiz ?? []).map((_, item_index) => ({ module_id: m._id, item_index, topic: m.topic })));
}

async function pickToday(userId, today, now, rng) {
  const pool = await buildPool(userId);
  if (pool.length === 0) return null;
  const [shown, analysis] = await Promise.all([
    PuzzleAttempt.find({ user_id: userId, date: { $gte: shiftDate(today, -REPEAT_WINDOW_DAYS), $lt: today } })
      .select('module_id item_index').lean(),
    loadLatestAnalysis(userId),
  ]);
  const item = pickItem(pool, {
    weakTopic: weakestAnswered(analysis?.topics)?.topic ?? null,
    recent: new Set(shown.map(itemKey)),
    rng,
  });
  try {
    return (await PuzzleAttempt.create({ user_id: userId, date: today, ...item, served_at: now })).toObject();
  } catch (err) {
    // A concurrent first read already created today's row: use that one.
    if (err?.code === 11000) return PuzzleAttempt.findOne({ user_id: userId, date: today }).lean();
    throw err;
  }
}

/** Today's row and its module, creating the row on first read. Null when there is nothing to ask. */
async function ensureToday(userId, today, now, rng) {
  const existing = await PuzzleAttempt.findOne({ user_id: userId, date: today }).lean();
  if (existing) {
    const mod = await loadModule(existing.module_id);
    if (existing.answered_at || mod?.quiz?.[existing.item_index]) return { row: existing, mod };
    // Unanswered and its item is gone (module deleted or quiz edited): pick again.
    await PuzzleAttempt.deleteOne({ _id: existing._id, answered_at: null });
  }
  const row = await pickToday(userId, today, now, rng);
  return row && { row, mod: await loadModule(row.module_id) };
}

/** The client view of a row: no key or explanation until it is answered. */
function present(row, mod) {
  const item = mod?.quiz?.[row.item_index];
  const view = {
    date: row.date,
    topic: row.topic,
    module: { id: row.module_id, title: mod?.title ?? null },
    // With date and module.id this names the item; the answer echoes all three back.
    item_index: row.item_index,
    question: item?.question ?? null,
    options: item ? item.options.map(({ key, text }) => ({ key, text })) : [],
    bonus_points: PUZZLE_BONUS,
    answered: Boolean(row.answered_at),
  };
  if (!view.answered) return view;
  return {
    ...view,
    chosen: row.chosen,
    correct: row.correct,
    correct_answer: item?.correct_answer ?? null,
    explanation: item?.explanation ?? null,
    earned_points: row.bonus_points,
  };
}

/** Streak, strip, totals and history from answered rows; mirrors the two totals into users.statistics. */
async function loadStats(userId, today, now) {
  const answered = await PuzzleAttempt.find({ user_id: userId, answered_at: { $ne: null } })
    .select('date topic correct bonus_points').sort({ date: -1 }).lean();
  const dates = answered.map((r) => r.date);
  const byTopic = new Map();
  for (const r of answered) if (r.bonus_points > 0) byTopic.set(r.topic, (byTopic.get(r.topic) ?? 0) + r.bonus_points);
  const stats = {
    streak_days: streakDays(dates, today),
    total_bonus_points: answered.reduce((n, r) => n + r.bonus_points, 0),
    week_strip: weekStrip(dates, today),
    next_reset_in_seconds: secondsUntilReset(now),
    bonus_by_topic: [...byTopic].map(([topic, points]) => ({ topic, points })).sort((a, b) => b.points - a.points),
    recent: answered.slice(0, RECENT_LIMIT).map(({ date, topic, correct }) => ({ date, topic, correct })),
  };
  await User.updateOne(
    {
      _id: userId,
      $or: [
        { 'statistics.streak_days': { $ne: stats.streak_days } },
        { 'statistics.bonus_points': { $ne: stats.total_bonus_points } },
      ],
    },
    { $set: { 'statistics.streak_days': stats.streak_days, 'statistics.bonus_points': stats.total_bonus_points } },
  );
  return stats;
}

/** GET /puzzle: today's puzzle (created on first read), or null with a reason, plus the statistics. */
export async function getPuzzle(userId, { now = new Date(), rng = Math.random } = {}) {
  const today = puzzleDate(now);
  const found = await ensureToday(userId, today, now, rng);
  return {
    puzzle: found ? present(found.row, found.mod) : null,
    reason: found ? null : 'no_completed_module',
    stats: await loadStats(userId, today, now),
  };
}

/** Whether `ref` ({ date, module_id, item_index } as the client saw them) names `row`. */
const sameItem = (row, ref) =>
  ref.date === row.date && String(ref.module_id) === String(row.module_id) && Number(ref.item_index) === row.item_index;

/**
 * POST /puzzle/answer: grades today's row once. `ref` is the item the learner was shown; when it is
 * not today's row (the day turned over, or the item was re-picked), the answer is refused so it is
 * never spent on a question the learner did not see. Omitting `ref` skips that check (service callers only).
 */
export async function answerPuzzle(userId, key, { now = new Date(), ref } = {}) {
  const today = puzzleDate(now);
  const row = await PuzzleAttempt.findOne({ user_id: userId, date: today }).lean();
  if (!row) throw new HttpError(409, 'no_puzzle_today');
  if (row.answered_at) throw new HttpError(409, 'already_answered');
  if (ref && !sameItem(row, ref)) throw new HttpError(409, 'no_puzzle_today');
  const mod = await loadModule(row.module_id);
  const item = mod?.quiz?.[row.item_index];
  // The item vanished since it was served; the next GET picks a new one.
  if (!item) throw new HttpError(409, 'no_puzzle_today');
  if (typeof key !== 'string' || !item.options.some((o) => o.key === key)) throw new HttpError(400, 'invalid_option');

  const correct = key === item.correct_answer;
  const answered = await PuzzleAttempt.findOneAndUpdate(
    { _id: row._id, answered_at: null },
    { $set: { chosen: key, correct, bonus_points: correct ? PUZZLE_BONUS : 0, answered_at: now } },
    { new: true },
  ).lean();
  // Lost a race with another answer for the same row.
  if (!answered) throw new HttpError(409, 'already_answered');
  return { puzzle: present(answered, mod), stats: await loadStats(userId, today, now) };
}

/** The Overview card: always present, so the header can show the streak without a puzzle. */
export async function puzzleCard(userId, opts = {}) {
  const now = opts.now ?? new Date();
  const { puzzle, stats } = await getPuzzle(userId, { ...opts, now });
  return {
    available: Boolean(puzzle),
    date: puzzleDate(now),
    topic: puzzle?.topic ?? null,
    bonus_points: PUZZLE_BONUS,
    streak_days: stats.streak_days,
    week_strip: stats.week_strip,
    solved: Boolean(puzzle?.answered),
  };
}
