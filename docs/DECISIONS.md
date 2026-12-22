# Keputusan yang harus diambil sebelum implementasi penuh

Dokumen ini memuat setiap titik di mana **mockup Figma** dan **BAB 3 proposal**
tidak sejalan. Setiap butir harus berakhir sebagai salah satu dari dua hal:
perubahan kode, atau revisi dokumen. Tidak boleh dibiarkan menggantung — penguji
yang membandingkan aplikasi berjalan dengan dokumen akan menemukannya.

Format tiap butir: **apa yang berubah / apa saja tugasnya / siapa lagi yang
terpengaruh**.

---

## A. Kontradiksi

### A1. Partial credit per test case

- **Apa yang berubah.** Layar hasil menampilkan "PARTIAL CREDIT PER TEST CASE"
  dan memberi 88 dari 120 untuk 4 dari 6 soal medium. Flowchart Diagnostic Test
  di BAB 3 bersifat biner: *poin ditambahkan atau tidak*.
- **Tugasnya.** (1) Putuskan biner atau proporsional. (2) Jika proporsional:
  gambar ulang flowchart Diagnostic Test dengan cabang perhitungan rasio test
  case. (3) Tulis ulang narasi penilaian di BAB 3. (4) Set `PARTIAL_CREDIT` di
  `server/src/scoring.js`.
- **Terpengaruh.** Fungsi `classify()`, tabel `submissions` (butuh
  `passed_cases` dan `total_cases`), flowchart, narasi BAB 3, dan seluruh angka
  contoh di BAB 4.
- **Rekomendasi.** Pertahankan partial credit. Fixture kanonik 168/290 hanya
  konsisten dengan partial credit, dan secara pedagogis lebih tepat: mahasiswa
  yang lolos 4 dari 5 kasus memang tidak setara dengan yang lolos nol.
  Prototipe sudah memakai mode ini.
- **Catatan implementasi.** Partial credit hanya berlaku untuk eksekusi yang
  selesai tetapi keluarannya salah (*Wrong Answer*). *Time Limit Exceeded* dan
  *Runtime Error* bernilai nol, sesuai tabel submission di mockup yang
  menampilkan TLE pada 5.00 s dengan 0 poin.

### A2. Bonus point Daily Puzzle terhadap rumus klasifikasi

**Ini kontradiksi paling sensitif saat sidang.**

- **Apa yang berubah.** Halaman Puzzle menyatakan bonus menaikkan skor
  tertimbang dan tidak pernah menurunkan level. Tetapi hasil kanonik tepat
  168/290 tanpa bonus apa pun. Jadi: bonus berada di luar klasifikasi, atau
  rumus di BAB 3 tidak lengkap.
- **Tugasnya.** (1) Tetapkan bahwa bonus **tidak** masuk ke
  `earnedPoints` / `possiblePoints`. (2) Tambahkan satu paragraf di BAB 3 yang
  menyatakan level hanya ditentukan oleh sesi asesmen terukur. (3) Pindahkan
  bonus ke `users.statistics.bonus_points` sebagai metrik motivasi.
- **Terpengaruh.** Rumus di BAB 3, `classify()`, koleksi `puzzles`, validitas
  konstruk instrumen.
- **Rekomendasi.** Bonus di luar klasifikasi. Jika bonus bisa menaikkan level,
  level tidak lagi mengukur kompetensi melainkan ketekunan harian, dan penguji
  akan langsung menanyakan itu. Prototipe sudah memisahkannya.

### A3. Batas waktu eksekusi: 5 detik atau 10 detik

- BAB 3 menyebut ≤10 detik. Modul 04 menyebut "inside the 5-second ceiling" dan
  tabel submission menampilkan verdict Time limit tepat pada 5.00 s.
- **Tugasnya.** Pilih satu angka, jadikan konstanta bernama, samakan di
  konfigurasi Judge0 (`cpu_time_limit`), di teks modul, dan di BAB 3.
- **Terpengaruh.** `server/src/config.js` (`EXECUTION_CEILING_MS`),
  konfigurasi Judge0, kasus uji black box untuk verdict TLE.
- **Rekomendasi.** 5 detik. Lebih ketat, lebih cepat memberi umpan balik, dan
  cukup longgar untuk soal setingkat Intermediate. Prototipe memakai 5000 ms.
- **Diterapkan di Judge0 (sub-proyek 3).** `judge0/judge0.conf` memakai
  `CPU_TIME_LIMIT=5` dan `WALL_TIME_LIMIT=5`. Wall clock-lah yang benar-benar
  berlaku, karena sandbox berjalan tanpa cgroup (lihat I2). BAB 3 tinggal
  disamakan menjadi 5 detik.

### A4. Ujian akhir per jalur (menggantikan retake dan checkpoint)

**Keputusan sudah diambil dan diterapkan di kode** (spec
`docs/superpowers/specs/2026-12-22-final-exam-design.md`).

- **Masalahnya.** Mockup punya tombol Retake assessment, Checkpoint challenge yang
  menilai ulang, dan riwayat skor lima sesi. Proposal memodelkan satu diagnostik
  sekali saja sebagai boolean `diagnostic_status`. Checkpoint yang sempat
  diterapkan memakai bank soal diagnostik, padahal modul mengajarkan materi yang
  dekat dengan jawaban soal itu.
- **Alur.** Diagnostik (sekali) → modul pada jalur level sekarang → ujian akhir →
  level berikutnya.
- **Aturan yang diterapkan** (`examEligibility` dan `passesExam` di
  `server/src/learning.js`; jenis sesi ditentukan server, `kind` dari klien
  diabaikan):
  1. Diagnostik hanya dikerjakan sekali. Asesmen ulang dan checkpoint tidak ada
     lagi; sesi `checkpoint` lama tetap tersimpan.
  2. Ujian akhir level sekarang terbuka setelah semua modul jalur itu
     `completed`. Jalur review dan pratinjau tidak punya ujian. Sebelum itu
     `POST /sessions` dijawab 403 `retake_locked` dengan `reason`, misalnya
     "Selesaikan 8 modul lagi untuk membuka ujian akhir Beginner."
     `GET /overview` dan `GET /progress` membawa
     `retake: { allowed, kind, reason }` dengan `kind` `diagnostic` atau `final`.
  3. Isi ujian tetap, dua soal pilihan ganda per modul dan dua soal coding per
     langkah. Soalnya tidak sama dengan soal diagnostik, kuis modul, maupun
     contoh kode di materi.

     | Ujian | Pilihan ganda | Coding | Total poin |
     |---|---|---|---|
     | New | 12 × 10 | 6 × 20 | 240 |
     | Beginner | 18 × 10 | 6 × 30 | 360 |
     | Intermediate | 14 × 10 | 6 × 30 | 320 |

  4. **Lulus kalau poin diperoleh / poin tersedia ≥ 0,7**
     (`FINAL_EXAM_PASS_THRESHOLD`), dibandingkan pada poin bulat, bukan
     persentase yang sudah dibulatkan. Berbeda dari klasifikasi, di mana tepat
     70% masih Beginner. Pilihan ganda saja paling tinggi 50%, sehingga kelulusan
     selalu menuntut poin coding.
  5. Lulus menaikkan `users.level` satu tingkat; gagal tidak mengubah apa pun.
     Boleh diulang tanpa batas dan tanpa jeda, dan level tidak pernah turun.
     Lulus ujian Intermediate menandai jalur itu selesai.
  6. Pilihan ganda: **jawaban terakhir** yang dihitung. Respons, daftar
     submission, dan Recent submissions tidak membawa verdict atau poinnya, dan
     kunci tidak pernah dikirim. Coding: umpan balik dan partial credit sama
     seperti diagnostik.
  7. Waktu 60 menit. Kalau habis, sesi diselesaikan dan dinilai apa adanya
     (A7), paling lambat saat Overview, Progress, atau layar ujian dibuka lagi.
     Sebelum ujian ada layar pengantar dengan tombol "Mulai ujian", supaya
     membuka tab Assessment tidak langsung menjalankan timer.
  8. Analisis gap (topik lemah, modul yang ditandai, tingkat Bloom, halaman
     Result) tetap hanya membaca diagnostik atau checkpoint lama, tidak pernah
     ujian akhir. Hasil ujian punya halaman sendiri (`GET /sessions/:id/result`)
     berisi skor, lulus atau tidak, dan akurasi per topik, tanpa daftar soal.
  9. Akun admin boleh membuka ujian level efektifnya tanpa syarat modul;
     kelulusannya tidak mengubah level simulasi.
