// stdin: { items, key }. Output: JSON of groupBy({ items, key }).
const groupBy = __loadSolution();
const input = JSON.parse(__readInput());
Promise.resolve(groupBy(input)).then((result) => __finish(JSON.stringify(__canonical(result))));
