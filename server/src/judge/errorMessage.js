// Turns Node's crash report into what a student needs to fix their code: the
// location and line in solution.js, the error, and frames in their own file.
// Everything that reveals the sandbox or the driver (paths, script.js, Node
// internals, error properties) is dropped.

const MAX_LINES = 10;
const MAX_CHARS = 600;

// "path/to/file.js:12" or "node:internal/...:12": the header Node prints above the offending line.
const LOCATION = /^(?:(?:[A-Za-z]:)?[^\s:]*[\\/][^\s]*\.js|node:[\w/]+):\d+$/;
const ERROR_LINE = /^\w*(?:Error|Exception)\b/;
const FRAME = /^\s+at /;
const SOLUTION_PATH = /(?:[A-Za-z]:)?[^\s()'"]*[\\/]solution\.js/g;

const isNoise = (line) => /^Node\.js v\d/.test(line)
  || /^\(Use `node --trace/.test(line)
  || line.includes('script.js')
  || line.includes('node:internal');

export function extractErrorMessage(stderr) {
  if (typeof stderr !== 'string' || !stderr.trim()) return null;
  const lines = stderr.split(/\r?\n/);

  // Node's report starts at a location header or an error line; earlier lines are the student's debug output.
  let i = lines.findIndex((l) => LOCATION.test(l) || ERROR_LINE.test(l));
  if (i === -1) i = 0;

  const out = [];
  if (LOCATION.test(lines[i])) {
    let end = i;
    while (end < lines.length && lines[end].trim() !== '') end += 1;
    // The header block shows the source line; only the student's own file may be shown.
    if (/solution\.js:\d+$/.test(lines[i])) out.push(...lines.slice(i, end).filter((l) => !isNoise(l)), '');
    i = end;
  }

  let inStack = false;
  for (; i < lines.length; i += 1) {
    const line = lines[i];
    if (FRAME.test(line)) {
      inStack = true;
      if (line.includes('solution.js')) out.push(line.replace(/\s*\{$/, ''));
      continue;
    }
    // After the stack Node prints the error's own properties (code, requireStack, ...).
    if (inStack || isNoise(line)) continue;
    out.push(line);
  }

  const cleaned = out
    .map((l) => l.replace(SOLUTION_PATH, 'solution.js').trimEnd())
    .filter((l, idx, all) => l !== '' || (idx > 0 && all[idx - 1] !== ''));
  while (cleaned.length && cleaned[0] === '') cleaned.shift();
  while (cleaned.length && cleaned[cleaned.length - 1] === '') cleaned.pop();
  if (!cleaned.length) return null;

  const text = cleaned.slice(0, MAX_LINES).join('\n');
  return text.length > MAX_CHARS ? `${text.slice(0, MAX_CHARS - 1)}…` : text;
}
