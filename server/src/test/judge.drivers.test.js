import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { questions as diagnostic } from '../seed/data/questions.js';
import { examQuestions } from '../seed/data/exams/index.js';
import { buildProgram, hasDriver } from '../judge/program.js';
import { runLocal } from './judgeLocal.js';

// Drivers run here with the local Node (the same major as the Judge0 image), so the
// question bank, drivers and reference solutions are checked without Judge0.
const codeQuestions = [...diagnostic, ...examQuestions].filter((q) => q.type === 'code');
const question = (slug) => codeQuestions.find((q) => q.slug === slug);
// Line endings are normalised because a Windows checkout may hold these files with CRLF.
const ref = (slug) => readFileSync(new URL(`../judge/reference/${slug}.js`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

const SLUGS = codeQuestions.map((q) => q.slug);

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

test('exam run-limited: running fixed batches does not pass every case', async () => {
  const batches = `async function runLimited(tasks, limit) {
    const out = [];
    for (let i = 0; i < tasks.length; i += limit) out.push(...await Promise.all(tasks.slice(i, i + limit).map((t) => t())));
    return out;
  }
  module.exports = runLimited;`;
  assert.ok((await runAll('exam-intermediate-run-limited', batches)).some((r) => !r.ok));
});

test('exam view-model: matching the query case-sensitively does not pass every case', async () => {
  const noLowerQuery = `function viewModel(items, query) {
    if (items == null) return { items: [], message: 'Memuat...' };
    const found = items.filter((x) => x.toLowerCase().includes(query.trim()));
    return { items: found, message: found.length ? null : 'Tidak ada hasil' };
  }
  module.exports = viewModel;`;
  assert.ok((await runAll('exam-beginner-view-model', noLowerQuery)).some((r) => !r.ok));
});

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

// Final-review fixes: harness behaviour that must never turn a correct answer into a wrong one.
const passesEveryCase = async (slug, code) => {
  for (const r of await runAll(slug, code)) {
    assert.ok(r.ok, `${r.name}: exit ${r.exitCode}, stdout ${JSON.stringify(r.stdout)}, stderr ${r.stderr.slice(0, 300)}`);
  }
};

test('console.dir and process.stdout.write debugging do not break the output', async () => {
  await passesEveryCase('filter-active-users', ref('filter-active-users').replace('{', '{ console.dir(users); process.stdout.write("dbg\\n");'));
});

test('a stray timer left open by the solution does not turn a finished run into a timeout', async () => {
  const t0 = Date.now();
  const r = await runLocal(buildProgram('filter-active-users', `setInterval(() => {}, 1000);\n${ref('filter-active-users')}`), '[{"name":"Ayu","active":true}]');
  assert.equal(r.stdout.trimEnd(), '["Ayu"]');
  assert.ok(Date.now() - t0 < 3000, 'must exit right after printing');
});

test('retry-with-backoff: util.promisify(setTimeout) as sleep still records the delays', async () => {
  const code = ref('retry-with-backoff').replace(
    'function sleep(ms) {\n  return new Promise((resolve) => setTimeout(resolve, ms));\n}',
    "const sleep = require('util').promisify(setTimeout);",
  );
  assert.ok(code.includes('promisify'), 'replacement applied');
  await passesEveryCase('retry-with-backoff', code);
});

test('array-utils: key order of the returned object is not graded', async () => {
  const code = 'function summarize(t) {\n  return t.reduceRight((acc, { cat, amount }) => ({ ...acc, [cat]: (acc[cat] ?? 0) + amount }), {});\n}\nmodule.exports = summarize;\n';
  await passesEveryCase('array-utils', code);
});

test('group-by-key: key order of the returned groups is not graded', async () => {
  const code = 'function groupBy({ items, key }) {\n  const g = Object.create(null);\n  for (const item of items) if (Object.hasOwn(item, key)) (g[String(item[key])] ??= []).push(item);\n  return Object.fromEntries(Object.entries(g).reverse());\n}\nmodule.exports = groupBy;\n';
  await passesEveryCase('group-by-key', code);
});

test('questions-difficulty-filter: the literal reading (is_published only without a parameter) passes', async () => {
  const literal = [
    "const questions = require('./questions-data');",
    "const express = require('express');",
    'const router = express.Router();',
    "router.get('/questions', (req, res) => {",
    '  const { difficulty } = req.query;',
    '  if (difficulty === undefined) return res.json(questions.filter((q) => q.is_published));',
    "  if (!['easy', 'medium', 'hard'].includes(difficulty)) return res.status(400).json({ error: 'bad' });",
    '  return res.json(questions.filter((q) => q.difficulty === difficulty));',
    '});',
    'module.exports = router;',
  ].join('\n');
  await passesEveryCase('questions-difficulty-filter', literal);
});

test('buildProgram throws for a slug without driver', () => {
  assert.throws(() => buildProgram('nope', ''), /no_driver:nope/);
});
