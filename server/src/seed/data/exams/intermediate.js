/**
 * Ujian akhir jalur Intermediate: 2 pilihan ganda per modul dan 2 soal kode per langkah.
 * Soal tidak boleh mengulang soal diagnostik, kuis modul, atau contoh kode
 * modul. Urutan array = urutan tampil dalam tingkat kesulitan yang sama.
 */
import { examCode, examMcq } from './helpers.js';

const KEYS = ['a', 'b', 'c', 'd'];
const options = (...texts) => texts.map((text, i) => ({ key: KEYS[i], text }));

/** One multiple-choice item; slug, topic and Bloom level follow the module it covers. */
const mcq = (module, letter, topic, bloom_level, title, description, opts, correct_answer) =>
  examMcq('intermediate', {
    slug: `exam-intermediate-m${String(module).padStart(2, '0')}-${letter}`,
    title, description, difficulty: 'easy', bloom_level, tags: [topic],
    options: options(...opts), correct_answer,
  });

const code = (q) => examCode('intermediate', { difficulty: 'hard', bloom_level: 'analyze', ...q });

export const intermediateExam = [
  mcq(1, 'a', 'async', 'apply', 'Mengulang request pembayaran',
    'Request POST untuk membuat pembayaran berakhir timeout, lalu kode kamu mengulangnya. Apa risiko utamanya?',
    ['Server menolak semua request kedua dengan 404', 'Jeda backoff menjadi nol', 'Request pertama mungkin sudah diproses, sehingga pembayaran bisa tercatat dua kali', 'Promise pertama berubah menjadi resolve'], 'c'),
  mcq(1, 'b', 'async', 'apply', 'Batas percobaan yang meleset',
    'Sebuah loop retry memakai attempts = 3 dan baris if (n > attempts) throw err; di dalam catch, dengan n dimulai dari 1. Berapa kali task dipanggil jika selalu gagal?',
    ['4 kali', '3 kali', '2 kali', 'Tanpa henti'], 'a'),
  mcq(2, 'a', 'async', 'apply', 'Timer yang tidak dibersihkan',
    'Sebuah skrip Node membalapkan operasi 100 ms dengan timer timeout 500 ms lewat Promise.race, tanpa clearTimeout. Apa akibatnya?',
    ['Hasil operasi diganti error timeout', 'Operasi dibatalkan setelah 500 ms', 'Promise.race menunggu 500 ms sebelum resolve', 'Hasil tersedia di 100 ms, tetapi proses baru selesai setelah timer berbunyi'], 'd'),
  mcq(2, 'b', 'async', 'apply', 'Signal yang sudah dibatalkan',
    'const c = new AbortController();\nc.abort();\nfetch(url, { signal: c.signal });\n\nApa yang terjadi?',
    ['Request terkirim lalu responsnya diabaikan', 'Promise reject dengan AbortError tanpa mengirim request', 'fetch resolve dengan res.ok bernilai false', 'Request tertunda sampai abort dipanggil lagi'], 'b'),
  mcq(3, 'a', 'async', 'analyze', 'reduce dengan callback async',
    'const total = [1, 2, 3].reduce(async (sum, n) => sum + n, 0);\nconsole.log(total);\n\nApa yang tercetak?',
    ['6', '0', 'Sebuah Promise, bukan angka 6', 'undefined'], 'c'),
  mcq(3, 'b', 'async', 'analyze', 'Dua pencarian beruntun',
    "Pengguna mengetik 'a' lalu 'ab'. Respons untuk 'a' datang belakangan, dan setiap respons langsung dipasang ke state. Apa yang tampil?",
    ["Hasil untuk 'a' menimpa hasil untuk 'ab'", "Hasil untuk 'ab' tetap tampil", 'Gabungan kedua hasil', 'React menolak respons yang terlambat'], 'a'),
  mcq(4, 'a', 'express', 'apply', 'Jalur request yang ditolak',
    "app.use(logger);\napp.get('/a', auth, handler);\napp.use(errorHandler);\n\nauth memanggil next(err). Fungsi apa yang berjalan untuk GET /a, berurutan?",
    ['logger, auth, handler, errorHandler', 'auth, errorHandler', 'logger, auth, handler', 'logger, auth, errorHandler'], 'd'),
  mcq(4, 'b', 'express', 'apply', 'Lanjut setelah membalas',
    'Sebuah middleware memanggil res.status(403).json(...) lalu next() tanpa return, dan handler berikutnya memanggil res.json(...). Apa yang terjadi?',
    ['Client menerima dua respons', 'Muncul error "Cannot set headers after they are sent"', 'Respons kedua menggantikan yang pertama', 'next() diabaikan sehingga handler tidak berjalan'], 'b'),
  mcq(5, 'a', 'express', 'analyze', 'Tempat memilih status 201',
    'Sebuah service createOrder mengembalikan order baru. Di lapisan mana status 201 seharusnya dipilih?',
    ['Controller', 'Service', 'Router', 'Model database'], 'a'),
  mcq(5, 'b', 'express', 'analyze', 'Menguji aturan tanpa server',
    'Tim ingin menguji aturan diskon tanpa menyalakan server dan tanpa membuat req palsu. Susunan mana yang memungkinkannya?',
    ['Aturan ditulis langsung di dalam handler rute', 'Aturan ditulis di middleware yang membaca req.body', 'Aturan ditulis di service sebagai fungsi yang menerima data biasa', 'Aturan ditulis di file router'], 'c'),
  mcq(6, 'a', 'react', 'apply', 'URL hook berubah cepat',
    'Sebuah hook memakai AbortController di cleanup efeknya. URL-nya berubah sebelum respons pertama datang. Apa yang dilakukan cleanup?',
    ['Menunggu respons pertama, lalu memulai yang kedua', 'Membatalkan request lama sehingga tidak menimpa data baru', 'Menghapus komponen dari layar', 'Menyimpan respons pertama sebagai cache'], 'b'),
  mcq(6, 'b', 'react', 'apply', 'Awalan use pada hook',
    'Mengapa nama custom hook harus diawali use?',
    ['Agar fungsinya berjalan hanya sekali', 'Agar state-nya dibagi antar komponen', 'Agar boleh dipanggil di dalam if', 'Agar React dan linter mengenalinya sebagai hook dan memeriksa aturan hook'], 'd'),
  mcq(7, 'a', 'react', 'analyze', 'Preflight yang ditolak',
    'Halaman di origin lain mengirim POST berisi JSON. Tab Network menunjukkan OPTIONS dibalas 404 dan POST tidak pernah terkirim. Penyebab paling mungkin?',
    ['Komponen React belum dirender', 'Body JSON salah format', 'Server tidak menangani preflight CORS', 'Cookie sudah kedaluwarsa'], 'c'),
  mcq(7, 'b', 'react', 'analyze', 'Proxy tanpa rewrite',
    "Proxy Vite meneruskan '/api' ke http://localhost:4000 tanpa rewrite. Express hanya punya rute /questions. Apa hasil fetch('/api/questions')?",
    ['404, karena Express menerima path /api/questions', '200, karena awalan /api dibuang otomatis', 'Error CORS di browser', 'Request menggantung'], 'a'),

  code({
    slug: 'exam-intermediate-run-limited', title: 'Jalankan tugas dengan batas paralel', tags: ['async'],
    description:
      'Tulis runLimited(tasks, limit). tasks adalah array fungsi yang masing-masing mengembalikan Promise. Jalankan semuanya dengan paling banyak limit tugas berjalan pada satu waktu.',
    requirements: [
      'Jalankan sampai limit tugas sekaligus, tidak pernah lebih; begitu satu selesai, tugas berikutnya langsung dimulai.',
      'Hasilnya array dengan urutan yang sama seperti tasks.',
      'Jika sebuah tugas reject, runLimited reject dengan error tersebut.',
      'Untuk tasks kosong, hasilnya array kosong.',
    ],
    sample: { request: 'await runLimited([t0, t1, t2], 2)', expected: '[r0, r1, r2], max active = 2' },
    base_code: 'async function runLimited(tasks, limit) {\n  // your code here\n}\n\nmodule.exports = runLimited;\n',
    test_cases: [
      { name: 'two at a time', stdin: '{"delays":[30,10,20],"limit":2}', expected_output: '{"maxActive":2,"results":[0,1,2]}', is_hidden: false },
      { name: 'one at a time', stdin: '{"delays":[20,10],"limit":1}', expected_output: '{"maxActive":1,"results":[0,1]}', is_hidden: false },
      { name: 'limit above task count', stdin: '{"delays":[10,20,15],"limit":10}', expected_output: '{"maxActive":3,"results":[0,1,2]}', is_hidden: false },
      { name: 'a free slot is refilled at once', stdin: '{"delays":[60,10,10],"limit":2,"order":true}', expected_output: '{"maxActive":2,"results":[0,1,2],"finished":[1,2,0]}', is_hidden: false },
      { name: 'a task fails', stdin: '{"delays":[10,20,10],"limit":2,"fail":1}', expected_output: 'rejected: task 1', is_hidden: false },
      { name: 'no tasks', stdin: '{"delays":[],"limit":3}', expected_output: '{"maxActive":0,"results":[]}', is_hidden: true },
    ],
  }),
  code({
    slug: 'exam-intermediate-dedupe', title: 'Satukan pemanggilan yang sama', tags: ['async'],
    description:
      'Tulis dedupe(fetcher) yang mengembalikan fungsi (key) => Promise. Selama pemanggilan untuk sebuah key masih berjalan, pemanggilan berikutnya dengan key itu harus memakai Promise yang sama.',
    requirements: [
      'Key yang sama yang dipanggil bersamaan hanya memanggil fetcher satu kali.',
      'Key yang berbeda memanggil fetcher masing-masing.',
      'Setelah pemanggilan selesai, baik berhasil maupun gagal, hasilnya tidak disimpan.',
    ],
    sample: { request: "Promise.all([get('a'), get('a'), get('b')])", expected: "fetcher: 'a', 'b'" },
    base_code: 'function dedupe(fetcher) {\n  // your code here\n}\n\nmodule.exports = dedupe;\n',
    test_cases: [
      { name: 'shares a running call', stdin: '{"waves":[["a","a","b"],["a"]]}', expected_output: '{"calls":["a","b","a"],"results":[["a#1","a#1","b#1"],["a#2"]]}', is_hidden: false },
      { name: 'different keys', stdin: '{"waves":[["a","b","c"]]}', expected_output: '{"calls":["a","b","c"],"results":[["a#1","b#1","c#1"]]}', is_hidden: false },
      { name: 'a settled call is not cached', stdin: '{"waves":[["a"],["a"],["a"]]}', expected_output: '{"calls":["a","a","a"],"results":[["a#1"],["a#2"],["a#3"]]}', is_hidden: false },
      { name: 'a failed call is not cached', stdin: '{"waves":[["x","x"],["x"]],"failFirst":true}', expected_output: '{"calls":["x","x"],"results":[["error: x","error: x"],["x#2"]]}', is_hidden: false },
      { name: 'interleaved keys', stdin: '{"waves":[["a","b","a","b"],["b"]]}', expected_output: '{"calls":["a","b","b"],"results":[["a#1","b#1","a#1","b#1"],["b#2"]]}', is_hidden: true },
    ],
  }),
  code({
    slug: 'exam-intermediate-user-controller', title: 'Controller yang memetakan error', tags: ['express'],
    description:
      'Tulis makeUserController(service) yang mengembalikan handler (req, res, next). Handler memanggil service.getById(req.params.id), yang mengembalikan Promise berisi user atau reject dengan error yang bisa punya properti code.',
    requirements: [
      'Jika berhasil, balas 200 dengan object user.',
      "Error dengan code 'NOT_FOUND' dibalas 404 dengan { error: message }.",
      "Error dengan code 'INVALID' dibalas 400 dengan { error: message }.",
      'Error lain diteruskan ke next tanpa mengirim respons.',
    ],
    sample: { request: "GET /users/9 // getById -> reject { code: 'NOT_FOUND' }", expected: '404 { "error": "..." }' },
    base_code: 'function makeUserController(service) {\n  // your code here\n}\n\nmodule.exports = makeUserController;\n',
    test_cases: [
      { name: 'found', stdin: '1', expected_output: '200:Ayu', is_hidden: false },
      { name: 'not found', stdin: 'missing', expected_output: '404', is_hidden: false },
      { name: 'invalid input', stdin: 'bad', expected_output: '400', is_hidden: false },
      { name: 'unexpected error', stdin: 'down', expected_output: 'next:db down', is_hidden: false },
      { name: 'another user', stdin: '2', expected_output: '200:Budi', is_hidden: true },
    ],
  }),
  code({
    slug: 'exam-intermediate-rate-limit', title: 'Middleware pembatas request', tags: ['express'],
    description:
      'Tulis rateLimit({ limit, windowMs, now }) yang mengembalikan middleware (req, res, next). now() mengembalikan waktu saat ini dalam milidetik. Setiap req.ip boleh mengirim paling banyak limit request dalam satu jendela waktu.',
    requirements: [
      'Jendela sebuah ip dimulai pada request pertamanya.',
      'Jendela baru dimulai ketika now() - awal jendela sudah mencapai windowMs.',
      'Request dalam batas diteruskan dengan next().',
      'Request di atas batas dibalas 429 dengan { error } tanpa memanggil next().',
    ],
    sample: { request: 'rateLimit({ limit: 2, windowMs: 1000, now }) // 3 x ip "a"', expected: 'next, next, 429' },
    base_code: 'function rateLimit({ limit, windowMs, now }) {\n  // your code here\n}\n\nmodule.exports = rateLimit;\n',
    test_cases: [
      { name: 'blocks the third request', stdin: '{"limit":2,"windowMs":1000,"requests":[["a",0],["a",10],["a",20],["b",30],["a",1000]]}', expected_output: 'next,next,429,next,next', is_hidden: false },
      { name: 'limit of one', stdin: '{"limit":1,"windowMs":100,"requests":[["a",0],["a",1],["a",2]]}', expected_output: 'next,429,429', is_hidden: false },
      { name: 'each ip counts alone', stdin: '{"limit":1,"windowMs":100,"requests":[["a",0],["b",0],["a",0],["b",0]]}', expected_output: 'next,next,429,429', is_hidden: false },
      { name: 'window does not slide', stdin: '{"limit":2,"windowMs":100,"requests":[["a",0],["a",90],["a",100],["a",110],["a",120]]}', expected_output: 'next,next,next,next,429', is_hidden: false },
      { name: 'window starts at first request', stdin: '{"limit":1,"windowMs":100,"requests":[["a",50],["a",120],["a",150],["a",249],["a",250]]}', expected_output: 'next,429,next,429,next', is_hidden: true },
    ],
  }),
  code({
    slug: 'exam-intermediate-latest-only', title: 'Hanya hasil pencarian terbaru', tags: ['react'],
    description:
      'Tulis latestOnly(fetcher) yang mengembalikan fungsi (query) => Promise, untuk mencegah respons lama menimpa hasil baru. fetcher(query) mengembalikan Promise berisi hasil.',
    requirements: [
      'Panggilan yang masih terbaru saat selesai menghasilkan { stale: false, value }.',
      'Panggilan yang sudah disusul panggilan lain menghasilkan { stale: true }, walaupun fetcher-nya gagal.',
      'Jika panggilan terbaru gagal, Promise-nya reject dengan error tersebut.',
    ],
    sample: { request: "search('q0') // 30 ms\nsearch('q1') // 10 ms", expected: "{ stale: true }, { stale: false, value: 'q1' }" },
    base_code: 'function latestOnly(fetcher) {\n  // your code here\n}\n\nmodule.exports = latestOnly;\n',
    test_cases: [
      { name: 'older call resolves last', stdin: '{"delays":[30,10]}', expected_output: '[{"stale":true},{"stale":false,"value":"q1"}]', is_hidden: false },
      { name: 'older call resolves first', stdin: '{"delays":[10,30]}', expected_output: '[{"stale":true},{"stale":false,"value":"q1"}]', is_hidden: false },
      { name: 'single call', stdin: '{"delays":[10]}', expected_output: '[{"stale":false,"value":"q0"}]', is_hidden: false },
      { name: 'older failure is stale', stdin: '{"delays":[30,10],"fail":[0]}', expected_output: '[{"stale":true},{"stale":false,"value":"q1"}]', is_hidden: false },
      { name: 'newest failure rejects', stdin: '{"delays":[10,20,5],"fail":[2]}', expected_output: '[{"stale":true},{"stale":true},"rejected: q2"]', is_hidden: true },
    ],
  }),
  code({
    slug: 'exam-intermediate-ttl-cache', title: 'Cache data dengan masa berlaku', tags: ['react'],
    description:
      'Tulis createCache({ ttlMs, now }) yang mengembalikan { set(key, data), get(key), staleKeys() } untuk menyimpan data server. now() mengembalikan waktu saat ini dalam milidetik.',
    requirements: [
      'get mengembalikan { data, stale }, atau null jika key belum pernah disimpan.',
      'Data menjadi stale ketika umurnya sudah mencapai ttlMs.',
      'set pada key yang sama mengganti data dan memulai umurnya dari awal.',
      'staleKeys mengembalikan semua key yang datanya sudah stale.',
    ],
    sample: { request: "set('/a', 1) // t = 0\nget('/a') // t = 100, ttlMs = 100", expected: '{ data: 1, stale: true }' },
    base_code: 'function createCache({ ttlMs, now }) {\n  // your code here\n}\n\nmodule.exports = createCache;\n',
    test_cases: [
      { name: 'fresh then stale', stdin: '{"ttlMs":100,"ops":[["set","/a",1,0],["get","/a",50],["get","/a",100],["staleKeys",120]]}', expected_output: '[{"data":1,"stale":false},{"data":1,"stale":true},["/a"]]', is_hidden: false },
      { name: 'unknown key', stdin: '{"ttlMs":100,"ops":[["get","/x",0],["staleKeys",500]]}', expected_output: '[null,[]]', is_hidden: false },
      { name: 'set again refreshes', stdin: '{"ttlMs":100,"ops":[["set","/a",1,0],["set","/a",2,90],["get","/a",150]]}', expected_output: '[{"data":2,"stale":false}]', is_hidden: false },
      { name: 'only the old key is stale', stdin: '{"ttlMs":100,"ops":[["set","/a",1,0],["set","/b",2,80],["staleKeys",120]]}', expected_output: '[["/a"]]', is_hidden: false },
      { name: 'zero is stored', stdin: '{"ttlMs":100,"ops":[["set","/z",0,0],["get","/z",99],["staleKeys",99]]}', expected_output: '[{"data":0,"stale":false},[]]', is_hidden: true },
    ],
  }),
];
