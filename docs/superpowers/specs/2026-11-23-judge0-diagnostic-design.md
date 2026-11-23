# Sub-proyek 3 — Judge0 asli untuk penilaian tes diagnostik

Tanggal: 2026-11-23
Status: disetujui dalam sesi brainstorming, menunggu review spec tertulis
Dibangun di atas: branch `staging` (memuat sub-proyek 1 dan 2, Knowledge v1/v2,
auth JWT, landing page)
Branch kerja: `feat/judge0-diagnostic`

## Konteks

Soal coding di tes diagnostik masih dinilai oleh `fakeJudge0()`
(`server/src/judge/fakeJudge0.js`). Aturannya: kode yang lebih dari 120
karakter tanpa spasi dianggap lulus semua kasus uji. Akibatnya skor, level, dan
modul yang ditandai sebagai gap belum mencerminkan kemampuan siswa yang
sebenarnya. Padahal deteksi gap adalah inti skripsi.

Sub-proyek ini mengganti penilai palsu itu dengan Judge0 yang benar-benar
menjalankan kode siswa terhadap kasus uji.

### Keputusan yang sudah diambil

| Topik | Keputusan |
|---|---|
| Cakupan | Judge0 menilai soal coding **di tes diagnostik** (diagnostik pertama maupun checkpoint). Hasilnya menentukan skor, level, dan modul yang ditandai. |
| Latihan coding di modul | **Ditunda.** Modul belum punya latihan coding. Penghubung Judge0 dirancang agar bisa dipakai ulang nanti; latihan boleh memberi umpan balik lebih lengkap. |
| Hosting | **Cara C**: Judge0 self-hosted lewat Docker Compose sebagai jalur utama. Server bicara ke "penilai" lewat konfigurasi, sehingga bisa diarahkan ke Judge0 lain (misalnya RapidAPI) atau ke `fakeJudge0` untuk tes otomatis. |
| Versi Node di Judge0 | **Cara B**: image Judge0 sendiri berbasis `judge0/judge0:1.13.1` yang ditambah **Node.js 22**. Node 12.14 bawaan tidak mengenal `??`, padahal modul mengajarkan `err.status ?? 500`. |
| Judge0 mati atau lambat | Submission **tidak** dinilai salah dan **tidak** disimpan. Siswa melihat pesan bahwa penilai sedang tidak tersedia dan boleh mengirim ulang. |
| Umpan balik di diagnostik | **Pilihan 1**: seperti sekarang (verdict, lulus/gagal per kasus uji yang terlihat, poin, waktu) **ditambah pesan error saat kode crash**. Output yang diharapkan dan output siswa tidak ditampilkan. |
| README | Perubahan cara menjalankan (Judge0) diumumkan ke anggota kelompok di README. |

## Tujuan, bukan tujuan, dan anti-tujuan

**Tujuan**

1. Setiap submission soal coding di diagnostik dinilai dengan menjalankan kode
   siswa di Judge0, per kasus uji, termasuk kasus tersembunyi.
2. Verdict (`Accepted`, `Wrong Answer`, `Runtime Error`, `Time Limit Exceeded`),
   `passed_cases`, `runtime_ms`, dan `memory_kb` berasal dari eksekusi nyata.
   Rumus partial credit yang ada (`scoreSubmission`) tetap dipakai apa adanya.
3. Siswa yang kodenya crash melihat pesan error yang cukup untuk membetulkan
   salah ketik, misalnya `SyntaxError: Unexpected token ')'` dengan nomor baris.
4. Seluruh anggota kelompok bisa menjalankan Judge0 di laptop Windows mereka
   dengan `docker compose up -d --build`, **tanpa** mengubah pengaturan WSL.
5. Kedelapan soal coding yang ada terbukti bisa dinilai: solusi referensi lulus
   semua kasus, dan template awal tidak lulus.

**Bukan tujuan**

- Latihan coding di modul (konten maupun UI). Hanya penghubungnya yang dibuat
  siap dipakai ulang.
