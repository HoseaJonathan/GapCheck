function dedupe(fetcher) {
  const running = new Map();
  return (key) => {
    if (!running.has(key)) {
      running.set(key, fetcher(key).finally(() => running.delete(key)));
    }
    return running.get(key);
  };
}

module.exports = dedupe;
