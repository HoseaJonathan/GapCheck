// stdin: array of actions applied from the idle state. Every state is frozen before the next
// step. Output: the final state with sorted keys.
const requestReducer = __loadSolution();
const actions = JSON.parse(__readInput());
const KNOWN = ['start', 'success', 'failure'];

let state = Object.freeze({ status: 'idle', data: null, error: null });
let line = null;
for (const action of actions) {
  const next = requestReducer(state, action);
  if (!KNOWN.includes(action.type) && next !== state) line = 'new-object-for-unknown-action';
  state = next && typeof next === 'object' ? Object.freeze(next) : next;
}
__finish(line ?? JSON.stringify(__canonical(state)));
