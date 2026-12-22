// stdin: { items: [text], done: [text] }. A small stand-in for the DOM: li elements and #info.
// Output: { done: texts of the li that got class "done", info: text of #info }.
const markDone = __loadSolution();
const input = JSON.parse(__readInput());

function element(text) {
  const classes = new Set();
  let content = String(text);
  return {
    get textContent() { return content; },
    set textContent(value) { content = String(value); },
    classList: {
      add: (...names) => names.forEach((n) => classes.add(n)),
      remove: (...names) => names.forEach((n) => classes.delete(n)),
      contains: (name) => classes.has(name),
      toggle: (name) => (classes.has(name) ? !classes.delete(name) : Boolean(classes.add(name))),
    },
  };
}

const items = input.items.map(element);
const info = element('');
const root = {
  querySelectorAll: (selector) => (selector === 'li' ? items.slice() : []),
  querySelector: (selector) => (selector === '#info' ? info : selector === 'li' ? items[0] ?? null : null),
};

Promise.resolve(markDone(root, input.done)).then(() => __finish(JSON.stringify({
  done: items.filter((li) => li.classList.contains('done')).map((li) => li.textContent),
  info: info.textContent,
})));
