// stdin: array of product ids. The question promises ./prices with an async priceOf(id).
__provide('prices.js', `
const PRICES = { apel: 5000, jeruk: 8000, mangga: 12000 };
async function priceOf(id) {
  if (!Object.hasOwn(PRICES, id)) throw new Error('unknown product: ' + id);
  return PRICES[id];
}
module.exports = { priceOf };
`);
const totalPrice = __loadSolution();
const ids = JSON.parse(__readInput());
Promise.resolve(totalPrice(ids)).then((result) => __finish(JSON.stringify(result)));
