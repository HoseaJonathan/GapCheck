// stdin: the request body. Output: "201:<todo>", "400:<field>" or "no-response".
const createTodo = __loadSolution();
const body = JSON.parse(__readInput());
let status = 200;
let done = false;
function reply(line) {
  if (done) return;
  done = true;
  __finish(line);
}
function send(data) {
  if (status === 201) return reply(`201:${JSON.stringify({ id: data?.id, title: data?.title, done: data?.done })}`);
  if (status === 400) return reply(`400:${typeof data?.error === 'string' && data.error ? data.field : 'missing-error'}`);
  return reply(`${status}:unexpected`);
}
const res = {
  status(code) { status = code; return res; },
  json(data) { send(data); return res; },
  send(data) { send(data); return res; },
};

Promise.resolve(createTodo({ body }, res)).then(() => setTimeout(() => reply('no-response'), 200));
