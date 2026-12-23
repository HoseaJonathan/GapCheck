# Daily Puzzle Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ganti Daily Puzzle statis dengan fitur asli: satu soal PG per hari (WIB) dari kuis modul yang sudah diselesaikan, satu kali jawab, streak, dan bonus di luar klasifikasi level.

**Architecture:** Logika murni (tanggal WIB, streak, strip minggu, pemilihan acak berbobot) di `server/src/puzzle.js`. Service `server/src/services/puzzle.js` menyimpan soal hari ini sebagai baris `puzzle_attempts` saat pertama dibuka, menilai jawaban, dan menyinkronkan `users.statistics`. Route `/puzzle` dan `/overview` memakai service itu; klien merender dengan `t()` dan `tc()` dari `revision-1.0`.

**Tech Stack:** Node 22 + Express 5 + Mongoose, `node --test` + supertest + mongodb-memory-server; React 19 + Vite.

**Spec:** `docs/superpowers/specs/2026-12-23-daily-puzzle-design.md`

## Global Constraints

- Branch `feat/daily-puzzle` (dari `origin/revision-1.0`). Jangan push ke `staging`/`revision-1.0`.
- Hari puzzle = tanggal kalender `Asia/Jakarta` (UTC+7, tanpa DST), format `YYYY-MM-DD`, reset 00.00 WIB.
- Bonus: `10` per jawaban benar, `0` bila salah. Bonus TIDAK pernah menyentuh `classify()`, `earnedPoints`, level, atau skor asesmen.
- Pool soal: hanya item kuis dari modul dengan `progress.state === 'completed'` milik pengguna. Tidak pernah dari bank diagnostik (`questions`).
- Bobot topik terlemah (`weakestAnswered(analysis.topics)`) = `2`, lainnya `1`. Item yang tampil dalam `14` hari terakhir dikeluarkan kecuali pool jadi kosong.
- `correct_answer` dan `explanation` tidak pernah dikirim sebelum baris hari ini dijawab.
- Streak menghitung hari yang dijawab (benar atau salah); hari yang dibuka tapi tidak dijawab = terlewat.
- Server tidak menyusun kalimat baru; status dikirim sebagai kode, teks UI lewat `t()` (kunci di `client/src/i18n/en.js` dan `id.js`).
- Kode error mengikuti `HttpError(status, reason)` dari `server/src/errors.js`.
- Tes kanonik `classify()` 168/290 harus tetap lulus.

## Review Focus

1. Jawaban dikirim tepat setelah 00.00 WIB untuk soal kemarin → 409 `no_puzzle_today`; klien memuat ulang puzzle, bukan menampilkan error mentah. (Task 3 tes service dengan `now` disuntik; Task 5 penanganan 409.)
2. Baris hari ini merujuk item yang tidak ada lagi (modul dihapus / kuis diubah) → baris belum dijawab dipilih ulang, tidak crash 500. (Task 3.)
3. Body POST tanpa `key`, `key` bukan string, atau opsi tak dikenal → 400 `invalid_option`, bukan 500. (Task 3.)
4. DB dev lama berisi `statistics: { streak_days: 7, bonus_points: 340 }` tanpa `puzzle_attempts` → dibaca sekali, statistik dikoreksi jadi 0/0. (Task 3.)
5. Pengguna tanpa modul selesai tetap melihat streak di header (Shell) dan kartu Overview tidak hilang. (Task 4.)

---

### Task 1: Logika murni puzzle

**Files:**
- Create: `server/src/puzzle.js`
- Test: `server/src/puzzle.test.js`

**Interfaces:**
- Produces:
  - `PUZZLE_BONUS = 10`, `REPEAT_WINDOW_DAYS = 14`, `WEAK_TOPIC_WEIGHT = 2`
  - `puzzleDate(now: Date): string` — `'YYYY-MM-DD'` di WIB (pakai `Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' })`).
  - `shiftDate(date: string, days: number): string` — aritmetika tanggal kalender (UTC pada string tanggal).
  - `secondsUntilReset(now: Date): number` — detik sampai 00.00 WIB berikutnya, bilangan bulat > 0.
  - `streakDays(answered: Iterable<string>, today: string): number`
  - `weekStrip(answered: Iterable<string>, today: string): boolean[]` — panjang 7, terlama dulu, elemen terakhir = `today`.
  - `itemKey(item: { module_id, item_index }): string` — `` `${module_id}:${item_index}` ``.
  - `pickItem(pool: Array<{ module_id, item_index, topic }>, opts?: { weakTopic?: string|null, recent?: Set<string>, rng?: () => number }): item|null`

