// stdin: { items?, query }. Output: JSON of viewModel(items, query), keys sorted.
const viewModel = __loadSolution();
const { items, query } = JSON.parse(__readInput());
Promise.resolve(viewModel(items, query)).then((result) => __finish(JSON.stringify(__canonical(result))));