- **Penyimpangan sadar dari mockup.** Judul Overview tidak lagi menyebut jarak
  poin ke level berikutnya. Setelah diagnostik, judulnya "Selesaikan N modul lagi
  sebelum ujian akhir New.", "Ujian akhir New kamu sudah terbuka.", atau "Jalur
  Intermediate sudah selesai." Skor diberi label skor diagnostik, karena level
  dan skor itu sekarang boleh berbeda. Riwayat skor hanya memuat diagnostik dan
  checkpoint lama; percobaan ujian ditabelkan terpisah karena instrumennya lain
  dan skornya tidak sebanding.
- **Masih tersisa untuk dokumen (BAB 3).** Use case "Mengerjakan ujian akhir"
  menggantikan "Mengulang asesmen"; activity diagram ujian; class diagram; tabel
  `questions` dan `assessment_sessions` (C1, C5); kasus uji black box (batas 70%
  untuk setiap ujian dan kelayakan pada setiap keadaan).
- **Akibat untuk BAB 4.** Perbandingan skor diagnostik dengan checkpoint tidak
  bisa lagi dipakai sebagai bukti peningkatan. Kalau rencana evaluasi membutuhkan
  perbandingan sebelum dan sesudah, perlu tambahan diagnostik ulang yang hanya
  mencatat skor tanpa mengubah level. **Tim perlu memutuskan ini sebelum
  pengambilan data.**
- **Setelah level berubah.** Pengguna memakai path level barunya mulai dari modul
  pertama. Path lama tetap **bisa dibuka kembali** untuk mengulang materi (lihat
  A5b), tetapi penyelesaian modul di sana tidak menghitung: tidak masuk tile
  *modules completed* (dilaporkan terpisah sebagai `modules_completed_other`) dan
  tidak membuka ujian akhir.

### A5. Gating modul

**Keputusan sudah diambil dan diterapkan di kode.**

- "Locked · pass the module 07 quiz to open", kuis modul lulus pada 70%. Tidak
  ada dalam enam fungsi perangkat lunak di BAB 3.
- **Aturan yang diterapkan.**
  - Gating **berurutan** lewat `modules.requires` (modul prasyarat, atau `null`
    untuk modul pertama). Modul terbuka kalau tidak punya prasyarat atau
    prasyaratnya `completed`. Status terkunci **dihitung** (`lockStates`), tidak
    pernah disimpan; `unlock_rule` dan `unlock_hint` tetap muncul di respons API
    tetapi bukan field basis data lagi.
  - Isi modul terkunci (`body`, `quiz`) tidak dikirim ke klien, dan `start` atau
    percobaan kuis pada modul terkunci ditolak 403 `module_locked`.
  - Kuis dinilai di server dan **lulus pada skor ≥ 70%**
    (`QUIZ_PASS_THRESHOLD = 0.7` di `server/src/config.js`; yang dibandingkan
    adalah rasio mentah, bukan skor yang sudah dibulatkan). Seluruh kuis
    **boleh diulang tanpa batas** dan setiap percobaan disimpan di
    `quiz_attempts`. Ini menggantikan rumusan awal "satu percobaan per soal":
    endpoint cek per soal (`/quiz/:index/check`) dihapus karena memungkinkan
    menebak kunci satu per satu.
  - Kunci jawaban dan penjelasan baru dikirim setelah percobaan lulus; percobaan
    gagal hanya mengembalikan skor.
  - Kelulusan pertama menulis `progress.completed_at` sekali dan tidak pernah
    menimpanya.
  - **Kuis berada di halaman sendiri** (`/modules/:id/quiz`), terpisah dari
    materi, dan hanya terbuka setelah halaman materi dibuka — halaman materi
    memanggil `start`, yang menulis baris `progress`. Aturan ini ditegakkan di
    server, bukan hanya di klien: percobaan kuis pada modul tanpa baris
    progress ditolak `409 module_not_started`. Akun admin (dev/demo)
    melewatinya, seperti ia melewati gerbang lain.
  - Perlu dicatat untuk interpretasi BAB 4: aturan ini mencegah pintasan URL
    langsung ke soal, **bukan** menjamin materi benar-benar dibaca. Kelulusan
    modul tetap hanya bukti kuis terjawab, bukan bukti keterpaparan materi.
- **Masih tersisa untuk dokumen.** Fungsi ketujuh "Mengelola penguncian modul"
  (atau perluasan fungsi "Menyajikan learning path"), class diagram, dan
  activity diagram alur kuis modul (lulus, gagal, ulang).

### A5b. Akses lintas path: level yang sudah dilewati

**Keputusan sudah diambil dan diterapkan di kode.** Bagian ini tidak membatalkan
A5; ia membatasi ruang lingkupnya. Rumusan A5 "modul terbuka kalau prasyaratnya
`completed`" berlaku **di dalam path level pengguna**, bukan di seluruh aplikasi.

- **Masalahnya.** Aturan lama mengunci path yang *tidak* sama dengan level
  pengguna, termasuk level di bawahnya. Pengguna Intermediate tidak bisa
  membuka kembali materi Beginner, padahal materi itu justru sudah ia lewati.
  Bagi aplikasi pembelajaran, mengunci materi yang sudah dikuasai tidak punya
  pembenaran pedagogis.
- **Aturan yang diterapkan.** Setiap path punya satu dari tiga status akses,
  dihitung dari urutan level (`pathAccess` di `server/src/learning.js`):

  | Akses | Kapan | Perilaku |
  |---|---|---|
  | `current` | level pengguna | gating berurutan A5 berlaku penuh |
  | `review` | level di bawah pengguna | terbuka seluruhnya, tidak ada modul terkunci |
  | `preview` | level di atas pengguna, atau pengguna belum punya level | ikhtisar jalur bisa dibaca; semua modulnya terkunci (tanpa materi dan kuis, `start` dan percobaan kuis ditolak 403 `module_locked`) |

