import test from 'node:test';
import assert from 'node:assert/strict';
import { geometry } from '../dist/universe/term1/geometry.js';
import { solution } from './term1-geometry-solver.mjs';

const families = ['lines','shapes','flatshapes','draw','assembly'];
const levels = [0,1,2];
const seeds = n => Array.from({length:n}, (_,i)=>i);
const distance = ([x,y],[u,v]) => Math.hypot(x-u,y-v);
const determinant = ([x,y],[u,v],[a,b]) => (u-x)*(b-y) - (v-y)*(a-x);
const tag = (a,b) => [a,b].sort().join('');

// Capture the actual scene sent to WebGL. The checks below reconstruct the
// mathematics from positions, not from a fixture's answer, hints or success.
function capture(view) {
  const pins = [], segments = [], labels = [], polygons = [];
  const check = ([x,y]) => {
    assert.ok(Math.abs(x) <= 5.6 && y >= -3.25 && y <= .95, 'point outside workshop: '+[x,y]);
  };
  view.draw({
    slab(x,y,w,h) {
      check([x-w/2,y-h/2]); check([x+w/2,y+h/2]);
      if (w === .31 && h === .31) pins.push([x,y]);
    },
    line(x,y,u,v) {
      check([x,y]); check([u,v]);
      assert.ok(x !== u || y !== v);
      segments.push([[x,y],[u,v]]);
    },
    label(t,x,y) { check([x,y]); labels.push([t,[x,y]]); },
    poly(p) {
      p.forEach(check);
      assert.ok(Math.abs(determinant(...p)) > .001);
      polygons.push(p);
    }
  });
  return {pins,segments,labels,polygons};
}
function follow(task, route) {
  let state = task.initial;
  for (const id of route) {
    const view = task.describe(state), m = view.moves.find(m=>m.id === id);
    assert.ok(m?.next, task.prompt+' missing '+id);
    assert.ok(view.moves.length <= 6);
    assert.ok(view.moves.every(m => m.title && /^[a-z0-9_.:-]{1,48}$/.test(m.id)));
    capture(view);
    state = structuredClone(m.next);
  }
  return task.describe(state);
}
test('B25–28, B34, B36: all workshop controls solve and replay without hidden state', () => {
  const lessonFor = [25,26,26,27,27];
  for (const [n,k] of families.entries()) for (const l of levels) {
    const prints = new Set();
    for (const [i,lesson] of [lessonFor[n],28,34,36].entries()) {
      for (const s of [i,i+5,0xffffffff]) {
        const p = geometry(k,l,s,lesson);
        assert.equal(p.hints.length,3);
        assert.equal(p.describe(p.initial).ready,false);
        const route = solution(k,l,s,lesson);
        const last = follow(geometry(k,l,s,lesson), route);
        assert.equal(last.attempted,true);
        assert.equal(last.ready,true);
        assert.ok(last.success.length > 10);
        capture(last);
        prints.add(p.fingerprint);
      }
    }
    assert.ok(prints.size > 1, k+' needs new data');
  }
});

test('B25: exactly one pair collinear through M, independent of selection order and tool', () => {
  for (const l of levels) for (const seed of seeds(36)) {
    const p = geometry('lines',l,seed);
    const [centre,...points] = capture(p.describe(p.initial)).pins;
    assert.equal(new Set(points.map(String)).size,3);
    let good = 0;
    for (const a of levels) for (const b of levels) if (a !== b) for (const tool of levels) {
      const v = p.describe({ends:[a,b],tool});
      const expected = Math.abs(determinant(centre,points[a],points[b])) < .00001 && tool === l;
      assert.equal(v.ready,expected);
      if (expected) ++good;
      capture(v);
    }
    assert.equal(good,2);
  }
});

test('B26: all legs are to scale; a shortcut or a wrong sum never lights the route', () => {
  for (const l of levels) for (const seed of seeds(27)) {
    const p = geometry('shapes',l,seed);
    const {pins,labels} = capture(p.describe(p.initial));
    const legs = labels.filter(([s])=>s.endsWith(' cm')).map(([s])=>parseInt(s,10));
    if (!l && !seed) assert.deepEqual(legs,[3,4,5]);
    const scale = distance(pins[0],pins[1])/legs[0];
    assert.equal(legs.length,3);
    for (const [i,n] of legs.entries()) assert.ok(Math.abs(distance(pins[i],pins[i+1])/scale - n)<.00001);
    const total = legs[0]+legs[1]+legs[2];
    const cards = p.describe({measuring:true,edges:[],value:null}).moves.map(m=>m.next.value).filter(Number.isInteger);
    assert.equal(cards.filter(v=>v === total).length,1);
    for (const bits of seeds(16)) {
      const edges = ['AB','BC','CD','AD'].filter((_,i)=>bits & (1<<i));
      for (const value of cards) {
        const v = p.describe({edges,measuring:true,value});
        assert.equal(v.ready,bits===7 && value===total);
      }
    }
  }
});

