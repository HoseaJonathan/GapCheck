// stdin: the :id path segment, which decides how the stand-in service answers.
// Output: "200:<name>", "404", "400", "next:<message>" or "no-response".
const makeUserController = __loadSolution();
const id = __readInput().trim();
const fail = (message, code) => Object.assign(new Error(message), code ? { code } : {});
const service = {
  async getById(value) {
    if (value === '1') return { id: 1, name: 'Ayu' };
    if (value === '2') return { id: 2, name: 'Budi' };
    if (value === 'missing') throw fail('user tidak ditemukan', 'NOT_FOUND');
    if (value === 'bad') throw fail('id tidak valid', 'INVALID');
    throw fail('db down');
  },
};
let status = 200;
let done = false;
function reply(line) {
  if (done) return;
  done = true;
  __finish(line);
}
function send(data) {
  if (status === 200) return reply(`200:${data?.name}`);
  return reply(typeof data?.error === 'string' && data.error ? String(status) : `${status}:missing-error`);
}
const res = {
  status(code) { status = code; return res; },
  json(data) { send(data); return res; },
  send(data) { send(data); return res; },
};
const next = (err) => reply(`next:${err?.message}`);

Promise.resolve(makeUserController(service)({ params: { id } }, res, next))
  .then(() => setTimeout(() => reply('no-response'), 200));
