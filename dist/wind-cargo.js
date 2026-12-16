// Isolated pilot journal. The public v16 save, its score and its passport
// are deliberately not part of this experiment.
const start = () => ({ version: 1, steps: [], assisted: false, complete: false });

export function cargo(state) {
  const bundled = state.steps.includes('bundle');
  const moved = state.steps.length - Number(bundled);
  return {
    moved, bundled, dock: 8 - moved,
    tens: 4 + Number(bundled), loose: 7 + moved - 10 * Number(bundled),
    phase: state.complete ? 'complete' : moved === 8 && bundled ? 'ready' : 'loading',
  };
}

export function validCargo(state) {
  if (!state || state.version !== 1 || typeof state.complete !== 'boolean' ||
      typeof state.assisted !== 'boolean' || !Array.isArray(state.steps) ||
      state.steps.length > 9 || Object.keys(state).length !== 4) return false;
  const used = new Set();
  for (const step of state.steps) {
    if (used.has(step)) return false;
    if (step === 'bundle' ? used.size < 3 : !Number.isInteger(step) || step < 0 || step >= 8) return false;
    used.add(step);
  }
  return !state.complete || used.size === 9;
}

export function nextCargo(state, action) {
  if (!validCargo(state) || state.complete) return state;
  if (action === 'hint') return state.assisted ? state : { ...state, assisted: true };
  if (action === 'undo') return state.steps.length ? { ...state, steps: state.steps.slice(0, -1) } : state;
  const next = action === 'depart'
    ? { ...state, complete: true }
    : { ...state, steps: [...state.steps, action] };
  return validCargo(next) ? next : state;
}

export function openCargo(worldId, canWrite, getStorage = () => globalThis.localStorage) {
  const key = 'vuontoan-pilot:ga-gio:' + worldId;
  let raw, state = start(), error = '';
  try {
    raw = getStorage().getItem(key);
    if (raw !== null) {
      if (typeof raw !== 'string' || raw.length > 300) throw Error();
      const saved = JSON.parse(raw);
      if (!validCargo(saved)) throw Error();
      state = saved;
    }
  } catch {
    error = 'Chưa đọc được chuyến hàng. Rời ga rồi thử lại nhé.';
  }
  return {
    get state() { return state; },
    get error() { return error; },
    commit(action) {
      if (error) return error;
      const next = nextCargo(state, action);
      if (next === state) return '';
      try {
        const store = getStorage();
        // The app already holds an exclusive origin writer lease. Check both
        // that lease and the last bytes (including null) before every step.
        if (!canWrite() || store.getItem(key) !== raw) {
          return 'Chuyến hàng đã đổi. Rời ga rồi vào lại nhé.';
        }
        const serialized = JSON.stringify(next);
        store.setItem(key, serialized);
        raw = serialized;
        state = next;
        return '';
      } catch {
        return 'Chưa lưu được. Con thử lại bước này hoặc rời ga nhé.';
      }
    },
  };
}
