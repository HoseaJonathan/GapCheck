function summarize(transactions) {
  const totals = {};
  for (const { cat, amount } of transactions) {
    totals[cat] = (totals[cat] ?? 0) + amount;
  }
  return totals;
}

module.exports = summarize;
