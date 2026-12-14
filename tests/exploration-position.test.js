import test from 'node:test';
import assert from 'node:assert/strict';
import {explorationMission} from '../dist/island-exploration.js';
import {explorationQuestion,explorationChoiceOrder,explorationCorrect,initialExploration,updateExploration,renderExplorationActivity,EXPLORATION_VARIANTS} from '../dist/exploration-questions.js';
const fixed={
 'floating-market-1':[0,1], 'floating-market-2':[0,1],
 'cloud-bridge-3':[0,1], 'wind-station-1':[1,0,2], 'wind-station-2':[0,1,2],
};
test('the same visual positions no longer solve every exploration variant',()=>{
 for(const [id,positions] of Object.entries(fixed)){
  let hits=0;const orders=new Set;
  for(let v=0;v<EXPLORATION_VARIANTS;v++){
   const q=explorationQuestion(explorationMission(id),v),indices=explorationChoiceOrder(q),x=initialExploration();
   assert.deepEqual([...indices].sort((a,b)=>a-b),q.data.labels.map((_,i)=>i));
   assert.deepEqual(indices,explorationChoiceOrder(JSON.parse(JSON.stringify(q))));
   orders.add(indices.join(','));
   const h=renderExplorationActivity(q,x,false,(name,act,i)=>`<option data-${act}="${i}">${name}</option>`,()=>'');
   assert.deepEqual([...h.matchAll(/data-choose="(\d+)"/g)].map(m=>+m[1]),indices);
   for(const p of positions)updateExploration(q,x,'choose',indices[p]);
   assert.deepEqual(indices,explorationChoiceOrder(q));
   hits+=Number(explorationCorrect(q,x));
  }
  assert.ok(orders.size>=3,id);
  assert.ok(hits<EXPLORATION_VARIANTS,id);
 }
});

test('firefly bundles count exactly like single taps, stay bounded and resume from saved bins',()=>{
 const q=explorationQuestion(explorationMission('firefly-forest-2'),47), x=initialExploration();
 const expected=Number(q.answer);
 const rem=q.data.count;
 assert.ok(rem>=5);
 for(let b=0;b<q.data.labels.length;b++){
  updateExploration(q,x,'bin',b);
  if(expected>=5)updateExploration(q,x,'bundle',5);
  const remaining=expected-(expected>=5?5:0);
  for(let j=0;j<remaining;j++)updateExploration(q,x,'bundle',1);
 }
 assert.equal(x.selected.length,rem);
 assert.equal(new Set(x.selected).size,rem);
 assert.equal(explorationCorrect(q,JSON.parse(JSON.stringify(x))),true);
 const before=JSON.stringify(x);
 updateExploration(q,x,'bundle',2);
 updateExploration(q,x,'bundle',999);
 assert.equal(JSON.stringify(x),before);
});
