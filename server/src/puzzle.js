/**
 * Daily Puzzle rules that need no database: the WIB calendar day, streaks, the
 * seven-day strip and the weighted pick. Spec: docs/superpowers/specs/2026-12-23-daily-puzzle-design.md.
 *
 * Bonus points live outside classify() on purpose (DECISIONS A2): a level must
 * measure competence, not daily persistence.
 */

export const PUZZLE_BONUS = 10;
export const REPEAT_WINDOW_DAYS = 14;
export const WEAK_TOPIC_WEIGHT = 2;

// WIB is UTC+7 all year (Indonesia has no daylight saving time).
const WIB_OFFSET_MS = 7 * 3600 * 1000;
const DAY_MS = 86400 * 1000;
const WIB_DATE = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit',
});

/** The puzzle day of `now` as 'YYYY-MM-DD' in Asia/Jakarta. */
export function puzzleDate(now) {
  return WIB_DATE.format(now);
}

/** Calendar arithmetic on a 'YYYY-MM-DD' string. */
export function shiftDate(date, days) {
  const ms = Date.parse(`${date}T00:00:00Z`) + days * DAY_MS;
  return new Date(ms).toISOString().slice(0, 10);
}

/** Whole seconds until the next 00:00 WIB (always at least 1). */
export function secondsUntilReset(now) {
  const nextMidnight = Date.parse(`${shiftDate(puzzleDate(now), 1)}T00:00:00Z`) - WIB_OFFSET_MS;
  return Math.max(1, Math.ceil((nextMidnight - now.getTime()) / 1000));
}

/**
 * Consecutive answered days ending today, or ending yesterday while today is
 * still unanswered (the streak only breaks once a whole day passes without an answer).
 */
export function streakDays(answered, today) {
  const days = new Set(answered);
  let day = days.has(today) ? today : shiftDate(today, -1);
  let n = 0;
  while (days.has(day)) {
    n += 1;
    day = shiftDate(day, -1);
  }
  return n;
}

/** Seven booleans, oldest first, the last one being today. */
export function weekStrip(answered, today) {
  const days = new Set(answered);
  return [6, 5, 4, 3, 2, 1, 0].map((back) => days.has(shiftDate(today, -back)));
}

/** Identity of a quiz item: quiz items have no _id of their own. */
export const itemKey = ({ module_id, item_index }) => `${module_id}:${item_index}`;

/**
 * Weighted random pick. Items shown recently are left out unless that leaves
 * nothing; items of the weak topic count WEAK_TOPIC_WEIGHT times.
 */
export function pickItem(pool, { weakTopic = null, recent = new Set(), rng = Math.random } = {}) {
  const fresh = pool.filter((item) => !recent.has(itemKey(item)));
  const candidates = fresh.length > 0 ? fresh : pool;
  if (candidates.length === 0) return null;
  const weights = candidates.map((item) => (weakTopic && item.topic === weakTopic ? WEAK_TOPIC_WEIGHT : 1));
  const target = rng() * weights.reduce((a, b) => a + b, 0);
  let acc = 0;
  for (let i = 0; i < candidates.length; i++) {
    acc += weights[i];
    if (target < acc) return candidates[i];
  }
  return candidates.at(-1);
}
