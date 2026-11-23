// Shared start of every driver program. buildProgram() puts
// `const __SOLUTION__ = "<student code>";` above this file and the driver below it.
// Plain CommonJS on purpose: Judge0 runs it as script.js with no package.json.
const __fs = require('fs');
const __path = require('path');
// Kept before the student's code runs, so their console.log cannot reach stdout.
const __out = process.stdout.write.bind(process.stdout);

/** Writes the student's code to solution.js and requires it, so stack traces point at their own lines. */
function __loadSolution() {
  const file = __path.join(__dirname, 'solution.js');
  __fs.writeFileSync(file, __SOLUTION__);
  // Debug prints go to stderr: only the driver's final line is compared.
  const toStderr = (...args) => console.error(...args);
  console.log = toStderr;
  console.info = toStderr;
  console.debug = toStderr;
  return require(file);
}

/** Writes a helper module next to solution.js (for example ./prices), before the solution is loaded. */
function __provide(name, source) {
  __fs.writeFileSync(__path.join(__dirname, name), source);
}

function __readInput() {
  return __fs.readFileSync(0, 'utf8');
}

/** The single line the server compares with expected_output. */
function __print(line) {
  __out(`${line}\n`);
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

/** Prints the result line, then exits, so handles the solution left open cannot turn a finished run into a timeout. */
function __finish(line) {
  __out(`${line}\n`, () => process.exit(0));
}
