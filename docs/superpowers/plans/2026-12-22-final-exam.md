# Final Exam Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Each learning path ends in a timed final exam that moves a passing learner up one level.

**Architecture:** A `final` kind of the existing assessment session, over a separate set of questions marked with `exam_level`. The pass rules are pure functions in `learning.js`; timer, submission, scoring arithmetic and Judge0 are reused. The checkpoint reassessment is retired.

**Tech Stack:** Node, Express 5, Mongoose, `node:test` + supertest + mongodb-memory-server, React 19 + Vite, Judge0.

**Spec:** `docs/superpowers/specs/2026-12-22-final-exam-design.md`

## Global Constraints

- Questions per exam: New 12 MCQ + 6 code, Beginner 18 + 6, Intermediate 14 + 6. Two MCQ per module, two code tasks per step.
- Points: MCQ 10 (`easy`); code 20 (`medium`) for New, 30 (`hard`) for Beginner and Intermediate. Totals 240 / 360 / 320.
- Pass: `earned / possible >= FINAL_EXAM_PASS_THRESHOLD` (0.7), never the rounded percentage. Same style as `gradeQuiz`.
- Time limit: `SESSION_DURATION_SECONDS` (60 minutes).
- Exam MCQ: the last answer counts; no response or list ever says whether it was right. Keys are never sent.
- Exam questions never appear in the diagnostic or in `GET /questions`. They must not repeat a diagnostic question, a lesson quiz item or a lesson code example.
- A level never goes down. The diagnostic is taken once. Retakes of an exam are unlimited.
- `classify()` and its thresholds do not change.
- Seeded text is Indonesian; English goes in the client dictionary. Code, identifiers and commit messages are English.
- Server commands run in `server/`, client commands in `client/`.
- Baseline: 257 tests, 1 known failure (`retry-with-backoff: util.promisify(setTimeout)...`, caused by CRLF line endings in the reference file). Any other failure is yours.
- Every commit message ends with `Co-Authored-By: Claude Sonnet 5.6 <noreply@anthropic.com>`. Never commit the untracked file `q`.

## Review Focus

1. An exam finished twice (two tabs, button plus timer): the level rises once. (Task 8)
2. Time runs out with nothing answered: a normal fail, score 0, level unchanged. (Task 8)
3. A database without exam questions (a teammate who did not run `seed:exam`): a clear refusal, no empty session. (Task 6)
4. An exam MCQ answered twice with identical timestamps: the winner is still decided the same way every time. (Task 1)
5. Opening the Assessment tab by accident: no 60-minute timer starts until the learner presses Start. (Task 10; this screen is an addition to the spec)

## One change to the spec

The spec's first New DOM task ("render a list of items") needs `createElement`, which the DOM module does not teach. Task 3 replaces it with marking existing items, which uses only what that module teaches.

---

### Task 0: Commit the work already in the tree

- [ ] **Step 1:** `git status --short` must show the preview-mode files, `docs/superpowers/` and `q`.
- [ ] **Step 2:** Commit preview mode (`client/`, `server/`, `docs/DECISIONS.md`) as `feat: preview-only learning paths above the learner's level`.
- [ ] **Step 3:** Commit the spec and this plan as `docs: final exam design and plan`.

### Task 1: Pure exam rules

**Files:**
- Modify: `server/src/config.js`, `server/src/learning.js`, `server/src/analytics.js`
- Test: `server/src/learning.test.js`, `server/src/analytics.test.js`

**Interfaces — Produces:**
- `FINAL_EXAM_PASS_THRESHOLD = 0.7` (config.js)
- `nextLevel(level: string): 'beginner'|'intermediate'|null`
- `passesExam(earned: number, possible: number): boolean` (false when `possible` is 0)
- `examStatus({ level, modules, progress, passedExamLevels }): { level, state: 'locked'|'open'|'passed', modules_left } | null` (null when `level` is null)
- `examEligibility({ level, finishedCount, modules, progress, passedExamLevels }): { allowed, kind: 'diagnostic'|'final', reason: string|null }`
- `countedSubmissions(session, questions, subs): Submission[]` — for `session.kind === 'final'`, MCQ questions keep the newest by `(submitted_at, _id)`; everything else is `bestSubmissions`.

`retakeEligibility` stays until Task 6.

- [ ] **Step 1: Write the failing tests** (reuse the `mods` fixture already in `learning.test.js`)

