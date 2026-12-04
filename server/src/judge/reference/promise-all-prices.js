const { priceOf } = require('./prices'); // disediakan judge

async function totalPrice(ids) {
  const prices = await Promise.all(ids.map((id) => priceOf(id)));
  return prices.reduce((sum, price) => sum + price, 0);
}

module.exports = totalPrice;
