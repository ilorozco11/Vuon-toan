import { freeze, uint } from '../contracts.js';
import { fieldDefinition } from '../fields.js';
import { generate } from '../term2/generate.js';
import { train } from './train.js';
import { harvest } from './harvest.js';
import { geometry } from './geometry.js';
import { time } from './time.js';

const families = new Map([
  ...['clock','calendar'].map(k=>[k,time]),
  ...['lines','shapes','flatshapes','draw','assembly'].map(k=>[k,geometry]),
  ...['add20','sub20','moreless','story20','kg','litre'].map(k=>[k,harvest]),
]);

export function fieldProblem(d,variantId,seed) {
  if (!d || fieldDefinition(d.missionId) !== d || !uint(seed) || (d.table && d.fixedSeed!==seed)) return null;
  const mode = d.variants.find(v => v.variantId === variantId);
  if (!mode) return null;
  const family = d.lesson>36 ? generate : families.get(d.kind) ?? train;
  const problem = family(d.kind,mode.level,seed,d.lesson);
  // Same multiplication with rearranged operands is not fresh evidence.
  const facts = d.lesson===75 && d.kind==='multmeaning'
    ? 'multiply:'+ [problem.params.each,problem.params.groups].sort((a,b)=>a-b).join(':') : problem.fingerprint;
  return freeze({...problem, mode, d, fingerprint:d.objectiveId+':'+facts});
}

// Only IDs cross the UI boundary. The transient stack contains snapshots built
// by the family's moves, never data received from the browser or a saved score.
const position = (p,stack) => stack.at(-1) ?? p.initial;
function reduce(p,stack,event) {
  if (event.type === 'undo') return stack.length ? stack.slice(0,-1) : null;
  if (event.type !== 'move') return null;
  const move = p.describe(position(p,stack)).moves.find(m => m.id === event.targetId);
  return move?.next ? [...stack,move.next] : null;
}
function check(p,s) {
  const scene = p.describe(s);
  const ready = s !== p.initial && !!scene.attempted && !!scene.ready;
  return {ready, reason:ready ? 'ready' : scene.attempted && s !== p.initial ? 'retry' : 'unfinished',
    objectiveFacts:{objectiveId:p.d.objectiveId, position:s}};
}
function describe(p,s) {
  const scene = p.describe(s);
  const actions = scene.moves.filter(m=>m.next).map(({id})=>({type:'move',targetId:id}));
  actions.push({type:'undo'},{type:'check'});
  return {scene, actions, primary:scene.attempted ? 'check' : 'move',
    text:p.prompt+' '+scene.text, prompt:p.prompt, confirm:p.confirm, mode:p.mode, d:p.d};
}
export const fieldRules = freeze({make:fieldProblem,replay:position,reduce,check,describe,reserve:()=>1});