- **Mengapa `preview`, bukan ditutup total.** Pengguna bisa melihat isi
  jalur berikutnya sebagai tujuan belajar, dan pengguna yang belum diagnostik
  bisa tahu apa yang dinilai, tanpa membuka materi di luar levelnya. Teks
  alasan per langkah (`steps.reason`) disembunyikan pada pratinjau karena
  berbicara tentang hasil diagnostik.

- **Di mana pengecualiannya tinggal.** Di dalam `moduleStatuses`
  (`server/src/services/progression.js`), bukan di tiap pemanggil. Daftar modul,
  detail modul, `start`, dan percobaan kuis semuanya membaca status modul lewat
  fungsi itu, sehingga tidak mungkin satu rute lupa menerapkannya. Penentuannya
  *fail closed*: pengguna, level, atau path yang tidak dikenali kembali ke
  gating normal.
- **Kuis di path review tetap dinilai dan tetap disimpan** di `quiz_attempts`,
  tetapi kelulusannya tidak membuka apa pun, karena di path review tidak ada
  yang terkunci.
- **Masih tersisa untuk dokumen.** Activity diagram A5 harus menampilkan
  percabangan akses ini, dan daftar fungsi perangkat lunak perlu menyebut bahwa
  penguncian dihitung per path, bukan per modul secara global.

### A6. Daily Puzzle sebagai fitur penuh

- Di mockup: streak, 340 poin bonus, bonus per topik, soal diambil dari dua
  topik terlemah, melewatkan satu hari mereset streak tetapi poin tetap.
  Di BAB 3: item nomor 5 pada flowchart, tanpa narasi sama sekali.
- **Tugasnya.** Tulis satu subbab utuh (tujuan, algoritma pemilihan topik,
  aturan streak, kedudukan bonus terhadap klasifikasi) **atau** keluarkan fitur
  ini dari scope.
- **Rekomendasi.** Keputusan tim. Jika waktu terbatas, keluarkan dari scope —
  fitur ini tidak menyumbang apa pun pada pertanyaan penelitian tentang deteksi
  skill gap, dan menambah dua koleksi (`puzzles`, `puzzle_attempts`) yang harus
  ikut diuji. Prototipe tetap menampilkannya agar tim bisa menilai bobotnya.

### A7. Sesi berbatas waktu

- Layar asesmen menjalankan hitung mundur (41:26 tersisa, 38:14 berlalu saat
  selesai). Tidak ada batas waktu dalam proposal.
- **Tugasnya.** Tetapkan durasi, simpan `started_at` dan `elapsed_seconds` pada
  `assessment_sessions`, tambahkan aturan apa yang terjadi saat waktu habis
  (submit otomatis atau sesi hangus), tambahkan kasus uji boundary value pada
  batas waktu.
- **Terpengaruh.** Activity diagram Diagnostic Test, koleksi
  `assessment_sessions`, validitas skor (sesi tak berbatas waktu dan berbatas
  waktu tidak sebanding).
- **Sudah diterapkan di kode.** Saat waktu habis, sesi di-*finish* otomatis oleh
  server dan dinilai dari submission yang sudah masuk; submit setelah batas
  waktu ditolak dengan 409. Aturan ini tinggal ditulis ke activity diagram dan
  narasi BAB 3, beserta kasus uji boundary value pada batas waktu.

---

## B. Dua kesalahan aritmetika pada mockup sendiri

1. **Delta skor.** Tile menampilkan "▲ 11.4 SINCE FIRST TEST", padahal titik
   pertama grafik 34.2 dan hari ini 57.9 — selisihnya 23.7. Angka 11.4 adalah
   kenaikan sejak **Diagnostic 2**. Labelnya yang salah, bukan angkanya.
   API prototipe mengembalikan `delta_since_first` dan `delta_since_previous`
   terpisah agar UI melabeli keduanya dengan benar.
2. **Jumlah modul.** Langkah jalur belajar berisi 6 + 9 + 7 = 22 modul, tetapi
   header dan tile Progress menulis 24. Prototipe menghitung dari langkahnya
   (22) dan mengabaikan angka 24.

---

## C. Usulan revisi tabel basis data (untuk BAB 3)

Baris berikut ditulis dalam gaya tabel BAB 3 yang sudah ada dan siap disalin.

### C1. Tambahan pada tabel `questions`

| Nama Field | Tipe Data | Keterangan |
|---|---|---|
| `type` | String | Jenis soal, bernilai `code` atau `mcq`. Menentukan percabangan pada activity diagram Diagnostic Test. |
| `points` | Number | Bobot poin soal (Easy 10, Medium 20, Hard 30). Menggantikan `weight_score` yang sebelumnya bertipe String padahal digunakan dalam operasi aritmetika. |
| `bloom_level` | String | Tingkat kognitif soal menurut Taksonomi Bloom revisi, ditampilkan sebagai penanda pada layar asesmen dan diagregasi pada panel tingkat kognitif. |
| `tags` | Array of String | Topik yang diukur soal. Bersifat **wajib**, karena panel akurasi per topik dan pemilihan topik puzzle bergantung padanya. |
| `test_cases` | Array of Object | Kumpulan kasus uji `{ stdin, expected_output, is_hidden }`. Menjadi dasar seluruh alur eksekusi Judge0 dan perhitungan partial credit. |
| `options` | Array of Object | Pilihan jawaban `{ key, text }` untuk soal bertipe `mcq`. |
| `correct_answer` | String | Kunci jawaban soal bertipe `mcq`. Tidak pernah dikirim ke klien. |
| `requirements` | Array of String | Daftar ketentuan yang ditampilkan pada panel kiri layar asesmen. |
| `sample` | Object | Contoh `{ request, expected }` yang ditampilkan di bawah daftar ketentuan. |
| `exam_level` | String | `new`, `beginner`, atau `intermediate` untuk soal ujian akhir; `null` untuk soal diagnostik. Tes diagnostik dan `GET /questions` mengecualikan soal yang memilikinya. |

### C2. Tambahan pada tabel `submissions`

| Nama Field | Tipe Data | Keterangan |
|---|---|---|
| `runtime_ms` | Number | Waktu eksekusi yang dilaporkan Judge0, ditampilkan pada tabel submission terakhir. |
| `memory_kb` | Number | Penggunaan memori yang dilaporkan Judge0. |
| `passed_cases` | Number | Jumlah kasus uji yang lolos, dasar perhitungan partial credit. |
| `total_cases` | Number | Jumlah seluruh kasus uji pada soal terkait. |
| `points_earned` | Number | Poin yang diperoleh submission ini setelah perhitungan partial credit. |

Nilai `verdict` diperluas menjadi empat: `Accepted`, `Wrong Answer`,
`Runtime Error`, dan `Time Limit Exceeded`.