- Bahasa selain JavaScript.
- Deploy produksi, skala besar, atau keamanan setingkat server publik. Judge0
  berjalan lokal di laptop peneliti dan anggota kelompok.
- Mengubah rumus skor, klasifikasi level, atau aturan retake.
- Kesetaraan penuh dengan Judge0 RapidAPI. RapidAPI tidak punya Node 22 maupun
  Express, jadi hanya berguna sebagai cadangan pengembangan, bukan untuk
  pengambilan data responden.

**Anti-tujuan** (gagal walaupun secara teknis berjalan)

- Siswa dirugikan oleh infrastruktur, bukan oleh kemampuannya: dinilai salah
  karena Judge0 mati, karena versi Node, atau karena bug di pembungkus soal.
- Isi kasus uji tersembunyi atau output yang diharapkan bocor ke klien, baik
  lewat respons API maupun lewat pesan error.
- Anggota kelompok harus mengutak-atik Windows/WSL agar aplikasi bisa jalan.

## Kendala

- **Docker Desktop di Windows memakai cgroup v2.** Judge0 1.13.1 (rilis terbaru,
  April 2024) memakai `isolate` versi lama yang butuh cgroup v1. Tanpa
  penyesuaian, setiap submission berakhir `Internal Error`
  (`No such file or directory @ rb_sysopen - /box/script.js`).
- Judge0 butuh container `privileged: true` (untuk `isolate`).
- Batas waktu eksekusi CPU **5 detik** (keputusan A3, `EXECUTION_CEILING_MS`).
- Node di host minimal 22.9 (sudah menjadi syarat README).
- Penjelasan di BAB 3 dan BAB 4 serta `docs/DECISIONS.md` ikut diperbarui.

## Hasil uji coba (spike, 2026-11-23)

Dijalankan di laptop peneliti (Windows 11, Docker Desktop 28.5.1, kernel WSL
6.18, cgroup v2), di folder sementara, bukan di repo.

| Uji | Hasil |
|---|---|
| Judge0 1.13.1 apa adanya | `Internal Error` untuk semua bahasa |
| `ENABLE_PER_PROCESS_AND_THREAD_TIME_LIMIT=true` dan `..._MEMORY_LIMIT=true` | Bash dan Python `Accepted`. Node gagal: `Fatal process OOM in CodeRange setup` |
| Ditambah `MEMORY_LIMIT=4000000`, `MAX_MEMORY_LIMIT=8000000` (KB) | Node 12 `Accepted` (0,03 s); `while(true){}` menjadi `Time Limit Exceeded` |
| Node 12 dengan `??`, `.at()`, `Object.groupBy` | `Runtime Error` (SyntaxError) |
| Node 22.20.0 dipasang di `/usr/local/node-22` dalam image | `Accepted` untuk kode yang sama; infinite loop tetap TLE |
| Alur asinkron (submit → token → poll) lewat worker | `Accepted` |

Pelajaran yang harus dibawa ke implementasi:

1. Dua opsi per proses di atas membuat `isolate` berjalan tanpa cgroup. Itulah
   sebabnya Judge0 jalan di Docker Desktop tanpa mengubah WSL.
2. Batas memori per proses berupa batas *address space*, dan V8 memesan ruang
   virtual yang besar. Batasnya harus dinaikkan jauh di atas kebutuhan nyata.
   Akibatnya, batas memori nyata harus dipasang di level container
   (`mem_limit`), dan angka `memory_kb` dari Judge0 hanya dipakai sebagai
   informasi, bukan dasar verdict.
3. Image glibc 2.28 (Debian buster) memenuhi syarat minimum Node 22.
4. Submission dengan `wait=true` dijalankan oleh container **server**, sedangkan
   submission asinkron dijalankan oleh container **workers**. Node 22 dan
   Express harus ada di **kedua** container, jadi keduanya memakai image yang
   sama.
5. Image berjalan sebagai user non-root. Instalasi tambahan di Dockerfile
   dilakukan sebagai root, lalu kembali ke user semula.

## Pendekatan yang dipertimbangkan