```js
test('passesExam: 70% exactly passes, one point under fails, on every exam total', () => {
  for (const [possible, edge] of [[240, 168], [360, 252], [320, 224]]) {
    assert.equal(passesExam(edge, possible), true);
    assert.equal(passesExam(edge - 1, possible), false);
    assert.equal(passesExam(possible, possible), true);
  }
  assert.equal(passesExam(0, 0), false);
});

test('examEligibility', () => {
  const done = new Map(mods.map((m) => [String(m._id), { state: 'completed' }]));
  const run = (o) => examEligibility({ level: 'new', finishedCount: 1, modules: mods, progress: done, passedExamLevels: [], ...o });
  assert.deepEqual(run({ finishedCount: 0 }), { allowed: true, kind: 'diagnostic', reason: null });
  assert.deepEqual(run({}), { allowed: true, kind: 'final', reason: null });
  assert.deepEqual(run({ progress: new Map() }), {
    allowed: false, kind: 'final', reason: `Selesaikan ${mods.length} modul lagi untuk membuka ujian akhir New.`,
  });
  assert.deepEqual(run({ level: 'intermediate', passedExamLevels: ['intermediate'] }), {
    allowed: false, kind: 'final', reason: 'Jalur Intermediate sudah selesai.',
  });
  assert.deepEqual(run({ modules: [] }), { allowed: false, kind: 'final', reason: 'Belum ada modul untuk jalur kamu.' });
});

test('countedSubmissions: exam MCQ keeps the last answer, code keeps the best', () => {
  const qs = [{ _id: 'm', type: 'mcq' }, { _id: 'c', type: 'code' }];
  const at = new Date('2026-01-01T00:00:00Z');
  const subs = [
    { _id: '2', question_id: 'm', answer: 'b', points_earned: 0, submitted_at: at },
    { _id: '1', question_id: 'm', answer: 'a', points_earned: 10, submitted_at: at },
    { _id: '3', question_id: 'c', points_earned: 20, submitted_at: at },
    { _id: '4', question_id: 'c', points_earned: 0, submitted_at: new Date('2026-01-02') },
  ];
  const pick = (kind, id) => countedSubmissions({ kind }, qs, subs).find((s) => s.question_id === id)._id;
  assert.equal(pick('final', 'm'), '2'); // same time: the higher _id is the later one
  assert.equal(pick('final', 'c'), '3');
  assert.equal(pick('diagnostic', 'm'), '1');
});
```

- [ ] **Step 2:** `node --import ./src/test/setup-env.js --test src/learning.test.js src/analytics.test.js` — FAIL, functions not exported.
- [ ] **Step 3:** Implement. `examEligibility` builds on `examStatus`; "New", "Beginner", "Intermediate" are the level with its first letter capitalised.
- [ ] **Step 4:** Same command — PASS.
- [ ] **Step 5:** Commit `feat: pure rules for the final exam`.

### Task 2: Separate the exam bank from the diagnostic bank

**Files:**
- Create: `server/src/seed/data/exams/helpers.js`, `server/src/seed/data/exams/index.js`, `server/src/seed/exam.js`, `server/src/seed/run-exam.js`
- Modify: `server/src/models/Question.js`, `server/src/models/AssessmentSession.js`, `server/src/services/questions.js`, `server/src/seed/seed.js`, `server/src/judge/check.js`, `server/package.json`, `server/src/test/judge.drivers.test.js`, every test that queries the diagnostic bank
- Test: `server/src/test/exam-bank.test.js`

**Interfaces — Produces:**
- `Question.exam_level: 'new'|'beginner'|'intermediate'|null` (default null)
- `AssessmentSession.kind` adds `'final'`; new `exam_level: String`, `result.passed: Boolean`
- `listPublished(difficulty)` now returns only `exam_level: null`; `listExam(level)` returns that exam's published questions in the same order; `examMcqIds(): Promise<ObjectId[]>`
- `examMcq(level, fields)` and `examCode(level, fields)` in `helpers.js` set `type`, `exam_level`, `is_published: true`, and points (`POINTS.easy` for MCQ, `POINTS[difficulty]` for code)
- `examQuestions: Question[]` from `exams/index.js` (empty array for now)
- `upsertExamQuestions(): Promise<number>` in `seed/exam.js` — upsert by `slug`, deletes nothing
- `npm run seed:exam`

