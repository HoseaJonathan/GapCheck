import { en as q, id as qId } from './content/questions.js';
import { en as m1 } from './content/modules1.js';
import { en as m2 } from './content/modules2.js';
import { en as m3 } from './content/modules3.js';
import { en as m4 } from './content/modules4.js';
import { en as m5 } from './content/modules5.js';
import { en as xNew } from './content/exam-new.js';
import { en as xBeginner } from './content/exam-beginner.js';
import { en as xIntermediate } from './content/exam-intermediate.js';

/*
 * Translation of text that is written by the server (module material, questions, path
 * descriptions, generated sentences). The server sends one fixed language per string; this
 * layer swaps it for the other language on the client, so switching languages never calls
 * the API and never changes stored data.
 *
 * - Seeded text is looked up by a hash of the source string (`hash`), so the dictionaries
 *   don't repeat the long source text.
 * - Sentences the server builds from numbers/names are matched by the patterns below.
 * - Text with no entry is shown unchanged (code, identifiers, source titles).
 */
export const hash = (s) => {
  let x = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 0x01000193) >>> 0; }
  return x.toString(36);
};

// Indonesian source text -> English, by hash.
const EN_BY_HASH = { ...q, ...m1, ...m2, ...m3, ...m4, ...m5, ...xNew, ...xBeginner, ...xIntermediate };
// English source text -> Indonesian, by hash.
const ID_BY_HASH = { ...qId };

// Fixed Indonesian sentences from the server (and a few from the client), keyed by the exact text.
const EN_EXACT = {
  'Kode crash pada kasus uji tersembunyi.': 'The code crashed on a hidden test case.',
  'Kode berhenti dengan error tanpa pesan.': 'The code stopped with an error that has no message.',
  'Mulai dengan asesmen diagnostik.': 'Start with the diagnostic assessment.',
  'Kamu sudah di level Intermediate.': 'You are already at Intermediate level.',
  'Modul berikutnya di jalur belajar kamu.': 'The next module on your learning path.',
  'Belum ada modul untuk jalur kamu.': 'There are no modules for your path yet.',
  'Semua modul di jalur kamu sudah selesai.': 'All modules on your path are completed.',
  'Username wajib diisi.': 'Username is required.',
  'Username 3–30 karakter.': 'Username must be 3–30 characters.',
  'Username hanya boleh huruf, angka, titik, garis bawah, dan strip.': 'Username may only contain letters, numbers, dots, underscores, and hyphens.',
  'Email wajib diisi.': 'Email is required.',
  'Format email tidak valid.': 'The email format is not valid.',
  'Email terlalu panjang.': 'The email is too long.',
  'Password wajib diisi.': 'Password is required.',
  'Password minimal 8 karakter.': 'Password must be at least 8 characters.',
  'Password baru wajib diisi.': 'New password is required.',
  'Password baru minimal 8 karakter.': 'New password must be at least 8 characters.',
  'Kerjakan asesmen diagnostik untuk memulai modul ini': 'Take the diagnostic assessment to start this module',
};
const ID_EXACT = {
  'Opens at Intermediate': 'Terbuka di Intermediate',
};

// Sentences with numbers or names in them. `tr` translates a captured part that is itself server text.
const EN_PATTERNS = [
  [/^Ujian akhir (\w+) kamu sudah terbuka\.$/, (m) => `Your ${m[1]} final exam is open.`],
  [/^Selesaikan (\d+) modul lagi sebelum ujian akhir (\w+)\.$/, (m) => `${m[1]} ${m[1] === '1' ? 'module' : 'modules'} left before your ${m[2]} final exam.`],
  [/^Selesaikan (\d+) modul lagi untuk membuka ujian akhir (\w+)\.$/, (m) => `Complete ${m[1]} more ${m[1] === '1' ? 'module' : 'modules'} to unlock the ${m[2]} final exam.`],
  [/^Jalur (\w+) sudah selesai\.$/, (m) => `${m[1]} path complete.`],
  [/^Level berikutnya dicapai lewat ujian akhir (\w+)\.$/, (m) => `You reach the next level through the ${m[1]} final exam.`],
  [/^Dipilih karena topik (.+) adalah topik terlemah di diagnostik terakhir kamu\.$/, (m) => `Chosen because ${m[1]} is your weakest topic in your latest diagnostic.`],
  [/^Lulus kuis modul (\d+) untuk membuka$/, (m) => `Pass the module ${m[1]} quiz to unlock`],
  [/^Terbuka setelah kamu lulus ujian akhir (\w+)$/, (m) => `Opens once you pass the ${m[1]} final exam`],
  [/^Topik (.+) sudah kokoh — akurasi (\d+)%\.$/, (m) => `The ${m[1]} topic is solid — ${m[2]}% accuracy.`],
  [/^Topik (.+) masih menahan skor — (\d+) dari (\d+) soal mendapat poin\.$/, (m) => `The ${m[1]} topic is still holding your score back — ${m[2]} of ${m[3]} questions earned points.`],
  [/^(.+?\.) Topik terlemah kamu saat ini adalah (.+)\.$/, (m, tr) => `${tr(m[1])} Your weakest topic right now is ${m[2]}.`],
  [/^(.+?\.) Belum ada topik yang bisa dinilai karena tidak ada soal yang dijawab\.$/, (m, tr) => `${tr(m[1])} No topic can be scored yet because no questions were answered.`],
];
const ID_PATTERNS = [
  [/^Diagnostic (\d+)$/, (m) => `Diagnostik ${m[1]}`],
];

function translate(lang, s, depth = 0) {
  if (typeof s !== 'string' || s.length < 3) return s;
  const tr = (x) => translate(lang, x, depth + 1);
  if (lang === 'en') {
    if (EN_EXACT[s]) return EN_EXACT[s];
    const hit = EN_BY_HASH[hash(s)];
    if (hit) return hit;
    if (depth < 2) for (const [re, fn] of EN_PATTERNS) { const m = s.match(re); if (m) return fn(m, tr); }
    return s;
  }
  if (ID_EXACT[s]) return ID_EXACT[s];
  const hit = ID_BY_HASH[hash(s)];
  if (hit) return hit;
  if (depth < 2) for (const [re, fn] of ID_PATTERNS) { const m = s.match(re); if (m) return fn(m, tr); }
  return s;
}

// Fields that hold code or identifiers and are never translated.
const SKIP = new Set(['code', 'base_code', 'submitted_code', 'url', 'stdin', 'expected_output', 'request', 'slug', 'key', 'topic', 'tags', 'email', 'username']);

/** A copy of `value` with every translatable string swapped for `lang`; same reference when nothing changes. */
export function translateDeep(value, lang, key = '') {
  if (typeof value === 'string') return SKIP.has(key) ? value : translate(lang, value);
  if (Array.isArray(value)) {
    let changed = false;
    const out = value.map((v) => { const t = translateDeep(v, lang, key); if (t !== v) changed = true; return t; });
    return changed ? out : value;
  }
  if (value && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) {
    let changed = false;
    const out = {};
    for (const [k, v] of Object.entries(value)) { const t = translateDeep(v, lang, k); if (t !== v) changed = true; out[k] = t; }
    return changed ? out : value;
  }
  return value;
}

export const translateText = translate;
