import { bounded, freeze, uint } from './contracts.js';
import { bayDefinition, bridgeDefinition } from './registry.js';

// A move is a stable object ID (or plank ID plus ruler tick), never a pixel.
const move = targetId => ({ type: 'move', targetId });
const button = type => ({ type });
function reduce(replay) {
  return (p, steps, action) => {
    if (action.type === 'undo') return steps.length ? steps.slice(0,-1) : null;
    if (action.type !== 'move') return null;
    const next = [...steps, action.targetId];
    return replay(p, next) ? next : null;
  };
}

function bayMake(def, id, seed) {
  if (def !== bayDefinition || !uint(seed)) return null;
  const v = def.variants.find(f => f.variantId === id);
  if (!v) return null;
  const stones = Array.from({length:v.count}, (_,i) => ({
    id:'stone-'+i, value:v.origin + i*v.step,
  }));
  return freeze({...v, stones, fingerprint:['line','landing',v.origin,v.step,v.start,v.jumps].join(':')});
}

function bayReplay(p, steps) {
  if (!p || !bounded(steps, 2)) return null;
  const [first, second] = steps;
  if (steps.length && first !== 'turtle') return null;
  const tick = steps.length === 2 ? p.stones.findIndex(s => s.id === second) : p.start;
  if (tick < 0 || (steps.length === 2 && tick === p.start)) return null;
  return { aboard:!!steps.length, tick, value:p.stones[tick].value };
}

function bayCheck(p, pos) {
  if (!p || typeof pos?.aboard !== 'boolean' || !uint(pos.tick,p.count-1) ||
      pos.value !== p.stones[pos.tick].value || (!pos.aboard && pos.tick !== p.start))
    return { ready:false, reason:'invalid', objectiveFacts:null };
  const distance = pos.tick - p.start;
  const ready = pos.aboard && distance === p.jumps;
  const reason = ready ? 'ready' : !distance ? 'unfinished' : distance < p.jumps ? 'short' : 'far';
  return { ready, reason, objectiveFacts:{ distance, value:pos.value } };
}

function bayDescribe(p, pos) {
  const placed = pos.tick !== p.start;
  const actions = !pos.aboard ? [move('turtle')] : placed ? [button('check')] :
    p.stones.filter((_,i) => i !== p.start).map(s => move(s.id));
  if (pos.aboard) actions.push(button('undo'));
  return { actions, primary:actions[0].type, objects:p.stones, start:p.start, jumps:p.jumps,
    text:(pos.aboard ? 'Rùa trên bè' : 'Bè') + ' ở vạch ' + pos.value + '.' };
}

export const bayRules = freeze({
  make:bayMake, replay:bayReplay, reduce:reduce(bayReplay), check:bayCheck, describe:bayDescribe,
  reserve:(p,steps) => steps.length < 2 ? 3-steps.length : bayCheck(p,bayReplay(p,steps)).ready ? 1 : 3,
});

// The P1 tray contains four distinct physical planks including two fours.
// Each centimetre of the open span must be covered exactly once.
function bridgeMake(def, id, seed) {
  if (def !== bridgeDefinition || !uint(seed)) return null;
  const v = def.variants.find(f => f.variantId === id);
  if (!v) return null;
  const planks = v.lengths.map((length, i) => ({id:'plank-'+i, length}));
  const plans = [];
  for (const a of planks) for (const b of planks)
    if (a !== b && a.length+b.length === v.span)
      plans.push([a.id+':0', b.id+':'+a.length]);
  return freeze({...v, planks, plans,
    fingerprint:['lengthcalc','cover','cm',v.span,...[...v.lengths].sort()].join(':')});
}

function bridgeReplay(p, steps) {
  if (!p || !bounded(steps,2)) return null;
  const placed = [];
  for (const target of steps) {
    if (typeof target !== 'string' || !/^plank-[0-3]:[0-7]$/.test(target)) return null;
    const [id,tick] = target.split(':');
    const plank = p.planks.find(item => item.id === id);
    if (!plank || +tick >= p.span || placed.some(item => item.id === id)) return null;
    placed.push({...plank, at:+tick});
  }
  return {placed};
}

function bridgeCheck(p, pos) {
  const invalid = {ready:false, reason:'invalid', objectiveFacts:null};
  if (!p || !bounded(pos?.placed, 2)) return invalid;
  const counts = Array(p.span).fill(0);
  const used = new Set();
  let excess = 0;
  for (const part of pos.placed) {
    if (!part || !uint(part.at,p.span-1) || used.has(part.id) ||
        !p.planks.some(plank => plank.id === part.id && plank.length === part.length)) return invalid;
    used.add(part.id);
    for (let i=part.at;i<part.at+part.length;i++) {
      if (i >= p.span) excess++;
      else counts[i]++;
    }
  }
  const holes = [], overlaps = [];
  counts.forEach((n,i) => { if (!n) holes.push(i); if (n > 1) overlaps.push(i); });
  const reason = used.size < 2 ? 'unfinished' : overlaps.length ? 'overlap' :
    excess ? 'excess' : holes.length ? 'gap' : 'ready';
  return {ready:reason === 'ready', reason, objectiveFacts:{holes,overlaps,excess}};
}

function bridgeDescribe(p, pos) {
  const free = p.planks.filter(part => !pos.placed.some(tile => tile.id === part.id));
  const actions = pos.placed.length < 2 ?
    free.flatMap(({id}) => Array.from({length:p.span}, (_,i) => move(id+':'+i))) : [button('check')];
  if (pos.placed.length) actions.push(button('undo'));
  const details = pos.placed.map(tile => 'Ván từ '+tile.at+' tới '+(tile.at+tile.length)+' cm.');
  return { actions, primary:actions[0].type, objects:p.planks, span:p.span,
    text:'Khe dài '+p.span+' cm. '+details.join(' ') };
}

// Reversing the placement order is legal as well as flipping the pair.
// Reserve room for the shortest reachable solution, including undos.
function bridgeReserve(p, steps) {
  let keep = 0;
  for (const plan of p.plans) {
    if (plan.includes(steps[0])) keep = Math.max(keep,1);
    if (steps.length === 2 && steps.every(s => plan.includes(s))) return 1;
  }
  return steps.length + 3 - 2*keep;
}

export const bridgeRules = freeze({
  make:bridgeMake, replay:bridgeReplay, reduce:reduce(bridgeReplay), check:bridgeCheck,
  describe:bridgeDescribe, reserve:bridgeReserve,
});
