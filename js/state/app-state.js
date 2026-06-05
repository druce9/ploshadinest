export function createAppState(initialState) {
  let state = { ...initialState };
  const listeners = new Set();

  function notify() {
    listeners.forEach((listener) => listener(state));
  }

  function getState() {
    return state;
  }

  function setState(nextState) {
    state = { ...nextState };
    notify();
    return state;
  }

  function patchState(partial) {
    state = { ...state, ...partial };
    notify();
    return state;
  }

  function subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  return {
    getState,
    setState,
    patchState,
    subscribe
  };
}