- [ ] **Step 1: Write the failing test**

```js
const { app } = setupTestDb(seed);

it('exam questions stay out of the diagnostic and GET /questions', async () => {
  await Question.create(examMcq('new', { slug: 'exam-probe', title: 'p', difficulty: 'easy', bloom_level: 'remember',
    tags: ['dom'], description: 'p', options: [{ key: 'a', text: 'x' }, { key: 'b', text: 'y' }], correct_answer: 'a' }));
  const token = await login(app, 'hosea@gapcheck.test');
  const res = await request(app).get('/questions').set({ Authorization: `Bearer ${token}` });
  assert.equal(res.body.questions.length, 15);
  assert.deepEqual((await listExam('new')).map((q) => q.slug).includes('exam-probe'), true);
});

it('upsertExamQuestions is repeatable and leaves other data alone', async () => {
  const before = [await User.countDocuments(), await Submission.countDocuments()];
  await upsertExamQuestions();
  const count = await Question.countDocuments();
  await upsertExamQuestions();
  assert.equal(await Question.countDocuments(), count);
  assert.deepEqual([await User.countDocuments(), await Submission.countDocuments()], before);
});
```

- [ ] **Step 2:** Run it — FAIL.
- [ ] **Step 3:** Implement. `run-exam.js` connects like `seed/run.js`, calls `upsertExamQuestions`, prints the count. `seed()` inserts `examQuestions` after the diagnostic ones; canonical submissions and `question_ids` keep using the diagnostic ones only.
- [ ] **Step 4:** In `judge.drivers.test.js` and `judge/check.js`, build the code-question list from `[...questions, ...examQuestions]`, and derive `SLUGS` from it instead of the literal list. In tests that count or load the diagnostic bank (`seed.test.js`, `views.test.js`, `sessions.test.js`), filter `{ exam_level: null }`.
- [ ] **Step 5:** `npm test` — only the baseline failure.
- [ ] **Step 6:** Commit `feat: exam question bank kept apart from the diagnostic`.

### Tasks 3–5: Write the three exams

All three follow the same steps and rules.

**Files (per level `L`):**
- Create: `server/src/seed/data/exams/L.js`, `server/src/judge/drivers/<slug>.js` and `server/src/judge/reference/<slug>.js` for its six code tasks, `client/src/i18n/content/exam-L.js`
- Modify: `exams/index.js`, `client/src/i18n/content.js` (spread the new dictionary into `EN_BY_HASH`), `server/src/test/exam-bank.test.js` (add `L` to `READY`)

**Rules:**
- MCQ slug `exam-L-mNN-a` / `-b` (`NN` = module order), `tags: [module.topic]`, `bloom_level` = the module's, four options, one correct.
- Code: one tag (the step topic), 4–5 test cases with exactly one hidden, 2–4 requirements, `sample`, `base_code` with `module.exports`.
- Read the module's body and quiz before writing its questions.
- A driver reads stdin, loads the solution with `__loadSolution()`, and prints one line with `__finish()`. Use `__canonical()` for returned objects. Follow `drivers/toggle-class.js`.
- Dictionary keys are `hash(source)` from `content.js`; translate title, description, requirements and prose options.

- [ ] **Step 1: Write the structural test** (Task 3 writes it; Tasks 4 and 5 add their level to `READY`)

```js
const EXPECT = { new: [12, 6, 240], beginner: [18, 6, 360], intermediate: [14, 6, 320] };
const READY = ['new'];

for (const level of READY) {
  test(`${level} exam: counts, points, coverage and translations`, () => {
    const qs = examQuestions.filter((q) => q.exam_level === level);
    const mcqs = qs.filter((q) => q.type === 'mcq');
    const codes = qs.filter((q) => q.type === 'code');
    const [m, c, total] = EXPECT[level];
    assert.deepEqual([mcqs.length, codes.length, qs.reduce((n, q) => n + q.points, 0)], [m, c, total]);

    for (const mod of modulesByLevel[level]) {
      const own = mcqs.filter((q) => q.slug.startsWith(`exam-${level}-m${String(mod.order).padStart(2, '0')}-`));
      assert.equal(own.length, 2, `module ${mod.order}`);
      assert.ok(own.every((q) => q.tags[0] === mod.topic && q.bloom_level === mod.bloom_level));
    }
    for (const step of paths.find((p) => p.level === level).steps) {
      assert.equal(codes.filter((q) => q.tags[0] === step.topic).length, 2, step.topic);
    }
    for (const q of codes) assert.equal(q.test_cases.filter((t) => t.is_hidden).length, 1, q.slug);
    for (const q of mcqs) assert.ok(q.options.some((o) => o.key === q.correct_answer), q.slug);

    const used = new Set([...diagnostic.map((q) => q.description), ...Object.values(modulesByLevel).flat().flatMap((x) => x.quiz.map((i) => i.question))]);
    for (const q of qs) {
      assert.equal(used.has(q.description), false, `${q.slug} repeats existing text`);
      for (const s of [q.title, q.description, ...(q.requirements ?? [])]) assert.ok(english[hash(s)], `${q.slug}: no English for "${s}"`);
    }
  });
}

test('slugs are unique across both banks', () => {
  const slugs = [...diagnostic, ...examQuestions].map((q) => q.slug);
  assert.equal(new Set(slugs).size, slugs.length);
});
```

