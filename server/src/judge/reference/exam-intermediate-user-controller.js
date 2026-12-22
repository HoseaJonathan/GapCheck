const STATUS = { NOT_FOUND: 404, INVALID: 400 };

function makeUserController(service) {
  return async (req, res, next) => {
    try {
      res.status(200).json(await service.getById(req.params.id));
    } catch (err) {
      if (STATUS[err.code]) res.status(STATUS[err.code]).json({ error: err.message });
      else next(err);
    }
  };
}

module.exports = makeUserController;
