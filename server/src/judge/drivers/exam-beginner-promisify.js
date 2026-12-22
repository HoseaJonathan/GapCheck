// stdin: { mode: "ok" | "fail", args: [numbers] }. The wrapped function sums its arguments.
// Output: "resolved: <value>" or "rejected: <message>".
const toPromise = __loadSolution();
const input = JSON.parse(__readInput());
function sum(...args) {
  const callback = args.pop();
  setTimeout(() => {
    if (input.mode === 'fail') callback(new Error('boom'));
    else callback(null, args.reduce((total, n) => total + n, 0));
  }, 5);
}

toPromise(sum)(...input.args).then(
  (value) => __finish(`resolved: ${JSON.stringify(value)}`),
  (err) => __finish(`rejected: ${err?.message}`),
);
