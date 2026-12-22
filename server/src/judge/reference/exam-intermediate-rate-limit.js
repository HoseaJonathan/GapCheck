function rateLimit({ limit, windowMs, now }) {
  const windows = new Map();
  return (req, res, next) => {
    let window = windows.get(req.ip);
    if (!window || now() - window.start >= windowMs) {
      window = { start: now(), count: 0 };
      windows.set(req.ip, window);
    }
    window.count += 1;
    if (window.count > limit) return res.status(429).json({ error: 'terlalu banyak request' });
    return next();
  };
}

module.exports = rateLimit;