- [ ] **Step 1: Write the failing tests** di `server/src/puzzle.test.js` (`describe('puzzle logic')`):

```js
it('puzzleDate switches at 00:00 WIB', () => {
  assert.equal(puzzleDate(new Date('2026-12-23T16:59:59Z')), '2026-12-23');
  assert.equal(puzzleDate(new Date('2026-12-23T17:00:00Z')), '2026-12-24');
});
it('shiftDate crosses month and year', () => {
  assert.equal(shiftDate('2026-12-31', 1), '2027-01-01');
  assert.equal(shiftDate('2026-03-01', -1), '2026-02-28');
});
it('secondsUntilReset', () => {
  assert.equal(secondsUntilReset(new Date('2026-12-23T16:59:00Z')), 60);
  assert.equal(secondsUntilReset(new Date('2026-12-23T17:00:00Z')), 86400);
});
it('streakDays', () => {
  const today = '2026-12-23';
  assert.equal(streakDays([], today), 0);
  assert.equal(streakDays(['2026-12-21', '2026-12-22', '2026-12-23'], today), 3);
  assert.equal(streakDays(['2026-12-21', '2026-12-22'], today), 2);      // today not answered yet: still alive
  assert.equal(streakDays(['2026-12-20', '2026-12-21'], today), 0);      // yesterday missed
  assert.equal(streakDays(['2026-12-19', '2026-12-21', '2026-12-22', '2026-12-23'], today), 3); // gap
});
it('weekStrip is seven days ending today', () => {
  assert.deepEqual(weekStrip(['2026-12-17', '2026-12-22', '2026-12-10'], '2026-12-23'),
    [true, false, false, false, false, true, false]);
});
it('pickItem returns null for an empty pool', () => assert.equal(pickItem([]), null));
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
```

- [ ] **Step 2: Run** `cd server && node --import ./src/test/setup-env.js --test src/puzzle.test.js` — Expected: FAIL (module not found).

- [ ] **Step 3: Implement `server/src/puzzle.js`** sesuai Interfaces. `pickItem`: buang `recent` (kecuali hasilnya kosong), bobot = `WEAK_TOPIC_WEIGHT` untuk `topic === weakTopic` selain itu 1, lalu kumulatif: pilih item pertama yang kumulatifnya > `rng() * total`. `secondsUntilReset`: midnight WIB berikutnya = `Date.UTC(y, m, d + 1) - 7 jam` dari tanggal `puzzleDate(now)`; `Math.ceil` ke detik.

- [ ] **Step 4: Run** perintah Step 2 — Expected: PASS semua.

- [ ] **Step 5: Commit** `git add server/src/puzzle.js server/src/puzzle.test.js && git commit -m "feat(puzzle): logika tanggal WIB, streak, dan pemilihan soal"`

---

### Task 2: Model `PuzzleAttempt` dan seed

**Files:**
- Create: `server/src/models/PuzzleAttempt.js`
- Modify: `server/src/seed/seed.js` (tambahkan ke `MODELS`), `server/src/seed/run.js` (tambahkan hitungan `puzzle_attempts`), `server/src/seed/data/users.js` (hosea `statistics: { streak_days: 0, bonus_points: 0 }`)
- Test: `server/src/test/models.test.js`, `server/src/test/seed.test.js`

**Interfaces:**
- Produces: model `PuzzleAttempt`, koleksi `puzzle_attempts`, field sesuai spec bagian Data: `user_id` (ObjectId ref User, required), `date` (String, required, match `/^\d{4}-\d{2}-\d{2}$/`), `module_id` (ObjectId ref Module, required), `item_index` (Number, required), `topic` (String, required), `served_at` (Date, required), `chosen` (String, default null), `correct` (Boolean, default null), `bonus_points` (Number, default 0), `answered_at` (Date, default null). Indeks unik `{ user_id: 1, date: 1 }`.

- [ ] **Step 1: Write failing tests**
  - `models.test.js`: `it('puzzle_attempts is unique per user and date')` — `await PuzzleAttempt.init()`, buat dua baris dengan `user_id` dan `date` sama → yang kedua `rejects` dengan `code: 11000`.
  - `seed.test.js`: `it('seed starts every user with no puzzle history')` — setelah `seed()`, `PuzzleAttempt.countDocuments()` = 0 dan tiap user `statistics` = `{ streak_days: 0, bonus_points: 0 }`; lalu buat satu `PuzzleAttempt`, panggil `seed()` lagi, hitungan kembali 0.
