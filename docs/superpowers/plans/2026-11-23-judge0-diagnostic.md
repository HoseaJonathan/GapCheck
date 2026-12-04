# Judge0 untuk Tes Diagnostik — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Soal coding di tes diagnostik dinilai oleh Judge0 self-hosted (Node 22) yang menjalankan kode siswa terhadap setiap kasus uji, menggantikan `fakeJudge0`.

**Architecture:** Image Judge0 sendiri (`judge0/`) masuk ke `docker-compose.yml`. Di server, `judge(question, code)` memilih mode `judge0` atau `fake`. Mode `judge0` membungkus kode siswa dengan driver per soal, mengirim satu batch ke Judge0, mem-poll hasilnya, lalu menilai output di server. Kalau Judge0 tidak tersedia, `POST /submit` membalas 503 tanpa menyimpan apa pun.

**Tech Stack:** Judge0 CE 1.13.1, Node.js 22.20.0, Express 4.21.2 (di dalam image), Express 5 + Mongoose (server), `node:test`, React 19 (client).

**Spec:** `docs/superpowers/specs/2026-11-23-judge0-diagnostic-design.md`. Baca bagian "Hasil uji coba" sebelum Task 1.

## Global Constraints

- Semua perintah dijalankan dari `D:\Thesis\GapCheck\.worktrees\learning-core`, branch `feat/judge0-diagnostic`.
- Base image `judge0/judge0:1.13.1`; Node **22.20.0** linux-x64; Express **4.21.2** (versi persis, sama di image dan di devDependency).
- `judge0.conf`: `ENABLE_PER_PROCESS_AND_THREAD_TIME_LIMIT=true`, `ENABLE_PER_PROCESS_AND_THREAD_MEMORY_LIMIT=true`, `MEMORY_LIMIT=4000000`, `MAX_MEMORY_LIMIT=8000000`, `CPU_TIME_LIMIT=5`.
- Port Judge0 `127.0.0.1:2358` saja. Port Postgres dan Redis tidak dibuka.
- ID bahasa Node 22 di Judge0: **1063** (`JUDGE0_LANGUAGE_ID=1063`), nama `JavaScript (Node.js 22.20.0)`.
- `JUDGE_MODE` kosong berarti `judge0`. Hanya `src/test/setup-env.js` yang mengisi `fake`.
- Batas total satu submission (kirim + poll): **20 000 ms**.
- `npm test` tidak boleh butuh Judge0. Baseline sebelum mulai: **183/183 lulus**.
- Isi kasus uji tersembunyi dan output yang diharapkan tidak pernah sampai ke klien, baik lewat field maupun lewat `error_message`.
- Teks untuk pengguna dalam Bahasa Indonesia. Komentar kode dalam Bahasa Inggris, mengikuti gaya repo.
- Setiap perubahan isi soal di seed dicatat di `docs/DECISIONS.md` (instrumen penelitian).

## Review Focus

1. **Siswa memakai `console.log` untuk debug** di dalam fungsinya. Outputnya tidak boleh merusak perbandingan, jadi kasus tetap lulus. Diuji di Task 2.
2. **Infinite loop di semua kasus.** Verdict harus `Time Limit Exceeded`, bukan `judge_unavailable` karena melewati batas 20 detik. Diuji di Task 8 (live) dan dijamin lewat `WALL_TIME_LIMIT` dan jumlah worker di Task 1.
3. **Export yang salah bentuk** (misalnya `module.exports = { activeNames }` padahal yang diminta fungsi). Hasilnya Runtime Error dengan pesan `TypeError ... is not a function`, tanpa frame driver. Diuji di Task 5.
4. **Karakter non-ASCII** di kode atau output (misalnya `'Ayu ✓'`) harus sampai utuh, karena base64 dikodekan dan diurai sebagai UTF-8. Diuji di Task 6.
5. **Batch yang belum selesai saat batas waktu habis** (sebagian kasus masih berstatus 1/2) harus menjadi `judge_unavailable`, bukan dinilai dari kasus yang sudah selesai saja. Diuji di Task 6.

---

## File Structure

| File | Tanggung jawab |
|---|---|
| `judge0/Dockerfile` | Image Judge0 + Node 22 + Express 4 + daftar bahasa 1063 |
| `judge0/judge0.conf` | Konfigurasi Judge0 (per proses, batas waktu/memori, password dev) |
| `docker-compose.yml` | Ditambah `judge0-server`, `judge0-workers`, `judge0-db`, `judge0-redis` |
| `server/src/judge/drivers/<slug>.js` | Driver per soal coding (8 file), berupa program Node biasa |
| `server/src/judge/program.js` | `buildProgram`, `hasDriver`: gabungkan kode siswa dan driver |
| `server/src/judge/reference/<slug>.js` | Solusi referensi per soal (8 file), hanya untuk pengujian |
| `server/src/judge/errorMessage.js` | `extractErrorMessage(stderr)` |
| `server/src/judge/grade.js` | `gradeRuns(testCases, runs)`: verdict dan per kasus dari hasil eksekusi |
| `server/src/judge/judge0Client.js` | `runBatch(programs, opts)`: HTTP ke Judge0, poll, batas waktu |
| `server/src/judge/index.js` | `judge(question, code)`, `JudgeUnavailableError`, `judgeStatus()` |
| `server/src/judge/check.js` | Skrip `npm run judge:check` (live) |
| `server/src/test/judgeLocal.js` | Helper tes: jalankan program hasil `buildProgram` dengan Node lokal |
| `server/src/test/judge.*.test.js` | Tes untuk modul-modul di atas |
| `server/src/services/sessions.js`, `models/Submission.js`, `config.js`, `app.js`, `index.js` | Integrasi |
| `client/src/screens/Assessment.jsx` | Status menjalankan, pesan 503, `error_message`, label Node 22 |
| `README.md`, `docs/DECISIONS.md`, `server/.env.example` | Dokumentasi |

