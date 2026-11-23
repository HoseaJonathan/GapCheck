// stdin: the users array. Output: JSON of activeNames(users).
const activeNames = __loadSolution();
const users = JSON.parse(__readInput());
Promise.resolve(activeNames(users)).then((result) => __finish(JSON.stringify(result)));
