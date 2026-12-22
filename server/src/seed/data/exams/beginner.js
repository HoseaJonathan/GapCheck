/**
 * Ujian akhir jalur Beginner: 2 pilihan ganda per modul dan 2 soal kode per langkah.
 * Soal tidak boleh mengulang soal diagnostik, kuis modul, atau contoh kode
 * modul. Urutan array = urutan tampil dalam tingkat kesulitan yang sama.
 */
import { examCode, examMcq } from './helpers.js';

const KEYS = ['a', 'b', 'c', 'd'];
const options = (...texts) => texts.map((text, i) => ({ key: KEYS[i], text }));

/** One multiple-choice item; slug, topic and Bloom level follow the module it covers. */
const mcq = (module, letter, topic, bloom_level, title, description, opts, correct_answer) =>
  examMcq('beginner', {
    slug: `exam-beginner-m${String(module).padStart(2, '0')}-${letter}`,
    title, description, difficulty: 'easy', bloom_level, tags: [topic],
    options: options(...opts), correct_answer,
  });

const code = (q) => examCode('beginner', { difficulty: 'hard', bloom_level: 'apply', ...q });

export const beginnerExam = [
  mcq(1, 'a', 'async', 'understand', 'Nilai yang diteruskan .then',
    'Promise.resolve(2)\n  .then((x) => x + 1)\n  .then((x) => { x * 2; })\n  .then((x) => console.log(x));\n\nApa yang tercetak?',
    ['6', '3', 'undefined', '2'], 'c'),
  mcq(1, 'b', 'async', 'understand', 'Urutan di sekitar await',
    'async function f() {\n  console.log(1);\n  await null;\n  console.log(2);\n}\nf();\nconsole.log(3);\n\nApa urutan yang tercetak?',
    ['1, 3, 2', '1, 2, 3', '3, 1, 2', '2, 1, 3'], 'a'),
  mcq(2, 'a', 'async', 'understand', 'Rantai setelah .catch',
    "Promise.reject(new Error('x'))\n  .catch(() => 'pulih')\n  .then((v) => console.log(v));\n\nApa yang terjadi?",
    ["Tercetak 'x'", "Tercetak 'pulih'", 'Tercetak undefined', 'Muncul unhandled rejection'], 'b'),
  mcq(2, 'b', 'async', 'understand', 'Error di fungsi yang dipanggil',
    "async function kirim() {\n  await simpan(); // simpan() reject\n  console.log('terkirim');\n}\n\nPemanggil menulis await kirim() di dalam try/catch. Apa yang terjadi?",
    ["'terkirim' tercetak, lalu catch pemanggil berjalan", "'terkirim' tercetak dan error hilang", 'Proses berhenti walaupun pemanggil punya try/catch', "'terkirim' tidak tercetak, dan catch pemanggil menerima errornya"], 'd'),
  mcq(3, 'a', 'async', 'understand', 'Reject tanpa await',
    "try {\n  Promise.reject(new Error('a'));\n  console.log('lanjut');\n} catch (err) {\n  console.log('tangkap');\n}\n\nApa yang terjadi?",
    ["Hanya 'tangkap' yang tercetak", "'lanjut' tercetak, lalu reject-nya tidak tertangani", 'Tidak ada yang tercetak', "'lanjut' lalu 'tangkap' tercetak"], 'b'),
  mcq(3, 'b', 'async', 'understand', 'Membuat catch bekerja',
    'Di dalam blok try sebuah fungsi async tertulis ambil().then(olah); tetapi catch tidak pernah menerima errornya. Perubahan mana yang memperbaikinya?',
    ['Membungkus baris itu dengan setTimeout', 'Menambahkan blok finally setelah catch', 'Menulis await di depan ambil().then(olah)', 'Mengganti catch (err) menjadi catch tanpa parameter'], 'c'),
  mcq(4, 'a', 'async', 'apply', 'Hasil Promise.allSettled',
    "const hasil = await Promise.allSettled([\n  Promise.reject(new Error('a')),\n  Promise.resolve(1),\n]);\n\nApa nilai hasil[0].status dan hasil[1].value?",
    ["'rejected' dan 1", "'error' dan 1", 'Baris itu melempar error, jadi hasil tidak terisi', "'fulfilled' dan 1"], 'a'),
  mcq(4, 'b', 'async', 'apply', 'Kapan Promise.all gagal',
    'Promise.all menunggu a, b, dan c. b reject setelah 50 ms, sedangkan a dan c resolve setelah 100 ms. Apa yang terjadi?',
    ['Resolve setelah 100 ms dengan dua hasil', 'Reject setelah 100 ms dengan error dari b', 'Resolve setelah 50 ms dengan array kosong', 'Reject setelah sekitar 50 ms dengan error dari b'], 'd'),
  mcq(5, 'a', 'rest-api', 'understand', 'Parameter query berulang',
    'Client mengirim GET /cari?tag=js&tag=node. Apa nilai req.query.tag di Express?',
    ["'js'", "'node'", "['js', 'node']", "'js,node'"], 'c'),
  mcq(5, 'b', 'rest-api', 'understand', 'Method yang tidak cocok',
    "Aplikasi Express hanya punya app.delete('/notes/:id', handler). Client mengirim GET /notes/3. Apa yang terjadi?",
    ['handler tetap dijalankan', 'Express membalas 404 karena tidak ada rute GET yang cocok', 'Express membalas 200 dengan body kosong', 'Server berhenti dengan error'], 'b'),
  mcq(6, 'a', 'rest-api', 'apply', 'Angka dari query',
    "const page = Number(req.query.page ?? '1');\n\nUntuk GET /items?page=abc, pemeriksaan mana yang menolak nilainya?",
    ['!Number.isInteger(page) || page < 1', 'page === undefined', "page === 'abc'", 'page < 1'], 'a'),
  mcq(6, 'b', 'rest-api', 'apply', 'Parameter opsional yang ditolak',
    "const { sort } = req.query;\nif (sort !== 'asc' && sort !== 'desc') {\n  return res.status(400).json({ error: 'sort tidak valid' });\n}\n\nsort seharusnya opsional. Apa yang terjadi pada GET /items tanpa sort?",
    ["Lolos dan diurutkan 'asc'", 'Request menggantung tanpa respons', 'Express membalas 404', 'Ditolak 400, karena undefined juga bukan asc atau desc'], 'd'),
  mcq(7, 'a', 'rest-api', 'apply', 'Berhasil tanpa isi respons',
    'DELETE /notes/5 berhasil dan server tidak mengirim body apa pun. Status mana yang paling tepat?',
    ['201 Created', '404 Not Found', '204 No Content', '400 Bad Request'], 'c'),
  mcq(7, 'b', 'rest-api', 'apply', 'Perjalanan next(err)',
    "app.get('/a', (req, res, next) => next(new Error('x')));\napp.get('/b', (req, res) => res.send('b'));\napp.use((err, req, res, next) => res.status(500).send(err.message));\n\nApa yang terjadi pada GET /a?",
    ["Rute /b dijalankan dan membalas 'b'", "Middleware error membalas 500 dengan isi 'x'", 'Express membalas 404', 'Request menggantung'], 'b'),
  mcq(8, 'a', 'react', 'understand', 'Mengubah array di state',
    "const [items, setItems] = useState(['a']);\n\n// di dalam handler klik\nitems.push('b');\nsetItems(items);\n\nApa yang terjadi di layar?",
    ['Tidak diperbarui, karena array yang diberikan masih array yang sama', 'Diperbarui dan menampilkan dua item', 'React melempar error saat push', 'Item lama hilang dan hanya b yang tampil'], 'a'),
  mcq(8, 'b', 'react', 'understand', 'Dua kali setter',
    'count bernilai 0. Handler klik menjalankan:\n\nsetCount(count + 1);\nsetCount(count + 1);\n\nBerapa nilai count pada render berikutnya?',
    ['0', '2', 'Error', '1'], 'd'),
  mcq(9, 'a', 'react', 'apply', 'Kapan efek berjalan lagi',
    'useEffect(() => { cari(kataKunci); }, [kataKunci]);\n\nKapan efek ini berjalan?',
    ['Setelah setiap render', 'Hanya sekali setelah komponen tampil', 'Setelah render pertama dan setiap kali kataKunci berubah', 'Hanya ketika komponen dilepas'], 'c'),
  mcq(9, 'b', 'react', 'apply', 'Membersihkan timer',
    'useEffect(() => {\n  const id = setInterval(perbarui, 1000);\n  // ...\n}, []);\n\nBaris mana yang harus menggantikan // ... agar timer berhenti saat komponen dilepas?',
    ['clearInterval(id);', 'return () => clearInterval(id);', 'return clearInterval(id);', 'return id;'], 'b'),

  code({
    slug: 'exam-beginner-user-orders', title: 'Ambil user lalu pesanannya', tags: ['async'],
    description:
      'Tulis getUserOrders(api, userId). api.getUser(userId) mengembalikan Promise berisi nama user, dan api.getOrders(userId) mengembalikan Promise berisi array pesanan. Hasil fungsi: { user, orders, error }.',
    requirements: [
      'Panggil getOrders hanya setelah getUser berhasil.',
      'Jika keduanya berhasil, error bernilai null.',
      'Jika getOrders gagal, orders menjadi array kosong dan error berisi message dari error itu.',
      'Jika getUser gagal, biarkan fungsi reject dengan error tersebut.',
    ],
    sample: { request: 'await getUserOrders(api, 1) // getOrders -> reject', expected: "{ user: 'Ayu', orders: [], error: 'orders down' }" },
    base_code: 'async function getUserOrders(api, userId) {\n  // your code here\n}\n\nmodule.exports = getUserOrders;\n',
    test_cases: [
      { name: 'both succeed', stdin: '{"userFails":false,"ordersFail":false}', expected_output: '{"calls":["getUser:1","getOrders:1"],"outcome":{"user":"Ayu","orders":["buku","pena"],"error":null}}', is_hidden: false },
      { name: 'orders fail', stdin: '{"userFails":false,"ordersFail":true}', expected_output: '{"calls":["getUser:1","getOrders:1"],"outcome":{"user":"Ayu","orders":[],"error":"orders down"}}', is_hidden: false },
      { name: 'user fails', stdin: '{"userFails":true,"ordersFail":false}', expected_output: '{"calls":["getUser:1"],"outcome":"rejected: user down"}', is_hidden: false },
      { name: 'both would fail', stdin: '{"userFails":true,"ordersFail":true}', expected_output: '{"calls":["getUser:1"],"outcome":"rejected: user down"}', is_hidden: false },
      { name: 'another user id', stdin: '{"userFails":false,"ordersFail":false,"userId":7}', expected_output: '{"calls":["getUser:7","getOrders:7"],"outcome":{"user":"Ayu","orders":["buku","pena"],"error":null}}', is_hidden: true },
    ],
  }),
  code({
    slug: 'exam-beginner-promisify', title: 'Ubah callback menjadi Promise', tags: ['async'],
    description:
      'Tulis toPromise(fn). fn memakai callback gaya Node sebagai argumen terakhir, yaitu callback(err, value). toPromise mengembalikan fungsi baru yang menerima argumen lain dan mengembalikan Promise.',
    requirements: [
      'Semua argumen fungsi baru diteruskan ke fn, diikuti callback.',
      'Jika err terisi, Promise reject dengan err.',
      'Jika tidak ada err, Promise resolve dengan value, termasuk ketika value bernilai 0.',
    ],
    sample: { request: 'await toPromise(add)(2, 3) // add(a, b, callback)', expected: '5' },
    base_code: 'function toPromise(fn) {\n  // your code here\n}\n\nmodule.exports = toPromise;\n',
    test_cases: [
      { name: 'resolves with the value', stdin: '{"mode":"ok","args":[2,3]}', expected_output: 'resolved: 5', is_hidden: false },
      { name: 'rejects with the error', stdin: '{"mode":"fail","args":[2,3]}', expected_output: 'rejected: boom', is_hidden: false },
      { name: 'zero still resolves', stdin: '{"mode":"ok","args":[0,0]}', expected_output: 'resolved: 0', is_hidden: false },
      { name: 'one argument', stdin: '{"mode":"ok","args":[9]}', expected_output: 'resolved: 9', is_hidden: false },
      { name: 'many arguments', stdin: '{"mode":"ok","args":[1,2,3,4]}', expected_output: 'resolved: 10', is_hidden: true },
    ],
  }),
  code({
    slug: 'exam-beginner-create-todo', title: 'Handler membuat todo', tags: ['rest-api'],
    description:
      'Tulis handler createTodo(req, res) untuk POST /todos. Data baru ada di req.body, berisi title dan done. Todo yang dibuat selalu mendapat id 1.',
    requirements: [
      'title wajib berupa string yang tidak kosong setelah di-trim; jika tidak, balas 400 dengan { error, field: "title" }.',
      'done boleh tidak dikirim (default false); jika dikirim dan bukan boolean, balas 400 dengan { error, field: "done" }.',
      'Jika valid, balas 201 dengan { id: 1, title, done }, dengan title yang sudah di-trim.',
    ],
    sample: { request: 'POST /todos { "title": "Belajar" }', expected: '201 { "id": 1, "title": "Belajar", "done": false }' },
    base_code: 'function createTodo(req, res) {\n  // your code here\n}\n\nmodule.exports = createTodo;\n',
    test_cases: [
      { name: 'valid title', stdin: '{"title":"Belajar"}', expected_output: '201:{"id":1,"title":"Belajar","done":false}', is_hidden: false },
      { name: 'blank title', stdin: '{"title":"   "}', expected_output: '400:title', is_hidden: false },
      { name: 'done is kept and title trimmed', stdin: '{"title":"  Lari  ","done":true}', expected_output: '201:{"id":1,"title":"Lari","done":true}', is_hidden: false },
      { name: 'done is not a boolean', stdin: '{"title":"Tidur","done":"yes"}', expected_output: '400:done', is_hidden: false },
      { name: 'title is a number', stdin: '{"title":42}', expected_output: '400:title', is_hidden: true },
    ],
  }),
  code({
    slug: 'exam-beginner-get-item', title: 'Handler mengambil satu item', tags: ['rest-api'],
    description:
      'Tulis makeGetItem(items) yang mengembalikan handler (req, res) untuk GET /items/:id. items adalah array { id, name } dengan id berupa number.',
    requirements: [
      'Jika req.params.id bukan bilangan bulat positif, balas 400 dengan { error }.',
      'Jika tidak ada item dengan id tersebut, balas 404 dengan { error }.',
      'Jika ada, balas 200 dengan item tersebut.',
    ],
    sample: { request: 'GET /items/2', expected: '200 { "id": 2, "name": "Buku" }' },
    base_code: 'function makeGetItem(items) {\n  // your code here\n}\n\nmodule.exports = makeGetItem;\n',
    test_cases: [
      { name: 'existing item', stdin: '2', expected_output: '200:{"id":2,"name":"Buku"}', is_hidden: false },
      { name: 'not a number', stdin: 'abc', expected_output: '400:error', is_hidden: false },
      { name: 'unknown id', stdin: '9', expected_output: '404:error', is_hidden: false },
      { name: 'zero', stdin: '0', expected_output: '400:error', is_hidden: false },
      { name: 'decimal id', stdin: '1.5', expected_output: '400:error', is_hidden: true },
    ],
  }),
  code({
    slug: 'exam-beginner-request-reducer', title: 'Reducer status request', tags: ['react'],
    description:
      'Tulis requestReducer(state, action) untuk useReducer. state berbentuk { status, data, error } dan dimulai dari { status: "idle", data: null, error: null }.',
    requirements: [
      "Aksi { type: 'start' } membuat status 'loading' dan error null; data tetap.",
      "Aksi { type: 'success', data } membuat status 'success', mengisi data, dan error null.",
      "Aksi { type: 'failure', error } membuat status 'error' dan mengisi error; data tetap.",
      'Jangan mengubah state lama; untuk aksi lain, kembalikan state yang sama.',
    ],
    sample: { request: "start -> success (data: [1])", expected: "{ status: 'success', data: [1], error: null }" },
    base_code: 'function requestReducer(state, action) {\n  // your code here\n}\n\nmodule.exports = requestReducer;\n',
    test_cases: [
      { name: 'loads data', stdin: '[{"type":"start"},{"type":"success","data":[1]}]', expected_output: '{"data":[1],"error":null,"status":"success"}', is_hidden: false },
      { name: 'loading state', stdin: '[{"type":"start"}]', expected_output: '{"data":null,"error":null,"status":"loading"}', is_hidden: false },
      { name: 'failure', stdin: '[{"type":"start"},{"type":"failure","error":"mati"}]', expected_output: '{"data":null,"error":"mati","status":"error"}', is_hidden: false },
      { name: 'failure keeps data', stdin: '[{"type":"success","data":[1]},{"type":"start"},{"type":"failure","error":"mati"}]', expected_output: '{"data":[1],"error":"mati","status":"error"}', is_hidden: false },
      { name: 'retry after failure, unknown action', stdin: '[{"type":"success","data":[2]},{"type":"failure","error":"a"},{"type":"start"},{"type":"lain"}]', expected_output: '{"data":[2],"error":null,"status":"loading"}', is_hidden: true },
    ],
  }),
  code({
    slug: 'exam-beginner-view-model', title: 'Data tampilan daftar pencarian', tags: ['react'],
    description:
      'Tulis viewModel(items, query) yang menghitung apa yang harus dirender sebuah daftar pencarian. items adalah array teks atau belum ada. Hasilnya { items, message }.',
    requirements: [
      "Jika items null atau undefined, kembalikan items kosong dengan message 'Memuat...'.",
      'Cocokkan query sebagai bagian teks, tanpa membedakan huruf besar dan kecil, setelah query di-trim.',
      "Jika tidak ada yang cocok, message berisi 'Tidak ada hasil'; jika ada, message null.",
    ],
    sample: { request: "viewModel(['Apel', 'Jeruk'], ' ap ')", expected: "{ items: ['Apel'], message: null }" },
    base_code: 'function viewModel(items, query) {\n  // your code here\n}\n\nmodule.exports = viewModel;\n',
    test_cases: [
      { name: 'trimmed case-insensitive match', stdin: '{"items":["Apel","Jeruk"],"query":" ap "}', expected_output: '{"items":["Apel"],"message":null}', is_hidden: false },
      { name: 'still loading', stdin: '{"query":"a"}', expected_output: '{"items":[],"message":"Memuat..."}', is_hidden: false },
      { name: 'no match', stdin: '{"items":["Apel"],"query":"zz"}', expected_output: '{"items":[],"message":"Tidak ada hasil"}', is_hidden: false },
      { name: 'empty query shows all', stdin: '{"items":["Apel","Jeruk"],"query":""}', expected_output: '{"items":["Apel","Jeruk"],"message":null}', is_hidden: false },
      { name: 'uppercase query', stdin: '{"items":["Apel","Jeruk"],"query":"AP"}', expected_output: '{"items":["Apel"],"message":null}', is_hidden: false },
      { name: 'empty list', stdin: '{"items":[],"query":""}', expected_output: '{"items":[],"message":"Tidak ada hasil"}', is_hidden: true },
    ],
  }),
];