---

### Task 1: Image Judge0 dengan Node 22 dan Express 4

**Files:**
- Create: `judge0/Dockerfile`, `judge0/judge0.conf`
- Modify: `docker-compose.yml`

**Interfaces:**
- Produces: Judge0 di `http://localhost:2358`, bahasa id `1063` dengan `run_cmd` setara
  `NODE_PATH=/usr/local/judge-libs/node_modules /usr/local/node-22.20.0/bin/node script.js`.
  `require('express')` di dalam sandbox memberikan Express 4.21.2.
- Produces (untuk Task 4): keputusan cara driver Express mengirim request, yaitu
  `loopback` atau `inject`, dicatat di pesan commit dan di komentar di atas `judge0/Dockerfile`.

- [ ] **Step 1: Matikan container uji coba.** Container itu memakai port 2358.

Run: `docker compose -p judge0-spike down -v`
Expected: container `judge0-spike-*` hilang dari `docker ps -a`.

- [ ] **Step 2: Tulis `judge0/judge0.conf`.** Mulai dari `judge0.conf` resmi rilis v1.13.1 (`https://github.com/judge0/judge0/releases/download/v1.13.1/judge0-v1.13.1.zip`), lalu terapkan nilai dari Global Constraints, ditambah:
  - `WALL_TIME_LIMIT=8`;
  - jumlah worker (`COUNT`) minimal 8, supaya 5 kasus infinite loop berjalan paralel dan selesai jauh di bawah 20 detik;
  - `REDIS_PASSWORD` dan `POSTGRES_PASSWORD` berisi nilai dev tetap.

  Setiap baris yang diubah diberi komentar `# Gap Check:` beserta alasannya. Rujuk ke spec, bagian "Hasil uji coba".

- [ ] **Step 3: Tulis `judge0/Dockerfile`.**
  - `FROM judge0/judge0:1.13.1`, `USER root`.
  - Unduh `node-v22.20.0-linux-x64.tar.xz` dan `SHASUMS256.txt` dari `https://nodejs.org/dist/v22.20.0/`. Verifikasi dengan `sha256sum -c` hanya untuk baris file itu, lalu ekstrak ke `/usr/local/node-22.20.0`.
  - `npm install --prefix /usr/local/judge-libs express@4.21.2 --omit=dev`, memakai npm dari Node 22.
  - Tambahkan entri bahasa ke `/api/db/languages/active.rb`: `id: 1063`, `name: "JavaScript (Node.js 22.20.0)"`, `is_archived: false`, `source_file: "script.js"`, dan `run_cmd` seperti di Interfaces. Pastikan file Ruby tetap valid, karena seed Judge0 berjalan setiap kali server start.
  - Kembali ke user asli image (cek dengan `docker inspect judge0/judge0:1.13.1 --format '{{.Config.User}}'`).

- [ ] **Step 4: Tambahkan service ke `docker-compose.yml`.** Pertahankan `name: gapcheck` dan service `mongo`.
  - `judge0-server`: `build: ./judge0`, `image: gapcheck-judge0:1.13.1-node22`, `ports: ["127.0.0.1:2358:2358"]`, `privileged: true`, mount `./judge0/judge0.conf:/judge0.conf:ro`, `mem_limit: 2g`, `restart: unless-stopped`.
  - `judge0-workers`: image yang sama, `command: ["./scripts/workers"]`, `privileged: true`, mount conf yang sama, `mem_limit: 2g`.
  - `judge0-db` (`postgres:16.2`, volume `gapcheck-judge0-db`, `env_file: ./judge0/judge0.conf`) dan `judge0-redis` (`redis:7.2.4`, perintah `--requirepass` seperti compose resmi).
  - Logging `json-file` dengan `max-size: 100M` seperti compose resmi.
  - Server Judge0 mencari host `db` dan `redis`. Atur `POSTGRES_HOST` dan `REDIS_HOST` di conf ke nama service baru.

- [ ] **Step 5: Build dan nyalakan.**

Run: `docker compose up -d --build`, lalu tunggu sampai `curl -s http://localhost:2358/about` membalas JSON.
Expected: `"version":"1.13.1"`, dan `docker ps` menunjukkan `gapcheck-mongo-1` serta keempat container Judge0 `Up`.