(`english` = the merged `en` exports of `client/src/i18n/content/exam-*.js`; `hash` from `client/src/i18n/content.js`.)

- [ ] **Step 2:** Run `exam-bank.test.js` — FAIL on counts.
- [ ] **Step 3:** Write the MCQs, then each code task with its driver and reference.
- [ ] **Step 4:** `node --import ./src/test/setup-env.js --test src/test/exam-bank.test.js src/test/judge.drivers.test.js` — PASS apart from the baseline failure; every reference passes, every `base_code` fails at least one case.
- [ ] **Step 5:** Commit `content: <level> final exam`.

#### Task 3: New (code `medium`)

| slug suffix (`exam-new-`), bloom | export | stdin → output line | behaviour |
|---|---|---|---|
| `grade-labels`, understand | `gradeLabels(scores)` | `["90","60","abc",""]` → `["A","B","invalid","invalid"]` | strings; ≥80 A, ≥60 B, else C; empty or non-number `invalid` |
| `wrong-types`, understand | `wrongTypes(form)` | `{"name":"Ayu","age":"20","active":true}` → `["age"]` | expected `name` string, `age` number, `active` boolean; report in that order; missing counts |
| `mark-done`, apply | `markDone(root, done)` | `{"items":["a","b"],"done":["b"]}` → `{"done":["b"],"info":"1"}` | add class `done` to each `li` whose text is in `done`; `#info` shows the count, or `Belum ada` when zero |
| `click-counter`, apply | `setupCounter(root, limit)` | `{"limit":2,"clicks":3}` → `{"count":"2","disabled":true}` | each click on `#add` raises `#count`; at `limit` set `disabled` |
| `top-scorer`, apply | `summarize(students)` | `[{"name":"Ayu","score":80},{"name":"Budi","score":50}]` → `{"passed":["Ayu"],"top":"Ayu"}` | passed is score ≥60; top via highest score; empty array → `{"passed":[],"top":null}` |
| `merge-by-id`, apply | `mergeById(oldList, newList)` | `{"oldList":[{"id":1,"v":"a"}],"newList":[{"id":1,"v":"b"},{"id":2,"v":"c"}]}` → `[{"id":1,"v":"b"},{"id":2,"v":"c"}]` | newer record wins; old order first, then new ids; inputs not mutated |

The two DOM drivers build a minimal fake `root`: `querySelector('#info' | '#count' | '#add')`, `querySelectorAll('li')`, and elements with `textContent`, `classList.add/contains`, `disabled`, `addEventListener('click', fn)`. The requirements name exactly these.

#### Task 4: Beginner (code `hard`, bloom apply)