### C3. Tabel baru `modules`

| Nama Field | Tipe Data | Keterangan |
|---|---|---|
| `_id` | ObjectId | Kunci utama modul. |
| `path_id` | ObjectId | Referensi ke `learning_paths`. |
| `order` | Number | Urutan modul di dalam jalur belajar. |
| `title` | String | Judul modul. |
| `topic` | String | Topik modul, sejajar dengan `questions.tags`. |
| `bloom_level` | String | Tingkat kognitif materi modul. |
| `body` | Array of Object | Isi materi berupa blok teks, blok kode, dan kotak penjelasan. |
| `quiz` | Array of Object | Soal pemahaman di akhir modul `{ question, options, correct_answer, explanation }`. `correct_answer` dan `explanation` tidak pernah dikirim ke klien kecuali pada respons percobaan yang lulus. |
| `estimated_minutes` | Number | Perkiraan waktu penyelesaian. |
| `references` | Array of Object | Sumber materi `{ title, publisher, url, accessed_at }`. Setiap klaim teknis pada `body` dan `quiz` diverifikasi terhadap dokumentasi resmi ini. Seperti `body`, field ini tidak dikirim untuk modul yang masih terkunci. |
| `requires` | ObjectId | Modul prasyarat dalam path yang sama, atau `null` untuk modul pertama. Menggantikan `unlock_rule`: status terkunci dihitung dari field ini dan progres pengguna, tidak disimpan. |

### C4. Tabel baru `progress`

| Nama Field | Tipe Data | Keterangan |
|---|---|---|
| `_id` | ObjectId | Kunci utama. |
| `user_id` | ObjectId | Referensi ke `users`. |
| `module_id` | ObjectId | Referensi ke `modules`. |
| `percent_complete` | Number | Persentase penyelesaian modul, hanya bernilai 50 (materi dibuka pertama kali) atau 100 (kuis lulus). |
| `state` | String | Status modul: `in_progress` atau `completed`. Status `locked` tidak disimpan; modul tanpa baris progres terkunci atau terbuka menurut `modules.requires`. |
| `completed_at` | Date | Waktu kuis pertama kali lulus. Ditulis sekali dan tidak pernah ditimpa. |
| `last_position` | String | Posisi terakhir pengguna di dalam modul. |
| `updated_at` | Date | Waktu pembaruan terakhir. |

### C5. Tabel baru `assessment_sessions`

| Nama Field | Tipe Data | Keterangan |
|---|---|---|
| `_id` | ObjectId | Kunci utama sesi asesmen. |
| `user_id` | ObjectId | Referensi ke `users`. |
| `kind` | String | Jenis sesi: `diagnostic` atau `final`. Nilai `checkpoint` hanya ada pada data lama. |
| `exam_level` | String | Level ujian akhir yang dikerjakan; hanya pada sesi `final`. |
| `status` | String | Status sesi: `in_progress` atau `finished`. |
| `percentage` | Number | Persentase skor tertimbang pada sesi tersebut (disimpan di dalam `result`). |
| `level` | String | Pada diagnostik: level hasil klasifikasi. Pada `final`: level pengguna setelah percobaan itu (disimpan di dalam `result`). |
| `passed` | Boolean | Lulus atau tidak; hanya pada sesi `final` (disimpan di dalam `result`). |
| `started_at` | Date | Waktu sesi dimulai. |
| `finished_at` | Date | Waktu sesi selesai. |
| `result` | Object | Snapshot hasil saat sesi selesai: `{ earned, possible, percentage, level, passed }`. |
| `elapsed_seconds` | Number | Durasi pengerjaan sesi. |

Dengan adanya tabel ini, field `users.diagnostic_status` menjadi turunan dan
dapat dihapus, atau dipertahankan sebagai penanda cepat bahwa sesi diagnostik
pertama telah dilakukan.

### C6. Tabel baru `quiz_attempts`

| Nama Field | Tipe Data | Keterangan |
|---|---|---|
| `_id` | ObjectId | Kunci utama percobaan kuis. |
| `user_id` | ObjectId | Referensi ke `users`. |
| `module_id` | ObjectId | Referensi ke `modules`. |
| `answers` | Array of String | Kunci opsi yang dipilih, urut sesuai soal. |
| `correct_count` | Number | Jumlah jawaban benar. |
| `total` | Number | Jumlah soal pada saat dinilai. |
| `score` | Number | `correct_count / total`, dibulatkan 2 desimal. |
| `passed` | Boolean | `true` kalau `correct_count / total` ≥ 0,7 (`QUIZ_PASS_THRESHOLD`). |
| `submitted_at` | Date | Waktu percobaan dikirim. |

Setiap percobaan disimpan sebagai baris sendiri dan tidak pernah ditimpa, jadi
jumlah percobaan sampai lulus dapat dihitung untuk BAB 4. Indeks:
`(user_id, module_id, submitted_at)`.

### C7. Tabel baru `puzzles` dan `puzzle_attempts`

Hanya ditambahkan apabila keputusan pada butir A6 adalah mempertahankan fitur
Daily Puzzle dalam scope.

---

## D. Yang masih belum memenuhi defense-readiness check

| Butir pemeriksaan | Status |
|---|---|
| Kode sesuai diagram UML | Belum — A4, A5, A5b, A7 belum punya diagram (aturannya sudah final di kode). |
| Nama koleksi dan field sesuai tabel basis data | Kode sudah mengikuti C1–C6 (model Mongoose di `server/src/models`); tinggal memasukkan bagian C ke dokumen BAB 3. |
| UI sesuai mockup | **Menyimpang secara sadar** sejak redesign (lihat G). Editor kode masih textarea biasa, belum ada syntax highlighting. |
| Tidak ada perilaku mockup tanpa bagian proposal | Belum — Puzzle, gating modul, kuis bernilai, timer, dan ujian akhir sudah berjalan di kode tetapi belum punya narasi di BAB 3. |
| Setiap kebutuhan punya kasus uji black box | Sebagian — validasi `?difficulty=` dan 401 sudah diuji; matriks equivalence partitioning dan boundary value analysis belum ditulis. |

### Aturan penilaian yang harus masuk narasi BAB 3

Jika satu soal dikirim lebih dari sekali dalam satu sesi, yang dihitung adalah
**submission dengan poin tertinggi** untuk soal itu, bukan submission terakhir.
Aturan ini sudah dipakai oleh perhitungan skor di server, tetapi belum tertulis
di narasi penilaian maupun flowchart Diagnostic Test BAB 3. Fixture kanonik
168/290 tidak bergantung padanya, karena sesi kanonik hanya berisi satu
submission per soal; aturan ini baru menentukan skor pada sesi nyata ketika
peserta mengirim ulang jawaban. Tulis bersama keputusan A1.

### Ancaman validitas (untuk interpretasi BAB 4)