- [ ] **Step 6: Uji asap.** Pakai curl atau skrip sekali pakai di scratchpad (tidak di-commit). Kirim ke `POST /submissions?base64_encoded=false&wait=true`:
  - `language_id: 1063`, kode `console.log(({}).x ?? 'ok', [1,2,3].at(-1), require('express/package.json').version)`.
    Expected: `Accepted`, stdout `ok 3 4.21.2`.
  - `language_id: 1063`, kode `while(true){}`.
    Expected: `Time Limit Exceeded`.
  - Kirim yang sama tanpa `wait` (token lalu poll).
    Expected: hasil sama, jadi worker juga punya Node 22.
  - Uji loopback: kode yang menjalankan `require('http').createServer((q,s)=>s.end('pong')).listen(0,'127.0.0.1', function(){ require('http').get('http://127.0.0.1:'+this.address().port, r=>{r.on('data',d=>console.log(String(d))); r.on('end',()=>process.exit(0))}) })`.
    Kalau stdout `pong`, keputusan Task 4 = `loopback`. Kalau error, keputusan = `inject`.

- [ ] **Step 7: Commit**

```bash
git add judge0/ docker-compose.yml
git commit -m "feat(judge0): image Judge0 1.13.1 dengan Node 22 dan Express 4 di docker compose"
```
Tulis hasil uji loopback di badan pesan commit.

---

### Task 2: Program builder, runner lokal, dan driver fungsi murni

**Files:**
- Create: `server/src/judge/program.js`, `server/src/test/judgeLocal.js`
- Create: `server/src/judge/drivers/{filter-active-users,toggle-class,array-utils,group-by-key}.js`
- Create: `server/src/judge/reference/{filter-active-users,toggle-class,array-utils,group-by-key}.js`
- Create: `server/src/test/judge.drivers.test.js`
- Modify: `server/package.json` (devDependency `"express4": "npm:express@4.21.2"`)

**Interfaces:**
- Produces: `buildProgram(slug: string, code: string): string`. Melempar `Error('no_driver:<slug>')` kalau driver tidak ada.
- Produces: `hasDriver(slug: string): boolean`.
- Produces (tes saja): `runLocal(program: string, stdin: string): Promise<{ stdout: string, stderr: string, exitCode: number }>`, dari `server/src/test/judgeLocal.js`.
- Kontrak driver, berlaku juga untuk Task 3 dan 4:
  - `buildProgram` menghasilkan `const __SOLUTION__ = <JSON.stringify(code)>;\n` diikuti isi file driver. Driver dibaca sebagai teks dengan `fs.readFileSync` saat modul dimuat.
  - Driver menulis `__SOLUTION__` ke `./solution.js` (folder kerja, `/box` di Judge0), lalu `require('./solution')`.
  - Sebelum `require`, driver menyimpan `const out = process.stdout.write.bind(process.stdout)` dan mengalihkan `console.log`, `console.info`, dan `console.debug` ke `console.error`. Output akhir dicetak dengan `out(<kanonik> + '\n')`.
  - Input dibaca dari `fs.readFileSync(0, 'utf8')`. Output kanonik berupa `JSON.stringify(hasil)`, kecuali format soal menentukan lain.
  - Error dari kode siswa tidak ditangkap.

- [ ] **Step 1: Tulis tes yang gagal** di `server/src/test/judge.drivers.test.js`.

```js
import { questions as bank } from '../seed/data/questions.js';
import { buildProgram, hasDriver } from '../judge/program.js';
import { runLocal } from './judgeLocal.js';
const codeQuestions = bank.filter((q) => q.type === 'code');
const ref = (slug) => readFileSync(new URL(`../judge/reference/${slug}.js`, import.meta.url), 'utf8');
const SLUGS = ['filter-active-users', 'toggle-class', 'array-utils', 'group-by-key'];

for (const slug of SLUGS) {
  test(`${slug}: reference passes every case`, async () => {
    const q = codeQuestions.find((x) => x.slug === slug);
    for (const c of q.test_cases) {
      const r = await runLocal(buildProgram(slug, ref(slug)), c.stdin);
      assert.equal(r.exitCode, 0, r.stderr);
      assert.equal(r.stdout.trimEnd(), c.expected_output, c.name);
    }
  });
  test(`${slug}: base_code fails at least one case`, async () => { /* same loop; assert some case mismatches or exits non-zero */ });
}
test('debug console.log in the solution does not break the output', async () => {
  const code = ref('filter-active-users').replace('{', "{ console.log('debug');");
  const r = await runLocal(buildProgram('filter-active-users', code), '[{"name":"Ayu","active":true}]');
  assert.equal(r.stdout.trimEnd(), '["Ayu"]');
  assert.match(r.stderr, /debug/);
});
test('buildProgram throws for a slug without driver', () => {
  assert.throws(() => buildProgram('nope', ''), /no_driver:nope/);
});
```
Tes "every published code question has a driver" (`codeQuestions.every((q) => hasDriver(q.slug))`) baru ditambahkan di Task 4, saat kedelapan driver sudah ada.

- [ ] **Step 2: Jalankan, pastikan gagal**

Run: `cd server && node --import ./src/test/setup-env.js --test src/test/judge.drivers.test.js`
Expected: FAIL, karena modul `../judge/program.js` tidak ditemukan.

- [ ] **Step 3: Implementasi.**
  - `program.js` sesuai Interfaces.
  - `judgeLocal.js`: membuat folder temp (`fs.mkdtemp`), menulis `script.js`, lalu menjalankan `process.execPath script.js` dengan `cwd` folder temp, `stdin` = input, dan batas waktu 10 detik. `NODE_PATH` diisi folder temp kedua berisi junction `express` → `server/node_modules/express4` (`fs.symlinkSync(target, path, 'junction')`). Dengan begitu `require('express')` memberi Express 4, sama seperti di image.
  - Empat driver dan empat solusi referensi, sesuai `description` dan `requirements` soal di `server/src/seed/data/questions.js`.
  - `npm install` untuk devDependency `express4`.

