function makeGetItem(items) {
  return (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: 'id tidak valid' });
    const item = items.find((i) => i.id === id);
    if (!item) return res.status(404).json({ error: 'item tidak ditemukan' });
    return res.json(item);
  };
}

module.exports = makeGetItem;
