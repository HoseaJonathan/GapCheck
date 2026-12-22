// stdin: { ttlMs, ops: [["set", key, data, time] | ["get", key, time] | ["staleKeys", time]] }.
// Output: the results of get and staleKeys, in order. Stale keys are sorted, so their order is free.
const createCache = __loadSolution();
const input = JSON.parse(__readInput());
let time = 0;
const cache = createCache({ ttlMs: input.ttlMs, now: () => time });
const results = [];
for (const [op, ...args] of input.ops) {
  time = args[args.length - 1];
  if (op === 'set') cache.set(args[0], args[1]);
  else if (op === 'get') {
    const r = cache.get(args[0]);
    results.push(r === null ? null : { data: r?.data, stale: r?.stale });
  } else results.push([...cache.staleKeys()].sort());
}
__finish(JSON.stringify(results));
