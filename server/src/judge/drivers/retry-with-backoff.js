// stdin: { failures, maxAttempts, baseDelayMs }. Output: { outcome, attempts, delays }.
// setTimeout is replaced before the solution loads: every requested delay is recorded
// and its callback runs on the next turn, so a test with long delays still runs instantly.
const delays = [];
const recordingTimeout = (callback, ms, ...args) => {
  delays.push(ms);
  return setImmediate(callback, ...args);
};
// util.promisify(setTimeout) is a common way to write sleep(); keep it working and recorded.
recordingTimeout[require('util').promisify.custom] = (ms, value) => {
  delays.push(ms);
  return new Promise((resolve) => setImmediate(resolve, value));
};
global.setTimeout = recordingTimeout;

const retry = __loadSolution();
const { failures, maxAttempts, baseDelayMs } = JSON.parse(__readInput());

let attempts = 0;
const task = async () => {
  attempts += 1;
  if (attempts <= failures) throw new Error(`fail ${attempts}`);
  return 'ok';
};

// A rejection of retry() is part of the expected output; anything else that throws still crashes.
Promise.resolve(retry(task, { maxAttempts, baseDelayMs }))
  .then((value) => value, (err) => `rejected: ${err && err.message}`)
  .then((outcome) => __finish(JSON.stringify({ outcome, attempts, delays })));