- [ ] **Step 4: Jalankan, pastikan lulus.** Perintah sama seperti Step 2. Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add server/src/judge server/src/test/judgeLocal.js server/src/test/judge.drivers.test.js server/package.json server/package-lock.json
git commit -m "feat(judge): driver dan solusi referensi untuk empat soal fungsi murni"
```

---

### Task 3: Driver `promise-all-prices` dan `retry-with-backoff`

**Files:**
- Create: `server/src/judge/drivers/{promise-all-prices,retry-with-backoff}.js`, `server/src/judge/reference/{promise-all-prices,retry-with-backoff}.js`
- Modify: `server/src/test/judge.drivers.test.js` (tambahkan kedua slug ke `SLUGS`)

**Interfaces:**
- Consumes: kontrak driver dan `runLocal` dari Task 2.

- [ ] **Step 1: Tambahkan kedua slug ke `SLUGS`** dan tambahkan tes:

```js
test('retry-with-backoff: delays are recorded without really waiting', async () => {
  const t0 = Date.now();
  const r = await runLocal(buildProgram('retry-with-backoff', ref('retry-with-backoff')), '{"failures":3,"maxAttempts":5,"baseDelayMs":1000}');
  assert.equal(r.stdout.trimEnd(), '{"outcome":"ok","attempts":4,"delays":[1000,2000,4000]}');
  assert.ok(Date.now() - t0 < 3000);
});
```
Tidak ada kasus uji yang menilai paralelisme di `promise-all-prices`, padahal itu tertulis di requirements. Keterbatasan ini dicatat di Task 10 (DECISIONS), dan kasus ujinya tidak diubah.

- [ ] **Step 2: Jalankan, pastikan gagal.** Perintah seperti di Task 2. Expected: FAIL, `no_driver:promise-all-prices`.

- [ ] **Step 3: Implementasi.**
  - `promise-all-prices`: sebelum `require('./solution')`, driver menulis `./prices.js` berisi `priceOf(id)` async (apel 5000, jeruk 8000, mangga 12000). Untuk id yang tidak dikenal, `priceOf` reject. Output: `JSON.stringify(await totalPrice(ids))`.
  - `retry-with-backoff`: sebelum `require`, driver mengganti `global.setTimeout` dengan fungsi yang mencatat `ms` ke `delays` lalu menjalankan callback lewat `setImmediate`. `task` gagal `failures` kali dengan `new Error('fail <n>')`, dengan n = nomor percobaan mulai 1, lalu resolve `'ok'`. `outcome` = nilai resolve, atau `'rejected: ' + err.message`. Output: `JSON.stringify({ outcome, attempts, delays })`. Hanya reject dari `retry` yang ditangkap, karena itu bagian dari output kasus.

- [ ] **Step 4: Jalankan, pastikan lulus.** Expected: PASS.

- [ ] **Step 5: Commit** dengan pesan `feat(judge): driver promise-all-prices dan retry-with-backoff`.

---

### Task 4: Driver Express (`questions-difficulty-filter`, `async-error-middleware`)

**Files:**
- Create: `server/src/judge/drivers/{questions-difficulty-filter,async-error-middleware}.js`, `server/src/judge/reference/{questions-difficulty-filter,async-error-middleware}.js`
- Modify: `server/src/seed/data/questions.js` (soal `questions-difficulty-filter`: `description` dan `base_code`)
- Modify: `server/src/test/judge.drivers.test.js`

**Interfaces:**
- Consumes: kontrak driver dan `runLocal` dari Task 2, serta keputusan `loopback`/`inject` dari Task 1.

- [ ] **Step 1: Ubah soal `questions-difficulty-filter`.** Soal ini belum menyebutkan sumber data.
  - `base_code` diawali `const questions = require('./questions-data'); // disediakan judge`.
  - `description` ditambah satu kalimat: judge menyediakan `./questions-data`, berupa array `{ slug, difficulty, is_published }`.
  - `expected_output` dan kasus uji tidak diubah.

- [ ] **Step 2: Tambahkan tes yang gagal.** Masukkan kedua slug ke `SLUGS`, lalu tambahkan tes berikut:

```js
test('every published code question has a driver', () => {
  assert.deepEqual(codeQuestions.filter((q) => !hasDriver(q.slug)).map((q) => q.slug), []);
});
test('async-error-middleware: a naive asyncHandler fails "rejected handler" under Express 4', async () => {
  const naive = 'function asyncHandler(fn){return fn}\nfunction errorHandler(err,req,res,next){res.status(err.status||500).json({error:err.message||"Internal Server Error"})}\nmodule.exports={asyncHandler,errorHandler};';
  const r = await runLocal(buildProgram('async-error-middleware', naive), '/boom');
  assert.notEqual(r.stdout.trimEnd(), '500:boom');
});
test('questions-difficulty-filter: a handler that never responds yields no "200"/"400" output, not a hang', async () => {
  const silent = "const questions=require('./questions-data');const express=require('express');const router=express.Router();router.get('/questions',(req,res)=>{});module.exports=router;";
  const r = await runLocal(buildProgram('questions-difficulty-filter', silent), '/questions');
  assert.notEqual(r.stdout.trimEnd(), '200:all');
});
```
Tes kedua membuktikan driver benar-benar memakai Express 4. Express 5 menangkap reject secara otomatis, sehingga solusi naif akan lulus di sana.