**Hosting Judge0**

| | Pendekatan | Kelebihan | Kekurangan |
|---|---|---|---|
| A | Self-hosted lewat Docker Compose saja | Sesuai BAB 3 dan `JUDGE0_URL=http://localhost:2358`; offline; tanpa kuota | Rawan gagal di Docker Desktop Windows; tanpa jalan keluar kalau gagal |
| B | Judge0 RapidAPI | Tanpa instalasi | Kuota gratis kecil, butuh internet, kode responden dikirim ke pihak luar |
| **C** | **A sebagai utama, penghubung bisa diatur** (dipilih) | Sama dengan A, ditambah cadangan RapidAPI dan mode `fake` untuk tes otomatis | Sedikit konfigurasi tambahan |

**Versi Node di Judge0**

| | Pendekatan | Kelebihan | Kekurangan |
|---|---|---|---|
| A | Node 12.14 bawaan | Tanpa kerja tambahan | Sintaks yang diajarkan modul (`??`) menjadi SyntaxError, sehingga siswa dinilai salah karena versi |
| **B** | **Image sendiri dengan Node 22** (dipilih) | Sama dengan versi server Gap Check; Express 4 asli bisa ikut dipasang | Anggota kelompok perlu build image sekali; setup pertama lebih lama |

## Desain

### 1. Infrastruktur Judge0

**Lokasi file:** folder baru `judge0/` di root repo.

- `judge0/Dockerfile`
  - `FROM judge0/judge0:1.13.1`.
  - Memasang Node.js **22.20.0** linux-x64 dari nodejs.org. Checksum SHA-256
    diverifikasi terhadap `SHASUMS256.txt` rilis tersebut.
  - Memasang **Express 4** (versi dikunci persis) ke folder pustaka bersama
    yang bisa dibaca dari dalam sandbox, misalnya `/usr/local/judge-libs`.
    Kode siswa dan pembungkus soal bisa melakukan `require('express')`.
  - Mendaftarkan bahasa baru **"JavaScript (Node.js 22.20.0)"** di daftar bahasa
    Judge0. Judge0 mengisi tabel bahasanya dari `/api/db/languages/active.rb`
    lewat `rails db:seed` setiap kali server start. `run_cmd` memakai binary
    Node 22 dan `NODE_PATH` yang menunjuk ke folder pustaka bersama.
- `judge0/judge0.conf`: salinan konfigurasi resmi 1.13.1 dengan perubahan:
  - `ENABLE_PER_PROCESS_AND_THREAD_TIME_LIMIT=true`
  - `ENABLE_PER_PROCESS_AND_THREAD_MEMORY_LIMIT=true`
  - `MEMORY_LIMIT=4000000`, `MAX_MEMORY_LIMIT=8000000`
  - `CPU_TIME_LIMIT=5` (A3), dengan `WALL_TIME_LIMIT` sedikit di atasnya
  - Password Redis dan Postgres berupa nilai pengembangan yang di-commit,
    dengan komentar bahwa nilai itu hanya untuk lokal. Port Redis dan Postgres
    tidak dibuka ke host.
  - Setiap baris yang diubah diberi komentar alasannya, merujuk ke bagian
    "Hasil uji coba" dokumen ini.
- `docker-compose.yml` (sudah ada, `name: gapcheck`) ditambah empat service:
  `judge0-server`, `judge0-workers`, `judge0-db` (postgres 16.2),
  `judge0-redis` (redis 7.2.4).
  - `judge0-server` dan `judge0-workers` dibangun dari `judge0/Dockerfile`
    dan memakai image yang sama.
  - Port `2358` hanya di-bind ke `127.0.0.1`.
  - `mem_limit` dipasang di `judge0-server` dan `judge0-workers` sebagai batas
    memori nyata (pelajaran no. 2).
  - `docker compose up -d` tetap menyalakan MongoDB, ditambah Judge0.

### 2. Konfigurasi server

Variabel baru di `server/.env.example` dan `server/src/config.js`:

