// stdin: the transactions array. Output: JSON of summarize(transactions).
const summarize = __loadSolution();
const transactions = JSON.parse(__readInput());
Promise.resolve(summarize(transactions)).then((result) => __print(JSON.stringify(result)));
