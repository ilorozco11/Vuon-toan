import test from 'node:test';
import assert from 'node:assert/strict';
import { market } from '../dist/universe/term2/market.js';
import { missions } from '../dist/universe/term2/catalog.js';
import { solveMarket } from './helpers/solve-market.js';
import { diorama } from '../dist/universe/diorama.js';

const ids = n => Array.from({length:n},(_,i)=>i);
const marketMissions=missions.filter(d=>['solids','lengthunits','measurechoice','lengthcalc','money'].includes(d.kind));
function step(p,s,id) {
  const {moves}=p.describe(s);
  const next=moves.find(m=>m.id===id)?.next;
  assert.ok(next,'Unreachable '+id+' in '+p.fingerprint);
  return next;
}

test('Every market variant has six or more distinct tasks with a legal short route',()=>{
  assert.equal(marketMissions.length,17);
  for (const {kind,lesson,variants} of marketMissions) for(const {level} of variants) {
    const seen=new Set();
    for (const seed of [...ids(24),0xffffffff]) {
      const p=market(kind,level,seed,lesson);
      seen.add(p.fingerprint);
      assert.ok(p.prompt && p.confirm && p.hints.length===3 && p.hints.every(Boolean));
      assert.doesNotMatch(p.prompt,/undefined|NaN|dài dài/);
      assert.equal(p.describe(p.initial).ready,false);
      const path=solveMarket(p);
      assert.ok(path.length>=1 && path.length<=8);
      const end=path.reduce((s,id)=>step(p,s,id),p.initial);
      const scene=p.describe(end);
      assert.ok(scene.attempted && scene.ready);
      assert.ok(scene.moves.length<=6 && scene.moves.every(m=>m.title && m.label));
      assert.equal(new Set(scene.moves.map(m=>m.id)).size,scene.moves.length);
    }
    assert.ok(seen.size>=6,kind+' '+lesson+' '+level);
  }
});

test('B46/47: rotating true solids preserves both valid choices; a flat drawing never fits',()=>{
  for(const seed of ids(20)) {
    const p=market('solids',1,seed,47);
    const {pieces,required}=p.params;
    let s=p.initial;
    for(const angle of ids(4)) {
      let correct=0;
      for (const left of ids(5)) for (const right of ids(5)) {
        if(left===right) continue;
        const pick=step(p,step(p,s,'part-'+left),'part-'+right);
        const scene=p.describe(pick);
        assert.equal(scene.ready,pieces[left]===required[0] && pieces[right]===required[1]);
        if (pieces[left]==='disc'||pieces[right]==='disc') assert.match(scene.feedback,/phẳng/);
        if (scene.ready) correct++;
        assert.deepEqual(step(p,step(p,pick,'part-'+left),'part-'+right),s);
      }
      assert.equal(correct,2);
      const d=diorama({width:320,height:568,top:180,bottom:76},12,7.6);
      p.describe(s).draw(d);
      const {vertices}=d.finish();
      assert.ok(vertices.length && vertices.every(Number.isFinite));
      const points=[];
      p.describe(s).draw({slab(){},label(){},poly(v){points.push(...v);}});
      assert.ok(points.some(([, ,h])=>h>1));
      s=step(p,s,'spin');
    }
    assert.deepEqual(s,p.initial);
  }
});

test('B55: all shown pairs use the same centimetres; a requested unit is binding',()=>{
  const cm={cm:1,dm:10,m:100,km:100000};
  for(const level of ids(3)) for(const seed of ids(12)) {
    const p=market('lengthunits',level,seed,55);
    const {from,unit,target,values,units}=p.params;
    for (const value of values) for(const mark of units) {
      const valid=target ? mark===target : cm[mark]<cm[unit];
      assert.equal(p.describe({value,mark}).ready,valid && from*cm[unit]===value*cm[mark]);
    }
  }
  const metre=market('lengthunits',2,0,73);
  assert.ok(metre.describe({value:10,mark:'dm'}).ready && metre.describe({value:100,mark:'cm'}).ready);
});

test('Fresh B55/58/73 routes reach the four core conversions without a restart',()=>{
  const seen=new Set(), answers=new Set();
  for(const lesson of [55,58,73]) for(const level of ids(3)) {
    const p=market('lengthunits',level,0,lesson);
    seen.add(p.fingerprint);
    const {from,unit}=p.params;
    const {value,mark}=solveMarket(p).reduce((s,id)=>step(p,s,id),p.initial);
    answers.add([from+unit,value+mark].sort().join('='));
  }
  assert.equal(seen.size,9);
  assert.deepEqual(answers,new Set(['10cm=1dm','100cm=1m','10dm=1m','1000m=1km']));
});

test('B55/58: survey tool alone or unit alone is insufficient',()=>{
  for (const seed of ids(12)) {
    const p=market('measurechoice',1,seed,58);
    const {tools,units}=p.params;
    const combos=tools.flatMap(tool=>units.map(unit=>({tool,unit})));
    assert.equal(combos.filter(s=>p.describe(s).ready).length,1);
    assert.ok(solveMarket(p).every(id=>!p.describe(step(p,p.initial,id)).ready));
  }
});

test('B56/73: every combination of physical tokens is scored by amount, including equal totals',()=>{
  for (const level of ids(3)) for(const seed of ids(24)) {
    const p=market('money',level,seed,73);
    const {bills,goal}=p.params;
    assert.ok(goal<=1000 && bills.every(v=>[100,200,500,1000].includes(v)));
    for (const mask of ids(2**bills.length)) {
      const selected=ids(bills.length).filter(i=>mask & (1<<i));
      const total=selected.reduce((sum,i)=>sum+bills[i],0);
      const scene=p.describe({selected});
      assert.equal(scene.ready,total===goal);
      assert.equal(scene.attempted,mask!==0);
    }
    const a=step(p,p.initial,'bill-0');
    assert.deepEqual(step(p,a,'bill-0'),p.initial);
  }
  const tray=market('money',1,0,56);
  for(const selected of [[4,5],[4,2,3,0]]) assert.ok(tray.describe({selected}).ready);
});

test('B57/75: read intervals rather than end ticks, clamp both ends, compare each possible sign',()=>{
  const ray=market('lengthcalc',1,0,57);
  assert.ok(ray.describe({a:2,b:8,value:6}).ready);
  assert.ok(!ray.describe({a:2,b:8,value:8}).ready && !ray.describe({a:1,b:7,value:6}).ready);
  for (const level of ids(3)) for(const seed of ids(24)) {
    const p=market('lengthcalc',level,seed,75);
    const {from,to,starts,ends,values,other}=p.params;
    assert.equal(from===0,level===0);
    for (const a of starts) for (const b of ends) for (const value of values) {
      for (const sign of other===null?[null]:['<','=','>']) {
        const ok=a===from && b===to && b-a===value && (other===null || sign===(value===other?'=':value<other?'<':'>'));
        assert.equal(p.describe({a,b,value,sign}).ready,ok);
      }
    }
  }
});
