import test from 'node:test';
import assert from 'node:assert/strict';
import {selectHarborTrip} from '../dist/harbor-selector.js';
import {emptyHarbor} from '../dist/harbor-state.js';
import {HARBOR_TEMPLATES,harborTask,tripSteps} from '../dist/harbor-catalog.js';
import {skillStatus} from '../dist/curriculum.js';

const today='2026-11-28';
const secure=last=>({attempts:8,correct:8,samples:Array.from({length:8},(_,i)=>({
  day:i===7?last:'2026-11-15',ok:true,key:'worked '+i
}))});

test('recommend learning, then due, then one new skill, with no daily lock',()=>{
  const state=emptyHarbor();
  const skills={clockquarter:secure('2026-11-25'),money:{attempts:1,correct:0,samples:[{ok:false,day:today,key:'money'}]}};
  const learning={skills};
  assert.equal(selectHarborTrip(learning,state,today).id,'market-money');
  state.lastTrips['market-money']=1;
  assert.equal(selectHarborTrip(learning,state,today).id,'dock-clock');
  state.lastTrips['dock-clock']=2;
  learning.skills.money=secure(today);
  learning.skills.clockquarter=secure(today);
  const fresh=selectHarborTrip(learning,state,today);
  assert.equal(skillStatus(learning,fresh.skill),'new');
  for (const template of HARBOR_TEMPLATES) {
    const skills=new Set(Array.from({length:tripSteps(template.id)},(_,index)=>
      harborTask({kind:'trip',id:template.id,seed:1,index},{delivery:{total:16,baskets:[],boats:[]}}).skill));
    assert.equal(skills.size,1);
  }
});
