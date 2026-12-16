import test from 'node:test';
import assert from 'node:assert/strict';
import { registry } from '../dist/universe/registry.js';
import { missions, levels, boards, routeKey } from '../dist/universe/term1/catalog.js';
import { adapter } from '../dist/universe/term1/view.js';
import { createRun, describeRun, validRun, transition } from '../dist/universe/mission.js';
import { openVoyage, runAt, observations, validVoyage } from '../dist/universe/voyage-store.js';
import { validObservation } from '../dist/universe/schema.js';
import { train } from '../dist/universe/term1/train.js';
import { solution } from './term1-paths.mjs';

const def=(lesson,kind)=>missions.find(d=>d.lesson===lesson && (!kind || kind===d.kind));
const key=(lesson,level=0,kind)=>routeKey(def(lesson,kind),levels[level]);
const make=(d,level,seed=0)=>createRun(d,{runId:'qa',variantId:levels[level].variantId,seed});
const event=(r,id)=>({runId:r.runId,expectedSeq:r.seq,
  ...(['hint','undo','check'].includes(id)?{type:id}:{type:'move',targetId:id})});
function advance(r,id) {
  const result=transition(r,event(r,id));
  assert.ok(result.ok,JSON.stringify([id,r.missionId,r.variantId,r.seed,describeRun(r).text]));
  return result.run;
}

test('HKI: seven boards, 36 quests and every declared objective has its own playable field task',()=>{
  assert.equal(boards.length,7);
  assert.equal(new Set(missions.map(d=>d.questId)).size,36);
  assert.equal(new Set(missions.map(d=>d.missionId)).size,98);
  for(const q of registry.lessons.slice(0,36)) {
    const parts=missions.filter(d=>d.questId===q.questId);
    assert.deepEqual(new Set(parts.map(d=>d.objectiveId)),new Set(q.objectiveIds));
    for(const d of parts) {
      assert.equal(d.boardId,q.boardId);
      assert.ok(boards.find(b=>b.boardId===q.boardId).places.includes(d.placeId));
      assert.equal(d.returnAnchor,registry.places.find(p=>p.placeId===d.placeId).anchorId);
    }
  }
  assert.equal(new Set(missions.filter(d=>d.lesson===36).map(d=>d.section)).size,4);
});

test('All 294 objective-mode routes: physical solution, saved replay, finite geometry, touch and stale rejection',()=>{
  for(const d of missions) for(const {level} of levels) for(const seed of [0,1,0xffffffff]) {
    const r=make(d,level,seed), view=describeRun(r);
    assert.ok(view.text && view.confirm && view.actions.length);
    assert.equal(view.check.ready,false);
    assert.equal(transition(r,event(r,'check')).ok,false);
    assert.equal(transition(r,event(r,'unknown-id')).ok,false);
    assert.equal(transition(r,event(r,'undo')).ok,false);
    const path=solution(d.kind,level,seed,d.lesson);
    assert.ok(path.length>0,d.missionId);
    const moved=path.reduce(advance,r);
    assert.equal(transition(moved,event(r,path[0])).reason,'stale');
    const done=advance(moved,'check');
    assert.equal(done.status,'complete',JSON.stringify([d.missionId,level,seed,path]));
    assert.ok(validRun(JSON.parse(JSON.stringify(done))));
    assert.equal(transition(done,event(done,'check')).ok,false);
    assert.equal(done.firstCheck,'correct');
    if(seed) continue;
    for(const [width,height,top,bottom] of [[320,568,180,76],[640,360,88,76],[568,320,78,76],[1280,800,170,72]]) {
      const {vertices,buttons}=adapter(view,false).draw({width,height,top,bottom});
      assert.ok(vertices.length>0 && vertices.every(Number.isFinite));
      assert.ok(buttons.length>0 && buttons.length<=6);
      for(const b of buttons) {
        assert.ok(b.w>=48 && b.h>=48 && b.x>=b.w/2 && b.x+b.w/2<=width && b.y>=top+b.h/2 &&
          b.y+b.h/2<=height-bottom);
        assert.ok(buttons.every(a=>a===b || Math.abs(a.x-b.x)>=(a.w+b.w)/2));
      }
    }
  }
});

