// stdin: request path. Output: "<status>:ok" for a 2xx response, "<status>:<body.error>" otherwise,
// "no-response" when nothing answers. The question states the judge uses Express 4,
// which does not forward rejected promises from async handlers by itself.
const express = require('express');
const { asyncHandler, errorHandler } = __loadSolution();
const app = express();

app.get('/ok', asyncHandler(async (req, res) => { res.send('ok'); }));
app.get('/boom', asyncHandler(async () => { throw new Error('boom'); }));
app.get('/missing', asyncHandler(async () => {
  const err = new Error('not found');
  err.status = 404;
  throw err;
}));
app.get('/reject-string', asyncHandler(() => Promise.reject('x')));
app.get('/after-send', asyncHandler(async (req, res) => {
  res.send('ok');
  throw new Error('late');
}));
app.use(errorHandler);

__inject(app, __readInput().trim()).then((res) => {
  if (!res) return __finish('no-response');
  if (res.status >= 200 && res.status < 300) return __finish(`${res.status}:ok`);
  let message = res.body;
  try { message = JSON.parse(res.body).error; } catch { /* not JSON: keep the raw body */ }
  return __finish(`${res.status}:${message}`);
});
