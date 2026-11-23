function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve()
      .then(() => fn(req, res, next))
      .catch(next);
  };
}

function errorHandler(err, req, res, next) {
  // Headers already sent: hand over to Express, which closes the connection.
  if (res.headersSent) return next(err);
  const status = (err && err.status) || 500;
  const message = (err && err.message) || 'Internal Server Error';
  return res.status(status).json({ error: message });
}

module.exports = { asyncHandler, errorHandler };
