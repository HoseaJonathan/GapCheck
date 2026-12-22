// stdin: { userFails, ordersFail, userId? }. Output: { calls, outcome }, where outcome is the
// returned { user, orders, error } or "rejected: <message>".
const getUserOrders = __loadSolution();
const input = JSON.parse(__readInput());
const userId = input.userId ?? 1;
const calls = [];
const later = (fails, value, message) => new Promise((resolve, reject) => {
  setTimeout(() => (fails ? reject(new Error(message)) : resolve(value)), 10);
});
const api = {
  getUser(id) { calls.push(`getUser:${id}`); return later(input.userFails, 'Ayu', 'user down'); },
  getOrders(id) { calls.push(`getOrders:${id}`); return later(input.ordersFail, ['buku', 'pena'], 'orders down'); },
};

Promise.resolve()
  .then(() => getUserOrders(api, userId))
  .then(
    (r) => ({ user: r?.user, orders: r?.orders, error: r?.error }),
    (err) => `rejected: ${err?.message}`,
  )
  .then((outcome) => __finish(JSON.stringify({ calls, outcome })));