| Variabel | Arti | Bawaan |
|---|---|---|
| `JUDGE_MODE` | `judge0` atau `fake` | `judge0` di `.env.example`; `fake` di `src/test/setup-env.js` |
| `JUDGE0_URL` | Alamat Judge0 (sudah ada) | `http://localhost:2358` |
| `JUDGE0_LANGUAGE_ID` | ID bahasa Node 22 yang didaftarkan di image | ID yang dipilih builder |
| `JUDGE0_AUTH_HEADERS` | Opsional. Header tambahan untuk Judge0 lain, misalnya kunci RapidAPI | kosong |

Kalau `JUDGE_MODE` tidak diisi (misalnya `.env` lama milik anggota kelompok),
nilainya **`judge0`**, bukan `fake`. Jawaban responden tidak boleh diam-diam
dinilai oleh penilai palsu. Kalau Judge0 belum dinyalakan, soal coding membalas
`judge_unavailable` yang terlihat jelas, dan README menjelaskan penyebabnya.

Saat server start dalam mode `judge0`, server memanggil `GET /about` Judge0.
Kalau gagal, server tetap jalan tetapi mencetak peringatan yang jelas. `/health`
ikut melaporkan mode penilai dan apakah Judge0 terjangkau.

### 3. Penghubung penilai (`server/src/judge/`)

Satu fungsi yang dipakai `recordSubmission`:
`judge(question, code) → { verdict, runtime_ms, memory_kb, passed_cases,
total_cases, cases, error_message, judge0_tokens }`. Bentuknya sama dengan
keluaran `fakeJudge0` sekarang, ditambah `error_message` dan `judge0_tokens`,
supaya klien dan `scoreSubmission` tidak perlu berubah.

- **Mode `fake`** tetap memanggil `fakeJudge0` (dipakai oleh 183 tes yang ada).
- **Mode `judge0`:**
  1. Membangun program untuk setiap kasus uji: pembungkus soal (bagian 4) +
     kode siswa. `stdin` = `stdin` kasus uji.
  2. Mengirim semua kasus sekaligus lewat `POST /submissions/batch`
     (`base64_encoded=true` agar karakter non-ASCII aman), lalu mem-poll
     `GET /submissions/batch` sampai semuanya selesai.
  3. **Tidak** mengirim `expected_output` ke Judge0. Server sendiri yang
     membandingkan: `stdout` dan `expected_output` dipangkas spasi/baris kosong
     di akhir, lalu dibandingkan persis. Pembungkus soal bertanggung jawab
     mencetak output dalam bentuk kanonik.
  4. Batas waktu total untuk satu submission (kirim + poll) sekitar 20 detik.
     Kalau terlewati, atau Judge0 tidak terjangkau, atau ada kasus berstatus
     `Internal Error` / `Exec Format Error`, fungsi ini melempar error
     "penilai tidak tersedia" (bagian 6).

**Pemetaan status Judge0 per kasus**

| Status Judge0 | Hasil kasus |
|---|---|
| 3 Accepted (exit 0) | Lulus kalau output cocok, selain itu Wrong Answer |
| 5 Time Limit Exceeded | Time Limit Exceeded |
| 6 Compilation Error, 7–12 Runtime Error | Runtime Error |
| 13 Internal Error, 14 Exec Format Error | Penilai tidak tersedia |

**Verdict submission**, dari hasil semua kasus termasuk yang tersembunyi:
semua lulus → `Accepted`; ada TLE → `Time Limit Exceeded`; ada Runtime Error →
`Runtime Error`; selain itu → `Wrong Answer`.

- `runtime_ms` = waktu terlama di antara kasus. `memory_kb` = memori terbesar.
- `cases` berisi `{ name, passed, runtime_ms }` per kasus, dengan urutan sama
  seperti `test_cases`. Penyaringan kasus tersembunyi di `recordSubmission`
  (berdasarkan indeks) tetap berlaku.
- `language_id` yang disimpan di submission = `JUDGE0_LANGUAGE_ID`.
- `judge0_tokens` disimpan sebagai field baru (array) di `submissions`.
  `judge0_token` lama tetap ada untuk data seed dan mode `fake`.