test('B01–06: direction, equal values, names by role, and no substitution of 47 for 74',()=>{
  const base=make(def(1),0);
  const loaded=[...Array(7).fill('ten'),...Array(4).fill('one')].reduce(advance,base);
  const transposed=['tag-47','check'].reduce(advance,loaded);
  assert.equal(transposed.status,'active');
  assert.equal(transposed.firstCheck,'incorrect');
  assert.equal(['tag-74','check'].reduce(advance,transposed).status,'complete');
  for (const [seed,total] of [74,0,9,10,100].entries()) {
    const task=train('number',0,seed,1);
    assert.equal(task.describe({t:Math.floor(total/10),u:total%10,tag:total}).ready,true);
  }
  const labels=make(def(3,'terms'),0);
  assert.equal(['role-1','role-0','role-0','check'].reduce(advance,labels).status,'active');
  assert.equal(['role-0','role-0','role-1','check'].reduce(advance,labels).status,'complete');
  const equal=make(def(4),0,1);
  assert.equal(['match','check'].reduce(advance,equal).status,'complete');
  assert.equal(['match','a','b','check'].reduce(advance,equal).status,'active');
});

test('B19–24: manual carry at every legal point, borrowing either order and ten bundles',()=>{
  for(let i=3;i<=8;i++) {
    const path=Array(8).fill('dock-1');
    path.splice(i,0,'bind');
    const done=[...path,'check'].reduce(advance,make(def(19),0));
    assert.equal(done.status,'complete');
    const {t,u}=describeRun(done).position;
    assert.deepEqual([t,u],[5,5]);
  }
  const two=make(def(20),0);
  const path=solution('add2',0,0,20);
  const correct=path.reduce(advance,two);
  const {t,u}=describeRun(correct).position;
  assert.deepEqual([t,u],[6,3]);
  assert.equal(describeRun(path.filter(k=>k!=='bind').reduce(advance,two)).check.ready,false);
  const hundred=solution('add1',0,0,21).reduce(advance,make(def(21,'add1'),0));
  assert.deepEqual([describeRun(hundred).position.t,describeRun(hundred).position.u],[10,0]);
  for(const prefix of [['open','dock-10','dock-10'],['dock-10','dock-10','open']]) {
    const r=[...prefix,...Array(8).fill('dock-1'),'check'].reduce(advance,make(def(23),0));
    const {t,u,dock}=describeRun(r).position;
    assert.deepEqual([t,u,dock,r.status],[3,6,28,'complete']);
  }
});

function storage() {
  let raw=null, denied=false, lease=true;
  const store={getItem:()=>raw,setItem:(_,v)=>{if(denied) throw Error();raw=v;}};
  return {load:()=>openVoyage('world-1',()=>lease,()=>store),
    block:v=>denied=v,lock:v=>lease=!v};
}
const write=(j,id)=>j.act(event(runAt(j.state),id));
function open(j,id,replace) {
  assert.equal(j.save(j.prepare(id,replace)),'');
}
function finish(j) {
  const r=runAt(j.state), d=missions.find(d=>d.missionId===r.missionId);
  const level=levels.find(v=>v.variantId===r.variantId).level;
  for (const step of [...solution(d.kind,level,r.seed,d.lesson),'check']) assert.equal(write(j,step),'');
}

