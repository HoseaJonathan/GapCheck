// stdin: { classes, name }. Output: JSON of toggleClass({ classes, name }).
const toggleClass = __loadSolution();
const input = JSON.parse(__readInput());
Promise.resolve(toggleClass(input)).then((result) => __print(JSON.stringify(result)));
