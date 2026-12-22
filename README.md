# Gap Check — prototype (frontend + Express + MongoDB)

Prototipe untuk skripsi *Pengembangan Aplikasi Web-Based Assessment Untuk
Mendeteksi Skill Gap Pemrograman Dalam Web Development*.

Tahap ini memakai MongoDB (Mongoose) untuk seluruh data dan **Judge0
self-hosted** untuk menilai soal coding di tes diagnostik: kode siswa benar-benar
dijalankan (Node.js 22) terhadap setiap test case, termasuk yang tersembunyi.
`fakeJudge0()` hanya dipakai oleh unit test.

Kunci jawaban MCQ dan test case tersembunyi (*hidden*) tidak pernah dikirim ke
klien. Kuis modul dinilai di server lewat `POST /modules/:id/quiz/attempts`;
kunci dan penjelasan baru dikirim setelah percobaan lulus (≥ 70%).

## Mulai cepat

Untuk anggota kelompok yang ingin langsung membuka web-nya. Rinciannya ada di
bagian [Menjalankan](#menjalankan) di bawah.

1. Pasang **Git**, **Node.js ≥ 22.9**, dan **Docker Desktop**, lalu buka Docker Desktop.
   Siapkan **ruang disk kosong ±20 GB** untuk image Judge0.
2. Ambil kode dan pindah ke branch:
   ```bash
   git clone https://github.com/HoseaJonathan/GapCheck.git
   cd GapCheck
   git checkout staging
   docker compose up -d --build
   ```
   `--build` membangun image Judge0 sekali
   (unduhan beberapa GB, 10–30 menit tergantung internet).
3. Terminal kedua, dari folder `GapCheck`:
   ```bash
   cd server
   copy .env.example .env
   node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
   npm install
   npm run seed
   npm run dev
   ```
   Salin keluaran perintah `node -e ...` ke baris `JWT_SECRET=` di `server/.env`
   sebelum `npm run dev`. Server menolak jalan tanpa secret minimal 32 karakter.
4. Terminal ketiga, dari folder `GapCheck`:
   ```bash
   cd client
   npm install
   npm run dev
   ```
5. Buka **http://localhost:5173**, login dengan `hosea@gapcheck.test` atau
   `nadia@gapcheck.test` (password `password123`), lalu ikuti
   [Yang bisa dicoba](#yang-bisa-dicoba).

## Update Judge0: panduan untuk anggota kelompok

Soal coding di tes diagnostik sekarang dinilai oleh **Judge0 asli**: kode siswa
benar-benar dijalankan terhadap setiap test case, tidak lagi disimulasikan.
Update ini sudah di-merge ke **`staging`** (4 Desember 2026), bersama
pengaturan profil dan simulator level admin.

### Yang dibutuhkan di laptop

| Kebutuhan | Keterangan |
| --- | --- |
| Docker Desktop | Sudah dipakai untuk MongoDB. Backend WSL2 (bawaan). **Tidak perlu mengubah pengaturan Windows/WSL.** |
| Ruang disk | **±20 GB kosong.** Image Judge0 berukuran ±14,5 GB karena image dasar Judge0 membawa compiler untuk semua bahasa. |
| RAM | 8 GB cukup. Saat diam, Judge0 + MongoDB memakai ±1 GB. |
| Internet | Hanya saat build pertama (unduhan beberapa GB). Setelah itu Judge0 jalan offline. |

### Langkah pertama kali (sekitar 10–30 menit, sekali saja)

Semua perintah dijalankan dari folder `GapCheck`. Bisa di PowerShell, CMD, atau
Git Bash.

1. **Hentikan server dan klien yang sedang jalan** (Ctrl+C di terminalnya).
   Pastikan Docker Desktop sudah terbuka dan statusnya *Engine running*.
2. **Ambil branch-nya:**
   ```bash
   git fetch
   git checkout staging
   git pull
   ```
3. **Build dan nyalakan MongoDB + Judge0:**
   ```bash
   docker compose up -d --build
   ```
   Yang pertama ini lama karena mengunduh image Judge0 lalu memasang Node.js 22
   di dalamnya. Setelah selesai, `docker ps` menampilkan lima container:
   `gapcheck-mongo-1`, `gapcheck-judge0-server-1`, `gapcheck-judge0-workers-1`,
   `gapcheck-judge0-db-1`, dan `gapcheck-judge0-redis-1`.
4. **Tunggu Judge0 siap** (sekitar setengah menit setelah container menyala).
   Buka **http://localhost:2358/about** di browser. Kalau sudah muncul JSON
   berisi `"version":"1.13.1"`, Judge0 siap.
5. **Siapkan server** (terminal kedua):
   ```bash
   cd server
   npm install
   npm run seed
   npm run judge:check
   ```
   - `npm install`: ada devDependency baru (`express4`) untuk tes.
   - `npm run seed`: isi satu soal (`questions-difficulty-filter`) berubah. Perintah
     ini juga mengembalikan data demo ke kondisi awal.
   - `npm run judge:check`: memeriksa Judge0 dengan menjalankan solusi benar dan
     template untuk semua soal coding (8 diagnostik dan 18 ujian akhir), infinite
     loop, dan kode yang mencetak debug. Hasilnya tabel 56 baris dan harus diakhiri
     **`Semua 56 pemeriksaan OK.`**
   - `server/.env` lama **tidak perlu diubah**. Variabel baru (`JUDGE_MODE`,
     `JUDGE0_URL`, `JUDGE0_LANGUAGE_ID`, `JUDGE0_AUTH_HEADERS`) punya nilai
     bawaan yang benar; lihat `server/.env.example`.
6. **Jalankan server dan klien seperti biasa:** `npm run dev` di `server/`
   (terminal kedua) dan `npm run dev` di `client/` (terminal ketiga). Kalau
   server mencetak `Judge0 tidak terjangkau`, ulangi langkah 3–4.

### Hari berikutnya

Cukup `docker compose up -d` di root repo (menyalakan MongoDB **dan** Judge0),
lalu `npm run dev` di `server/` dan `client/`. `--build` hanya perlu lagi kalau
folder `judge0/` berubah setelah `git pull`.

### Yang bisa dicoba

Login sebagai `nadia@gapcheck.test` (password `password123`), mulai diagnostik,
lalu di soal coding:

1. **Jawaban benar** → verdict `Accepted`, semua test case hijau. Contoh untuk
   soal "Filter pengguna aktif":
   ```js
   function activeNames(users) {
     return users.filter((u) => u.active === true).map((u) => u.name);
   }

   module.exports = activeNames;
   ```
2. **Hapus satu `)`** lalu tekan "Run tests" → tombol menampilkan
   "Menjalankan…", lalu verdict `Runtime Error` dengan blok pesan
   `SyntaxError` beserta nomor barisnya.
3. **Kirim template tanpa diubah** → `Wrong Answer`, 0 poin.
4. **Matikan Judge0** dengan `docker compose stop judge0-server`, lalu tekan
   "Submit and continue" → muncul "Penilai kode sedang tidak tersedia…", soal
   tidak berpindah, dan muncul tombol "Lewati soal ini". Nyalakan lagi dengan
   `docker compose start judge0-server`.

Setelah selesai mencoba, jalankan `npm run seed` di `server/` untuk mengembalikan
data demo.

### Kembali ke branch lain

`git checkout <branch>` seperti biasa. Container Judge0 boleh tetap jalan; branch
yang dibuat sebelum update Judge0 tidak memakainya. Untuk mematikan semuanya: `docker compose down`
(data tetap ada).

**Mengosongkan ruang disk** (kalau tidak lagi memakai Judge0):

```bash
docker compose down
docker image rm gapcheck-judge0:1.13.1-node22 judge0/judge0:1.13.1
```

### Kalau Judge0 bermasalah

| Gejala | Penyebab dan solusi |
| --- | --- |
| `docker compose up -d --build` berhenti dengan `no space left on device` | Disk penuh. Kosongkan ±20 GB, lalu ulangi. Image lama yang tidak terpakai bisa dihapus dengan `docker image prune`. |
| Build berhenti di tengah unduhan (`unexpected EOF`, `TLS handshake timeout`) | Koneksi terputus. Ulangi `docker compose up -d --build`; bagian yang sudah terunduh tidak diunduh ulang. |
| `Bind for 127.0.0.1:2358 failed: port is already allocated` | Ada Judge0 lain (misalnya dari percobaan sendiri) di port 2358. Matikan container itu di Docker Desktop, lalu ulangi. |
| http://localhost:2358/about tidak terbuka | Judge0 belum siap atau container-nya berhenti. Tunggu setengah menit; cek `docker ps`. Kalau `gapcheck-judge0-server-1` terus *Restarting*, lihat log-nya dengan `docker compose logs judge0-server`. |
| `npm run judge:check` gagal dengan `Internal Error` | Sandbox tidak bisa jalan: `judge0/judge0.conf` diubah atau tidak terbaca. Kembalikan file itu (`git checkout -- judge0/judge0.conf`), lalu `docker compose up -d --force-recreate judge0-server judge0-workers`. |
| `npm run judge:check`: `language with id 1063 doesn't exist` | Image Judge0 belum di-build ulang. Jalankan `docker compose up -d --build`. |
| Di layar tes: "Penilai kode sedang tidak tersedia" | Container Judge0 mati. `docker compose up -d`, tunggu setengah menit, lalu kirim ulang. |

Pengaturan Judge0 dijelaskan baris per baris di `judge0/judge0.conf` (komentar
`# Gap Check:`), dan alasannya untuk BAB 3/4 ada di `docs/DECISIONS.md` bagian I.

Hal yang perlu diketahui:

- **Tidak perlu mengubah pengaturan Windows/WSL.** Judge0 resmi butuh cgroup v1,
  sedangkan Docker Desktop memakai cgroup v2; `judge0/judge0.conf` sudah diatur
  agar sandbox jalan tanpa cgroup. Alasan setiap pengaturan ada di komentar
  `# Gap Check:` di file itu.
- **Node.js 22 di dalam Judge0.** Judge0 CE bawaan hanya punya Node 12, yang tidak
  mengenal `??` padahal modul mengajarkannya. Image di `judge0/Dockerfile`
  menambahkan Node 22.20.0 dan Express 4.21.2.
- **Belum bisa menjalankan Judge0?** Tanpa Judge0, setiap soal coding di tes
  dijawab `503 judge_unavailable` (soal MCQ tetap dinilai). Untuk mengerjakan
  tampilan saja, tulis `JUDGE_MODE=fake` di `server/.env` lalu restart server.
  **Jangan pernah** memakai mode `fake` untuk responden sungguhan: penilai
  pengganti itu menerima hampir semua kode yang cukup panjang, sehingga skor dan
  analisis gap tidak valid. Kembalikan ke `JUDGE_MODE=judge0` (atau hapus
  barisnya) setelah selesai.
- **Kalau Judge0 mati saat tes,** submission tidak dinilai salah: siswa melihat
  "Penilai kode sedang tidak tersedia", boleh mengirim ulang, atau menekan
  "Lewati soal ini" lalu kembali nanti. Server juga
  mencetak peringatan saat start kalau Judge0 tidak terjangkau.
- **Kalau kode crash,** siswa melihat pesan error (misalnya SyntaxError beserta
  nomor barisnya). Output yang diharapkan dan isi test case tersembunyi tidak
  pernah ditampilkan.
- **Batas waktu eksekusi 5 detik** (keputusan A3), dan sandbox tidak punya akses
  jaringan.

## Menjalankan

### Prasyarat

| Alat           | Versi                                                          | Cek               |
| -------------- | -------------------------------------------------------------- | ----------------- |
| Git            | apa saja                                                       | `git --version` |
| Node.js        | **≥ 22.9** (skrip npm memakai `--env-file-if-exists`) | `node -v`       |
| Docker Desktop | apa saja, **harus sudah dibuka** sebelum langkah 2       | `docker info`   |

### Pertama kali

Perintah di bawah ditulis satu per baris, jadi bisa dijalankan di PowerShell,
CMD, maupun Git Bash. Butuh **tiga jendela terminal**: satu untuk perintah
sekali jalan, satu untuk server, satu untuk klien.

**1. Ambil kode**

```bash
git clone https://github.com/HoseaJonathan/GapCheck.git
cd GapCheck
git checkout staging
```

Versi terbaru tim ada di branch `staging` (sudah termasuk update Judge0).

**Sudah pernah clone sebelumnya?** Tidak perlu clone ulang. Dari folder
`GapCheck`:

```bash
git fetch
git checkout staging
git pull
```

Lalu lanjutkan langkah 2–4 di bawah, termasuk `npm install` dan `npm run seed`,
karena dependency dan data contohnya berubah.

**2. Nyalakan MongoDB dan Judge0** (dari folder root repo, Docker Desktop harus sudah jalan)

```bash
docker compose up -d --build
```

`--build` hanya perlu pertama kali (dan setelah `judge0/` berubah): perintah ini
membangun image Judge0 dengan Node.js 22, mengunduh beberapa GB, dan butuh
beberapa menit. Judge0 berjalan di `127.0.0.1:2358` (container
`gapcheck-judge0-server-1`, `-workers-1`, `-db-1`, `-redis-1`); server Gap Check
memakainya untuk menilai soal coding. Tunggu sekitar setengah menit setelah
container menyala sebelum Judge0 siap menerima kode.

MongoDB 7 berjalan di `localhost:27017` (container `gapcheck-mongo-1`). Datanya
disimpan di volume Docker `gapcheck_gapcheck-mongo`, jadi tidak hilang saat komputer
dimatikan. Nama proyek dikunci di `docker-compose.yml` (`name: gapcheck`), sehingga
salinan repo di folder mana pun memakai database yang sama.

**3. Siapkan server dan isi data contoh** (terminal 2, dari folder root repo)

```bash
cd server
copy .env.example .env
npm install
npm run seed
npm run dev
```

`copy` untuk PowerShell/CMD; di Git Bash pakai `cp .env.example .env`. Sebelum
`npm run dev`, isi `JWT_SECRET` di `server/.env` dengan keluaran
`node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`
— server berhenti dengan pesan galat kalau secret kosong atau kurang dari 32
karakter. Server siap kalau muncul `API on http://localhost:4000`. Biarkan
terminal ini terbuka.

**4. Jalankan klien** (terminal 3, dari folder root repo)

```bash
cd client
npm install
npm run dev
```

Buka **http://localhost:5173** — halaman depan publik; masuk lewat `/login` atau
buat akun di `/register`. Klien meneruskan `/api/*` ke server di port
4000, jadi server dari langkah 3 harus tetap jalan.

### Hari berikutnya

Langkah 1 dan `npm install` tidak perlu diulang. Cukup:

1. buka Docker Desktop, lalu `docker compose up -d` di root repo (MongoDB dan Judge0);
2. `npm run dev` di `server/`;
3. `npm run dev` di `client/`.

Setelah `git pull` yang mengubah `package.json`, jalankan `npm install` lagi di
folder yang berubah. Setelah `git pull` yang mengubah `server/src/seed/`,
jalankan `npm run seed` lagi.

`npm run seed` **mengosongkan** database. Untuk database yang datanya harus
tetap ada (misalnya data responden), tambahkan soal ujian akhir dengan:

```bash
cd server
npm run seed:exam
```

Perintah ini hanya menambah atau memperbarui soal ujian akhir (dicocokkan lewat
`slug`) dan tidak menghapus apa pun. Tanpa soal ujian, tombol mulai ujian
dijawab bahwa ujian belum tersedia.

### Login demo

Keduanya memakai password `password123`. Tombol "Isi akun demo" di halaman
login mengisi akun hosea.

- `hosea@gapcheck.test` — level beginner, 5 sesi asesmen; untuk melihat
  Overview, Result, Progress, dan modul. Modul 1 sudah lulus dan modul 2 baru
  dibuka (progres 50%), jadi modul berikutnya adalah modul 2. Ujian akhir
  Beginner terkunci sampai kesembilan modulnya lulus.
- `nadia@gapcheck.test` — belum pernah mengerjakan diagnostik; untuk mencoba
  asesmen dari awal. Diagnostik hanya sekali; sesudahnya yang ada hanya ujian
  akhir, yang terbuka setelah semua modul jalurnya lulus.
- `admin@gapcheck.test` — akun admin untuk pengembangan dan demo (bukan fitur
  skripsi, mati saat `NODE_ENV=production`). Semua modul terbuka, kunci jawaban
  dan pembahasan kuis tampil di bawah setiap soal, ujian akhir tidak pernah
  terkunci, dan pilihan **ADMIN** di bilah atas memindahkan jalur belajar antara
  New, Beginner, dan Intermediate. Mulai di jalur New.

`npm run seed` mengosongkan lalu mengisi ulang database, jadi aman dijalankan
berulang kali — pakai juga untuk mengembalikan data demo ke kondisi awal.

### Yang bisa dicoba

**Sebagai hosea** (sudah punya hasil diagnostik):

1. **Overview** menunjukkan modul berikutnya (modul 2) dan jumlah modul yang
   tersisa sebelum ujian akhir Beginner.
2. **Result** dan **Progress** menampilkan skor 168/290 = 57,93%, akurasi per
   topik (async paling lemah), dan grafik lima sesi.
3. Buka **modul 3**: modul ini terkunci dan isinya tidak ditampilkan.
4. Buka **modul 2**, kerjakan kuis dengan jawaban salah: hanya skor yang muncul.
   Tekan "Coba lagi", jawab dengan benar: pembahasan muncul dan modul 3 terbuka.
5. Buka halaman jalur Beginner: blok **ujian akhir** di bawah langkah-langkah
   menyebut berapa modul lagi yang harus diluluskan.

**Sebagai nadia** (belum pernah tes):

1. Overview mengajak mulai diagnostik.
2. Kerjakan diagnostik sampai tekan "Selesai", lalu lihat Result.
3. Kembali ke Overview: jalur belajar sesuai level sudah muncul, beserta jumlah
   modul yang tersisa sebelum ujian akhir.

**Sebagai admin** (mencoba ujian akhir tanpa meluluskan modul):

1. Buka Assessment. Kalau akun admin belum pernah tes, kerjakan atau selesaikan
   dulu diagnostiknya.
2. Buka Assessment lagi: muncul pengantar ujian akhir. Waktu 60 menit baru
   berjalan setelah menekan **Mulai ujian**.
3. Kerjakan lalu selesaikan: halaman hasil ujian menampilkan skor, lulus atau
   tidak, dan akurasi per topik.

Setelah selesai mencoba, jalankan `npm run seed` di `server/` untuk
mengembalikan semua data ke kondisi awal.

**Mematikan aplikasi:** tekan Ctrl+C di terminal server dan terminal klien, lalu
`docker compose down` di root repo (data tetap tersimpan).

### Kalau ada masalah

| Gejala                                                             | Penyebab dan solusi                                                                                                      |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| `MongoDB tidak terjangkau di mongodb://localhost:27017/gapcheck` | Docker Desktop belum dibuka atau container belum jalan. Buka Docker Desktop, lalu `docker compose up -d` di root repo. |
| `docker: error during connect ... dockerDesktopLinuxEngine`      | Docker Desktop belum selesai menyala. Tunggu sampai statusnya *running*, lalu ulangi.                                  |
| `bad option: --env-file-if-exists`                               | Node terlalu lama. Pasang Node.js 22.9 atau lebih baru.                                                                  |
| `EADDRINUSE` / `Port 5173 is in use` / port 4000 dipakai       | Ada server lain (mungkin salinan repo lain) di port itu. Hentikan dengan Ctrl+C di terminalnya, lalu jalankan ulang.     |
| Halaman terbuka tetapi data kosong / login gagal                   | Database belum diisi. Jalankan `npm run seed` di `server/`.                                                          |
| Hasil hosea berubah dari 168/290                                   | Ada sesi asesmen baru yang dibuka sebagai hosea. Jalankan `npm run seed` untuk mengembalikannya.                       |
| "Penilai kode sedang tidak tersedia" / `judge_unavailable` / peringatan `Judge0 tidak terjangkau` saat server start | Container Judge0 mati atau belum siap. `docker compose up -d` di root repo, tunggu setengah menit, lalu cek dengan `npm run judge:check` di `server/`. |
| `npm run judge:check` gagal dengan `Internal Error`                 | Sandbox Judge0 tidak bisa jalan: `judge0/judge0.conf` tidak terbaca atau opsi `ENABLE_PER_PROCESS_AND_THREAD_*` hilang. Pastikan file itu tidak diubah, lalu `docker compose up -d --force-recreate judge0-server judge0-workers`. |
| `npm run judge:check`: `language with id 1063 doesn't exist`        | Image Judge0 lama atau belum di-build. Jalankan `docker compose up -d --build`. |

Untuk mematikan MongoDB: `docker compose down` (data tetap ada). Untuk
menghapus datanya juga: `docker compose down -v`, lalu `npm run seed` lagi
setelah dinyalakan.

### Sebelum sidang

- [ ] Jalankan ulang `npm run seed` (di `server/`) tepat sebelum demo, supaya
  data hosea kembali ke sesi kanonik 168/290.
- [ ] Jalankan `npm run judge:check` (di `server/`) sebelum demo dan sebelum
  setiap sesi responden: semua 56 pemeriksaan harus `OK`.
- [ ] Di database responden yang sudah ada isinya, jalankan `npm run seed:exam`
  (bukan `npm run seed`).
- [ ] Untuk mendemokan diagnostik, pakai akun nadia: membuka layar Assessment
  sebagai nadia langsung membuat sesi dan menjalankan timer.

## Autentikasi

Token tidak pernah disimpan di `localStorage` dan tidak pernah muncul di body
respons. Server menyimpannya di dua cookie `httpOnly` + `SameSite=Strict`
(`Secure` saat `NODE_ENV=production`), sehingga skrip di halaman tidak bisa
membacanya.

| Cookie       | Isi                                                           | Umur     | Path        |
| ------------ | ------------------------------------------------------------- | -------- | ----------- |
| `gc_access`  | JWT HS256: `sub` (user), `sid` (sesi), `iss`, `aud`, `exp`    | 15 menit | `/`         |
| `gc_refresh` | token acak 256-bit; di DB hanya disimpan hash SHA-256-nya     | 7 hari   | `/api/auth` |

| Endpoint              | Perilaku |
| --------------------- | -------- |
| `POST /auth/register` | validasi (username 3–30, email, password 8–72 byte), bcrypt cost 12, 201 `{ user_id }`; 409 `email_taken` / `username_taken`; 400 `validation_failed` + `details` per field |
| `POST /auth/login`    | set kedua cookie, 200 `{ user }`; 400 `missing_credentials`; 401 `bad_credentials` (sama untuk email tak dikenal dan password salah); 429 setelah 10 gagal per email+IP dalam 15 menit |
| `POST /auth/refresh`  | rotasi refresh token; token lama yang dipakai ulang lebih dari 30 detik setelah rotasi mencabut seluruh sesi (`refresh_reused`) |
| `POST /auth/logout`   | mencabut sesi di DB dan menghapus cookie; access token lama langsung ditolak (`session_revoked`); 204 |
| `GET /me`             | profil publik pengguna yang sedang masuk |

**Autentikasi vs otorisasi.** `requireAuth` hanya menetapkan siapa pemanggilnya
(`req.user.sub`): tanda tangan, algoritma, `exp`, `iss`, `aud`, dan status sesi
di koleksi `auth_sessions`. Apa yang boleh diakses ditentukan di setiap route
dengan menyaring query memakai `req.user.sub` — tidak ada route yang menerima
`user_id` dari klien, dan sesi asesmen milik orang lain dijawab 403. Semua route
selain `/health` dan `/auth/*` wajib login, termasuk `GET /questions`.

**CSRF.** Selain `SameSite=Strict`, request yang mengubah data dari `Origin`
selain `CLIENT_ORIGIN` ditolak 403 `bad_origin`.

**Klien.** `/` halaman depan publik, `/login` dan `/register` hanya untuk tamu
(pengguna yang sudah masuk diarahkan ke `/overview`), semua layar lain wajib
login. Saat access token kedaluwarsa, klien memanggil `/auth/refresh` sekali
lalu mengulang request; kalau refresh gagal, pengguna dibawa ke `/login` dengan
pesan sesi berakhir dan dikembalikan ke halaman semula setelah masuk.

### Variabel lingkungan (`server/.env`)

| Variabel            | Wajib | Keterangan |
| ------------------- | ----- | ---------- |
| `JWT_SECRET`        | ya    | minimal 32 karakter, tanpa nilai bawaan; server tidak mau jalan tanpanya |
| `MONGODB_URI`       | tidak | bawaan `mongodb://localhost:27017/gapcheck` |
| `CLIENT_ORIGIN`     | tidak | origin klien untuk CORS dan cek CSRF; bawaan `http://localhost:5173` |
| `API_PUBLIC_PREFIX` | tidak | prefiks yang dilihat browser di depan path API (proxy Vite: `/api`); menentukan path cookie refresh |
| `NODE_ENV`          | tidak | `production` menyalakan flag `Secure` pada cookie dan mematikan akun admin |
| `PORT`              | tidak | bawaan `4000` |
| `JUDGE_MODE`        | tidak | `judge0` (bawaan, juga kalau kosong) atau `fake` (penilai palsu, hanya untuk unit test) |
| `JUDGE0_URL`        | tidak | bawaan `http://localhost:2358` (Judge0 dari `docker-compose.yml`) |
| `JUDGE0_LANGUAGE_ID`| tidak | bawaan `1063`, bahasa "JavaScript (Node.js 22.20.0)" yang didaftarkan image `judge0/` |
| `JUDGE0_AUTH_HEADERS` | tidak | objek JSON header tambahan untuk Judge0 lain (token, atau kunci RapidAPI). RapidAPI tidak punya Node 22 dan Express, jadi hanya untuk pengembangan |

Mengganti `JWT_SECRET` membuat semua access token lama tidak sah; pengguna cukup
login ulang. Tes (`npm test`) membuat secret acak sendiri per run lewat
`src/test/setup-env.js`, jadi tidak ada secret yang ikut ter-commit.

## Data demo

Bank soal berisi 15 soal diagnostik dan 62 soal ujian akhir (44 pilihan ganda,
18 coding); puzzle masih statis (keputusan A6 belum diambil). Path new berisi 6
modul, beginner 9, dan intermediate 7.
Empat sesi pertama milik hosea hanyalah snapshot skor tanpa submission, supaya
grafik riwayat punya lima titik. Sesi kelima adalah sesi nyata yang dihitung dari
15 submission: 168/290 = 57,93% → beginner.

## Unit test (bukti untuk BAB 4)

```bash
cd server && npm test
```

322 test: fixture kanonik 168/290 = 57.93% → beginner, boundary value 40/41/70/71,
partisi ekuivalensi 0 dan 100, sesi kosong, soal MCQ, run yang tidak selesai,
model Mongoose, seed, auth, sesi asesmen (termasuk auto-finish saat waktu habis
dan ujian akhir), modul, view hasil/progres, aturan belajar murni
(`learning.js`: gating, boundary value kelulusan kuis dan ujian akhir 70%,
kelayakan ujian akhir), gating dan kuis bernilai lewat API, serta konten materi (kunci kuis,
rantai `requires`), dan penilai kode: setiap soal coding punya driver, solusi
referensi lulus semua test case dan template tidak (dijalankan dengan Node
lokal), pesan error tidak membocorkan path sandbox atau kode driver, verdict per
kasus, klien Judge0 (poll, batas waktu, server mati), serta 503
`judge_unavailable` tanpa submission tersimpan. Test memakai
`mongodb-memory-server`, sehingga **run pertama mengunduh binary MongoDB
(~70 MB)**; run berikutnya memakai cache. `npm test` tidak butuh Judge0.

Pemeriksaan terhadap Judge0 yang sedang menyala (bukan bagian dari `npm test`):

```bash
cd server && npm run judge:check
```

## Struktur

```
server/src/scoring.js       classify() — murni, tanpa akses database
server/src/analytics.js     fungsi analitik murni (akurasi per topik/Bloom, delta, dll.)
server/src/learning.js      aturan belajar murni: lockStates, nextModule, gradeQuiz, examEligibility
server/src/config.js        EXECUTION_CEILING_MS, SESSION_DURATION_SECONDS, QUIZ_PASS_THRESHOLD
server/src/models/          model Mongoose: User, Question, Submission, AssessmentSession,
                            LearningPath, Module, Progress, QuizAttempt
server/src/services/        logika bisnis: sesi, soal, modul (buka/mulai modul, kuis),
                            progression (status modul, kunci, retakeFor), analisis, view
server/src/routes/          /auth, /questions, /sessions, /submissions, /result, /progress, /modules, /puzzle
server/src/judge/           penilai kode: index.js (judge, mode judge0/fake), judge0Client.js (batch + poll),
                            grade.js (verdict per kasus), errorMessage.js, program.js + drivers/ (satu
                            driver per soal), reference/ (solusi referensi), check.js (npm run judge:check),
                            fakeJudge0.js (hanya untuk unit test)
judge0/                     image Judge0 1.13.1 + Node 22 + Express 4, judge0.conf
server/src/data/            puzzle.static.js — data Daily Puzzle statis (sampai keputusan A6)
server/src/seed/            data contoh dan skrip `npm run seed`
server/src/i18n/            English soal ujian akhir; dikirim bersama soalnya, tidak ikut bundle klien
client/src/styles/tokens.css  design token (warna, skala tipografi, split sans/mono)
client/src/screens/         Overview, Progress, Result, Module, Assessment, ExamResult, Puzzle
docs/DECISIONS.md           kontradiksi mockup vs BAB 3 + usulan revisi tabel
```

## Status per fase

| Fase                 | Status                                                                                                            |
| -------------------- | ----------------------------------------------------------------------------------------------------------------- |
| 0 Scaffold           | selesai — docker-compose berisi MongoDB dan Judge0                                                               |
| 1 Design token       | selesai                                                                                                           |
| 2 Auth               | selesai — bcrypt, access JWT 15 menit + refresh token berotasi di cookie httpOnly, logout mencabut sesi (lihat [Autentikasi](#autentikasi)) |
| 3 Question bank      | selesai — model Mongoose, 15 soal diagnostik + 62 soal ujian akhir                                                                                |
| 4 Diagnostic session | selesai — sesi tersimpan, auto-expire                                                                            |
| 5 Judge0             | selesai untuk tes diagnostik — Judge0 self-hosted (Node 22), driver per soal, `npm run judge:check`; latihan coding di modul belum ada |
| 6 Classification     | selesai dan teruji                                                                                                |
| 7 Learning path      | selesai — penugasan otomatis dari level; modul terkunci berurutan (`requires`) dan ujian akhir diatur server |
| 8 Modules + progress | selesai — progres tersimpan, gating dan kuis bernilai (lulus ≥ 70%, ulang tanpa batas) berjalan di server       |
| 9 Puzzle             | tampil, data statis —**belum disetujui masuk scope** (lihat DECISIONS.md)                                  |
| 10 Testing           | unit test selesai; matriks black box belum ditulis                                                                |
