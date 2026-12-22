/**
 * Ujian akhir jalur New: 2 pilihan ganda per modul dan 2 soal kode per langkah.
 * Soal tidak boleh mengulang soal diagnostik, kuis modul, atau contoh kode
 * modul. Urutan array = urutan tampil dalam tingkat kesulitan yang sama.
 */
import { examCode, examMcq } from './helpers.js';

const KEYS = ['a', 'b', 'c', 'd'];
const options = (...texts) => texts.map((text, i) => ({ key: KEYS[i], text }));

/** One multiple-choice item; slug, topic and Bloom level follow the module it covers. */
const mcq = (module, letter, topic, bloom_level, title, description, opts, correct_answer) =>
  examMcq('new', {
    slug: `exam-new-m${String(module).padStart(2, '0')}-${letter}`,
    title, description, difficulty: 'easy', bloom_level, tags: [topic],
    options: options(...opts), correct_answer,
  });

const code = (q) => examCode('new', { difficulty: 'medium', ...q });

export const newExam = [
  mcq(1, 'a', 'javascript', 'remember', 'Nilai awal variabel',
    'Apa nilai variabel yang dibuat dengan let tetapi belum diberi nilai apa pun?',
    ['null', 'undefined', '0', 'String kosong'], 'b'),
  mcq(1, 'b', 'javascript', 'remember', 'Tipe hasil perbandingan',
    'Tipe data apa yang dihasilkan oleh ekspresi 3 > 1?',
    ['boolean', 'number', 'string', 'object'], 'a'),
  mcq(2, 'a', 'javascript', 'remember', 'Kode setelah return',
    'Di dalam sebuah fungsi, apa yang terjadi pada baris di bawah return yang sudah dijalankan?',
    ['Tetap dijalankan seperti biasa', 'Dijalankan setelah nilai dikembalikan', 'Tidak dijalankan karena return menghentikan fungsi', 'Memicu error saat fungsi dipanggil'], 'c'),
  mcq(2, 'b', 'javascript', 'remember', 'Parameter default',
    'function harga(nilai, pajak = 10) { return nilai + pajak; }\n\nApa hasil harga(100, 0)?',
    ['110', '0', 'undefined', '100'], 'd'),
  mcq(3, 'a', 'javascript', 'understand', 'Kesamaan object',
    'const a = { id: 1 };\nconst b = a;\n\nApa hasil a === b, dan mengapa?',
    ['false, karena dua object selalu dianggap berbeda', 'true, karena keduanya menunjuk object yang sama', 'true, karena === memeriksa isi object satu per satu', 'Error, karena object tidak bisa dibandingkan'], 'b'),
  mcq(3, 'b', 'javascript', 'understand', 'Memeriksa array',
    'Mana cara yang tepat untuk memeriksa apakah sebuah nilai adalah array?',
    ["typeof nilai === 'array'", 'nilai === []', 'Array.isArray(nilai)', "typeof nilai === 'list'"], 'c'),
  mcq(4, 'a', 'dom', 'apply', 'Mengganti teks elemen',
    'Halaman memiliki <p class="pesan">Menunggu</p>. Mana kode yang mengganti teksnya menjadi "Selesai"?',
    ["document.querySelector('.pesan').textContent = 'Selesai';", "document.querySelector('pesan').textContent = 'Selesai';", "document.getElementById('.pesan').textContent = 'Selesai';", "document.querySelector('.pesan') = 'Selesai';"], 'a'),
  mcq(4, 'b', 'dom', 'apply', 'Menyalakan dan mematikan class',
    'Sebuah tombol harus mendapat class aktif saat diklik, dan kehilangan class itu saat diklik lagi. Mana yang tepat di dalam listener?',
    ["tombol.classList.add('aktif')", "tombol.classList = 'aktif'", "tombol.classList.toggle('aktif')", "tombol.className.toggle('aktif')"], 'c'),
  mcq(5, 'a', 'array-methods', 'understand', 'Mencari satu data',
    'Kamu membutuhkan satu object pengguna dengan id tertentu dari sebuah array pengguna. Method mana yang paling tepat?',
    ['map', 'filter', 'forEach', 'find'], 'd'),
  mcq(5, 'b', 'array-methods', 'understand', 'Array asal setelah dirangkai',
    'const angka = [1, 2, 3];\nconst hasil = angka.filter((n) => n > 0).map((n) => n + 1);\n\nApa isi angka setelah kode ini berjalan?',
    ['[2, 3, 4]', '[1, 2, 3]', '[]', 'undefined'], 'b'),
  mcq(6, 'a', 'array-methods', 'apply', 'Menghitung tugas selesai',
    'Array tugas berisi object seperti { selesai: true }. Mana yang menghitung jumlah tugas yang selesai?',
    ['tugas.reduce((n, t) => t.selesai, 0)', 'tugas.reduce((n, t) => n + 1)', 'tugas.reduce((n, t) => { n + 1; }, 0)', 'tugas.reduce((n, t) => n + (t.selesai ? 1 : 0), 0)'], 'd'),
  mcq(6, 'b', 'array-methods', 'apply', 'Menambah item ke daftar',
    'Kamu ingin menambahkan satu nama sebagai <li> baru ke <ul id="hasil">. Mana langkah yang benar?',
    ['Buat li dengan createElement, isi textContent-nya, lalu append ke ul', 'Isi ul.textContent dengan nama tersebut', "Panggil querySelector('li').append(ul)", 'Isi ul.innerHTML dengan nama tanpa elemen li'], 'a'),

  code({
    slug: 'exam-new-grade-labels', title: 'Ubah nilai menjadi huruf',
    bloom_level: 'understand', tags: ['javascript'],
    description:
      'Tulis gradeLabels(scores) yang menerima array teks berisi nilai dan mengembalikan array huruf dengan urutan yang sama.',
    requirements: [
      "Nilai 80 ke atas menjadi 'A', nilai 60 sampai di bawah 80 menjadi 'B', selain itu 'C'.",
      "Teks kosong, teks berisi spasi saja, atau teks yang bukan angka menjadi 'invalid'.",
    ],
    sample: { request: "gradeLabels(['90', '60', 'abc', ''])", expected: "['A', 'B', 'invalid', 'invalid']" },
    base_code: 'function gradeLabels(scores) {\n  // your code here\n}\n\nmodule.exports = gradeLabels;\n',
    test_cases: [
      { name: 'mixed scores', stdin: '["90","60","45"]', expected_output: '["A","B","C"]', is_hidden: false },
      { name: 'boundaries', stdin: '["80","79","60","59"]', expected_output: '["A","B","B","C"]', is_hidden: false },
      { name: 'not a number', stdin: '["abc","","90"]', expected_output: '["invalid","invalid","A"]', is_hidden: false },
      { name: 'empty array', stdin: '[]', expected_output: '[]', is_hidden: false },
      { name: 'spaces only', stdin: '["   ","0"]', expected_output: '["invalid","C"]', is_hidden: true },
    ],
  }),
  code({
    slug: 'exam-new-wrong-types', title: 'Periksa tipe isian form',
    bloom_level: 'understand', tags: ['javascript'],
    description:
      'Tulis wrongTypes(form) yang mengembalikan nama field yang tipenya salah. Tipe yang benar: name berupa string, age berupa number, dan active berupa boolean.',
    requirements: [
      'Kembalikan nama field dalam urutan name, age, active.',
      'Field yang tidak ada dianggap tipenya salah.',
      'Jika semua benar, kembalikan array kosong.',
    ],
    sample: { request: "wrongTypes({ name: 'Ayu', age: '20', active: true })", expected: "['age']" },
    base_code: 'function wrongTypes(form) {\n  // your code here\n}\n\nmodule.exports = wrongTypes;\n',
    test_cases: [
      { name: 'all correct', stdin: '{"name":"Ayu","age":20,"active":true}', expected_output: '[]', is_hidden: false },
      { name: 'age is a string', stdin: '{"name":"Ayu","age":"20","active":true}', expected_output: '["age"]', is_hidden: false },
      { name: 'missing field', stdin: '{"name":"Budi","age":30}', expected_output: '["active"]', is_hidden: false },
      { name: 'everything wrong', stdin: '{"name":1,"age":"x","active":"yes"}', expected_output: '["name","age","active"]', is_hidden: false },
      { name: 'empty values', stdin: '{"name":"","age":null,"active":0}', expected_output: '["age","active"]', is_hidden: true },
    ],
  }),
  code({
    slug: 'exam-new-mark-done', title: 'Tandai item yang selesai',
    bloom_level: 'apply', tags: ['dom'],
    description:
      'Tulis markDone(root, done). root berisi beberapa elemen li dan satu elemen dengan id info. done adalah array teks item yang sudah selesai.',
    requirements: [
      "Ambil semua item dengan root.querySelectorAll('li') dan tambahkan class done pada li yang teksnya ada di done.",
      "Isi textContent elemen root.querySelector('#info') dengan jumlah item yang ditandai.",
      "Jika tidak ada item yang ditandai, isi #info dengan teks 'Belum ada'.",
    ],
    sample: { request: "markDone(root, ['b']) // li: a, b", expected: "li 'b' -> class 'done', #info = '1'" },
    base_code: 'function markDone(root, done) {\n  // your code here\n}\n\nmodule.exports = markDone;\n',
    test_cases: [
      { name: 'one item done', stdin: '{"items":["a","b"],"done":["b"]}', expected_output: '{"done":["b"],"info":"1"}', is_hidden: false },
      { name: 'two items done', stdin: '{"items":["a","b","c"],"done":["a","c"]}', expected_output: '{"done":["a","c"],"info":"2"}', is_hidden: false },
      { name: 'nothing done', stdin: '{"items":["a"],"done":[]}', expected_output: '{"done":[],"info":"Belum ada"}', is_hidden: false },
      { name: 'no items', stdin: '{"items":[],"done":["a"]}', expected_output: '{"done":[],"info":"Belum ada"}', is_hidden: false },
      { name: 'unknown item', stdin: '{"items":["a","b"],"done":["z"]}', expected_output: '{"done":[],"info":"Belum ada"}', is_hidden: true },
    ],
  }),
  code({
    slug: 'exam-new-click-counter', title: 'Penghitung klik dengan batas',
    bloom_level: 'apply', tags: ['dom'],
    description:
      'Tulis setupCounter(root, limit). root berisi tombol dengan id add dan elemen dengan id count yang awalnya berisi 0. Setiap klik tombol menaikkan angka sampai batas limit.',
    requirements: [
      "Pasang listener dengan addEventListener('click', ...) pada root.querySelector('#add').",
      "Setiap klik menaikkan angka di textContent root.querySelector('#count') sebanyak satu.",
      'Saat angka mencapai limit, set properti disabled tombol menjadi true.',
    ],
    sample: { request: 'setupCounter(root, 2) // + 3 x click', expected: "#count = '2', #add disabled = true" },
    base_code: 'function setupCounter(root, limit) {\n  // your code here\n}\n\nmodule.exports = setupCounter;\n',
    test_cases: [
      { name: 'stops at the limit', stdin: '{"limit":2,"clicks":3}', expected_output: '{"count":"2","disabled":true}', is_hidden: false },
      { name: 'below the limit', stdin: '{"limit":5,"clicks":3}', expected_output: '{"count":"3","disabled":false}', is_hidden: false },
      { name: 'no clicks yet', stdin: '{"limit":3,"clicks":0}', expected_output: '{"count":"0","disabled":false}', is_hidden: false },
      { name: 'limit of one', stdin: '{"limit":1,"clicks":1}', expected_output: '{"count":"1","disabled":true}', is_hidden: false },
      { name: 'many extra clicks', stdin: '{"limit":3,"clicks":10}', expected_output: '{"count":"3","disabled":true}', is_hidden: true },
    ],
  }),
  code({
    slug: 'exam-new-top-scorer', title: 'Rangkum nilai peserta',
    bloom_level: 'apply', tags: ['array-methods'],
    description:
      'Tulis summarize(students) yang menerima array { name, score } dan mengembalikan { passed, top }.',
    requirements: [
      'passed berisi name peserta dengan score 60 ke atas, sesuai urutan input.',
      'top berisi name peserta dengan score tertinggi; jika sama, ambil yang muncul lebih dulu.',
      'Untuk array kosong, kembalikan { passed: [], top: null }.',
    ],
    sample: {
      request: "summarize([{ name: 'Ayu', score: 80 }, { name: 'Budi', score: 50 }])",
      expected: "{ passed: ['Ayu'], top: 'Ayu' }",
    },
    base_code: 'function summarize(students) {\n  // your code here\n}\n\nmodule.exports = summarize;\n',
    test_cases: [
      { name: 'one passes', stdin: '[{"name":"Ayu","score":80},{"name":"Budi","score":50}]', expected_output: '{"passed":["Ayu"],"top":"Ayu"}', is_hidden: false },
      { name: 'all pass', stdin: '[{"name":"A","score":60},{"name":"B","score":95},{"name":"C","score":70}]', expected_output: '{"passed":["A","B","C"],"top":"B"}', is_hidden: false },
      { name: 'nobody passes', stdin: '[{"name":"A","score":10},{"name":"B","score":20}]', expected_output: '{"passed":[],"top":"B"}', is_hidden: false },
      { name: 'empty array', stdin: '[]', expected_output: '{"passed":[],"top":null}', is_hidden: false },
      { name: 'tie on top', stdin: '[{"name":"X","score":59},{"name":"Y","score":60},{"name":"Z","score":60}]', expected_output: '{"passed":["Y","Z"],"top":"Y"}', is_hidden: true },
    ],
  }),
  code({
    slug: 'exam-new-merge-by-id', title: 'Gabungkan dua daftar berdasarkan id',
    bloom_level: 'apply', tags: ['array-methods'],
    description:
      'Tulis mergeById(oldList, newList) yang menggabungkan dua array object ber-id menjadi satu array.',
    requirements: [
      'Jika id yang sama ada di kedua daftar, pakai object dari newList.',
      'Urutan hasil: urutan oldList, lalu id baru sesuai urutan newList.',
      'Jangan mengubah kedua array input.',
    ],
    sample: {
      request: "mergeById([{ id: 1, v: 'a' }], [{ id: 1, v: 'b' }, { id: 2, v: 'c' }])",
      expected: "[{ id: 1, v: 'b' }, { id: 2, v: 'c' }]",
    },
    base_code: 'function mergeById(oldList, newList) {\n  // your code here\n}\n\nmodule.exports = mergeById;\n',
    test_cases: [
      { name: 'replace and add', stdin: '{"oldList":[{"id":1,"v":"a"}],"newList":[{"id":1,"v":"b"},{"id":2,"v":"c"}]}', expected_output: '[{"id":1,"v":"b"},{"id":2,"v":"c"}]', is_hidden: false },
      { name: 'no overlap', stdin: '{"oldList":[{"id":1,"v":"a"}],"newList":[{"id":2,"v":"b"}]}', expected_output: '[{"id":1,"v":"a"},{"id":2,"v":"b"}]', is_hidden: false },
      { name: 'empty old list', stdin: '{"oldList":[],"newList":[{"id":3,"v":"x"}]}', expected_output: '[{"id":3,"v":"x"}]', is_hidden: false },
      { name: 'empty new list', stdin: '{"oldList":[{"id":1,"v":"a"}],"newList":[]}', expected_output: '[{"id":1,"v":"a"}]', is_hidden: false },
      { name: 'keeps old order', stdin: '{"oldList":[{"id":2,"v":"a"},{"id":1,"v":"b"}],"newList":[{"id":1,"v":"B"},{"id":3,"v":"c"},{"id":2,"v":"A"}]}', expected_output: '[{"id":2,"v":"A"},{"id":1,"v":"B"},{"id":3,"v":"c"}]', is_hidden: true },
    ],
  }),
];