| slug suffix (`exam-beginner-`) | export | stdin → output line | behaviour |
|---|---|---|---|
| `user-orders` | `getUserOrders(api, userId)` | `{"userFails":false,"ordersFail":true}` → `{"calls":["getUser:1","getOrders:1"],"outcome":{"user":"Ayu","orders":[],"error":"orders down"}}` | sequential; orders failure gives the fallback; user failure rejects and orders is never called |
| `promisify` | `toPromise(fn)` | `{"mode":"ok","args":[2,3]}` → `resolved: 5` | node-style `(err, value)`; `fail` → `rejected: boom`; value `0` still resolves |
| `create-todo` | `createTodo(req, res)` | `{"title":"Belajar"}` → `201:{"id":1,"title":"Belajar","done":false}` | driver passes a fake `req.body`/`res`; blank or non-string title → `400` `{error, field:'title'}` printed as `400:title`; non-boolean `done` → `400:done` |
| `get-item` | `makeGetItem(items)` | `2` → `200:{"id":2,"name":"Buku"}` | `req.params.id` string; not a positive integer → `400`; unknown → `404` |
| `request-reducer` | `requestReducer(state, action)` | `[{"type":"start"},{"type":"success","data":[1]}]` → `{"data":[1],"error":null,"status":"success"}` | idle/loading/success/error; failure keeps data; no mutation (driver freezes state); unknown action returns the same object |
| `view-model` | `viewModel(items, query)` | `{"items":["Apel","Jeruk"],"query":" ap "}` → `{"items":["Apel"],"message":null}` | trimmed, case-insensitive; missing items → `Memuat...`; no match → `Tidak ada hasil` |

#### Task 5: Intermediate (code `hard`, bloom analyze)

| slug suffix (`exam-intermediate-`) | export | stdin → output line | behaviour |
|---|---|---|---|
| `run-limited` | `runLimited(tasks, limit)` | `{"delays":[30,10,20],"limit":2}` → `{"maxActive":2,"results":[0,1,2]}` | results in task order; first failure rejects (`rejected: task 1`) |
| `dedupe` | `dedupe(fetcher)` → `(key) => Promise` | `{"waves":[["a","a","b"],["a"]]}` → `{"calls":["a","b","a"],"results":[["a#1","a#1","b#1"],["a#2"]]}` | concurrent same key shares one call; settled or failed calls are not cached |
| `user-controller` | `makeUserController(service)` → `(req, res, next)` | `missing` → `404` | `NOT_FOUND` → 404, `INVALID` → 400, others to `next` (`next:db down`), success `200:Ayu` |
| `rate-limit` | `rateLimit({ limit, windowMs, now })` | `{"limit":2,"windowMs":1000,"requests":[["a",0],["a",10],["a",20],["b",30],["a",1000]]}` → `next,next,429,next,next` | per `req.ip`; window starts at first request, resets when `now() - start >= windowMs` |
| `latest-only` | `latestOnly(fetcher)` → `(query) => Promise` | `{"delays":[30,10]}` → `[{"stale":true},{"stale":false,"value":"q1"}]` | only the newest call gets its value; an older rejection resolves `{stale:true}` |
| `ttl-cache` | `createCache({ ttlMs, now })` → `{set, get, staleKeys}` | `{"ttlMs":100,"ops":[["set","/a",1,0],["get","/a",50],["get","/a",100],["staleKeys",120]]}` → `[{"data":1,"stale":false},{"data":1,"stale":true},["/a"]]` | stale at `age >= ttlMs`; unknown key → `null`; `set` again refreshes |

### Task 6: Open exams instead of checkpoints

**Files:**
- Modify: `server/src/services/progression.js`, `server/src/services/sessions.js`, `server/src/learning.js` (delete `retakeEligibility`, `groupIntoSteps` and their tests)
- Test: rewrite `describe('retake rule on POST /sessions')` in `sessions.test.js`; update `HOSEA_RETAKE` and checkpoint expectations in `views.test.js` and `admin.test.js`

**Interfaces:**
- Consumes: Task 1 `examEligibility`; Task 2 `listExam`
- Produces: `retakeFor(userId)` (same shape, `kind` `diagnostic|final`); `examLevelFor(userId): Promise<string|null>` (admin: effective level; otherwise `user.level`); `passedExamLevels(userId): Promise<string[]>`

Admin: always allowed; `final` when they have a finished session and a level, else `diagnostic`; module completion not required.

- [ ] **Step 1: Write the failing tests** (`pass` helper already exists there)