- [ ] **Step 2: Run** `cd server && npm test` — Expected: dua tes baru FAIL.
- [ ] **Step 3: Implement** model dan perubahan seed sesuai Interfaces/Files.
- [ ] **Step 4: Run** `npm test` — Expected: semua PASS (tes lama `streak_days === 7` membaca `puzzle.static.js`, bukan seed, jadi masih lulus).
- [ ] **Step 5: Commit** `git commit -m "feat(puzzle): model puzzle_attempts; seed mulai dari streak 0"` (add file yang diubah).

---

### Task 3: Service dan API `/puzzle`

**Files:**
- Create: `server/src/services/puzzle.js`
- Modify: `server/src/routes/puzzle.js`, `server/src/test/modules.test.js` (hapus tes `GET /puzzle returns the static puzzle`)
- Delete: `server/src/data/puzzle.static.js` **hanya setelah Task 4** (views.js masih mengimpornya) — lihat Task 4.
- Test: `server/src/test/puzzle.test.js`

**Interfaces:**
- Consumes: semua ekspor Task 1; `PuzzleAttempt` (Task 2); `loadLatestAnalysis` (`services/analysis.js`); `weakestAnswered` (`analytics.js`); `HttpError`.
- Produces (dipakai Task 4 dan klien):
  - `getPuzzle(userId, { now = new Date(), rng = Math.random } = {}) → Promise<{ puzzle, reason, stats }>`
  - `answerPuzzle(userId, key, { now = new Date() } = {}) → Promise<{ puzzle, stats }>`
  - `puzzleCard(userId, { now, rng } = {}) → Promise<{ available, date, topic, bonus_points, streak_days, week_strip, solved }>`
  - Bentuk `puzzle`: `{ date, topic, module: { id, title }, question, options: [{ key, text }], bonus_points: 10, answered }` + bila `answered`: `{ chosen, correct, correct_answer, explanation, earned_points }`. Bila item jawaban lama sudah hilang: `question: null, options: []`.
  - Bentuk `stats`: `{ streak_days, total_bonus_points, week_strip, next_reset_in_seconds, bonus_by_topic: [{ topic, points }] (urut points desc, hanya points > 0), recent: [{ date, topic, correct }] (maks 7, terbaru dulu, hanya yang dijawab) }`.
  - `reason`: `null` atau `'no_completed_module'` (saat `puzzle: null`).
  - Route: `GET /puzzle` → `getPuzzle`; `POST /puzzle/answer` body `{ key }` → `answerPuzzle`, status 200.

Perilaku inti (dari spec, tidak ditentukan oleh signature):
- `ensureToday`: cari baris `(user_id, today)`. Bila ada tapi belum dijawab dan itemnya tidak ada lagi → hapus dan pilih ulang. Bila belum ada → bangun pool dari `Progress` completed + `Module.quiz`, `recent` = kunci item dari baris `date >= shiftDate(today, -14)`, `weakTopic` = `weakestAnswered(analysis?.topics)?.topic ?? null`; pool kosong → `null`. Insert; bila error `11000` → baca baris yang sudah ada.
- Statistik dihitung dari baris yang `answered_at != null`. Setelah dihitung, `User.updateOne` `statistics.streak_days` / `statistics.bonus_points` bila berbeda.
- `answerPuzzle`: validasi `key` dulu terhadap baris hari ini → tidak ada baris = 409 `no_puzzle_today`; sudah dijawab = 409 `already_answered`; `key` bukan string atau bukan salah satu `options[].key` = 400 `invalid_option`. Update dengan filter `{ _id, answered_at: null }` agar dua POST bersamaan tidak sama-sama dinilai (yang kalah → 409 `already_answered`).

- [ ] **Step 1: Write failing tests** di `server/src/test/puzzle.test.js` dengan `setupTestDb(seed)`, `login`, helper `auth` seperti `modules.test.js`. Hosea punya modul beginner order 1 `completed` di seed; Nadia tidak punya.

