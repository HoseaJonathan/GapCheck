function activeNames(users) {
  return users.filter((u) => u.active === true).map((u) => u.name);
}

module.exports = activeNames;