- [ ] **Step 3: Jalankan, pastikan gagal.** Expected: FAIL.

- [ ] **Step 4: Implementasi.**
  - Kedua driver membuat `express()` app dari Express 4 dan mengirim request ke path dari `stdin`, dengan cara sesuai keputusan Task 1:
    - `loopback`: `listen(0, '127.0.0.1')` lalu `http.get`;
    - `inject`: memanggil `app(req, res)` dengan `http.IncomingMessage` dan `http.ServerResponse` buatan, lalu menangkap `res.statusCode` dan body di `res.end`.
  - Kalau tidak ada respons dalam 2 detik, driver mencetak `no-response` dan exit 0, sehingga hasilnya Wrong Answer, bukan TLE.
  - `questions-difficulty-filter`: driver menulis `./questions-data.js` (beberapa soal dengan ketiga difficulty dan minimal satu `is_published: false`), lalu `app.use(require('./solution'))`. Output:
    - `200:all` kalau status 200 dan body sama dengan semua soal yang dipublikasikan;
    - `200:filtered` kalau body sama dengan soal yang dipublikasikan dengan difficulty itu;
    - untuk status lain, angka status saja (`400`);
    - untuk body 200 yang tidak cocok, `200:other`.
  - `async-error-middleware`: rute `/ok` (handler async yang `res.send('ok')`), `/boom` (`throw new Error('boom')`), `/missing` (error dengan `status = 404` dan pesan `'not found'`), `/reject-string` (`Promise.reject('x')`), dan `/after-send` (kirim `'ok'` lalu lempar error). Setiap rute dibungkus `asyncHandler` siswa, dan `errorHandler` siswa dipasang paling akhir. Output: `<status>:ok` untuk respons sukses, selain itu `<status>:<body.error>`. Untuk `/after-send`, respons kedua dari siswa tidak boleh mengubah output.
  - Dua solusi referensi.

- [ ] **Step 5: Jalankan, pastikan lulus.** Lalu jalankan `cd server && npm test`. Expected: semua lulus, termasuk `seed.test.js` dan `questions.test.js`.

- [ ] **Step 6: Commit**

```bash
git commit -am "feat(judge): driver Express 4 untuk dua soal; soal difficulty-filter mendapat questions-data dari judge"
```
Tambahkan file baru dengan `git add` sebelum commit.

---

### Task 5: Pesan error dan penilaian per kasus

**Files:**
- Create: `server/src/judge/errorMessage.js`, `server/src/judge/grade.js`, `server/src/test/judge.grade.test.js`

**Interfaces:**
- Produces: `extractErrorMessage(stderr: string): string | null`.
- Produces: `gradeRuns(testCases: {name, expected_output, is_hidden}[], runs: Run[]): { verdict, runtime_ms, memory_kb, passed_cases, total_cases, cases: {name, passed, runtime_ms}[], error_message: string | null }`.
  - `Run` = `{ statusId: number, stdout: string, stderr: string, timeSec: number | null, memoryKb: number | null }`, dengan urutan sama seperti `testCases`.
  - Kalau ada run dengan `statusId` 13 atau 14, `gradeRuns` melempar `JudgeUnavailableError` (diimpor dari `./index.js`, dibuat di Task 7). Untuk sementara, buat kelas itu di `server/src/judge/errors.js` dan re-export dari `index.js` di Task 7.

- [ ] **Step 1: Tulis tes yang gagal.**
  - `extractErrorMessage` untuk SyntaxError Node 22. Contoh stderr diambil dari hasil `runLocal` pada kode `function f( {` yang dibungkus `buildProgram('filter-active-users', …)`, bukan diketik manual. Assertion:
    - hasilnya mengandung `solution.js:1` dan `SyntaxError`;
    - tidak mengandung `/box/`, `script.js`, `node:internal`, atau `Node.js v22`;
    - tidak lebih dari 10 baris dan 600 karakter.
  - `extractErrorMessage` untuk export yang salah bentuk: `module.exports = { activeNames }`. Assertion: mengandung `TypeError` dan `is not a function`, dan tidak mengandung `script.js`.
  - `extractErrorMessage('')` menghasilkan `null`.
  - `gradeRuns`:
    - semua status 3 dengan output cocok → `Accepted`, `passed_cases === total_cases`;
    - satu status 5 → `Time Limit Exceeded`;
    - status 11 tanpa TLE → `Runtime Error`;
    - status 3 dengan output beda → `Wrong Answer`;
    - perbandingan memakai `trimEnd()` di kedua sisi;
    - `runtime_ms` = `Math.round(max(timeSec) * 1000)`, dan `memory_kb` = nilai maksimum;
    - `error_message` hanya diisi dari kasus terlihat yang crash;
    - kalau hanya kasus tersembunyi yang crash, `error_message === 'Kode crash pada kasus uji tersembunyi.'`;
    - untuk WA atau TLE, `error_message === null`;
    - status 13 → melempar `JudgeUnavailableError`.