```js
it('hosea is locked until every module of the path is passed', async () => {
  const res = await start(hosea);
  assert.equal(res.status, 403);
  assert.deepEqual(res.body.retake, { allowed: false, kind: 'final', reason: 'Selesaikan 8 modul lagi untuk membuka ujian akhir Beginner.' });
});

it('completing the path opens that exam, with only its questions', async () => {
  for (const m of beginner.slice(1)) await pass(hosea, m);
  const res = await start(hosea);
  assert.equal(res.status, 201);
  assert.equal(res.body.session.kind, 'final');
  assert.equal(res.body.session.exam_level, 'beginner');
  assert.equal(res.body.questions.length, 24);
  assert.ok(res.body.questions.every((q) => q.exam_level === 'beginner' && !('correct_answer' in q)));
});

it('no exam questions in the database: 409 exam_unavailable and no session', async () => {
  await AssessmentSession.deleteMany({ status: 'in_progress' });
  await Question.deleteMany({ exam_level: 'beginner' });
  const res = await start(hosea);
  assert.equal(res.status, 409);
  assert.equal(res.body.reason, 'exam_unavailable');
  assert.equal(await AssessmentSession.countDocuments({ status: 'in_progress' }), 0);
});
```

- [ ] **Step 2:** Run `sessions.test.js` — FAIL.
- [ ] **Step 3:** Implement. `startSession` uses `listExam(level)` and stores `exam_level` when `kind === 'final'`. The error reason `retake_locked` is unchanged. An open session still resumes first.
- [ ] **Step 4:** `npm test` — only the baseline failure.
- [ ] **Step 5:** Commit `feat: final exam replaces the checkpoint`.

### Task 7: Keep exam answers secret

**Files:**
- Modify: `server/src/services/sessions.js`, `server/src/routes/submissions.js`, `server/src/services/views.js`
- Test: `server/src/test/exam.test.js`

**Interfaces — Produces:** for an exam MCQ, `recordSubmission` resolves to `{ _id, question_id, session_id, answer, submitted_at }` only. `GET /submissions`, `recent_submissions` and `acceptance_rate` leave out every `examMcqIds()` row. Code responses are unchanged.

- [ ] **Step 1: Write the failing tests.** Setup: `before` seeds, marks all hosea's beginner modules completed in `progress`, starts the exam.

```js
it('an exam MCQ response says nothing about correctness', async () => {
  for (const answer of [rightKey, wrongKey]) {
    const res = await submit({ question_id: mcq._id, answer });
    assert.equal(res.status, 201);
    assert.deepEqual(Object.keys(res.body).sort(), ['_id', 'answer', 'question_id', 'session_id', 'submitted_at']);
  }
});

it('exam MCQ rows are absent from the history and do not move the acceptance rate', async () => {
  const rate = (await get('/progress')).body.acceptance_rate;
  await submit({ question_id: mcq._id, answer: rightKey });
  const list = (await get('/submissions')).body.submissions;
  assert.ok(list.every((s) => String(s.question_id) !== String(mcq._id)));
  const progress = (await get('/progress')).body;
  assert.ok(progress.recent_submissions.every((s) => String(s.question_id) !== String(mcq._id)));
  assert.equal(progress.acceptance_rate, rate);
});
```

- [ ] **Step 2:** Run — FAIL. **Step 3:** Implement. **Step 4:** Run — PASS. **Step 5:** Commit `feat: exam multiple-choice answers stay secret`.

### Task 8: Finish, promote, report

**Files:**
- Create: `server/src/services/exam.js`
- Modify: `server/src/services/sessions.js` (`finishSession`), `server/src/routes/sessions.js`
- Test: `server/src/test/exam.test.js`

**Interfaces:**
- Consumes: `countedSubmissions`, `passesExam`, `nextLevel`
- Produces: `getExamResult(userId, sessionId)` behind `GET /sessions/:id/result` → `{ exam: { session_id, exam_level, earned, possible, percentage, passed, level, taken_at, topics: [{ topic, accuracy, modules: [{ _id, order, title }] }] } }`. `modules` is filled only when `accuracy < GAP_TOPIC_THRESHOLD`. Errors: 404 `unknown_session`, 403 `forbidden_session`, 409 `session_in_progress`, 404 `not_an_exam`.

`finishSession` for `final`: score with `classify(countedSubmissions(...))` but ignore its level; raise the user with `User.updateOne({ _id, level: session.exam_level }, { level: next })`, so a repeat or an admin's simulated exam changes nothing. `result.level` is the level afterwards. Other kinds keep today's behaviour, including a checkpoint still open at release.

- [ ] **Step 1: Write the failing tests.** `answer(n)` submits correct MCQ answers and inserts code submissions until `n` points are reached (same technique as "canonical answers then finish"). Code is scored from `passed_cases / total_cases` on the inserted row, so `total_cases: 30` gives any point value on a 30-point task. `finishWith(n)` is `answer(n)` followed by `finish()`.

