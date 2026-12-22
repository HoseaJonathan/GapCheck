function markDone(root, done) {
  let marked = 0;
  root.querySelectorAll('li').forEach((li) => {
    if (done.includes(li.textContent)) {
      li.classList.add('done');
      marked += 1;
    }
  });
  root.querySelector('#info').textContent = marked === 0 ? 'Belum ada' : String(marked);
}

module.exports = markDone;