- **Kunci pilihan ganda ujian akhir bisa disimpulkan dari skor.** Soalnya
  tetap, boleh diulang tanpa batas dan tanpa jeda, sedangkan hasil menampilkan
  poin persis. Menjawab satu soal saja lalu menekan Selesai sudah cukup untuk
  tahu apakah jawaban itu benar, sehingga seluruh kunci bisa dikumpulkan.
  Sesudah itu bagian pilihan ganda (paling tinggi 50% poin) bukan lagi bukti
  kompetensi; kelulusan tetap menuntut poin coding. Menutup celah ini mengubah
  aturan A4 butir 5 (batas percobaan atau jeda antarpercobaan) dan **belum
  diputuskan tim**. Sebelum diputuskan, laporkan jumlah percobaan sampai lulus.
- **Level bisa berasal dari dua instrumen.** Level pengguna bisa berasal dari
  diagnostik atau dari ujian akhir; pisahkan keduanya dalam analisis
  (`assessment_sessions.kind`).
- **Data sesi `checkpoint` lama** (bila ada) memakai bank soal diagnostik,
  sedangkan beberapa contoh kode modul dekat dengan solusi soal itu. Jangan
  dipakai sebagai bukti peningkatan kemampuan.
- **Kunci kuis modul bisa ditebak lewat skor.** Percobaan gagal tidak
  mengirim kunci, tetapi tetap mengembalikan `correct_count`, dan kuis boleh
  diulang tanpa batas (A5). Peserta bisa mengubah satu jawaban per percobaan
  dan melihat apakah `correct_count` naik. Metrik "jumlah percobaan sampai
  lulus" karena itu tidak murni mengukur pemahaman; percobaan yang banyak dan
  cepat berturut-turut lebih mungkin menandakan penebakan. Sejak A5b, permukaan
  ini melebar: kuis di seluruh path level bawah juga terbuka untuk dicoba,
  walau hasilnya tidak memengaruhi level maupun kelayakan ujian akhir. Tafsirkan metrik ini
  bersama selang waktu antarpercobaan (`submitted_at` di `quiz_attempts`).

## E. Sumber materi modul (untuk BAB 3 dan Daftar Pustaka)

### Narasi usulan: Penyusunan materi modul

Materi setiap modul pembelajaran disusun berdasarkan dokumentasi resmi dari
teknologi yang dibahas, yaitu MDN Web Docs untuk JavaScript dan Web API,
dokumentasi resmi Express.js, Node.js, React, dan Vite, serta RFC 9110 untuk semantik
kode status HTTP. Setiap klaim teknis pada isi materi dan pada pembahasan kuis
diverifikasi terhadap sumber tersebut sebelum dimasukkan ke dalam sistem.
Sumber yang digunakan disimpan pada field `references` di koleksi `modules` dan
ditampilkan di akhir halaman modul, sehingga pengguna dapat menelusuri penjelasan
asli dari setiap konsep. Karena aplikasi dibangun dengan Express 5, materi yang
perilakunya berbeda antarversi menyebutkan versi yang dimaksud secara eksplisit.

### Koreksi hasil verifikasi (25 Oktober 2026)

- Modul beginner 9: `fetch` tidak hanya reject karena kegagalan jaringan, tetapi
  juga ketika request dibatalkan dengan `AbortController` (MDN, *Window: fetch()
  method*). Teks materi dan pembahasan kuis diperbaiki.
- Modul intermediate 2: `req.body` bernilai `undefined` tanpa body parser hanya
  berlaku di Express 5; Express 4 mengisinya dengan `{}` (Express.js, *Upgrade to
  Express v5*). Soal dan pembahasan kini menyebutkan Express 5. Kunci jawaban tidak
  berubah.

### Daftar Pustaka (draf; diakses 25 Oktober 2026, entri bertanda * diakses 27 November 2026)

Sesuaikan dengan gaya sitasi yang dipakai di dokumen proposal.

- Brooker, M. (2015, 4 Maret). *Exponential backoff and jitter*. AWS Architecture Blog. https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/
- Express.js. (t.t.). *Application object* (5.x). https://expressjs.com/en/5x/api/application.html
- Express.js. (t.t.). *Error handling*. https://expressjs.com/en/guide/error-handling.html
- Express.js. (t.t.). *Routing*. https://expressjs.com/en/guide/routing.html
- Express.js. (t.t.). *Upgrade to Express v5*. https://expressjs.com/en/guide/migrating-5.html
- Express.js. (t.t.). *Using middleware*. https://expressjs.com/en/guide/using-middleware.html
- Fielding, R., Nottingham, M., & Reschke, J. (Ed.). (2022). *RFC 9110: HTTP semantics*. IETF. https://httpwg.org/specs/rfc9110.html
- MDN Web Docs. (t.t.). *AbortController*. https://developer.mozilla.org/en-US/docs/Web/API/AbortController *
- MDN Web Docs. (t.t.). *AbortSignal: timeout() static method*. https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal/timeout_static *
- MDN Web Docs. (t.t.). *Array.prototype.filter()*. https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/filter
- MDN Web Docs. (t.t.). *Array.prototype.find()*. https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/find
- MDN Web Docs. (t.t.). *Array.prototype.forEach()*. https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/forEach *
- MDN Web Docs. (t.t.). *Array.prototype.map()*. https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/map
- MDN Web Docs. (t.t.). *Array.prototype.reduce()*. https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/reduce
- MDN Web Docs. (t.t.). *Arrow function expressions*. https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Functions/Arrow_functions
- MDN Web Docs. (t.t.). *async function*. https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/async_function
- MDN Web Docs. (t.t.). *const*. https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/const
- MDN Web Docs. (t.t.). *Cross-Origin Resource Sharing (CORS)*. https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS *
- MDN Web Docs. (t.t.). *Document: querySelector() method*. https://developer.mozilla.org/en-US/docs/Web/API/Document/querySelector
- MDN Web Docs. (t.t.). *Equality comparisons and sameness*. https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Equality_comparisons_and_sameness
- MDN Web Docs. (t.t.). *EventTarget: addEventListener() method*. https://developer.mozilla.org/en-US/docs/Web/API/EventTarget/addEventListener
- MDN Web Docs. (t.t.). *Express tutorial part 4: Routes and controllers*. https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Server-side/Express_Nodejs/routes *
- MDN Web Docs. (t.t.). *Expressions and operators*. https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Expressions_and_operators
- MDN Web Docs. (t.t.). *Functions*. https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Functions
- MDN Web Docs. (t.t.). *HTTP response status codes*. https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status
- MDN Web Docs. (t.t.). *JavaScript data types and data structures*. https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Data_structures
- MDN Web Docs. (t.t.). *Node: textContent property*. https://developer.mozilla.org/en-US/docs/Web/API/Node/textContent
- MDN Web Docs. (t.t.). *Promise.all()*. https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/all
- MDN Web Docs. (t.t.). *Promise.allSettled()*. https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/allSettled
- MDN Web Docs. (t.t.). *Promise.race()*. https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/race *
- MDN Web Docs. (t.t.). *typeof*. https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/typeof
- MDN Web Docs. (t.t.). *Using promises*. https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Using_promises
- MDN Web Docs. (t.t.). *Using the Fetch API*. https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch *
- MDN Web Docs. (t.t.). *Window: fetch() method*. https://developer.mozilla.org/en-US/docs/Web/API/Window/fetch
- Node.js. (t.t.). *Command-line API: --unhandled-rejections*. https://nodejs.org/api/cli.html#--unhandled-rejectionsmode
- React. (t.t.). *Conditional rendering*. https://react.dev/learn/conditional-rendering
- React. (t.t.). *Reusing logic with custom hooks*. https://react.dev/learn/reusing-logic-with-custom-hooks *
- React. (t.t.). *State as a snapshot*. https://react.dev/learn/state-as-a-snapshot
- React. (t.t.). *Synchronizing with effects*. https://react.dev/learn/synchronizing-with-effects
- React. (t.t.). *useEffect*. https://react.dev/reference/react/useEffect
- typescript-eslint. (t.t.). *return-await*. https://typescript-eslint.io/rules/return-await/
- Vite. (t.t.). *Server options*. https://vite.dev/config/server-options *

