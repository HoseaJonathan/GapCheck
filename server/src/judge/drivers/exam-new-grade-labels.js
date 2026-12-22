// stdin: array of score strings. Output: JSON of gradeLabels(scores).
const gradeLabels = __loadSolution();
Promise.resolve(gradeLabels(JSON.parse(__readInput()))).then((result) => __finish(JSON.stringify(result)));
