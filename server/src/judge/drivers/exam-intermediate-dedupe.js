// stdin: { waves: [[key]], failFirst? }. Keys of one wave are requested at the same time; the
// next wave starts after all of them settled. The nth fetch of a key resolves "key#n".
// Output: { calls: keys the fetcher received, results: per wave }.
const dedupe = __loadSolution();
const input = JSON.parse(__readInput());
const calls = [];
const counts = new Map();
const fetcher = (key) => {
  calls.push(key);
  const n = (counts.get(key) ?? 0) + 1;
  counts.set(key, n);
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (input.failFirst && n === 1) reject(new Error(key));
      else resolve(`${key}#${n}`);
    }, 10);
  });
};

(async () => {
  const get = dedupe(fetcher);
  const results = [];
  for (const wave of input.waves) {
    results.push(await Promise.all(wave.map((key) => Promise.resolve(get(key)).catch((err) => `error: ${err?.message}`))));
  }
  __finish(JSON.stringify({ calls, results }));
})();