### Jalur New: susunan Bloom

Jalur New kini berisi enam modul yang naik dari tingkat *Remember*, sesuai
pemetaan New → Remember pada metodologi: (1) Variabel, tipe data, dan operator
dasar — *remember*; (2) Fungsi: parameter, return, dan arrow function —
*remember*; (3) Perbandingan == vs === dan tipe data — *understand*; (4) Memilih
elemen dan menangani event di DOM — *apply*; (5) Method array: map, filter, dan
find — *understand*; (6) reduce dan menampilkan hasil array ke DOM — *apply*.
Setiap langkah jalur (Dasar JavaScript, Manipulasi DOM, Method array) berakhir
pada tingkat *apply*. Jumlah modul jalur New (6) sesuai mockup.

### Jalur Intermediate: susunan Bloom

Jalur Intermediate kini berisi tujuh modul, sesuai mockup, dan mengikuti
pemetaan Intermediate → *Apply* menuju *Analyze*. Setiap langkah dimulai dari
menerapkan pola dan berakhir pada menganalisis kode yang salah: (1) Retry dengan
exponential backoff — *apply*; (2) Batas waktu dan pembatalan (Promise.race,
AbortController) — *apply*; (3) Mendiagnosis bug asinkron: await yang hilang dan
race condition — *analyze*; (4) Menyusun middleware Express — *apply*;
(5) Memisahkan lapisan: router, controller, dan service — *analyze*; (6) Custom
hook untuk data server — *apply*; (7) Menelusuri request dari React sampai Express
(proxy, CORS, cookie) — *analyze*. Langkah "React dan data server" yang
sebelumnya berisi 0 modul kini berisi dua. Tingkat *Evaluate* dan *Create* tetap
terkunci karena berada di luar batas cakupan Intermediate. Jumlah modul seluruh
jalur kini 6 + 9 + 7 = 22, sesuai B2.

Modul 3 memakai `forEach` dengan callback async dan pembaruan baca-ubah-tulis
sebagai bahan diagnosis; tidak ada soal diagnostik yang solusinya sama, sehingga
modul baru ini tidak menambah ancaman validitas pada bagian D.

### Akun admin (alat pengembangan, bukan fitur skripsi)

Akun `admin@gapcheck.test` (field `users.role = "admin"`) membuka semua modul,
menampilkan kunci kuis, selalu boleh membuka ujian akhir, dan dapat berpindah jalur
lewat `PATCH /admin/level`. Akun ini hanya untuk pengujian dan demo, dinonaktifkan
ketika `NODE_ENV=production` (`ADMIN_ENABLED`), dan **tidak** dimasukkan ke BAB 3.
Bila penguji menanyakannya, posisinya sama dengan data seed: perangkat bantu
pengembangan, bukan aktor sistem.

## F. Halaman Modules: landing per level dan ikhtisar jalur

Belum ada di mockup Figma maupun BAB 3; keduanya perlu ditambahkan.

- **Landing `/modules`.** Tiga kartu berurutan: 01 New, 02 Beginner,
  03 Intermediate. Setiap kartu memuat judul jalur, deskripsi singkat, jumlah
  modul, perkiraan waktu, dan tombol *Baca selengkapnya*. Ketiga kartu bisa
  dibuka dan dibedakan per level (gradasi hijau dan indikator 1–3 bar); status
  aksesnya mengikuti A5b. Pengguna tanpa level (belum diagnostik) melihat semua
  kartu sebagai pratinjau dan diarahkan ke asesmen diagnostik.
- **Ikhtisar jalur `/paths/:level`.** Ditampilkan sebelum masuk ke modul 01:
  uraian jalur, capaian belajar, rentang tingkat Bloom, langkah beserta modul
  dan statusnya, tombol mulai/lanjutkan, serta gabungan sumber materi seluruh
  modul jalur itu. Jalur pratinjau tetap bisa dibaca, tanpa tombol mulai dan
  tanpa progres.
- **Endpoint baru** (tambahkan ke diagram sequence): `GET /paths` dan
  `GET /paths/:level`, keduanya memverifikasi JWT lebih dulu.

### C8. Tambahan pada tabel `learning_paths`

| Nama Field | Tipe Data | Keterangan |
|---|---|---|
| `overview` | String | Uraian jalur yang ditampilkan pada halaman ikhtisar sebelum modul pertama. |
| `outcomes` | Array of String | Capaian belajar: kemampuan yang dimiliki pengguna setelah menyelesaikan jalur. |

## G. Penyimpangan sadar dari mockup: bahasa visual antarmuka

**Keputusan sudah diambil dan sebagian diterapkan.**

- **Apa yang berubah.** Mockup Figma memakai label mono huruf kapital berukuran
  11px untuk hampir semua teks penyerta — judul bagian, satuan, status, dan
  tingkat Bloom. Antarmuka sekarang memakai huruf kalimat dengan ukuran minimal
  12px; mono hanya dipertahankan untuk angka dan kode.
- **Alasannya.** (1) Keterbacaan: label 11px kapital dengan letter-spacing lebar
  adalah bentuk teks paling sulit dibaca di seluruh antarmuka, dan sebagian di
  antaranya tidak memenuhi WCAG AA. (2) Kesesuaian jenis produk: aplikasi ini
  adalah platform pembelajaran, bukan dasbor analitik, sehingga teks penyerta
  seharusnya menyatu dengan prosa, bukan bersaing dengannya.
- **Akibatnya untuk dokumen.** Tangkapan layar di BAB 4 harus diambil dari
  aplikasi berjalan, bukan dari mockup, dan BAB 3 perlu menyebut bahwa mockup
  berfungsi sebagai rancangan tata letak, bukan sebagai spesifikasi final gaya
  visual. Butir "UI sesuai mockup" pada bagian D dibaca dengan catatan ini.
- **Cakupan saat ini.** Token (palet sage, skala tipografi, sistem spasi 8px,
  titik henti responsif) berlaku untuk seluruh aplikasi. Penulisan ulang teks
  penyerta baru selesai di layar belajar: Modules, Path Overview, Module, dan
  Overview. Progress, Result, Puzzle, Login, dan Assessment masih memakai label
  kapital lama dan menyusul di tahap berikutnya.

