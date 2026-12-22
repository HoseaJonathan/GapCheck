function requestReducer(state, action) {
  if (action.type === 'start') return { ...state, status: 'loading', error: null };
  if (action.type === 'success') return { status: 'success', data: action.data, error: null };
  if (action.type === 'failure') return { ...state, status: 'error', error: action.error };
  return state;
}

module.exports = requestReducer;
