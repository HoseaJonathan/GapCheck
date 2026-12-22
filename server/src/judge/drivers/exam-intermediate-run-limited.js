// stdin: { delays: [ms], limit, fail? (index that rejects) }. Task i resolves with i.
// Output: { maxActive, results }, or "rejected: <message>". With order: true it also
// reports the order the tasks finished in, which tells a refilled slot from fixed batches.
const runLimited = __loadSolution();
const input = JSON.parse(__readInput());
let active = 0;
let maxActive = 0;
const finished = [];
const tasks = input.delays.map((ms, i) => () => {
  active += 1;
  maxActive = Math.max(maxActive, active);
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      active -= 1;
      finished.push(i);
      if (i === input.fail) reject(new Error(`task ${i}`));
      else resolve(i);
    }, ms);
  });
});

Promise.resolve()
  .then(() => runLimited(tasks, input.limit))
  .then(
    (results) => __finish(JSON.stringify({ maxActive, results, ...(input.order && { finished }) })),
    (err) => __finish(`rejected: ${err?.message}`),
  );
