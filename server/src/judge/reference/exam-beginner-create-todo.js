function createTodo(req, res) {
  const { title, done = false } = req.body;
  if (typeof title !== 'string' || title.trim() === '') {
    return res.status(400).json({ error: 'title wajib diisi', field: 'title' });
  }
  if (typeof done !== 'boolean') {
    return res.status(400).json({ error: 'done harus boolean', field: 'done' });
  }
  return res.status(201).json({ id: 1, title: title.trim(), done });
}

module.exports = createTodo;
