# Daily Puzzle — fitur penuh

Tanggal: 2026-12-23
Status: disetujui dalam sesi brainstorming, menunggu review spec tertulis
Dibangun di atas: branch `revision-1.0` (i18n EN/ID dari Hosea, belum di-merge ke `staging`)
Branch kerja: `feat/daily-puzzle`

## Konteks

Halaman Puzzle dan kartu puzzle di Overview sudah tampil, tetapi seluruh isinya
statis dari `server/src/data/puzzle.static.js`: satu soal tetap, selalu
"sudah dijawab", streak 7, bonus 340. Tidak ada penyimpanan jawaban maupun
streak. `users.statistics.streak_days` dan `bonus_points` sudah ada di skema
tetapi tidak pernah dihitung (hanya diisi seed).

`docs/DECISIONS.md` butir A6 mencatat Daily Puzzle sebagai keputusan terbuka
(masuk scope atau keluar). **Spec ini menjawab A6: masuk scope.** Butir A2
sudah menetapkan bonus puzzle berada di luar klasifikasi level; spec ini
mengikutinya.

## Tujuan dan alasan

Puzzle harian membuat pengguna tetap terasah dengan materi yang sudah ia
pelajari. Fungsinya **pengulangan (review)**, bukan pengenalan materi baru.
Streak mendorong kebiasaan kembali setiap hari.

### Sasaran

- Setiap hari pengguna mendapat satu soal pilihan ganda yang dipilih acak dari
  kuis modul yang sudah ia selesaikan.
- Soal hari itu tetap sama sepanjang hari, termasuk setelah reload, dan
  berganti pukul 00.00 WIB.
- Satu kali jawab per hari. Setelah menjawab, pengguna melihat benar/salah,
  kunci, dan penjelasan.
- Streak, strip 7 hari, total bonus, bonus per topik, dan riwayat terakhir
  dihitung dari data asli.
- Tampil dalam dua bahasa (EN/ID) seperti halaman lain di `revision-1.0`.

### Bukan sasaran

- Bank soal puzzle baru (soal "cari bug" dsb.). Sumber soal adalah kuis modul.
- Leaderboard, notifikasi, pengingat, "streak freeze", petunjuk (hint).
- Narasi BAB 3 untuk fitur ini (ditulis pengguna sendiri; lihat bagian Dokumen).
- Panel admin untuk mengatur puzzle.

### Anti-sasaran (gagal walaupun "jalan")

- Bonus puzzle ikut memengaruhi level, `classify()`, atau skor asesmen.
- Puzzle memakai soal bank diagnostik (merusak validitas diagnostik).
- Puzzle memakai soal dari modul yang belum diselesaikan pengguna (membocorkan
  jawaban kuis yang menjadi syarat gating modul).
- `correct_answer` atau `explanation` terkirim ke klien sebelum pengguna menjawab.
- Soal hari ini berganti di tengah hari (misalnya karena pengguna baru saja
  menyelesaikan modul lain).

## Pendekatan yang dipertimbangkan

| Pendekatan | Untung | Rugi |
|---|---|---|
| **A. Kuis modul yang sudah diselesaikan** *(dipilih)* | 89 soal PG sudah ada lengkap dengan topik, penjelasan, dan terjemahan EN; benar-benar mengulang materi yang dipelajari | Pengguna tanpa modul selesai belum dapat puzzle; variasi soal terbatas pada modul yang ia selesaikan |
| B. Bank soal puzzle khusus baru | Format bisa lebih menarik (cari bug di kode) | Puluhan soal baru harus ditulis, diverifikasi, dan diterjemahkan |
| C. Bank soal diagnostik | Sudah ada | Hanya 7 soal PG; membocorkan soal diagnostik → ditolak |

Pengguna memilih A. Branch dibuat dari `revision-1.0` (keputusan pengguna) agar
puzzle langsung dua bahasa dan tidak bentrok dengan perubahan i18n di layar
Puzzle/Overview.

## Aturan

### Hari puzzle

- Satu "hari puzzle" = tanggal kalender di zona `Asia/Jakarta` (WIB), format
  `YYYY-MM-DD`. Reset tepat pukul 00.00 WIB.
- Waktu "sekarang" bisa disuntikkan (parameter `now`) agar bisa diuji, mengikuti
  pola service lain.

### Kumpulan soal (pool)

- Pool = semua item kuis dari modul yang punya baris `progress` dengan
  `state: 'completed'` untuk pengguna itu. Satu item diidentifikasi oleh
  `(module_id, item_index)` — item kuis tidak punya `_id` sendiri.
- Pool kosong → tidak ada puzzle hari itu (`puzzle: null`, alasan
  `no_completed_module`). Tidak ada fallback ke modul lain.
- Admin mengikuti aturan yang sama (tidak ada pengecualian).

### Memilih soal hari ini

