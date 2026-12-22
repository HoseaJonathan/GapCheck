function mergeById(oldList, newList) {
  const replaced = oldList.map((item) => newList.find((n) => n.id === item.id) ?? item);
  const added = newList.filter((n) => !oldList.some((o) => o.id === n.id));
  return [...replaced, ...added];
}

module.exports = mergeById;
