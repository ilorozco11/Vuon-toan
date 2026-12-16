import test from 'node:test';
import assert from 'node:assert/strict';
import { missions, routeInfo, routeKey } from '../dist/universe/fields.js';
import { createRun, transition } from '../dist/universe/mission.js';
import { validVoyage, openVoyage, runAt, observations, newSeed } from '../dist/universe/voyage-store.js';
import { day, representation } from '../dist/universe/term2/evidence.js';
import { recall, rehearsal } from '../dist/universe/term2/recall.js';
import { trips, journey, parade } from '../dist/universe/term2/trips.js';
import { adapter } from '../dist/universe/term1/view.js';
import { solution as first } from './term1-paths.mjs';
import { solution as second } from './term2-paths.mjs';

const origin=Date.UTC(2024,0,1,4,20);
const slot='world-1';
function storage() {
  let raw=null,fail=false;
  const disk={getItem:()=>raw,setItem:(_,v)=>{if(fail) throw Error();raw=v;}};
  return {open:()=>openVoyage(slot,()=>true,()=>disk),block:v=>{fail=v;}};
}
const event=(r,id)=>({runId:r.runId,expectedSeq:r.seq,...(['hint','check','undo'].includes(id) || id==='bundle' && !r.missionId.includes('.field.')?{type:id}:{type:'move',targetId:id})});
const route=(n,k,v='solo')=>'g2.kntt.b'+n+'.field.'+k+':'+v;
function solve(j,key,hint=false) {
  assert.equal(j.save(j.prepare(key)),'');
  const {d,v}=routeInfo(key);
  const path=(d.lesson<37?first:second)(d.kind,v.level,runAt(j.state).seed,d.lesson);
  for(const action of [...(hint?['hint']:[]),...path,'check']) assert.equal(j.act(event(runAt(j.state),action)),'');
  assert.equal(runAt(j.state).status,'complete');
}
function stamp(id,ms,offsetMinutes=420) {
  return {id,checkedAtMs:ms,offsetMinutes,localDay:new Date(ms+offsetMinutes*60000).toISOString().slice(0,10)};
}
function dateJournal(j,deltas) {
  const stamps=j.state.stamps.map(({id},i)=>stamp(id,origin+deltas[i],i%2?420:-600));
  assert.equal(j.replaceState({...j.state,stamps}),'');
}

test('X04 two different solo facts + 24 h + different construction, not just another mode',()=>{
  const s=storage(),j=s.open();
  solve(j,route(19,'add1','guide'),true);
  solve(j,route(19,'add1'));
  solve(j,route(21,'add1'));
  solve(j,route(69,'add1'));
  for(const [time,expected] of [[3*day-1,'practice'],[day,'practice'],[3*day,'transfer']]) {
    dateJournal(j,[0,day,day*2,time]);
    const rows=observations(s.open().state);
    assert.deepEqual(rows.map(o=>o.independent),[false,true,true,true]);
    assert.deepEqual(rows.map(o=>o.context),['practice','practice','practice',expected]);
    assert.equal(new Set(rows.map(o=>o.fingerprint)).size,4);
  }
  const old=j.state;
  assert.equal(j.replaceState(JSON.parse(JSON.stringify(old))),'');
  assert.deepEqual(observations(j.state),observations(old));
  solve(j,route(24,'add1'),true);
  dateJournal(j,[0,day,2*day,3*day,7*day]);
  const report=recall(j.state);
  const g=report.groups.find(g=>g.objectiveId==='g2.objective.add1');
  assert.equal(g.labelNow,'Nên ôn lại');
  assert.equal(g.transfer.checkedAtMs,origin+day*3);
  assert.equal(report.next.d.kind,'add1');
  assert.equal(report.next.reason,'Lần trước còn vướng');
  assert.deepEqual(recall(j.state),recall(j.state));
});

test('X04 same representation never earns transfer; no extra credit on repeated table fact',()=>{
  const s=storage(),j=s.open();
  for(const id of [route(19,'add1'),route(21,'add1'),route(24,'add1','apply'),route(39,'mult2'),'u2.table.mult2.1:solo'])
    solve(j,id);
  dateJournal(j,[0,day,day*3,day*4,day*5]);
  const rows=observations(j.state);
  assert.equal(rows.some(r=>r.context==='transfer'),false);
  assert.equal(rows.at(-1).independent,false);
  assert.equal(rows.at(-1).fingerprint,rows.at(-2).fingerprint);
  for(const pair of [['nocarry','unload'],['terms','dispatch']]) {
    const get=k=>missions.find(d=>d.kind===k);
    assert.equal(representation(get(pair[0])),representation(get(pair[1])));
  }
  const newer=JSON.parse(JSON.stringify(j.state));
  newer.stamps[2]=stamp(newer.stamps[2].id,Date.now()+2*day);
  assert.equal(observations(newer).some(r=>r.context==='transfer'),false);
  assert.equal(recall({format:1,runs:[]},origin,39).next.d.lesson,39);
});