- Saat pengguna pertama kali membuka puzzle pada hari itu (GET `/puzzle` atau
  GET `/overview`), server memilih satu item dan **menyimpannya** sebagai baris
  `puzzle_attempts` berstatus belum dijawab. Panggilan berikutnya di hari yang
  sama mengembalikan baris itu. Dengan begitu soal tidak berubah walaupun pool
  berubah di tengah hari.
- Pemilihan acak berbobot:
  - Item dari **topik terlemah** pada diagnostik terakhir (`loadLatestAnalysis`)
    berbobot 2, lainnya berbobot 1. Tanpa diagnostik → semua berbobot 1.
  - Item yang sudah tampil dalam **14 hari terakhir** dikeluarkan dari pool,
    kecuali hal itu membuat pool kosong (maka pakai pool penuh).
- Dua request bersamaan di awal hari tidak boleh membuat dua baris: indeks unik
  `(user_id, date)`; kalau insert gagal karena duplikat, baca baris yang ada.

### Menjawab

- POST `/puzzle/answer` dengan `{ key }`. Hanya untuk baris hari ini yang belum
  dijawab.
  - Sudah dijawab → 409 `already_answered`.
  - Belum ada puzzle hari ini (belum dibuka / pool kosong) → 409 `no_puzzle_today`.
  - `key` bukan salah satu opsi item → 400 `invalid_option`.
- Jawaban dicek terhadap `correct_answer` item (dibaca dengan
  `select('+quiz.correct_answer +quiz.explanation')`).
- Bonus: **10 poin per jawaban benar**, 0 kalau salah. (Item kuis modul tidak
  punya tingkat kesulitan, jadi bonus rata — *keputusan builder/Claude*.)
- Respons memuat: benar/salah, `correct_answer`, `explanation`, bonus yang
  didapat, dan statistik terbaru (streak, total bonus, strip minggu).

### Streak

- Hari dihitung untuk streak bila puzzle hari itu **dijawab, benar maupun
  salah** — yang dibangun adalah kebiasaan.
- Streak = jumlah hari berturut-turut yang dijawab, berakhir **hari ini**, atau
  **kemarin** bila hari ini belum dijawab (streak belum putus sampai hari ini
  berakhir).
- Satu hari terlewat → streak 0. Bonus yang sudah terkumpul tidak hilang.
- Hari yang soalnya sudah dibuka tetapi tidak dijawab dihitung **terlewat**;
  baris itu tidak masuk streak, strip minggu, maupun riwayat.
- Sumber kebenaran adalah `puzzle_attempts`. `users.statistics.streak_days` dan
  `bonus_points` diperbarui setiap kali puzzle dijawab **dan** setiap kali
  data puzzle dibaca (bila nilainya berubah), sehingga halaman Pengaturan yang
  membaca `statistics` tidak menampilkan streak basi.

## Data

Koleksi baru `puzzle_attempts` (model `PuzzleAttempt`). Tidak ada koleksi
`puzzles` — soal tidak disimpan ulang, hanya dirujuk.

| Field | Tipe | Keterangan |
|---|---|---|
| `user_id` | ObjectId → User | wajib |
| `date` | String `YYYY-MM-DD` | hari puzzle (WIB), wajib |
| `module_id` | ObjectId → Module | modul sumber item |
| `item_index` | Number | indeks item dalam `module.quiz` |
| `topic` | String | disalin dari modul saat dipilih (untuk bonus per topik & riwayat) |
| `served_at` | Date | saat soal dipilih |
| `chosen` | String \| null | kunci opsi yang dipilih; null = belum dijawab |
| `correct` | Boolean \| null | null = belum dijawab |
| `bonus_points` | Number | 0 sampai dijawab benar |
| `answered_at` | Date \| null | |

Indeks: unik `(user_id, date)`; `(user_id, date)` juga dipakai untuk riwayat.

Seed: semua pengguna mulai dengan `statistics: { streak_days: 0, bonus_points: 0 }`
dan tanpa `puzzle_attempts` (nilai 7/340 milik seed lama dihapus karena tidak
punya dasar data). Seed ulang ikut mengosongkan `puzzle_attempts`.
`puzzle.static.js` dihapus.

Bila baris hari ini merujuk item yang sudah tidak ada (modul dihapus atau
kuisnya diubah di luar seed), baris yang **belum dijawab** dihapus dan soal
dipilih ulang; baris yang sudah dijawab tetap dipakai untuk statistik dan
ditampilkan tanpa teks soal. *(keputusan Claude)*

## API

**GET `/puzzle`** (perlu login) — membuat baris hari ini bila belum ada.

