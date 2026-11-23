import { test } from 'node:test';
import assert from 'node:assert/strict';

import { questions as bank } from '../seed/data/questions.js';
import { judge, judgeStatus, JudgeUnavailableError } from '../judge/index.js';
import { JUDGE_MODE } from '../config.js';

const question = bank.find((q) => q.slug === 'filter-active-users');

test('tests run the fake judge', () => {
  assert.equal(JUDGE_MODE, 'fake');
});

test('fake mode keeps the fakeJudge0 shape plus error_message and judge0_tokens', async () => {
  const run = await judge(question, 'x'.repeat(200));
  for (const key of ['verdict', 'runtime_ms', 'memory_kb', 'passed_cases', 'total_cases', 'cases']) {
    assert.ok(key in run, key);
  }
  assert.equal(run.total_cases, question.test_cases.length);
  assert.equal(run.error_message, null);
  assert.deepEqual(run.judge0_tokens, []);
});

test('judgeStatus reports fake mode without probing Judge0', async () => {
  assert.deepEqual(await judgeStatus(), { mode: 'fake', reachable: null });
});

test('JudgeUnavailableError is exported for callers', () => {
  assert.ok(new JudgeUnavailableError('x') instanceof Error);
});
