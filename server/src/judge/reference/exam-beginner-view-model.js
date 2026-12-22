function viewModel(items, query) {
  if (items === null || items === undefined) return { items: [], message: 'Memuat...' };
  const needle = query.trim().toLowerCase();
  const found = items.filter((item) => item.toLowerCase().includes(needle));
  return { items: found, message: found.length === 0 ? 'Tidak ada hasil' : null };
}

module.exports = viewModel;
