import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import { EXECUTION_CEILING_MS } from '../config.js';
import { extractErrorMessage } from '../judge/errorMessage.js';
import { gradeRuns } from '../judge/grade.js';
import { JudgeUnavailableError } from '../judge/errors.js';
import { buildProgram } from '../judge/program.js';
import { runLocal } from './judgeLocal.js';

// Real stderr from Node 22, produced the way Judge0 would run the program.
async function stderrOf(code, stdin = '[{"name":"Ayu"}]') {
  return (await runLocal(buildProgram('filter-active-users', code), stdin)).stderr;
}

function assertClean(message) {
  for (const leak of ['/box/', 'script.js', 'node:internal', 'Node.js v22', 'AppData', 'gapcheck-judge']) {
    assert.ok(!message.includes(leak), `must not contain ${leak}:\n${message}`);
  }
  assert.ok(message.split('\n').length <= 10, `at most 10 lines:\n${message}`);
  assert.ok(message.length <= 600, 'at most 600 characters');
}

describe('extractErrorMessage', () => {
  test('SyntaxError keeps location, code line, caret and message', async () => {
    const stderr = await stderrOf('function activeNames(users) {\n  return users.filter((u) => u.active;\n}\nmodule.exports = activeNames;\n');
    const message = extractErrorMessage(stderr);
    assert.match(message, /^solution\.js:2$/m);
    assert.match(message, /SyntaxError/);
    assert.match(message, /\^/);
    assertClean(message);
  });

  test('wrong export shape: TypeError without the driver source line', async () => {
    const message = extractErrorMessage(await stderrOf('function activeNames() { return []; }\nmodule.exports = { activeNames };\n'));
    assert.match(message, /TypeError: activeNames is not a function/);
    assert.ok(!message.includes('Promise.resolve'), message);
    assertClean(message);
  });

  test('runtime error drops debug output and keeps only solution.js frames', async () => {
    const message = extractErrorMessage(await stderrOf('function activeNames(users) {\n  console.log("debug line");\n  return users.map((u) => u.nope.name);\n}\nmodule.exports = activeNames;\n'));
    assert.match(message, /TypeError: Cannot read properties of undefined/);
    assert.match(message, /at activeNames \(solution\.js:3:\d+\)/);
    assert.ok(!message.includes('debug line'), message);
    assertClean(message);
  });

  test('missing module: no require stack paths or error properties', async () => {
    const message = extractErrorMessage(await stderrOf("const prices = require('./pricez');\nmodule.exports = () => [];\n"));
    assert.match(message, /Cannot find module '\.\/pricez'/);
    assert.ok(!message.includes('MODULE_NOT_FOUND'), message);
    assertClean(message);
  });

  test('a thrown string is still shown', async () => {
    const message = extractErrorMessage(await stderrOf('function activeNames() {\n  throw "plain string";\n}\nmodule.exports = activeNames;\n'));
    assert.match(message, /plain string/);
    assert.ok(!message.includes('--trace-uncaught'), message);
    assertClean(message);
  });

  test('Judge0 sandbox paths become solution.js', () => {
    const message = extractErrorMessage('/box/solution.js:4\n  x.y;\n    ^\n\nTypeError: boom\n    at f (/box/solution.js:4:5)\n    at Object.<anonymous> (/box/script.js:80:1)\n\nNode.js v22.20.0\n');
    assert.equal(message, 'solution.js:4\n  x.y;\n    ^\n\nTypeError: boom\n    at f (solution.js:4:5)');
  });

  test('empty stderr gives null', () => {
    assert.equal(extractErrorMessage(''), null);
    assert.equal(extractErrorMessage(undefined), null);
  });
});

const cases = [
  { name: 'a', expected_output: '[]', is_hidden: false },
  { name: 'b', expected_output: '["Ayu"]', is_hidden: false },
  { name: 'c', expected_output: '["Eka"]', is_hidden: true },
];
const ok = (stdout, timeSec = 0.02, memoryKb = 30000) => ({ statusId: 3, stdout, stderr: '', timeSec, memoryKb });
const crash = (stderr = '/box/solution.js:1\nx\n^\n\nReferenceError: x is not defined\n') => ({ statusId: 11, stdout: '', stderr, timeSec: 0.03, memoryKb: 31000 });
const tle = { statusId: 5, stdout: '', stderr: '', timeSec: 0.002, memoryKb: 3000 };

describe('gradeRuns', () => {
  test('all matching -> Accepted with max runtime and memory', () => {
    const g = gradeRuns(cases, [ok('[]\n', 0.01, 100), ok('["Ayu"]\n', 0.04, 300), ok('["Eka"]', 0.02, 200)]);
    assert.equal(g.verdict, 'Accepted');
    assert.equal(g.passed_cases, 3);
    assert.equal(g.total_cases, 3);
    assert.equal(g.runtime_ms, 40);
    assert.equal(g.memory_kb, 300);
    assert.deepEqual(g.cases.map((c) => [c.name, c.passed]), [['a', true], ['b', true], ['c', true]]);
    assert.equal(g.error_message, null);
  });

  test('output compared after trimEnd on both sides', () => {
    const g = gradeRuns([{ name: 'a', expected_output: '[] \n', is_hidden: false }], [ok('[]\n\n')]);
    assert.equal(g.verdict, 'Accepted');
  });

  test('different output -> Wrong Answer without error message', () => {
    const g = gradeRuns(cases, [ok('[]'), ok('["Budi"]'), ok('["Eka"]')]);
    assert.equal(g.verdict, 'Wrong Answer');
    assert.equal(g.passed_cases, 2);
    assert.equal(g.error_message, null);
  });

  test('any TLE wins over crashes; runtime is the ceiling; no error message', () => {
    const g = gradeRuns(cases, [ok('[]'), crash(), tle]);
    assert.equal(g.verdict, 'Time Limit Exceeded');
    assert.equal(g.runtime_ms, EXECUTION_CEILING_MS);
    assert.equal(g.cases[2].runtime_ms, EXECUTION_CEILING_MS);
    assert.equal(g.error_message, null);
  });

  test('crash on a visible case -> Runtime Error with its cleaned message', () => {
    const g = gradeRuns(cases, [ok('[]'), crash(), ok('["Eka"]')]);
    assert.equal(g.verdict, 'Runtime Error');
    assert.match(g.error_message, /ReferenceError: x is not defined/);
    assert.ok(!g.error_message.includes('/box/'));
  });

  test('crash only on the hidden case -> generic message, nothing from the hidden run', () => {
    const g = gradeRuns(cases, [ok('[]'), ok('["Ayu"]'), crash('/box/solution.js:1\nsecret\n^\n\nError: hidden detail\n')]);
    assert.equal(g.verdict, 'Runtime Error');
    assert.equal(g.error_message, 'Kode crash pada kasus uji tersembunyi.');
  });

  test('compilation error status counts as Runtime Error', () => {
    const g = gradeRuns(cases.slice(0, 1), [{ statusId: 6, stdout: '', stderr: 'bad', timeSec: null, memoryKb: null }]);
    assert.equal(g.verdict, 'Runtime Error');
    assert.equal(g.runtime_ms, 0);
    assert.equal(g.memory_kb, 0);
  });

  for (const statusId of [13, 14]) {
    test(`status ${statusId} -> JudgeUnavailableError`, () => {
      assert.throws(() => gradeRuns(cases, [ok('[]'), ok('["Ayu"]'), { ...tle, statusId }]), JudgeUnavailableError);
    });
  }
});
