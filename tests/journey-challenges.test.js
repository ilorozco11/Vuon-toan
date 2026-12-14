import test from 'node:test';
import assert from 'node:assert/strict';
import {initialInteraction,isActivityCorrect,updateInteraction,demonstrate} from '../dist/activities.js';
import {missionQuestion,missionQuestions,recordMission} from '../dist/island.js';
import {validSession} from '../dist/session-validation.js';
import {fresh,normalizeImport} from '../dist/state.js';
import {completedShowcases,recordShowcase,explorationRegion,explorationMission} from '../dist/island-exploration.js';
import {journeyOrder} from '../dist/journey-challenges.js';
import {replacementQuestion,upgradeSession} from '../dist/learning-session.js';

const ids=['cloud-bridge-3','cloud-bridge-4','wind-station-1','floating-market-3','floating-market-4'];
function exercise(id,variant,version=2){
 const state=fresh(),region=explorationRegion(explorationMission(id).region);
 recordMission(state.island,'m01',2,2);
 for(const m of region.missions){if(m.id===id)break;recordMission(state.island,m.id,2,2)}
 const q=missionQuestion(id,variant,version);
 state.session={engine:2,lesson:7,phase:'practice',game:'island',islandMission:id,islandRulesVersion:2,questions:[q],index:0,score:0,answered:false,wrong:false,matched:[],interaction:initialInteraction(q)};
 return {q,state,x:state.session.interaction};
}

test('all 240 featured variants are solvable without awarding a partial result; launched trips have one featured card',()=>{
 for(const id of ids){
  const trip=missionQuestions(id);
  assert.deepEqual(trip.map(q=>q.policyVersion),[2,1,1]);
  for(let v=0;v<48;v++){
   const {q,state,x}=exercise(id,v);
   assert.equal(q.data.mode,'journey');
   assert.equal(validSession(state.session,state),true,id+v);
   assert.equal(isActivityCorrect(q,x),false);
   assert.equal(isActivityCorrect(q,demonstrate(q,3)),true,id+v);
   assert.equal(isActivityCorrect(q,demonstrate(q,1)),false);
   for(let s=0;s<q.data.stages.length;s++){
    const order=journeyOrder(q,s);
    assert.deepEqual([...order].sort((a,b)=>a-b),q.data.stages[s].options.map((_,i)=>i));
    assert.deepEqual(journeyOrder(JSON.parse(JSON.stringify(q)),s),order);
   }
   if(id==='wind-station-1'){
    const [first,why,last]=q.data.stages,[a,b,c]=last.options;
    const i=a>b?0:1;
    assert.equal(first.correct,i);
    const u=last.options[i],w=last.options[i+1];
    const bucket=Math.floor(u/100)!==Math.floor(w/100)?0:Math.floor(u/10)!==Math.floor(w/10)?1:2;
    assert.equal(why.correct,bucket);
    assert.deepEqual(last.correct.map(i=>last.options[i]),[a,b,c].sort((x,y)=>x-y));
   }
  }
 }
});
test('a bridge duplicate pair, even reversed, is not two solutions; independently changing its second pair works',()=>{
 const {x,q}=exercise('cloud-bridge-3',0);
 const d=demonstrate(q,3);
 for(const i of d.left)updateInteraction(q,x,'journey-choose',i);
 updateInteraction(q,x,'journey-next',0);
 for(const i of [...d.left].reverse())updateInteraction(q,x,'journey-choose',i);
 assert.equal(isActivityCorrect(q,x),false);
 for(const i of [...x.right])updateInteraction(q,x,'journey-choose',i);
 for(const i of d.right)updateInteraction(q,x,'journey-choose',i);
 assert.equal(isActivityCorrect(q,x),true);
});
test('different physical notes of the same denomination are not a new payment method',()=>{
 const {q,x}=exercise('floating-market-3',0);
 for(const i of [0,1,4])updateInteraction(q,x,'journey-choose',i);
 updateInteraction(q,x,'journey-next',0);
 for(const i of [2,3,5])updateInteraction(q,x,'journey-choose',i);
 assert.equal(isActivityCorrect(q,x),false);
 for(const i of [...x.right])updateInteraction(q,x,'journey-choose',i);
 for(const i of [4,5])updateInteraction(q,x,'journey-choose',i);
 assert.equal(isActivityCorrect(q,x),true);
});
test('old and new unfinished journeys remain loadable; tamper checks reject changed data/action ranges',()=>{
 for(const version of [1,2]){
  const {q,state,x}=exercise('wind-station-1',36,version);
  if(version===1)updateInteraction(q,x,'choose',1);
  else{
   updateInteraction(q,x,'journey-choose',q.data.stages[0].correct);
   updateInteraction(q,x,'journey-next',0);
  }
  const loaded=normalizeImport(JSON.parse(JSON.stringify(state)));
  assert.deepEqual(loaded.session,state.session);
  assert.equal(upgradeSession(loaded.session),false);
  assert.deepEqual(normalizeImport(JSON.parse(JSON.stringify(loaded))).session,state.session);
  const replacement=replacementQuestion(q,1,[q]);
  assert.equal(replacement.policyVersion,version);
  assert.notEqual(replacement.variant,q.variant);
  if(version===2){
   const invalid=structuredClone(state);
   invalid.session.questions[0].data.stages[0].correct=888;
   assert.equal(validSession(invalid.session,invalid),false);
   const invalid2=structuredClone(state);
   invalid2.session.interaction.right.push(12);
   assert.equal(validSession(invalid2.session,invalid2),false);
  }
 }
});
test('scene completion is derived from the featured milestone; repeated practice does not switch a scene again',()=>{
 const {state}=exercise('floating-market-4',7);
 const i=state.island;
 assert.deepEqual(completedShowcases(i),[]);
 recordMission(i,'floating-market-4',1,2);
 assert.deepEqual(completedShowcases(i),[]);
 assert.equal(recordMission(i,'floating-market-4',2,2).newlyCompleted,true);
 assert.equal(recordShowcase(i,'floating-market-4',false,true),null);
 assert.deepEqual(completedShowcases(i),[]);
 const retry=recordMission(i,'floating-market-4',1,2);
 assert.equal(i.exploration['floating-market-4'].completed,true,'best score survives retry');
 assert.equal(recordShowcase(i,'floating-market-4',true,retry.passed),null);
 assert.equal(recordShowcase(i,'floating-market-4',true),null,'missing attempt result is not a pass');
 assert.deepEqual(completedShowcases(normalizeImport(state).island),[]);
 const achieved=recordMission(i,'floating-market-4',2,2);
 assert.equal(recordShowcase(i,'floating-market-4',true,achieved.passed),'floating-market');
 assert.deepEqual(completedShowcases(i),['floating-market']);
 assert.equal(recordMission(i,'floating-market-4',3,2).newlyCompleted,false);
 assert.equal(recordShowcase(i,'floating-market-4',true,true),null);
 assert.deepEqual(completedShowcases(normalizeImport(state).island),['floating-market']);
});
