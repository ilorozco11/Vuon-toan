import { fields, bounded, freeze } from './contracts.js';
import { registry } from './registry.js';
import { createRun, validRun, transition } from './mission.js';

// Isolated P1 rehearsal. A completed run is the world change, not a v16
// award, a second transaction, a grade, or a reason to upload a history.
export const journeys = freeze(['turtle-bay','wind-station','cloud-bridge'].map(placeId => ({
  ...registry.places.find(p => p.placeId === placeId),
  missionId:registry.definitions.find(d => d.placeId === placeId).missionId,
  variants:registry.definitions.find(d => d.placeId === placeId).variants,
})));
const place = id => registry.places.find(p => p.placeId === id);
const mission = id => registry.definitions.find(d => d.placeId === id);
const landing = id => ({ placeId:id, anchorId:place(id).anchorId });
export const runAt = (state,id = state.location.placeId) =>
  state.runs.find(r => r.missionId === mission(id)?.missionId);
const initial = slot => freeze({format:1, slot, location:landing('home'), runs:[]});

export function validVoyage(data, slot) {
  if (!fields(data,['format','slot','location','runs']) || data.format !== 1 ||
      data.slot !== slot || !/^world-[123]$/.test(slot) ||
      !fields(data.location,['placeId','anchorId']) || !bounded(data.runs,3)) return false;
  const { placeId, anchorId } = data.location;
  if (!place(placeId) || anchorId !== place(placeId).anchorId ||
      !data.runs.every(r => validRun(r) && journeys.some(d => d.missionId === r.missionId &&
        d.variants[0].variantId === r.variantId && r.seed === 0)) ||
      new Set(data.runs.map(r => r.runId)).size !== data.runs.length ||
      new Set(data.runs.map(r => r.missionId)).size !== data.runs.length) return false;
  return placeId === 'home' || !!runAt(data);
}

const failed = 'Chưa lưu được. Mốc cũ vẫn nguyên. Con thử lại nhé.';
const conflict = 'Chuyến đi đã đổi. Tải lại trang để tiếp tục nhé.';
const invalid = 'Chưa đọc được chuyến đi. Dữ liệu cũ vẫn nguyên.';
export function openVoyage(slot, canWrite, getStore = () => globalThis.localStorage) {
  const key = 'vuontoan-pilot:vu-tru:' + slot;
  let raw, state = initial(slot), error = '';
  try {
    raw = getStore().getItem(key);
    if (raw !== null) {
      if (raw.length > 64000) throw Error();
      const data = JSON.parse(raw);
      if (!validVoyage(data,slot)) throw Error();
      state = freeze(data);
    }
  } catch { error = invalid; }

  // Prepare first; no mutation while a destination's adapter is loading.
  function prepare(id) {
    if (error || id !== 'home' && !journeys.some(d => d.placeId === id)) return null;
    const d = mission(id);
    const runs = [...state.runs];
    if (d && !runAt(state,id)) runs.push(createRun(d, {
      runId:globalThis.crypto.randomUUID(), variantId:d.variants[0].variantId, seed:0,
    }));
    return freeze({source:state, next:{...state, location:landing(id), runs}});
  }
  function save(candidate) {
    if (error) return error;
    if (candidate?.source !== state || !validVoyage(candidate.next,slot)) return conflict;
    try {
      const store = getStore();
      if (!canWrite() || store.getItem(key) !== raw) return conflict;
      const serialized = JSON.stringify(candidate.next);
      if (serialized.length > 64000) return failed;
      if (serialized !== raw) store.setItem(key, serialized);
      raw = serialized;
      state = freeze(candidate.next);
      return '';
    } catch { return failed; }
  }
  function act(action) {
    const run = runAt(state);
    if (!run) return conflict;
    const result = transition(run,action);
    if (!result.ok) return result.reason === 'event-limit' ?
      'Còn ít bước. Mình hoàn tất chuyến này nhé.' : 'Chọn lại vật đang có nhé.';
    return save({source:state, next:{...state, runs:state.runs.map(r => r === run ? result.run : r)}});
  }
  return { get state() { return state; }, error, prepare, save, act };
}
