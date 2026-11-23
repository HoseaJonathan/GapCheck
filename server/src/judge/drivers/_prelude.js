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
