// stdin: { delays: [ms], fail?: [indexes that reject] }. Call i uses query "q<i>"; all calls are
// made at once, in order. Output: array of { stale: true }, { stale: false, value } or "rejected: <q>".
const latestOnly = __loadSolution();
const input = JSON.parse(__readInput());
const fetcher = (query) => {
  const i = Number(query.slice(1));
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if ((input.fail ?? []).includes(i)) reject(new Error(query));
      else resolve(query);
    }, input.delays[i]);
  });
};
const search = latestOnly(fetcher);
const calls = input.delays.map((ms, i) => Promise.resolve(search(`q${i}`)).then(
  (r) => (r?.stale === true ? { stale: true } : { stale: r?.stale, value: r?.value }),
  (err) => `rejected: ${err?.message}`,
));

Promise.all(calls).then((results) => __finish(JSON.stringify(results)));