```js
it('nadia has no puzzle until a module is completed', async () => {
  const res = await get(nadia, '/puzzle');
  assert.equal(res.status, 200);
  assert.equal(res.body.puzzle, null);
  assert.equal(res.body.reason, 'no_completed_module');
  assert.equal(res.body.stats.streak_days, 0);
});
it('hosea gets an item from his completed module only, without the key', async () => {
  const res = await get(hosea, '/puzzle');
  assert.equal(String(res.body.puzzle.module.id), String(beginner[1]._id));
  assert.equal(res.body.puzzle.answered, false);
  assert.equal(res.body.puzzle.date, puzzleDate(new Date()));
  assertNoKeys(res.body);                 // no 'correct_answer' / 'explanation' in JSON
});
it('the same item comes back, even after another module is completed', async () => { /* GET, create Progress completed for beginner[2], GET → same module.id + question */ });
it('two concurrent first GETs create one row', async () => { /* fresh user via Progress for nadia's own test user; Promise.all two GETs → PuzzleAttempt.countDocuments({user_id}) === 1 */ });
it('a wrong answer earns 0 but counts for the streak', async () => {
  // key = an option that is not the stored correct_answer
  assert.equal(res.body.puzzle.correct, false);
  assert.equal(res.body.puzzle.earned_points, 0);
  assert.ok(res.body.puzzle.explanation);
  assert.equal(res.body.stats.streak_days, 1);
});
it('answering twice is 409 already_answered', ...);
it('a right answer earns 10 and updates users.statistics', ...); // separate user/day row
it('invalid keys are 400 invalid_option', async () => {
  for (const body of [{}, { key: 5 }, { key: 'z' }]) { /* status 400, reason 'invalid_option' */ }
});
it('streak counts consecutive answered days and skips opened-only days', ...); // insert rows for shiftDate(today,-1..-3), one with answered_at null → expected streak per spec
it('stale statistics are corrected on read', async () => { /* User.updateOne statistics {7,340} with no rows → GET → User statistics {0,0} */ });
it('an unanswered row pointing at a missing item is re-picked', async () => { /* set item_index 999 → GET → 200 with valid question */ });
it('puzzle routes require a token', ...); // GET /puzzle and POST /puzzle/answer → 401
```

Tes tingkat service (file yang sama, `describe('puzzle service clock')`) memanggil `answerPuzzle(userId, key, { now })` langsung:

```js
it('answering after midnight WIB is 409 no_puzzle_today', async () => {
  await getPuzzle(id, { now: new Date('2030-01-01T16:59:00Z') });          // creates 2030-01-01
  await assert.rejects(answerPuzzle(id, 'a', { now: new Date('2030-01-01T17:00:00Z') }),
    (e) => e.status === 409 && e.reason === 'no_puzzle_today');
});
```

Gunakan user terpisah (buat `Progress` completed sendiri) untuk tes yang mengubah baris hari ini agar urutan tes tidak saling memengaruhi.

- [ ] **Step 2: Run** `cd server && node --import ./src/test/setup-env.js --test src/test/puzzle.test.js` — Expected: FAIL.
- [ ] **Step 3: Implement** `services/puzzle.js` dan route sesuai Interfaces; hapus tes statis di `modules.test.js`.
- [ ] **Step 4: Run** `npm test` — Expected: semua PASS (termasuk `scoring.test.js` kanonik).
- [ ] **Step 5: Commit** `git commit -m "feat(puzzle): soal harian dari kuis modul selesai, jawab sekali, streak"`

---

### Task 4: Kartu puzzle di `/overview`

**Files:**
- Modify: `server/src/services/views.js` (ganti blok `puzzle:` statis dengan `await puzzleCard(userId)`, hapus import statis), `server/src/test/views.test.js`
- Delete: `server/src/data/puzzle.static.js` (dan folder `data/` bila kosong)

**Interfaces:**
- Consumes: `puzzleCard` (Task 3).
- Produces: `GET /overview` `.puzzle` = `{ available, date, topic, bonus_points, streak_days, week_strip, solved }`, selalu ada.

- [ ] **Step 1: Update tests** di `views.test.js`: hosea → `b.puzzle.available === true`, `b.puzzle.streak_days === 0`, `b.puzzle.week_strip.length === 7`, `b.puzzle.solved === false`, `b.puzzle.bonus_points === 10`; nadia → `available === false`, `topic === null`, `streak_days === 0`, `week_strip.length === 7`.
- [ ] **Step 2: Run** `npm test` — Expected: tes overview FAIL.
- [ ] **Step 3: Implement**; jalankan `grep -rn "puzzle.static" server/src` → tidak ada hasil.
- [ ] **Step 4: Run** `npm test` — Expected: semua PASS.
- [ ] **Step 5: Commit** `git commit -m "feat(puzzle): overview memakai data puzzle asli; hapus data statis"`

---

### Task 5: Klien, i18n, dan dokumen

