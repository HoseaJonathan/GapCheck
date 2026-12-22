function setupCounter(root, limit) {
  const button = root.querySelector('#add');
  const count = root.querySelector('#count');
  button.addEventListener('click', () => {
    const next = Number(count.textContent) + 1;
    count.textContent = String(next);
    if (next >= limit) button.disabled = true;
  });
}

module.exports = setupCounter;
