// stdin: the :id path segment. Output: "200:<item>", "<status>:error" or "no-response".
const makeGetItem = __loadSolution();
const id = __readInput().trim();
const items = [{ id: 1, name: 'Pena' }, { id: 2, name: 'Buku' }, { id: 3, name: 'Tas' }];
let status = 200;
let done = false;
function reply(line) {
  if (done) return;
  done = true;
  __finish(line);
}
function send(data) {
  if (status === 200) return reply(`200:${JSON.stringify({ id: data?.id, name: data?.name })}`);
  return reply(`${status}:${typeof data?.error === 'string' && data.error ? 'error' : 'missing-error'}`);
}
const res = {
  status(code) { status = code; return res; },
  json(data) { send(data); return res; },
  send(data) { send(data); return res; },
};

Promise.resolve(makeGetItem(items)({ params: { id } }, res)).then(() => setTimeout(() => reply('no-response'), 200));
