// stdin: array of { name, score }. Output: JSON of summarize(students), top-level keys sorted.
const summarize = __loadSolution();
Promise.resolve(summarize(JSON.parse(__readInput()))).then((result) => __finish(JSON.stringify(__canonical(result))));