- Aturan template tidak diubah (`isUnchangedTemplate`): template yang dikirim
  tanpa perubahan **tidak** dikirim ke Judge0 dan langsung dinilai
  `Wrong Answer` dengan 0 kasus lulus, tanpa pesan error. Ini menghindari pesan
  membingungkan seperti "activeNames is not a function".

### 4. Pembungkus soal (driver)

Soal coding ditulis sebagai "tulis fungsi + `module.exports`", sedangkan Judge0
hanya menjalankan program yang membaca `stdin` dan mencetak `stdout`. Setiap
soal coding mendapat satu **driver**: program Node yang menjadi jembatan.

- Lokasi: `server/src/judge/drivers/<slug>.js`, dengan peta slug → driver.
  Driver tidak pernah dikirim ke klien.
- Kode siswa ditulis oleh driver ke file `solution.js` di folder kerja sandbox,
  lalu di-`require`. Dengan begitu nomor baris di pesan error merujuk ke kode
  siswa sendiri.
- Driver membaca `stdin`, menyiapkan apa yang dijanjikan deskripsi soal,
  memanggil fungsi siswa (meng-`await` kalau hasilnya Promise), lalu mencetak
  satu baris output kanonik yang bisa dibandingkan dengan `expected_output`.
- Kebutuhan khusus per soal, sesuai deskripsi soal di seed:
  - `promise-all-prices`: driver menyediakan modul `./prices` dengan
    `priceOf(id)` async (apel 5000, jeruk 8000, mangga 12000).
  - `retry-with-backoff`: driver membuat `task` yang gagal `failures` kali,
    mencatat argumen setiap `setTimeout`, lalu mencetak
    `{outcome, attempts, delays}`.
  - `questions-difficulty-filter` dan `async-error-middleware`: memakai
    **Express 4 asli** dari image. Driver memasang router atau handler siswa ke
    sebuah app, mengirim request ke path dari `stdin`, lalu mencetak output
    sesuai format soal (`200:all`, `400`, `500:boom`, dan seterusnya). Data
    soal untuk filter difficulty disediakan oleh driver.
- **Error dari kode siswa tidak ditangkap driver**, kecuali kalau deskripsi
  soal menyatakan lain (misalnya `retry` yang reject adalah bagian dari output
  kasus). Crash dibiarkan mengakhiri proses dengan exit non-nol, sehingga
  Judge0 melaporkan Runtime Error beserta `stderr`.
- Uji di level unit (tanpa Judge0): setiap driver dijalankan dengan Node lokal
  terhadap solusi referensi (bagian 5) untuk setiap kasus, dan outputnya harus
  sama dengan `expected_output`. Tes juga memastikan **setiap soal coding yang
  dipublikasikan punya driver**.

### 5. Solusi referensi dan pemeriksaan soal

- `server/src/judge/reference/<slug>.js`: satu solusi benar per soal coding.
  Hanya untuk pengujian, tidak pernah dikirim ke klien.
- Skrip `npm run judge:check` (manual, butuh Judge0 menyala) mengirim untuk
  setiap soal: solusi referensi (harus `Accepted` di semua kasus) dan
  `base_code` (harus tidak `Accepted`). Hasilnya dicetak sebagai tabel.
- Kalau solusi referensi yang benar ternyata gagal karena kasus uji di seed
  keliru, kasus ujinya boleh dibetulkan, dan perubahannya dicatat di
  `docs/DECISIONS.md` (ini menyentuh instrumen penelitian).
- `npm test` tidak membutuhkan Judge0.

### 6. Saat Judge0 tidak tersedia

- `POST /submit` membalas **503** `{ error: ..., reason: 'judge_unavailable' }`.
  Tidak ada submission yang disimpan, sehingga skor tidak terpengaruh.
- Klien (`Assessment.jsx`) menampilkan pesan di panel hasil: *"Penilai kode
  sedang tidak tersedia. Kode Anda belum dinilai, silakan kirim lagi."*
  Tombol "Submit & lanjut" **tidak** berpindah ke soal berikutnya kalau
  submit gagal dengan 503.