test('B26, B28: a marked outline must visit convex corners cyclically; no duplicates, diagonals or bow ties', () => {
  for (const l of levels) for (const seed of seeds(24)) {
    const p = geometry('flatshapes',l,seed);
    let correct = 0;
    for (const frame of [0,1]) {
      const v = p.describe({frame,edges:[]});
      const {pins,labels,segments} = capture(v);
      const letter = pt => labels.find(([,q])=>distance(pt,q)<.5)[0];
      const angle = ([x,y]) => Math.atan2(y+1.17,x);
      const order = pins.sort((a,b)=>angle(a)-angle(b)).map(letter);
      assert.equal(new Set(order).size,4);
      const wanted = order.map((a,i)=>tag(a,order[(i+1)%4])).sort().join(' ');
      const drawn = segments.map(([a,b])=>tag(letter(a),letter(b))).sort().join(' ');
      const buttons = v.moves.filter(m=>m.id!=='swap');
      for (const bits of seeds(32)) {
        const edges = buttons.filter((_,i)=>bits & (1<<i)).map(m=>m.label);
        const g = p.describe({frame,edges});
        assert.equal(g.ready, drawn===wanted && edges.sort().join(' ')===wanted);
        if (g.ready) ++correct;
      }
      const again = p.describe(buttons[0].next).moves.find(m=>m.id===buttons[0].id);
      assert.deepEqual(again.next.edges,[]);
    }
    assert.equal(correct,1);
  }
});

test('B27: shifted ruler, reversed ends and every valid free segment', () => {
  for (const l of levels) for (const seed of seeds(12)) {
    const p = geometry('draw',l,seed);
    const target = Number(p.prompt.match(/dài (\d+) cm/)[1]);
    const anchor = p.prompt.match(/ở vạch (\d+)/)?.[1];
    const {pins,labels} = capture(p.describe(p.initial));
    const marks = labels.slice(0,6).map(([s])=>Number(s));
    const unit = distance(pins[0],pins[1]);
    const answers = [];
    for (const [i,a] of marks.entries()) for (const [j,b] of marks.entries()) if (a !== b) {
      const expected = Math.abs(distance(pins[i],pins[j])/unit-target)<.00001 &&
        (anchor === undefined || a===Number(anchor) || b===Number(anchor));
      const v = p.describe({ends:[a,b]});
      assert.equal(v.ready,expected);
      if (v.ready) answers.push([a,b]);
    }
    assert.ok(answers.length >= (l===2 ? 4 : 2));
  }
});

test('B27: all folds, cuts and rotations checked by triangle containment and area', () => {
  for (const seed of seeds(5)) {
    const p = geometry('assembly',0,seed);
    let solutions = 0;
    for (const fold of levels) for (const cut of levels) {
      capture(p.describe({...p.initial,fold}));
      for (const i of seeds(4)) for (const j of seeds(4)) {
        const s = {fold,cut,turns:[i,j],placed:[true,true]};
        const v = p.describe(s);
        const [target,a,b] = capture(v).polygons;
        const fits = ([x,y]) => x >= target[0][0] && x <= target[2][0] && y >= target[0][1] && y <= target[2][1];
        const inside = (t,q) => t.every((a,i)=>determinant(a,t[(i+1)%3],q) > .000001);
        // Exact area check plus interior samples, not a comparison of tile IDs or turns.
        const area = Math.abs(determinant(...target));
        const noGap = (t,u) => {
          for (const x of [.13,.37,.62,.84]) for (const y of [.08,.29,.56,.93]) {
            const q = [target[0][0]+x*(target[2][0]-target[0][0]),target[0][1]+y*(target[2][1]-target[0][1])];
            if (inside(t,q)===inside(u,q)) return false;
          }
          return true;
        };
        const good = fold===cut && a.length===3 && b.length===3 && [...a,...b].every(fits) &&
          Math.abs(Math.abs(determinant(...a))+Math.abs(determinant(...b))-2*area)<.00001 && noGap(a,b);
        assert.equal(v.ready, good);
        assert.equal(p.describe({...s,placed:[false,true]}).ready,false);
        if (good) ++solutions;
      }
    }
    assert.equal(solutions,seed===0 ? 8 : 4);
  }
});