```js
it('below 70% fails, keeps the level and allows an immediate retake', async () => {
  const { body } = await finishWith(251);        // 251 of 360 (build it from MCQ 10s plus one partial code row)
  assert.equal(body.result.passed, false);
  assert.equal(body.result.level, 'beginner');
  assert.equal((await start()).status, 201);
});

it('70% passes and raises the level exactly once, even when finished twice at the same time', async () => {
  await answer(252);
  const [a, b] = await Promise.all([finish(), finish()]);
  assert.deepEqual([a.status, b.status].sort(), [200, 409]);
  assert.equal((await User.findById(userId)).level, 'intermediate');
});

it('time running out with nothing answered is an ordinary fail', async () => {
  await AssessmentSession.updateOne({ _id: sessionId }, { $set: { started_at: new Date(Date.now() - 3601_000) } });
  const res = await finish();
  assert.deepEqual([res.body.result.earned, res.body.result.passed, res.body.result.level], [0, false, 'beginner']);
});

it('passing Intermediate completes the path and closes the exam', async () => { /* level stays 'intermediate'; next start is 403 with reason 'Jalur Intermediate sudah selesai.' */ });

it('the exam result is per topic, links weak modules, and is private', async () => {
  const res = await get(`/sessions/${sessionId}/result`);
  assert.equal(JSON.stringify(res.body).includes('correct_answer'), false);
  assert.ok(res.body.exam.topics.every((t) => (t.accuracy < 0.6) === (t.modules.length > 0)));
  assert.equal((await getAs(nadia, `/sessions/${sessionId}/result`)).status, 403);
});
```

Use `GAP_TOPIC_THRESHOLD` from `config.js` instead of the literal `0.6`.

- [ ] **Step 2:** Run — FAIL. **Step 3:** Implement. **Step 4:** `npm test` — only the baseline failure. **Step 5:** Commit `feat: passing the final exam raises the level`.

### Task 9: Screens' data tells the new story

**Files:**
- Modify: `server/src/services/analysis.js`, `views.js`, `paths.js`, `server/src/analytics.js` (`narrative`), `server/src/learning.js` (`previewLocks`), `client/src/i18n/content.js`
- Test: `server/src/test/views.test.js`, `paths.test.js`, `analytics.test.js`

**Interfaces — Produces:**
- `overview.exam`, `progress.exam`: `examStatus(...)` for the effective level
- `paths/:level` → `exam`: `examStatus(...)` when `access === 'current'`, else null
- `progress.exam_attempts`: `[{ _id, exam_level, percentage, passed, taken_at }]`, oldest first
- `loadLatestAnalysis` and `finishedSessions` skip `kind: 'final'`
- Headlines and reasons, with their English patterns in `content.js`:

| Server sentence | English |
|---|---|
| `Ujian akhir {Level} kamu sudah terbuka.` | Your {Level} final exam is open. |
| `Selesaikan {n} modul lagi sebelum ujian akhir {Level}.` | {n} modules left before your {Level} final exam. |
| `Jalur Intermediate sudah selesai.` | Intermediate path complete. |
| `Selesaikan {n} modul lagi untuk membuka ujian akhir {Level}.` | Complete {n} more modules to unlock the {Level} final exam. |
| `Level berikutnya dicapai lewat ujian akhir {Level}.` | You reach the next level through the {Level} final exam. |
| `Terbuka setelah kamu lulus ujian akhir {Level}` | Opens once you pass the {Level} final exam |

`narrative` uses the fifth sentence in place of "Kamu berada N poin dari X."; `previewLocks` uses the sixth with the level below the path.

- [ ] **Step 1: Write the failing tests**

```js
it('a finished exam changes neither the diagnostic analysis nor the score history', async () => {
  const before = [(await get(hosea, '/result')).body, (await get(hosea, '/progress')).body];
  await finishedSession(hoseaUser, await listExam('beginner'), { kind: 'final', result: { earned: 0, possible: 360, percentage: 0, passed: false, level: 'beginner' } });
  const after = [(await get(hosea, '/result')).body, (await get(hosea, '/progress')).body];
  assert.equal(after[0].session_id, before[0].session_id);
  assert.deepEqual(after[1].sessions, before[1].sessions);
  assert.equal(after[1].exam_attempts.length, 1);
});

it('the headline counts modules left before the exam', async () => {
  const { headline, exam } = (await get(hosea, '/overview')).body;
  assert.equal(headline, 'Selesaikan 8 modul lagi sebelum ujian akhir Beginner.');
  assert.deepEqual(exam, { level: 'beginner', state: 'locked', modules_left: 8 });
});
```

