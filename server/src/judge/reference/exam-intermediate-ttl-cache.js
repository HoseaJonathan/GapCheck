function createCache({ ttlMs, now }) {
  const entries = new Map();
  const isStale = (entry) => now() - entry.savedAt >= ttlMs;
  return {
    set(key, data) {
      entries.set(key, { data, savedAt: now() });
    },
    get(key) {
      const entry = entries.get(key);
      return entry ? { data: entry.data, stale: isStale(entry) } : null;
    },
    staleKeys() {
      return [...entries].filter(([, entry]) => isStale(entry)).map(([key]) => key);
    },
  };
}

module.exports = createCache;