- [ ] **Step 2: Jalankan, pastikan gagal.** Run: `node --import ./src/test/setup-env.js --test src/test/judge.grade.test.js` (dari `server`). Expected: FAIL.

- [ ] **Step 3: Implementasi.**
  - `extractErrorMessage`:
    - ganti `/box/solution.js` dan path absolut lain yang berakhiran `solution.js` dengan `solution.js`;
    - pertahankan header lokasi, potongan kode, caret, dan baris `XxxError: …`;
    - dari frame `at …`, pertahankan hanya yang menyebut `solution.js`;
    - buang baris `Node.js v…`;
    - potong menjadi maksimal 10 baris dan 600 karakter.
  - Urutan prioritas verdict mengikuti spec bagian 3.

- [ ] **Step 4: Jalankan, pastikan lulus.**

- [ ] **Step 5: Commit** dengan pesan `feat(judge): penilaian per kasus dan pesan error yang aman untuk siswa`.

---

### Task 6: Klien HTTP Judge0

**Files:**
- Create: `server/src/judge/judge0Client.js`, `server/src/test/judge.client.test.js`

**Interfaces:**
- Consumes: `JudgeUnavailableError` (`server/src/judge/errors.js`).
- Produces: `runBatch(programs: {source_code: string, stdin: string}[], { url, languageId, headers = {}, deadlineMs = 20000, pollMs = 300 }): Promise<{ runs: Run[], tokens: string[] }>`.
  - `POST {url}/submissions/batch?base64_encoded=true` dengan body `{ submissions: [{ language_id, source_code: b64, stdin: b64 }] }`.
  - Lalu poll `GET {url}/submissions/batch?tokens=<t1,t2>&base64_encoded=true&fields=token,status,stdout,stderr,compile_output,message,time,memory` sampai setiap `status.id > 2`.
  - Isi base64 diurai sebagai UTF-8. `stderr` gabungan dari `stderr`, `compile_output`, dan `message`.
  - `JudgeUnavailableError` dilempar kalau: fetch gagal, ada respons non-2xx, ada `error` di salah satu elemen batch, atau `deadlineMs` habis sebelum semua selesai.

- [ ] **Step 1: Tulis tes yang gagal** dengan server Judge0 tiruan dari `node:http` di port 0, di dalam file tes.
  - 2 program → `runs.length === 2`, urutan sesuai token, dan `tokens` dikembalikan.
  - Respons poll pertama status 2, kedua status 3 → menunggu sampai selesai.
  - `stdout` `'Ayu ✓\n'` (base64 UTF-8) sampai utuh.
  - Header dari `headers` ikut terkirim (`X-Auth-Token`).
  - Server yang selalu menjawab status 2, dengan `deadlineMs: 500` → melempar `JudgeUnavailableError`.
  - Batch dengan satu elemen status 3 dan satu status 2 saat batas waktu habis → melempar error, tidak mengembalikan hasil sebagian.
  - Port yang tidak terbuka (`http://127.0.0.1:1`) → melempar `JudgeUnavailableError`.
  - POST yang dibalas 500 → melempar `JudgeUnavailableError`.

- [ ] **Step 2: Jalankan, pastikan gagal.**

- [ ] **Step 3: Implementasi** dengan `fetch` global dan `AbortSignal.timeout` untuk setiap request. Batas waktu total dihitung sejak POST.

- [ ] **Step 4: Jalankan, pastikan lulus.**

- [ ] **Step 5: Commit** dengan pesan `feat(judge): klien batch Judge0 dengan poll dan batas waktu`.

---

### Task 7: `judge()` dan integrasi ke submission

**Files:**
- Create: `server/src/judge/index.js`, `server/src/test/judge.index.test.js`
- Modify: `server/src/config.js`, `server/src/test/setup-env.js`, `server/src/services/sessions.js`, `server/src/models/Submission.js`, `server/src/app.js`, `server/src/index.js`, `server/src/test/health.test.js`, `server/src/test/sessions.test.js`, `server/.env.example`

**Interfaces:**
- Consumes: `buildProgram` (Task 2), `gradeRuns` (Task 5), `runBatch` (Task 6), `fakeJudge0`.
- Produces:
  - `judge(question, code): Promise<{ verdict, runtime_ms, memory_kb, passed_cases, total_cases, cases, error_message, judge0_tokens }>`;
  - `JudgeUnavailableError` (re-export);
  - `judgeStatus(): Promise<{ mode: 'judge0'|'fake', reachable: boolean|null }>`.
- `config.js`:
  - `JUDGE_MODE = process.env.JUDGE_MODE === 'fake' ? 'fake' : 'judge0'`;
  - `JUDGE0_URL` (bawaan `http://localhost:2358`);
  - `JUDGE0_LANGUAGE_ID = Number(process.env.JUDGE0_LANGUAGE_ID || 1063)`;
  - `JUDGE0_AUTH_HEADERS` = `JSON.parse(process.env.JUDGE0_AUTH_HEADERS || '{}')`. Kalau JSON tidak valid, server gagal start dengan pesan jelas, sama seperti pola `requireSecret`.

