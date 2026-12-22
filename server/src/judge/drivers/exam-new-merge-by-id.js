// stdin: { oldList, newList }. Output: JSON of mergeById(oldList, newList), or
// "mutated-input" when either input array was changed.
const mergeById = __loadSolution();
const input = JSON.parse(__readInput());
const before = JSON.stringify(input);
Promise.resolve(mergeById(input.oldList, input.newList)).then((result) => {
  if (JSON.stringify(input) !== before) return __finish('mutated-input');
  return __finish(JSON.stringify(Array.isArray(result) ? result.map(__canonical) : result));
});