- Waktu sesi tetap berjalan selama Judge0 mati. Hal ini dicatat sebagai ancaman
  validitas di `docs/DECISIONS.md`. Peneliti memastikan Judge0 menyala sebelum
  sesi responden, lewat `/health` atau `npm run judge:check`.

### 7. Pesan error untuk siswa (umpan balik pilihan 1)

- Field baru `error_message` (String, opsional) di respons submit dan di
  koleksi `submissions`.
- Diisi hanya kalau verdict `Runtime Error`, dan hanya dari **kasus uji yang
  terlihat** yang crash. Kalau hanya kasus tersembunyi yang crash, pesannya
  umum: *"Kode crash pada kasus uji tersembunyi."* Isi kasus tersembunyi tidak
  pernah ditampilkan.
- Isinya diambil dari `stderr`: baris jenis error dan pesannya, ditambah
  potongan kode dan penunjuk lokasi yang dicetak Node, serta frame stack yang
  menunjuk ke `solution.js`. Path sandbox (`/box/...`) diganti menjadi
  `solution.js`. Frame dari driver, Node internal, dan Express dibuang. Panjang
  maksimal sekitar 10 baris / 600 karakter.
- Untuk `Wrong Answer` dan `Time Limit Exceeded` tidak ada pesan tambahan.
  Output siswa dan output yang diharapkan tidak ditampilkan di diagnostik.
- Klien menampilkan `error_message` di bawah baris verdict, dalam blok
  monospace yang mempertahankan baris baru.
- Saat menunggu penilaian (beberapa detik), tombol Run/Submit dinonaktifkan dan
  menampilkan status "Menjalankan…", supaya siswa tidak mengirim dua kali.

### 8. Dokumentasi

- **README**: bagian "Mulai cepat" dan "Menjalankan" diperbarui. Isinya:
  pertama kali `docker compose up -d --build` (build image Judge0 butuh beberapa
  menit dan unduhan beberapa GB), port 2358, cara memeriksa Judge0 menyala
  (`/health`, `npm run judge:check`), dan pemecahan masalah: `Internal Error`
  berarti konfigurasi per proses tidak terbaca, `judge_unavailable` berarti
  container Judge0 mati. Status "5 Judge0: stub" di tabel fase diperbarui.
  Ada catatan singkat "Yang berubah untuk anggota kelompok".
- **`docs/DECISIONS.md`**: entri baru tentang Judge0 self-hosted dengan image
  Node 22, alasan konfigurasi per proses (cgroup v2) beserta konsekuensinya
  untuk angka memori, aturan saat penilai tidak tersedia, aturan pesan error,
  perbandingan output di server, dan ancaman validitas yang tersisa. Entri A3
  ditandai sudah diterapkan di konfigurasi Judge0.
- Catatan untuk BAB 3 (arsitektur, diagram urutan submit → Judge0 → verdict,
  tabel `submissions` dengan `error_message` dan `judge0_tokens`) ditulis
  sebagai bagian di `DECISIONS.md`, mengikuti pola bagian C yang sudah ada.

## Diserahkan ke builder

- ID bahasa Node 22 di Judge0 (asal tidak bentrok dengan ID bawaan) dan cara
  menambahkannya ke `active.rb` di Dockerfile.
- Versi Express 4 yang dikunci, dan cara driver Express mengirim request ke app
  di dalam sandbox (jaringan sandbox nonaktif; misalnya lewat loopback kalau
  tersedia, atau memanggil app tanpa socket). Ini harus dibuktikan lebih dulu
  di awal rencana.
- Interval poll, nilai pasti `WALL_TIME_LIMIT` dan `mem_limit`, serta jumlah
  worker.
- Tata letak file di `server/src/judge/` dan bentuk peta driver.
- Teks UI yang persis, selama maknanya sama dengan yang tertulis di sini.
- Bentuk tabel keluaran `npm run judge:check`.
