function toggleClass({ classes, name }) {
  return classes.includes(name) ? classes.filter((c) => c !== name) : [...classes, name];
}

module.exports = toggleClass;
