function groupBy({ items, key }) {
  // No prototype, so a key value like "constructor" is just another group.
  const groups = Object.create(null);
  for (const item of items) {
    if (!Object.hasOwn(item, key)) continue;
    const group = String(item[key]);
    (groups[group] ??= []).push(item);
  }
  return groups;
}

module.exports = groupBy;