**Files:**
- Modify: `client/src/api.js` (`answerPuzzle: (key) => request('/puzzle/answer', { method: 'POST', body: JSON.stringify({ key }) })`), `client/src/screens/Puzzle.jsx`, `client/src/screens/Overview.jsx` (kartu `Puzzle`), `client/src/i18n/en.js`, `client/src/i18n/id.js`, `client/src/styles/app.css` (hanya bila perlu kelas baru)
- Modify docs: `docs/DECISIONS.md` (A6 diputuskan; C7 hanya `puzzle_attempts`), `README.md` (status layar 9 Puzzle, baris `puzzle.static.js`, daftar route + `POST /puzzle/answer`), `docs/DATA-SOURCES.md` (bagian streak & bonus puzzle: sumber `puzzle_attempts`, aturan streak, bonus 10, di luar `classify()`)

**Interfaces:**
- Consumes: bentuk respons Task 3 dan Task 4.

Perilaku halaman Puzzle (spec bagian Klien):
- Data awal lewat `useApi(() => api.puzzle(), [])` (sudah `tc()`); hasil POST dilewatkan `tc()` dari `useI18n()` lalu menggantikan state lokal.
- Belum dijawab: opsi = tombol pilih (radio-like, `aria-pressed`), tombol **Kirim jawaban** nonaktif sampai ada pilihan dan selama request berjalan.
- Sudah dijawab: tampilkan benar/salah, tandai opsi benar (hijau) dan pilihan salah (amber), penjelasan, `+earned_points`.
- `puzzle === null`: pesan "terbuka setelah satu modul selesai" + tautan ke `/modules`.
- Error 409 (`no_puzzle_today` atau `already_answered`) saat kirim → muat ulang data puzzle (re-fetch), bukan pesan error mentah. Error lain → pesan error umum.
- Aside: strip 7 hari, hitung mundur `next_reset_in_seconds`, total bonus, bonus per topik, riwayat (tanggal, topik, benar/salah). Hapus kolom waktu dan "miss".
- Kalimat bonus tidak memengaruhi level tetap tampil.
- Kartu Overview: bila `available === false`, tampilkan streak + teks ajakan dan tombol ke `/modules` alih-alih topik/tombol puzzle.

Kunci i18n baru (EN / ID), hapus `puzzle.miss` dan `puzzle.solved`:

| Kunci | EN | ID |
|---|---|---|
| `puzzle.submit` | Submit answer | Kirim jawaban |
| `puzzle.correct` | Correct! +{n} bonus points. | Benar! +{n} poin bonus. |
| `puzzle.wrong` | Not quite. The answer is {key}. | Belum tepat. Jawabannya {key}. |
| `puzzle.levelNote` | Bonus points never change your level. | Poin bonus tidak pernah mengubah level kamu. |
| `puzzle.streak` | {n}-day streak | Streak {n} hari |
| `puzzle.fromModule` | From module: {title} | Dari modul: {title} |
| `puzzle.locked` | The daily puzzle opens once you complete your first module. | Puzzle harian terbuka setelah kamu menyelesaikan modul pertama. |
| `puzzle.toModules` | Go to modules | Ke modul |
| `puzzle.result.right` | correct | benar |
| `puzzle.result.wrong` | wrong | salah |
| `puzzle.error` | Could not send your answer. Try again. | Jawaban gagal dikirim. Coba lagi. |
| `ov.puzzle.locked` | Complete a module to unlock | Selesaikan satu modul untuk membuka |

- [ ] **Step 1: Implement** api, layar, kartu, dan kunci i18n.
- [ ] **Step 2: Verify build** `cd client && npm run build` — Expected: selesai tanpa error.
- [ ] **Step 3: Verify manually** di `http://localhost:5173` (server dev jalan dari worktree ini): login hosea → Overview kartu puzzle tersedia → Puzzle: pilih opsi, Kirim, lihat hasil & penjelasan, streak 1, reload → tetap sudah dijawab; ganti EN/ID → soal, opsi, penjelasan ikut berganti; login nadia → kartu & halaman menampilkan ajakan. Catatan: DB dev lama tidak di-reseed; statistik hosea 7/340 akan terkoreksi menjadi data asli saat dibuka.
- [ ] **Step 4: Update docs** sesuai daftar Files.
- [ ] **Step 5: Run** `cd server && npm test` — Expected: semua PASS.
- [ ] **Step 6: Commit** `git commit -m "feat(puzzle): halaman puzzle harian dua bahasa; dokumen A6"`