test('X03 voyages have bounded stops, routes out of order, real gates and replay without rewards',()=>{
  for(const t of trips) for(const reverse of [false,true]) {
    const s=storage();
    let j=s.open();
    const targets=t.stops.map(([k])=>k);
    for(const key of reverse?targets.reverse():targets) {
      if(key==='cloud-bridge'||key==='wind-station') {
        assert.equal(j.save(j.prepare(key)),'');
        const steps=key==='wind-station'?[...Array(8)].map((_,i)=>'crate-'+i):['plank-0:0','plank-1:3'];
        if(key==='wind-station') steps.splice(3,0,'bundle');
        for(const id of [...steps,'check']) assert.equal(j.act(event(runAt(j.state),id)),'',id);
      } else solve(j,key,key.includes('lamps')||key.includes('holds'));
      j=s.open();
      assert.equal(j.error,'');
      const state=journey(j.state,t.id);
      assert.equal(state.ready,t.id==='C01'?state.stops.slice(0,2).every(x=>x.done):state.complete);
    }
    const result=journey(j.state,t.id),before=JSON.stringify(j.state);
    assert.equal(result.complete,true);
    if(t.id!=='B75') assert.ok(result.stops.some(s=>s.note.includes('gợi ý')));
    for(const step of [0,1,2,0]) {
      const view=parade(result,step),frame=adapter(view,false);
      const shot=frame.draw({width:320,height:568,top:162,bottom:76});
      assert.ok(shot.vertices.length && shot.vertices.every(Number.isFinite));
    }
    assert.equal(JSON.stringify(j.state),before);
  }
});

test('X05: current and old local journal, CAS, wrong slot, failed disk and schema validation',()=>{
  const s=storage(),j=s.open(),old=s.open();
  solve(j,route(37,'multmeaning'));
  const data=JSON.parse(JSON.stringify(j.state));
  assert.ok(old.clear());
  assert.ok(j.replaceState({...data,slot:'world-2'}));
  assert.ok(j.replaceState({...data,mastered:true}));
  assert.ok(j.replaceState({...data,stamps:[]}));
  s.block(true);
  assert.ok(j.clear());
  assert.deepEqual(s.open().state,data);
  s.block(false);
  assert.equal(j.clear(),'');
  assert.equal(s.open().state.format,1);
  assert.equal(j.replaceState(data),'');
  assert.deepEqual(s.open().state,data);
});

test('All curriculum modes + 40 table facts + 3 tour-only checkpoints fit and replay in one save',()=>{
  const s=storage(),j=s.open();
  const data={...j.state,format:2,stamps:[],replaced:[],runs:[]};
  for(const d of missions) for(const v of d.variants) {
    const key=routeKey(d,v), seed=newSeed(data,key), id='all-'+data.runs.length;
    let r=createRun(d,{runId:id,variantId:v.variantId,seed});
    const solve=d.lesson<=36?first:second;
    for(const action of [...solve(d.kind,v.level,seed,d.lesson),'check']) {
      const result=transition(r,event(r,action));
      assert.ok(result.ok,key+' '+seed+' '+action);
      r=result.run;
    }
    assert.equal(r.status,'complete',key+' '+seed);
    data.runs.push(r);
    data.stamps.push(stamp(id,origin+data.runs.length*1000));
  }
  assert.equal(data.runs.length,664);
  assert.ok(JSON.stringify(data).length<1500000);
  assert.ok(validVoyage(data,slot));
  assert.equal(j.replaceState(data),'');
  const loaded=s.open().state;
  assert.deepEqual(loaded,data);
  assert.equal(observations(loaded).length,664);
  const report=recall(loaded);
  assert.equal(report.groups.length,53);
  assert.ok(report.groups.every(g=>g.choice.key.startsWith('practice:')));
  for(const g of report.groups) {
    const trial=rehearsal(loaded,g.choice.key);
    assert.ok(trial?.run);
    assert.equal(trial.run.status,'active');
    assert.equal(trial.run.firstCheck,null);
  }
  assert.deepEqual(s.open().state,data);
});
test('Retiring a helped attempt after transfer preserves the warning and the earlier transfer',()=>{
  const s=storage(),j=s.open();
  for(const n of [19,21,69]) solve(j,route(n,'add1'));
  dateJournal(j,[0,day,day*3]);
  const open=(key,replace)=>assert.equal(j.save(j.prepare(key,replace)),'');
  open(route(24,'add1'));
  const run=runAt(j.state);
  assert.equal(j.act(event(run,'hint')),'');
  open(route(37,'multmeaning'));
  open(route(39,'mult2'));
  open(route(40,'mult5'),run.runId);
  const g=recall(s.open().state).groups.find(g=>g.objectiveId==='g2.objective.add1');
  assert.ok(g.transfer);
  assert.equal(g.labelNow,'Nên ôn lại');
  assert.equal(g.retired[0].maxHint,1);
});
