import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { questions as bank } from '../seed/data/questions.js';
import { buildProgram, hasDriver } from '../judge/program.js';
import { runLocal } from './judgeLocal.js';

// Drivers run here with the local Node (the same major as the Judge0 image), so the
// question bank, drivers and reference solutions are checked without Judge0.
const codeQuestions = bank.filter((q) => q.type === 'code');
const question = (slug) => codeQuestions.find((q) => q.slug === slug);
const ref = (slug) => readFileSync(new URL(`../judge/reference/${slug}.js`, import.meta.url), 'utf8');

const SLUGS = [
  'filter-active-users', 'toggle-class', 'array-utils', 'group-by-key',
  'promise-all-prices', 'retry-with-backoff',
  'questions-difficulty-filter', 'async-error-middleware',
];

/** Runs code against every case of a question; resolves to per-case { name, ok, stdout, stderr, exitCode }. */
async function runAll(slug, code) {
  const program = buildProgram(slug, code);
  const results = [];
  for (const c of question(slug).test_cases) {
    const r = await runLocal(program, c.stdin);
    results.push({ name: c.name, ok: r.exitCode === 0 && r.stdout.trimEnd() === c.expected_output, ...r });
  }
  return results;
}

for (const slug of SLUGS) {
  test(`${slug}: reference passes every case`, async () => {
    for (const r of await runAll(slug, ref(slug))) {
      assert.ok(r.ok, `${r.name}: exit ${r.exitCode}, stdout ${JSON.stringify(r.stdout)}, stderr ${r.stderr}`);
    }
  });

  test(`${slug}: base_code fails at least one case`, async () => {
    const results = await runAll(slug, question(slug).base_code);
    assert.ok(results.some((r) => !r.ok), 'the untouched template must not pass every case');
  });
}

test('debug console.log in the solution does not break the output', async () => {
  const code = ref('filter-active-users').replace('{', "{ console.log('debug');");
  const r = await runLocal(buildProgram('filter-active-users', code), '[{"name":"Ayu","active":true}]');
  assert.equal(r.stdout.trimEnd(), '["Ayu"]');
  assert.match(r.stderr, /debug/);
});

test('an error in the solution reports solution.js line numbers', async () => {
  const code = 'function activeNames(users) {\n  return users.map((u) => u.nope.name);\n}\nmodule.exports = activeNames;\n';
  const r = await runLocal(buildProgram('filter-active-users', code), '[{"name":"Ayu"}]');
  assert.notEqual(r.exitCode, 0);
  assert.match(r.stderr, /solution\.js:2/);
});

test('retry-with-backoff: delays are recorded without really waiting', async () => {
  const t0 = Date.now();
  const r = await runLocal(buildProgram('retry-with-backoff', ref('retry-with-backoff')), '{"failures":3,"maxAttempts":5,"baseDelayMs":1000}');
  assert.equal(r.stdout.trimEnd(), '{"outcome":"ok","attempts":4,"delays":[1000,2000,4000]}');
  assert.ok(Date.now() - t0 < 3000);
});

test('every published code question has a driver', () => {
  assert.deepEqual(codeQuestions.filter((q) => !hasDriver(q.slug)).map((q) => q.slug), []);
});

test('async-error-middleware: a naive asyncHandler fails "rejected handler" under Express 4', async () => {
  // Express 5 forwards rejected promises by itself, so this only fails if the driver really runs Express 4.
  const naive = [
    'function asyncHandler(fn) { return fn; }',
    'function errorHandler(err, req, res, next) {',
    '  res.status(err.status || 500).json({ error: err.message || "Internal Server Error" });',
    '}',
    'module.exports = { asyncHandler, errorHandler };',
  ].join('\n');
  const r = await runLocal(buildProgram('async-error-middleware', naive), '/boom');
  assert.notEqual(r.stdout.trimEnd(), '500:boom');
});

test('questions-difficulty-filter: a handler that never responds yields no "200"/"400" output, not a hang', async () => {
  const silent = "const questions=require('./questions-data');const express=require('express');const router=express.Router();router.get('/questions',(req,res)=>{});module.exports=router;";
  const t0 = Date.now();
  const r = await runLocal(buildProgram('questions-difficulty-filter', silent), '/questions');
  assert.equal(r.stdout.trimEnd(), 'no-response');
  assert.ok(Date.now() - t0 < 5000);
});

test('buildProgram throws for a slug without driver', () => {
  assert.throws(() => buildProgram('nope', ''), /no_driver:nope/);
});
