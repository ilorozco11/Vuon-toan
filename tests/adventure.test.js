import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,validState} from '../dist/state.js';
import {MISSIONS,JOBS,EXTRAS,REGIONS} from '../dist/adventure/catalog.js';
import {problemFor,correctAnswer,beginAnswer} from '../dist/adventure/math.js';
import {adventureCandidate,gems,unlocked} from '../dist/adventure/state.js';

const day='2026-12-31';
test('All seven routes can finish, persist and reopen as reviews',()=>{
 let s=fresh();
 const act=action=>{
  s=adventureCandidate(s,action,day);
  assert.ok(s,JSON.stringify(action));
 };
 assert.deepEqual(REGIONS.map(r=>MISSIONS.filter(m=>m.region===r.id).length),[40,60,120,48,48,56,48]);
 assert.equal(JOBS.length,56);
 assert.ok(!unlocked(s.adventure,'city'));
 for(const {region,id} of [...MISSIONS,...JOBS,...EXTRAS]){
  act({type:'start',id});
  if(id===MISSIONS[0].id)act({type:'hint',region});
  const {seed}=s.adventure.checkpoints[region];
  act({type:'input',region,draft:problemFor(id,seed).solution});
  act({type:'submit',region});
  assert.equal(s.adventure.receipt.id,id);
  assert.ok(validState(s),id);
  assert.equal(adventureCandidate(s,{type:'submit',region},day),null);
 }
 assert.equal(s.adventure.life.festivals.length,10);
 assert.equal(gems(s.adventure).length,7);
 assert.equal(Object.keys(s.adventure.completed).length,420);
 assert.ok(s.adventure.completed[MISSIONS[0].id].helped);
});
test('Independent calendar, sums, order, diagrams and draft checks across variants',()=>{
 for(const m of [...MISSIONS,...JOBS,...EXTRAS])for(let seed=0;seed<60;seed++){
  const p=problemFor(m.id,seed),answer=p.values[p.solution[0][0]];
  assert.ok(correctAnswer(p,p.solution),m.id);
  assert.ok(!correctAnswer(p,beginAnswer(p)));
  assert.ok(!correctAnswer(p,[[0,0]]));
  if(p.kind==='date'){
   const [d,month,y,n]=p.prompt.match(/\d+/g).map(Number);
   const date=new Date(Date.UTC(y,month-1,d+n));
   assert.equal(answer,date.getUTCDate()+'/'+(date.getUTCMonth()+1));
  }
  if(p.mode==='sum'){
   for(let mask=0;mask<2**p.values.length;mask++){
    const row=p.values.flatMap((_,i)=>mask&(1<<i)?[i]:[]);
    assert.equal(correctAnswer(p,[row]),row.reduce((n,i)=>n+parseInt(p.values[i]),0)===p.target);
   }
  }
  if(p.mode==='sequence')assert.deepEqual(p.solution[0].map(i=>p.values[i]),[...p.values].sort((a,b)=>a-b));
  if(p.visual?.type==='chart')assert.equal(p.visual.counts[answer.charCodeAt(0)-65],Math.max(...p.visual.counts));
  if(['ruler','tally'].includes(p.visual?.type))assert.equal(parseInt(answer),p.visual.n);
 }
});
