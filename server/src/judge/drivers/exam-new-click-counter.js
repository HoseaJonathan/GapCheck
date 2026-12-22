// stdin: { limit, clicks }. A small stand-in for the DOM: the #add button and the #count element.
// Output: { count: text of #count, disabled: whether the button ended up disabled }.
const setupCounter = __loadSolution();
const input = JSON.parse(__readInput());

function element(text) {
  let content = String(text);
  const listeners = [];
  return {
    disabled: false,
    get textContent() { return content; },
    set textContent(value) { content = String(value); },
    addEventListener(type, listener) { if (type === 'click') listeners.push(listener); },
    click() {
      // A disabled button receives no click events, as in a browser.
      if (this.disabled) return;
      for (const listener of listeners) listener.call(this, { type: 'click', target: this, currentTarget: this, preventDefault() {} });
    },
  };
}

const add = element('Tambah');
const count = element('0');
const root = { querySelector: (selector) => ({ '#add': add, '#count': count }[selector] ?? null) };

Promise.resolve(setupCounter(root, input.limit)).then(() => {
  for (let i = 0; i < input.clicks; i += 1) add.click();
  __finish(JSON.stringify({ count: count.textContent, disabled: Boolean(add.disabled) }));
});