- [ ] **Step 1: Tulis tes yang gagal.**
  - `judge.index.test.js`:
    - dalam mode `fake`, hasil `judge()` berbentuk sama seperti `fakeJudge0`, ditambah `error_message: null` dan `judge0_tokens: []`;
    - `judgeStatus()` → `{ mode: 'fake', reachable: null }`.
  - `health.test.js`: ubah assertion menjadi `{ ok: true, storage: 'mongodb', db: 1, judge: { mode: 'fake', reachable: null } }`.
  - `sessions.test.js`:
    - tes `POST /submit` membalas **503** `{ reason: 'judge_unavailable' }` saat `judge` melempar `JudgeUnavailableError`, dan jumlah dokumen `Submission` tidak bertambah. Untuk menyuntik kegagalan, `sessions.js` mengimpor `judge` lewat objek yang bisa diganti di tes. Pakai `export const judgeRef = { judge }` di `server/src/judge/index.js`, lalu ganti `judgeRef.judge` di tes dan kembalikan di `after`;
    - tes "unchanged starter code earns nothing" diperkuat: `verdict === 'Wrong Answer'`, `passed_cases === 0`, `error_message` tidak ada atau `null`, dan `judgeRef.judge` **tidak dipanggil**.

- [ ] **Step 2: Jalankan, pastikan gagal.** Run: `cd server && npm test`. Expected: tes baru FAIL, tes lama tetap lulus.

- [ ] **Step 3: Implementasi.**
  - `setup-env.js`: `process.env.JUDGE_MODE ??= 'fake'`.
  - `judge()` mode `judge0`: `runBatch(question.test_cases.map((c) => ({ source_code: buildProgram(question.slug, code), stdin: c.stdin })), …)`, lalu `gradeRuns`.
  - `recordSubmission`:
    - template yang tidak diubah → hasil langsung `{ verdict: 'Wrong Answer', passed_cases: 0, total_cases, cases: semua passed:false, runtime_ms: 0, memory_kb: 0, error_message: null }` tanpa memanggil `judgeRef.judge`;
    - `JudgeUnavailableError` diubah menjadi `new HttpError(503, 'judge_unavailable')`;
    - simpan `error_message` dan `judge0_tokens`;
    - `language_id` = `JUDGE0_LANGUAGE_ID` untuk soal coding.
  - `Submission.js`: `error_message: String`, `judge0_tokens: { type: [String], default: undefined }`.
  - `app.js`: `/health` meng-await `judgeStatus()`. Di mode `judge0`, `GET {url}/about` diberi `AbortSignal.timeout(1500)`, dan `reachable` = hasilnya.
  - `index.js`: setelah `listen`, panggil `judgeStatus()`. Kalau mode `judge0` dan tidak terjangkau, cetak `console.warn` berbahasa Indonesia yang menyebut `docker compose up -d --build`.
  - `.env.example`: ganti komentar Judge0 lama dengan `JUDGE_MODE=judge0`, `JUDGE0_URL`, `JUDGE0_LANGUAGE_ID=1063`, dan `JUDGE0_AUTH_HEADERS=` (contoh RapidAPI di komentar).

- [ ] **Step 4: Jalankan, pastikan lulus.** Run: `cd server && npm test`. Expected: semua lulus (183 lama + tes baru).

- [ ] **Step 5: Commit** dengan pesan `feat(judge): judge() memilih Judge0 atau fake; 503 judge_unavailable; error_message di submission`.

---

### Task 8: `npm run judge:check` dan verifikasi live

**Files:**
- Create: `server/src/judge/check.js`
- Modify: `server/package.json` (script `"judge:check": "node --env-file-if-exists=.env src/judge/check.js"`)

**Interfaces:**
- Consumes: `buildProgram`, `runBatch`, `gradeRuns`, config `JUDGE0_*`, bank soal di `server/src/seed/data/questions.js`, folder `reference/`.

- [ ] **Step 1: Implementasi `check.js`.** Untuk setiap soal coding, kirim:
  - solusi referensi, dengan harapan `Accepted` di semua kasus;
  - `base_code`, dengan harapan bukan `Accepted`.

  Selain itu kirim dua pemeriksaan khusus:
  - `filter-active-users` dengan `while(true){}` di dalam fungsi, dengan harapan `Time Limit Exceeded` dan selesai dalam 20 000 ms;
  - referensi `filter-active-users` ditambah `console.log('debug')`, dengan harapan `Accepted`.

  Cetak tabel (`slug | cek | hasil | waktu`). Exit 1 kalau ada yang tidak sesuai. Kalau Judge0 tidak terjangkau, exit 2 dengan pesan Indonesia.

- [ ] **Step 2: Jalankan terhadap Judge0 dari Task 1.**

Run: `cd server && npm run judge:check`
Expected: semua baris `OK`, exit 0. Kalau solusi referensi gagal di Judge0 padahal lulus lokal, perbaiki driver, bukan kasus uji, kecuali kasus ujinya terbukti keliru. Kasus uji yang diubah dicatat untuk Task 10.