test('P1 journal upgrade, three desks, explicit retirement, failed writes and independent evidence',()=>{
  const s=storage();
  let j=s.load();
  open(j,'wind-station');
  assert.equal(j.state.format,1);
  const stale=s.load();
  open(j,key(1,1));
  const before=j.state;
  s.block(true);
  assert.ok(write(j,'hint'));
  assert.equal(j.state,before);
  s.block(false);
  assert.ok(stale.save(stale.prepare('home')));
  assert.equal(write(j,'hint'),'');
  j=s.load();
  assert.equal(runAt(j.state).maxHint,1);
  open(j,key(2,1));
  assert.equal(j.prepare(key(3)),null);
  const number=runAt(j.state,key(1,1));
  open(j,key(3),number.runId);
  assert.equal(j.state.replaced[0].maxHint,1);
  finish(j);
  assert.equal(observations(j.state)[0].independent,false);
  open(j,key(1,1));
  finish(j);
  assert.equal(observations(j.state).at(-1).independent,false);
  open(j,key(2,1));
  finish(j);
  const {runId,independent,key:k,...observation}=observations(j.state).find(r=>r.key===key(2,1));
  assert.equal(independent,true);
  assert.equal(k,key(2,1));
  assert.ok(validObservation(observation,runAt(j.state)));
  assert.equal(validVoyage(j.state,'world-3'),false);
  const tamper=structuredClone(j.state);
  tamper.stamps[0].localDay='2026-00-00';
  assert.equal(validVoyage(tamper,'world-1'),false);
  s.lock(true);
  assert.ok(j.save(j.prepare('home')));
});

test('A failed first check followed by undo and correct review never becomes independent',()=>{
  const s=storage(), j=s.load();
  open(j,key(4,1));
  for (const step of ['match','check','undo']) assert.equal(write(j,step),'');
  finish(j);
  const row=observations(s.load().state)[0];
  assert.equal(row.corrected,true);
  assert.equal(row.independent,false);
  assert.equal(row.firstOutcome,'incorrect');
});

test('Near cap, retire explicitly and preserve hint/error without trapping the child',()=>{
  const j=storage().load();
  const id=key(1,1);
  open(j,id);
  assert.equal(write(j,'hint'),'');
  for(let i=0;i<127;i++) {assert.equal(write(j,'one'),'');assert.equal(write(j,'undo'),'');}
  const old=runAt(j.state);
  assert.equal(old.seq,255);
  open(j,id,old.runId);
  assert.notEqual(runAt(j.state).runId,old.runId);
  assert.equal(j.state.replaced[0].maxHint,1);
  finish(j);
  assert.equal(observations(j.state)[0].independent,false);
});

test('All seven boards fit one pilot journal; every station survives a full reload',()=>{
  const s=storage();
  let j=s.load();
  for(const v of levels) for(const b of boards) {
    for(const d of missions.filter(d=>d.boardId===b.boardId)) {
      open(j,routeKey(d,v));
      finish(j);
      assert.equal(runAt(j.state).status,'complete');
    }
    j=s.load();
    assert.equal(j.error,'');
  }
  const rows=observations(j.state);
  assert.equal(rows.length,294);
  assert.equal(rows.filter(o=>o.key.endsWith(':guide') && o.independent).length,0);
  assert.equal(rows.filter(o=>o.independent).length,new Set(rows.filter(o=>o.independent).map(o=>o.fingerprint)).size);
});

test('Retiring guided work cannot revoke earlier independent work or grant later repeats',()=>{
  const s=storage(), j=s.load();
  open(j,key(2,1));
  finish(j);
  assert.equal(observations(j.state)[0].independent,true);
  open(j,key(2));
  open(j,key(4));
  open(j,key(15));
  open(j,key(31,1),runAt(j.state,key(2)).runId);
  assert.equal(observations(s.load().state)[0].independent,true);
  const fake=structuredClone(j.state);
  fake.replaced[0].preceding.push(runAt(j.state).runId);
  assert.equal(validVoyage(fake,'world-1'),false);
  finish(j);
  open(j,key(2));
  open(j,key(2,2),runAt(j.state,key(2)).runId);
  finish(j);
  const records=observations(s.load().state);
  assert.equal(records[0].independent,true);
  assert.equal(records.at(-1).independent,false);
});
