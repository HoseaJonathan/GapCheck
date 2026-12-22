// npm run judge:check — proves every code question can be graded by the running Judge0:
// the reference solution is Accepted, the untouched template is not, an infinite loop
// becomes Time Limit Exceeded inside the server deadline, and debug prints do not count.
// Run it before every respondent session. Exit 0 = all OK, 1 = a check failed, 2 = no Judge0.
import { readFileSync } from 'node:fs';

import { JUDGE0_AUTH_HEADERS, JUDGE0_LANGUAGE_ID, JUDGE0_URL } from '../config.js';
import { questions as diagnostic } from '../seed/data/questions.js';
import { examQuestions } from '../seed/data/exams/index.js';
import { gradeRuns } from './grade.js';
import { runBatch } from './judge0Client.js';
import { buildProgram } from './program.js';
import { JudgeUnavailableError } from './errors.js';

const DEADLINE_MS = 20000;
const options = { url: JUDGE0_URL, languageId: JUDGE0_LANGUAGE_ID, headers: JUDGE0_AUTH_HEADERS, deadlineMs: DEADLINE_MS };
const reference = (slug) => readFileSync(new URL(`./reference/${slug}.js`, import.meta.url), 'utf8');

async function grade(question, code) {
  const source_code = buildProgram(question.slug, code);
  const started = Date.now();
  const { runs } = await runBatch(question.test_cases.map((c) => ({ source_code, stdin: c.stdin })), options);
  return { ...gradeRuns(question.test_cases, runs), elapsed_ms: Date.now() - started };
}

async function main() {
  try {
    const res = await fetch(`${JUDGE0_URL.replace(/\/+$/, '')}/about`, { headers: JUDGE0_AUTH_HEADERS, signal: AbortSignal.timeout(3000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
  } catch (err) {
    console.error(`Judge0 tidak terjangkau di ${JUDGE0_URL} (${err.message}). Jalankan "docker compose up -d --build" di root repo.`);
    process.exit(2);
  }

  const codeQuestions = [...diagnostic, ...examQuestions].filter((q) => q.type === 'code');
  const filter = codeQuestions.find((q) => q.slug === 'filter-active-users');
  const checks = [
    ...codeQuestions.flatMap((q) => [
      { slug: q.slug, check: 'referensi Accepted', run: () => grade(q, reference(q.slug)), ok: (g) => g.verdict === 'Accepted' },
      { slug: q.slug, check: 'template bukan Accepted', run: () => grade(q, q.base_code), ok: (g) => g.verdict !== 'Accepted' },
    ]),
    {
      slug: filter.slug,
      check: 'infinite loop -> TLE',
      run: () => grade(filter, 'function activeNames() { while (true) {} }\nmodule.exports = activeNames;\n'),
      ok: (g) => g.verdict === 'Time Limit Exceeded' && g.elapsed_ms < DEADLINE_MS,
    },
    {
      slug: filter.slug,
      check: 'console.log debug tetap Accepted',
      run: () => grade(filter, reference(filter.slug).replace('{', "{ console.log('debug');")),
      ok: (g) => g.verdict === 'Accepted',
    },
    {
      slug: filter.slug,
      check: 'console.dir + stdout.write tetap Accepted',
      run: () => grade(filter, reference(filter.slug).replace('{', "{ console.dir(users); process.stdout.write('dbg\\n');")),
      ok: (g) => g.verdict === 'Accepted',
    },
    {
      slug: filter.slug,
      check: 'timer yang tertinggal tetap Accepted',
      run: () => grade(filter, `setInterval(() => {}, 1000);\n${reference(filter.slug)}`),
      ok: (g) => g.verdict === 'Accepted',
    },
  ];

  const rows = [];
  for (const c of checks) {
    try {
      const g = await c.run();
      rows.push({ slug: c.slug, cek: c.check, hasil: `${g.verdict} (${g.passed_cases}/${g.total_cases})`, waktu_ms: g.elapsed_ms, status: c.ok(g) ? 'OK' : 'GAGAL' });
    } catch (err) {
      const why = err instanceof JudgeUnavailableError ? `judge_unavailable: ${err.message}` : err.message;
      rows.push({ slug: c.slug, cek: c.check, hasil: why, waktu_ms: null, status: 'GAGAL' });
    }
  }
  console.table(rows);
  const failed = rows.filter((r) => r.status !== 'OK').length;
  console.log(failed ? `${failed} pemeriksaan GAGAL.` : `Semua ${rows.length} pemeriksaan OK.`);
  process.exit(failed ? 1 : 0);
}

main();
