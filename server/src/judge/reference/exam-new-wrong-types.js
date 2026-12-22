const EXPECTED = { name: 'string', age: 'number', active: 'boolean' };

function wrongTypes(form) {
  return Object.keys(EXPECTED).filter((field) => typeof form[field] !== EXPECTED[field]);
}

module.exports = wrongTypes;