```
{
  puzzle: null | {
    date, topic, module: { id, title },
    question, options: [{ key, text }],
    bonus_points: 10,
    answered: false | true,
    // hanya bila answered:
    chosen, correct, correct_answer, explanation, earned_points
  },
  reason: null | 'no_completed_module',
  stats: {
    streak_days, total_bonus_points,
    week_strip: [bool × 7],        // 7 hari terakhir, terlama dulu, berakhir hari ini
    next_reset_in_seconds,
    bonus_by_topic: [{ topic, points }],   // urut poin menurun
    recent: [{ date, topic, correct }]     // 7 jawaban terakhir, terbaru dulu
  }
}
```

**POST `/puzzle/answer`** `{ key }` → `{ puzzle, stats }` dalam bentuk yang sama
dengan GET (puzzle sudah `answered: true`).

**GET `/overview`** — field `puzzle` yang sekarang berasal dari file statis
diganti data asli dengan bentuk yang dipakai kartu Overview dan Shell:
`{ available, date, topic, bonus_points, streak_days, week_strip, solved }`.
Objek ini **selalu ada** (Shell membaca `puzzle.streak_days` untuk header);
bila pool kosong, `available: false` dan `topic: null`, dan kartu menampilkan
ajakan menyelesaikan modul pertama.

Teks yang dikirim server berbahasa Indonesia apa adanya (soal, opsi, penjelasan,
judul modul); klien menerjemahkannya lewat lapisan `tc` di `revision-1.0`.
Server **tidak** menyusun kalimat baru; status dan alasan dikirim sebagai kode
(`reason`, `correct`) dan dirender klien lewat `t()`.

## Klien

- **Halaman Puzzle** mempertahankan tata letak sekarang (kolom soal + aside),
  dengan data asli:
  - Kolom soal: tanggal, topik, judul modul sumber, +10 bonus; pertanyaan;
    opsi sebagai tombol. Setelah memilih → konfirmasi lewat tombol "Kirim
    jawaban" (bukan langsung terkirim saat klik), lalu tampil benar/salah,
    kunci ditandai, dan penjelasan.
  - Bila `answered` saat halaman dibuka → langsung tampil hasilnya.
  - Bila `puzzle: null` → pesan bahwa puzzle terbuka setelah satu modul
    selesai, dengan tautan ke halaman modul/path.
  - Aside: strip 7 hari, hitung mundur reset, total bonus, bonus per topik,
    riwayat terakhir (tanggal, topik, benar/salah). Kolom "solve time" dan
    "miss" dari mockup statis dihapus (satu kali jawab per hari, tidak ada
    "miss").
  - Kalimat "bonus tidak pernah memengaruhi level" tetap tampil.
- **Kartu puzzle di Overview** dan **streak di Shell** memakai data asli;
  kartu menampilkan ajakan bila `puzzle: null`.
- Respons POST tidak lewat `useApi`, jadi hasilnya dilewatkan `tc()` agar
  penjelasan ikut diterjemahkan.
- Semua teks UI baru lewat `t()` dengan kunci di `en.js` dan `id.js`.
  Kunci lama yang tak terpakai (`puzzle.miss`, `puzzle.solved` dengan waktu)
  diganti.

## Pengujian

Mengikuti pola `node --test` + `mongodb-memory-server` yang ada.

- Unit: tanggal WIB (termasuk 23.59 vs 00.00 WIB = 16.59/17.00 UTC), streak
  (hari ini dijawab, hanya kemarin, ada celah, belum pernah), pemilihan
  berbobot dan pengecualian 14 hari (dengan RNG yang bisa disuntikkan).
- API: pool kosong → `puzzle: null`; soal sama pada GET kedua; soal tidak
  berubah setelah modul baru selesai di hari yang sama; soal hanya dari modul
  `completed`; `correct_answer`/`explanation` tidak ada sebelum menjawab;
  jawab benar → +10 & streak naik; jawab salah → 0 & streak tetap naik;
  jawab dua kali → 409; opsi tidak valid → 400; tanpa login → 401;
  `users.statistics` ikut terbarui; GET bersamaan tidak membuat dua baris.
- Tes lama yang memeriksa puzzle statis (`streak_days === 7`) diperbarui.
- `classify()` tidak berubah: tes kanonik 168/290 tetap lulus.

## Dokumen

- `docs/DECISIONS.md` A6: tandai diputuskan (masuk scope, sumber soal kuis
  modul, aturan streak di atas). C7: hanya `puzzle_attempts`, tanpa `puzzles`.
- `README.md`: status layar 9 Puzzle dan baris tentang `puzzle.static.js`.
- `docs/DATA-SOURCES.md`: tambah bagian streak & bonus puzzle.
- Narasi BAB 3 ditulis pengguna; spec ini bisa menjadi bahannya.

## Diserahkan ke builder

- Letak kode service (mis. `server/src/services/puzzle.js`) dan pembagian
  fungsi murni vs akses DB.
- Implementasi acak berbobot dan RNG yang bisa disuntikkan.
- Detail gaya visual di halaman Puzzle, selama mengikuti CSS/token yang ada.