## H. Autentikasi JWT: perubahan terhadap diagram BAB 3

**Sudah diterapkan di branch `feature/jwt-auth`; dokumen perlu menyusul.**

- **Apa yang berubah.** Diagram sekuens login di BAB 3 berakhir pada *sign JWT*
  yang dikembalikan ke klien. Implementasi sekarang mengirim token lewat cookie
  `httpOnly`, bukan body respons, dan menambah tiga langkah yang belum ada di
  diagram: `POST /auth/refresh` (rotasi refresh token), `POST /auth/logout`
  (pencabutan sesi), dan pemeriksaan status sesi di setiap request terproteksi.
- **Alasannya.** Token di `localStorage` dapat dibaca skrip apa pun yang berjalan
  di halaman (XSS). Access token berumur pendek (15 menit) membatasi kerugian bila
  token bocor, refresh token yang berotasi membuat pencurian terdeteksi, dan
  logout benar-benar mengakhiri sesi alih-alih menunggu JWT kedaluwarsa.
- **Akibatnya untuk dokumen.** (1) Diagram sekuens login diperbarui: respons
  login berisi `Set-Cookie`. (2) Diagram aktivitas autentikasi ditambah cabang
  *token kedaluwarsa → refresh → ulangi request* dan *refresh gagal → halaman
  login*. (3) Tabel basis data ditambah `auth_sessions` (C9). (4) Matriks black
  box fase 10 memuat kasus pada `server/src/test/auth.test.js`: registrasi
  berhasil, email/username ganda, batas panjang password 7/8/72/73 byte, login
  berhasil, password salah, kredensial kosong, JWT tidak sah, JWT kedaluwarsa,
  `alg=none`, audience/issuer lain, akses tanpa token, akses sesi milik pengguna
  lain, logout, dan pemakaian ulang refresh token.
- **Yang belum diputuskan.** Respons `409 email_taken` pada registrasi memberi
  tahu bahwa sebuah email sudah terdaftar. Ini diminta spesifikasi (pesan email
  ganda) dan lazim, tetapi berlawanan dengan prinsip login yang tidak membocorkan
  keberadaan akun. Alternatifnya adalah verifikasi email, yang di luar scope.

### C9. Tabel baru `auth_sessions`

| Nama Field | Tipe Data | Keterangan |
|---|---|---|
| `_id` | ObjectId | Kunci utama sesi; disalin ke klaim `sid` pada access token. |
| `user_id` | ObjectId | Referensi ke `users`. |
| `refresh_hash` | String | Hash SHA-256 refresh token yang berlaku (unik). Token aslinya tidak pernah disimpan. |
| `previous_refresh_hash` | String | Hash refresh token sebelum rotasi terakhir, untuk mendeteksi pemakaian ulang. |
| `rotated_at` | Date | Waktu rotasi terakhir. |
| `expires_at` | Date | Batas umur refresh token (7 hari); indeks TTL menghapus baris setelahnya. |
| `revoked_at` | Date | Waktu sesi dicabut; `null` selama sesi aktif. |
| `revoked_reason` | String | `logout` atau `refresh_reuse`. |
| `created_at`, `updated_at` | Date | Stempel waktu otomatis. |

Pada tabel `users`, `username` kini unik (sesuai rancangan semula) dan `email`
disimpan dalam huruf kecil.

## I. Judge0 self-hosted untuk tes diagnostik

**Keputusan sudah diambil dan diterapkan di kode** (sub-proyek 3, spec
`docs/superpowers/specs/2026-11-23-judge0-diagnostic-design.md`). Soal coding di
tes diagnostik dan ujian akhir dinilai oleh Judge0 yang benar-benar menjalankan
kode siswa terhadap setiap test case. `fakeJudge0()` hanya dipakai unit test.
Latihan coding di modul belum ada; penghubungnya dirancang agar bisa dipakai
ulang.

### I1. Image Judge0 sendiri dengan Node.js 22

- **Masalah.** Judge0 CE 1.13.1 (rilis terbaru) hanya menyediakan Node.js 12.14.
  Node 12 tidak mengenal `??`, padahal modul error middleware mengajarkan
  `err.status ?? 500`. Siswa yang menulis persis seperti yang diajarkan akan
  mendapat SyntaxError dan dinilai salah karena versi Node, bukan kemampuannya.
- **Keputusan.** `judge0/Dockerfile` membangun image dari `judge0/judge0:1.13.1`
  dan menambahkan Node.js 22.20.0 (versi yang sama dengan server Gap Check,
  checksum diverifikasi) serta Express 4.21.2. Bahasa baru didaftarkan dengan id
  **1063**, "JavaScript (Node.js 22.20.0)". Express 4 dipasang karena soal
  `async-error-middleware` menyatakan "judge memakai Express 4".

### I2. Sandbox tanpa cgroup (Docker Desktop di Windows)

- **Masalah.** Docker Desktop di Windows (WSL2) memakai cgroup v2, sedangkan
  sandbox `isolate` di Judge0 1.13.1 butuh cgroup v1. Tanpa penyesuaian, setiap
  submission berakhir `Internal Error`.
- **Keputusan.** `ENABLE_PER_PROCESS_AND_THREAD_TIME_LIMIT=true` dan
  `ENABLE_PER_PROCESS_AND_THREAD_MEMORY_LIMIT=true` membuat `isolate` berjalan
  tanpa cgroup. Pengaturan Windows/WSL tidak perlu diubah.
- **Konsekuensi yang harus disebut di BAB 3/4.**
  - Batas memori per proses berupa batas *address space*. V8 memesan ruang
    virtual besar sejak awal, sehingga batasnya dinaikkan ke 4 GB
    (`MEMORY_LIMIT=4000000`). Batas memori nyata dipasang di level container
    (`mem_limit: 2g`). Angka `memory_kb` dari Judge0 hanya informasi, bukan dasar
    verdict.
  - Tanpa cgroup, waktu CPU program yang dihentikan tidak terukur (infinite loop
    melaporkan 0,002 s). Batas yang benar-benar berlaku adalah **wall clock 5
    detik** (`WALL_TIME_LIMIT=5`, keputusan A3). Untuk verdict Time Limit
    Exceeded, `runtime_ms` diisi batas itu (5000 ms), seperti perilaku stub
    sebelumnya.
  - Submission tidak boleh meminta akses jaringan (`ALLOW_ENABLE_NETWORK=false`);
    sandbox juga tidak punya loopback.

### I3. Driver per soal dan perbandingan output

- Soal coding ditulis sebagai "tulis fungsi + `module.exports`", sedangkan
  Judge0 menjalankan program yang membaca stdin dan mencetak stdout. Setiap soal
  mendapat driver (`server/src/judge/drivers/<slug>.js`) yang menulis kode siswa
  ke `solution.js`, memanggil fungsinya dengan input test case, lalu mencetak
  satu baris output kanonik. Nomor baris di pesan error merujuk ke kode siswa.