- [ ] **Step 3: Verifikasi ujung ke ujung.**
  - Jalankan `npm run seed`, lalu `npm run dev` di `server` dan `npm run dev` di `client`.
  - Login sebagai `nadia@gapcheck.test`, mulai diagnostik, dan buka soal `filter-active-users`.
  - Kirim solusi referensi → `Accepted`.
  - Kirim kode dengan `)` yang hilang → `Runtime Error` dengan pesan SyntaxError (setelah Task 9, pesan ini tampil di UI; sebelum itu, cek respons di DevTools).
  - Matikan `judge0-server` (`docker compose stop judge0-server`) → submit membalas 503. Nyalakan lagi.

- [ ] **Step 4: Commit** dengan pesan `feat(judge): npm run judge:check untuk memeriksa semua soal terhadap Judge0`.

---

### Task 9: Klien — status menjalankan, pesan 503, dan pesan error

**Files:**
- Modify: `client/src/screens/Assessment.jsx`, dan `client/src/styles/app.css` kalau perlu satu kelas untuk blok error

**Interfaces:**
- Consumes: respons `POST /submit` dengan `error_message` (Task 7), dan error 503 `{ status: 503, body: { reason: 'judge_unavailable' } }` dari `api.request`.

- [ ] **Step 1: Implementasi.**
  - State `running`. Selama `send()` berjalan, tombol "Run tests" dan "Submit and continue" dinonaktifkan, dan tombol yang ditekan bertuliskan `Menjalankan…`.
  - State `judgeDown`. Saat `send()` menangkap `e.status === 503 && e.body?.reason === 'judge_unavailable'`, set `judgeDown`, kembalikan `false` (sehingga `submitAndContinue` tidak berpindah soal), dan tampilkan di panel kasus uji: **"Penilai kode sedang tidak tersedia. Kode Anda belum dinilai, silakan kirim lagi."** Reset saat submit berikutnya berhasil.
  - Kalau `run.error_message` ada, tampilkan di bawah baris verdict dalam `<pre>` monospace dengan `white-space: pre-wrap`.
  - Label tab `NODE 20 · JUDGE0` diganti menjadi `NODE 22 · JUDGE0`.

- [ ] **Step 2: Verifikasi di browser.** Pakai alur Task 8 Step 3:
  - SyntaxError tampil sebagai blok error;
  - saat `judge0-server` dimatikan, muncul pesan "Penilai kode sedang tidak tersedia…" dan soal tidak berpindah;
  - tombol nonaktif selama penilaian.

  Jalankan juga `cd client && npm run build`. Expected: build sukses.

- [ ] **Step 3: Commit** dengan pesan `feat(client): status menjalankan, pesan penilai tidak tersedia, dan pesan error kode`.

---

### Task 10: Dokumentasi untuk kelompok dan skripsi

**Files:**
- Modify: `README.md`, `docs/DECISIONS.md`

- [ ] **Step 1: README.**
  - Baris 7 (status Judge0) diperbarui.
  - "Mulai cepat" dan "Pertama kali": `docker compose up -d --build` (unduhan beberapa GB dan build beberapa menit, hanya sekali). "Hari berikutnya": `docker compose up -d`.
  - Bagian baru **"Yang berubah untuk anggota kelompok (Judge0)"**:
    - perlu build sekali;
    - variabel baru di `.env` (`JUDGE_MODE`, `JUDGE0_LANGUAGE_ID`);
    - `.env` lama tetap jalan karena defaultnya `judge0`;
    - cara cek dengan `npm run judge:check`.
  - "Kalau ada masalah" ditambah dua baris:
    - `judge_unavailable` / peringatan saat start → container Judge0 mati, jalankan `docker compose up -d`;
    - `Internal Error` di Judge0 → `judge0/judge0.conf` tidak terbaca atau opsi per proses hilang.
  - Tabel "Struktur" (`server/src/judge/`) dan "Status per fase" (fase 0 dan 5) diperbarui.
  - Variabel lingkungan baru masuk ke tabel `server/.env`.

- [ ] **Step 2: `docs/DECISIONS.md`.** Tambahkan bagian baru **"I. Judge0 self-hosted untuk tes diagnostik"** berisi:
  - alasan image Node 22 (`??` diajarkan di modul) dan alasan opsi per proses (cgroup v2 di Docker Desktop), beserta konsekuensinya: `memory_kb` hanya informasi, dan batas memori nyata lewat `mem_limit`;
  - aturan saat penilai tidak tersedia (503, tidak disimpan) dan ancaman validitasnya (waktu sesi tetap berjalan);
  - aturan `error_message` (hanya kasus terlihat, tanpa output yang diharapkan);
  - perbandingan output di server (`trimEnd`, persis);
  - perubahan isi soal `questions-difficulty-filter` (`./questions-data`) dan perubahan kasus uji lain dari Task 8, kalau ada;
  - keterbatasan: paralelisme di `promise-all-prices` tidak diuji kasus mana pun;
  - catatan BAB 3: diagram urutan submit → batch Judge0 → poll → verdict, serta kolom `error_message` dan `judge0_tokens` di tabel `submissions` (ikuti format bagian C).

  Entri A3 ditandai: diterapkan sebagai `CPU_TIME_LIMIT=5` di `judge0/judge0.conf`.

- [ ] **Step 3: Verifikasi akhir.** Jalankan `cd server && npm test` (semua lulus) dan `npm run judge:check` (semua OK).

- [ ] **Step 4: Commit** dengan pesan `docs: Judge0 untuk anggota kelompok (README) dan keputusan untuk BAB 3/4`.
