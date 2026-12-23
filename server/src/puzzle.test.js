import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  PUZZLE_BONUS, REPEAT_WINDOW_DAYS, WEAK_TOPIC_WEIGHT,
  puzzleDate, shiftDate, secondsUntilReset, streakDays, weekStrip, itemKey, pickItem,
} from './puzzle.js';

describe('puzzle logic', () => {
  it('pins the spec values', () => {
    assert.equal(PUZZLE_BONUS, 10);
    assert.equal(REPEAT_WINDOW_DAYS, 14);
    assert.equal(WEAK_TOPIC_WEIGHT, 2);
  });

  it('puzzleDate switches at 00:00 WIB', () => {
    assert.equal(puzzleDate(new Date('2026-12-23T16:59:59Z')), '2026-12-23');
    assert.equal(puzzleDate(new Date('2026-12-23T17:00:00Z')), '2026-12-24');
  });

  it('shiftDate crosses month and year', () => {
    assert.equal(shiftDate('2026-12-31', 1), '2027-01-01');
    assert.equal(shiftDate('2026-03-01', -1), '2026-02-28');
    assert.equal(shiftDate('2026-12-23', -14), '2026-12-09');
  });

  it('secondsUntilReset counts to the next 00:00 WIB', () => {
    assert.equal(secondsUntilReset(new Date('2026-12-23T16:59:00Z')), 60);
    assert.equal(secondsUntilReset(new Date('2026-12-23T17:00:00Z')), 86400);
    assert.equal(secondsUntilReset(new Date('2026-12-23T16:59:59.500Z')), 1);
  });

  it('streakDays', () => {
    const today = '2026-12-23';
    assert.equal(streakDays([], today), 0);
    assert.equal(streakDays(['2026-12-21', '2026-12-22', '2026-12-23'], today), 3);
    assert.equal(streakDays(['2026-12-21', '2026-12-22'], today), 2); // today not answered yet: still alive
    assert.equal(streakDays(['2026-12-20', '2026-12-21'], today), 0); // yesterday missed
    assert.equal(streakDays(['2026-12-19', '2026-12-21', '2026-12-22', '2026-12-23'], today), 3); // gap
  });

  it('weekStrip is seven days ending today, oldest first', () => {
    assert.deepEqual(
      weekStrip(['2026-12-17', '2026-12-22', '2026-12-10'], '2026-12-23'),
      [true, false, false, false, false, true, false],
    );
  });

  it('itemKey joins module and index', () => {
    assert.equal(itemKey({ module_id: 'abc', item_index: 3 }), 'abc:3');
  });

  it('pickItem returns null for an empty pool', () => {
    assert.equal(pickItem([]), null);
  });

  it('pickItem doubles the weight of the weak topic', () => {
    const pool = [{ module_id: 'a', item_index: 0, topic: 'async' }, { module_id: 'b', item_index: 0, topic: 'dom' }];
    // weights 2 (async) + 1 (dom) = 3; r*3 < 2 → async
    assert.equal(pickItem(pool, { weakTopic: 'async', rng: () => 0.66 }).topic, 'async');
    assert.equal(pickItem(pool, { weakTopic: 'async', rng: () => 0.67 }).topic, 'dom');
    assert.equal(pickItem(pool, { rng: () => 0.49 }).topic, 'async');
    assert.equal(pickItem(pool, { rng: () => 0.5 }).topic, 'dom');
  });

  it('pickItem skips recent items unless that empties the pool', () => {
    const pool = [{ module_id: 'a', item_index: 0, topic: 't' }, { module_id: 'a', item_index: 1, topic: 't' }];
    assert.equal(pickItem(pool, { recent: new Set(['a:0']), rng: () => 0 }).item_index, 1);
    assert.equal(pickItem(pool, { recent: new Set(['a:0', 'a:1']), rng: () => 0 }).item_index, 0);
  });
});
