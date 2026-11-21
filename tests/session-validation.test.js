import test from 'node:test';import assert from 'node:assert/strict';
import {fresh} from '../dist/state.js';import {validSession} from '../dist/session-validation.js';
import {activityQuestion,initialInteraction,ACTIVITY_FAMILIES} from '../dist/activities.js';import {makeQuestion} from '../dist/content.js';
const active=q=>({lesson:7,phase:'practice',questions:[q],index:0,score:0,matched:[],answered:false});
test('session validation enforces phase bounds and result dependencies without mutating achievements',()=>{
 const state=fresh();state.rewards=['test:1'];const before=structuredClone(state),q=makeQuestion('add20',0),s=active(q);
 assert.equal(validSession(s,state),true);
 for(const patch of [{index:1},{score:1},{score:2,answered:true},{phase:'unknown'},{game:'quest',questId:'line:1:1'}])assert.equal(validSession({...s,...patch},state),false,JSON.stringify(patch));
 const result={...s,phase:'result',questions:[],game:'line',questId:'line:1:1',total:6};assert.equal(validSession(result,state),false);
 state.quests['line:1:1']={best:0,last:0,attempts:1};assert.equal(validSession(result,state),true);assert.deepEqual(state.rewards,before.rewards);
 assert.equal(validSession({...result,score:7},state),false);assert.equal(validSession({...s,phase:'intro',questions:[]},state),true);
});
test('all activity variants resume but malformed interactions and data do not',()=>{
 for(const family of ACTIVITY_FAMILIES)for(let i=0;i<6;i++){
  const q=activityQuestion(family,i),s={...active(q),interaction:initialInteraction(q)};
  assert.equal(validSession(s,fresh()),true,`${family}/${i}`);assert.equal(validSession({...s,interaction:'broken'},fresh()),false);
 }
 const q=activityQuestion('wallet',0),s={...active(q),interaction:{picked:[0,0]}};assert.equal(validSession(s,fresh()),false);
 s.interaction={picked:[q.data.bills.length]};assert.equal(validSession(s,fresh()),false);
 assert.equal(validSession(active({...q,data:null}),fresh()),false);
});
