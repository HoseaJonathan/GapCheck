function latestOnly(fetcher) {
  let latest = 0;
  return async (query) => {
    const id = ++latest;
    try {
      const value = await fetcher(query);
      return id === latest ? { stale: false, value } : { stale: true };
    } catch (err) {
      if (id !== latest) return { stale: true };
      throw err;
    }
  };
}

module.exports = latestOnly;
