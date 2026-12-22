// stdin: the form object. Output: JSON of wrongTypes(form).
const wrongTypes = __loadSolution();
Promise.resolve(wrongTypes(JSON.parse(__readInput()))).then((result) => __finish(JSON.stringify(result)));
