import { freeze, bounded, fields, uint } from './contracts.js';
import { cargoDefinition } from './registry.js';

// Pure operations on logical object IDs. No DOM, clock, storage, RNG or awarding.
function make(def, variantId, seed) {
  if (def !== cargoDefinition || !uint(seed)) return null;
  const v = def.variants.find(x => x.variantId === variantId);
  if (!v) return null;
  const crates = Array.from({length: v.incoming}, (_, i) => 'crate-' + i);
  // Seed changes display order only; re-colouring/reordering is not new math.
  const shift = seed % crates.length;
  return freeze({ ...v, crates: [...crates.slice(shift), ...crates.slice(0, shift)],
    fingerprint: 'add1:total:units:bundle-ten:' + v.initial + '+' + v.incoming });
}
function replay(problem, steps) {
  if (!problem || !bounded(steps, problem.incoming + 1)) return null;
  let tens = Math.floor(problem.initial / 10), loose = problem.initial % 10;
  const remaining = new Set(problem.crates);
  for (const step of steps) {
    if (step === 'bundle') {
      if (loose < 10) return null;
      tens++;
      loose -= 10;
    } else {
      if (!remaining.delete(step)) return null;
      loose++;
    }
  }
  return { tens, loose, dock: remaining.size, remaining: [...remaining] };
}
function reduce(problem, steps, action) {
  if (action.type === 'undo') return steps.length ? steps.slice(0, -1) : null;
  const step = action.type === 'bundle' ? 'bundle' :
    action.type === 'move' && problem.crates.includes(action.targetId) ? action.targetId : null;
  if (!step) return null;
  const next = [...steps, step];
  return replay(problem, next) ? next : null;
}
function check(problem, position) {
  const { tens, loose, dock, remaining } = position ?? {};
  const invalid = { ready: false, reason: 'invalid', objectiveFacts: null };
  if (!problem || !uint(tens, 9) || !uint(loose, 18) || !uint(dock, problem.incoming) ||
    !bounded(remaining, dock) || remaining.length !== dock || new Set(remaining).size !== dock ||
    !remaining.every(id => problem.crates.includes(id))) return invalid;
  const total = tens * 10 + loose;
  if (total + dock !== problem.initial + problem.incoming ||
    tens < Math.floor(problem.initial / 10)) return invalid;
  const ready = dock === 0 && loose < 10;
  return { ready, reason: ready ? 'ready' : dock ? 'unfinished' : 'regroup',
    objectiveFacts: { tens, loose, dock, total } };
}
function describe(problem, position) {
  const { tens, loose, dock, remaining } = position;
  const actions = remaining.map(targetId => ({ type: 'move', targetId }));
  if (loose >= 10) actions.push({type: 'bundle'});
  if (!dock) actions.push({type: 'check'});
  if (dock !== problem.incoming) actions.push({type: 'undo'});
  return {
    text: 'Toa có ' + tens + ' bó và ' + loose + ' thùng lẻ. Bến còn ' + dock + ' thùng.',
    objects: problem.crates.map(id => ({ id, location: remaining.includes(id) ? 'dock' : 'train' })),
    hitAreas: actions.filter(x => x.targetId).map(x => x.targetId),
    primary: loose >= 10 ? 'bundle' : dock ? 'move' : 'check', actions,
  };
}
export const cargoRules = freeze({make, replay, reduce, check, describe});
