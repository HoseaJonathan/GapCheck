// Shared start of every driver program. buildProgram() puts
// `const __SOLUTION__ = "<student code>";` above this file and the driver below it.
// Plain CommonJS on purpose: Judge0 runs it as script.js with no package.json.
const __fs = require('fs');
const __path = require('path');
// Kept before the student's code runs, so nothing they print can reach the compared stdout.
const __out = process.stdout.write.bind(process.stdout);

/** Writes the student's code to solution.js and requires it, so stack traces point at their own lines. */
function __loadSolution() {
  const file = __path.join(__dirname, 'solution.js');
  __fs.writeFileSync(file, __SOLUTION__);
  // Every way the solution can print (console.*, process.stdout.write) goes to stderr:
  // only the driver's final line, written through __out, is compared.
  globalThis.console = new console.Console({ stdout: process.stderr, stderr: process.stderr });
  process.stdout.write = process.stderr.write.bind(process.stderr);
  return require(file);
}

/** Writes a helper module next to solution.js (for example ./prices), before the solution is loaded. */
function __provide(name, source) {
  __fs.writeFileSync(__path.join(__dirname, name), source);
}

function __readInput() {
  return __fs.readFileSync(0, 'utf8');
}

/** Same value with the top-level keys sorted, so key order of a returned object is not graded. */
function __canonical(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return value;
  return Object.fromEntries(Object.keys(value).sort().map((k) => [k, value[k]]));
}

/**
 * Sends GET <path> to an Express app in-process: the sandbox has no network, not even
 * loopback. Resolves with the first response ({ status, body }), or null when nothing
 * answers within timeoutMs. A second response (an error after res.send) is ignored,
 * and res.headersSent turns true after the first one, as with a real socket.
 */
function __inject(app, path, timeoutMs = 2000) {
  const http = require('http');
  const net = require('net');
  return new Promise((resolve) => {
    const req = new http.IncomingMessage(new net.Socket());
    req.method = 'GET';
    req.url = path;
    req.headers = { host: 'judge.local' };
    req.push(null);
    const res = new http.ServerResponse(req);
    const chunks = [];
    let done = false;
    const timer = setTimeout(() => { done = true; resolve(null); }, timeoutMs);
    const collect = (chunk, encoding) => {
      if (chunk === undefined || chunk === null || typeof chunk === 'function') return;
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), typeof encoding === 'string' ? encoding : 'utf8'));
    };
    res.write = function write(chunk, encoding) {
      if (!this._header) this._implicitHeader();
      if (!done) collect(chunk, encoding);
      return true;
    };
    res.end = function end(chunk, encoding) {
      if (!this._header) this._implicitHeader();
      if (done) return this;
      collect(chunk, encoding);
      done = true;
      clearTimeout(timer);
      resolve({ status: this.statusCode, body: Buffer.concat(chunks).toString('utf8') });
      return this;
    };
    app(req, res);
  });
}

/**
 * Prints the single line the server compares with expected_output, then exits, so
 * handles the solution left open (a stray timer) cannot turn a finished run into a timeout.
 */
function __finish(line) {
  __out(`${line}\n`, () => process.exit(0));
}