- Semua cara siswa mencetak (`console.*`, termasuk `console.dir`, dan
  `process.stdout.write`) dialihkan ke stderr, sehingga cetakan debug tidak
  merusak output yang dibandingkan. Driver keluar tepat setelah mencetak
  hasilnya, sehingga timer yang tertinggal di kode siswa tidak mengubah jawaban
  benar menjadi Time Limit Exceeded.
- Untuk `array-utils` dan `group-by-key`, urutan key objek hasil tidak dinilai
  (driver mengurutkan key sebelum mencetak). Ketentuan soal tidak menyebut
  urutan key.
- Di `retry-with-backoff`, `util.promisify(setTimeout)` sebagai `sleep` tetap
  dicatat jedanya.
- `expected_output` **tidak** dikirim ke Judge0. Server membandingkan stdout dan
  `expected_output` setelah spasi/baris kosong di akhir dipangkas
  (`trimEnd`), lalu harus sama persis.
- Untuk soal `questions-difficulty-filter`, `200:all`/`200:filtered` dinilai
  dari himpunan soal yang dikembalikan; urutannya tidak dinilai.
- Template awal yang dikirim tanpa perubahan tidak dikirim ke Judge0 dan
  langsung dinilai Wrong Answer dengan 0 kasus lulus.
- Setiap soal punya solusi referensi (`server/src/judge/reference/`).
  `npm test` membuktikan dengan Node lokal bahwa referensi lulus semua kasus dan
  template tidak; `npm run judge:check` membuktikan hal yang sama terhadap
  Judge0 yang menyala. Tidak ada test case yang harus diubah.

### I4. Perubahan isi soal (instrumen penelitian)

- **`questions-difficulty-filter`.** Soal ini tidak menyebut dari mana handler
  mendapat data soal, dan template-nya tidak menyediakannya, sehingga soal tidak
  bisa dikerjakan. Template kini diawali
  `const questions = require('./questions-data'); // disediakan judge`, dan
  deskripsinya menyebut modul `./questions-data` berisi array
  `{ slug, difficulty, is_published }`. Ketentuan dan test case tidak berubah.
  Catat perubahan ini kalau BAB 3 memuat isi soal.
- **Data uji driver mengikuti bunyi soal.** Ketentuan 2 ("kembalikan hanya soal
  dengan difficulty itu") tidak menyebut `is_published`; hanya ketentuan 1 (tanpa
  parameter) yang menyebutnya. Satu-satunya soal draft di data driver karena itu
  ber-difficulty `hard`, yang tidak dipakai test case mana pun untuk filter.
  Handler yang menyaring draft hanya saat tanpa parameter tetap lulus semua kasus.

### I5. Saat Judge0 tidak tersedia

- `POST /submit` membalas **503 `judge_unavailable`** kalau Judge0 tidak
  terjangkau, menolak batch, gagal internal (status 13/14), atau belum selesai
  dalam 20 detik. Submission **tidak disimpan**, jadi skor tidak berubah, dan
  layar asesmen meminta siswa mengirim ulang. Tombol "Submit and continue" tidak
  pindah soal; tombol "Lewati soal ini" muncul agar siswa bisa lanjut ke soal
  lain (termasuk MCQ yang tidak butuh Judge0) dan kembali nanti.
- Penilaian butuh beberapa detik. Kalau sesi selesai (timer habis atau "Selesai")
  saat kode masih dinilai, server membalas 409 `session_finished` dan tidak
  menyimpan submission itu, karena skor sesi sudah dikunci. Klien menunggu submit
  yang sedang berjalan sebelum menyelesaikan sesi, jadi jawaban yang dikirim
  sebelum batas waktu tetap tersimpan.
- Kalau `JUDGE_MODE` kosong, server memakai Judge0. Penilai palsu hanya aktif
  dengan `JUDGE_MODE=fake` (unit test), dan server mencetak peringatan saat itu.

### I6. Umpan balik di tes diagnostik

- Siswa melihat verdict, lulus/gagal per test case yang terlihat, poin, dan
  waktu, **ditambah pesan error saat kode crash** (`error_message`). Contohnya
  lokasi `solution.js:2`, baris kode, penunjuk `^`, dan `SyntaxError: missing )
  after argument list`.
- Pesan error hanya diambil dari test case **terlihat** yang crash. Kalau hanya
  test case tersembunyi yang crash, pesannya umum ("Kode crash pada kasus uji
  tersembunyi."). Path sandbox, kode driver, frame Node internal, dan cetakan
  debug siswa dibuang; panjangnya paling banyak 10 baris / 600 karakter.
- Output siswa dan output yang diharapkan tidak pernah ditampilkan di
  diagnostik.
- Token Judge0 (`judge0_token`, `judge0_tokens`) tidak pernah dikirim ke klien.
  Judge0 lokal tidak memakai autentikasi, dan sebuah token membuka stdin test
  case-nya di Judge0, termasuk test case tersembunyi. Latihan coding di modul nanti boleh memberi umpan balik lebih
  lengkap.

### I7. Ancaman validitas yang tersisa

- **Waktu sesi tetap berjalan saat Judge0 mati.** Siswa yang mendapat
  `judge_unavailable` kehilangan waktu. Peneliti menjalankan
  `npm run judge:check` sebelum setiap sesi responden.
- **Paralelisme di `promise-all-prices` tidak diuji.** Ketentuan soal meminta
  `Promise.all`, tetapi tidak ada test case yang membedakannya dari `await`
  berurutan. Solusi berurutan tetap Accepted.
- **Waktu eksekusi bukan ukuran kemampuan.** Dengan batas wall clock dan tanpa
  cgroup, `runtime_ms` dipengaruhi beban laptop. Angka itu hanya ditampilkan,
  tidak masuk skor.

### I8. Catatan untuk BAB 3

**Diagram urutan submit** (menggantikan panah "backend → Judge0" yang lama):

1. Klien `POST /submit { session_id, question_id, submitted_code }`.
2. Server memeriksa sesi dan soal, lalu membangun satu program per test case
   (driver + kode siswa).
3. Server `POST /submissions/batch` ke Judge0 dan menerima satu token per test
   case.
4. Server mem-poll `GET /submissions/batch?tokens=…` sampai semua selesai
   (maksimal 20 detik).
5. Server membandingkan output setiap kasus, menentukan verdict dan partial
   credit, menyimpan `submissions`, lalu membalas klien.
6. Kalau langkah 3–4 gagal: 503 `judge_unavailable`, tidak ada yang disimpan.

**Tambahan pada tabel `submissions`** (melengkapi C2):

| Nama Field | Tipe Data | Keterangan |
|---|---|---|
| `error_message` | String | Pesan error yang sudah dibersihkan dari test case terlihat yang crash; ditampilkan saat verdict Runtime Error. |
| `judge0_tokens` | Array of String | Token Judge0, satu per test case (eksekusi batch). `judge0_token` tetap ada untuk data seed. Keduanya hanya dipakai server dan tidak pernah dikirim ke klien. |
| `language_id` | Number | Kini selalu `1063` (JavaScript, Node.js 22.20.0) untuk soal coding; tidak diisi untuk soal MCQ. |