- [ ] **Step 2:** Run — FAIL. **Step 3:** Implement. **Step 4:** `npm test`, updating old sentence expectations — only the baseline failure. **Step 5:** Commit `feat: overview, progress and paths report the final exam`.

### Task 10: Taking the exam in the browser

**Files:**
- Modify: `client/src/screens/Assessment.jsx`, `client/src/api.js`, `client/src/App.jsx`, `client/src/i18n/en.js`, `id.js`
- Create: `client/src/screens/ExamResult.jsx`

**Interfaces:** Consumes `overview.retake`, `overview.exam`, `session.kind`, `session.exam_level`, Task 8's result. Produces `api.examResult(id)` and route `/exam/:id` (inside `Shell`).

- [ ] **Step 1:** Split `Assessment` into a gate and the existing runner. When `overview.retake` is `{ allowed: true, kind: 'final' }`, show an intro (level, 60 minutes, 70% to pass, last multiple-choice answer counts and is not marked) with a Start button; only then mount the runner, which calls `POST /sessions`.
- [ ] **Step 2:** In the runner, when `session.kind === 'final'`: header "Final exam · {Level}"; exam wording for the hint; keep each MCQ pick by question id so Previous shows it; hide Run tests on MCQ; show no verdict line when the response has no `verdict`; finishing, timeout and 409 go to `/exam/:id`.
- [ ] **Step 3:** `ExamResult`: score, Pass or Fail, new level, accuracy per topic with links to the listed modules, and a button to retake (fail) or to the next path (pass).
- [ ] **Step 4:** `npm run build` — succeeds.
- [ ] **Step 5:** In a browser on a throwaway database (seed, complete a path): opening `/assessment` creates no session before Start (check `assessment_sessions`); answer, go back, see the pick; finish; the result page shows Pass or Fail; repeat in Indonesian.
- [ ] **Step 6:** Commit `feat: final exam screens`.

### Task 11: Dashboard, path and card text

**Files:** Modify `client/src/screens/Overview.jsx`, `Result.jsx`, `PathOverview.jsx`, `ModuleLanding.jsx`, `client/src/i18n/en.js`, `id.js`

- [ ] **Step 1:** Overview: the level heading, level tile and simulation bar use `actual_level`, not `assessed_level`; the score is labelled as the diagnostic score; remove the "N points to …" caption and threshold note and show `exam` status; retake button, loop step 4 and the one-session hint say "final exam"; list `exam_attempts` under the score history.
- [ ] **Step 2:** Result: replace the `result.toNext` line with "You reach the next level through the {Level} final exam".
- [ ] **Step 3:** Path overview: an exam block after the steps when `exam` is present — modules left, a button to `/assessment` when open, or Passed. It replaces the `path.allDone` callout.
- [ ] **Step 4:** Modules cards: `mod.intro.placed` and `mod.preview.above` say the path opens by passing the final exam of the level below.
- [ ] **Step 5:** `npm run build`; then view Overview, a path and Modules as a New learner before and after passing: no screen mentions "reassessment" or "checkpoint" except old history rows.
- [ ] **Step 6:** Commit `feat: screens point to the final exam`.

### Task 12: Verify on Judge0 and update the documents

**Files:** Modify `docs/DECISIONS.md`, `README.md`, the spec's status line

- [ ] **Step 1:** With Docker up: `npm run judge:check` — every code question, diagnostic and exam, is `referensi Accepted` and `template bukan Accepted`.
- [ ] **Step 2:** DECISIONS: rewrite A4 for the final exam; record the headline departure from the mockup, the validity threats and the BAB 3/BAB 4 effects listed in the spec; add `questions.exam_level` and the session fields to section C.
- [ ] **Step 3:** README: `npm run seed:exam` adds the exam questions to an existing database without wiping it.
- [ ] **Step 4:** Set the spec status to implemented; `npm test` and `npm run build`.
- [ ] **Step 5:** Commit `docs: final exam`.
- [ ] **Step 6 (team, not code):** one person takes the Beginner exam against the clock to confirm 60 minutes is enough.
