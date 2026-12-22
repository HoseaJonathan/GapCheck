// stdin: { limit, windowMs, requests: [[ip, time]] }, sent one after another with a fake clock.
// Output: per request "next" or the response status, comma separated.
const rateLimit = __loadSolution();
const input = JSON.parse(__readInput());
let time = 0;
const middleware = rateLimit({ limit: input.limit, windowMs: input.windowMs, now: () => time });

const results = input.requests.map(([ip, at]) => {
  time = at;
  let status = 200;
  const seen = [];
  const res = {
    status(code) { status = code; return res; },
    json() { seen.push(String(status)); return res; },
    send() { seen.push(String(status)); return res; },
  };
  middleware({ ip }, res, (err) => seen.push(err ? 'next-error' : 'next'));
  return seen.length ? seen.join('+') : 'no-response';
});
__finish(results.join(','));
