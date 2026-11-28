import test from 'node:test';
import assert from 'node:assert/strict';
import {HARBOR_MISSIONS,HARBOR_TEMPLATES,harborTask,tripSteps} from '../dist/harbor-catalog.js';
import {checkHarborAnswer,initialAnswer,moveHarborPiece,validHarborAnswer} from '../dist/harbor-math.js';
import {topicBySkill} from '../dist/curriculum.js';
import {STORY_ANSWERS,repeatAnswer} from './harbor-oracle.mjs';

const harvest={harvest:{total:12,sold:[5,4,3]}};

test('independent answers solve all 36 story missions in order',()=>{
  assert.equal(HARBOR_MISSIONS.length,36);
  assert.equal(new Set(HARBOR_MISSIONS.map(m=>m.id)).size,36);
  for (const [i,item] of HARBOR_MISSIONS.entries()) {
    assert.equal(item.place,Math.floor(i/6));
    assert.ok(topicBySkill.has(item.skill),item.skill);
    const {spec}=harborTask({kind:'story',id:item.id},harvest);
    assert.ok(checkHarborAnswer(spec,STORY_ANSWERS[i]),item.id);
    assert.equal(checkHarborAnswer(spec,initialAnswer(spec)),false,item.id);
  }
});

function permutations(items) {
  if (!items.length) return [[]];
  return items.flatMap((x,i)=>permutations(items.filter((_,j)=>i!==j)).map(tail=>[x,...tail]));
}
function orderedSubsets(items) {
  return permutations(items).flatMap(order=>order.map((_,i)=>order.slice(0,i+1))).concat([[]]);
}

test('every pipe permutation and split is graded and ordering survives moves',()=>{
  const {spec}=HARBOR_MISSIONS[9];
  const byId={0:2,1:3,2:4,3:5};
  const sum=ids=>ids.reduce((total,id)=>total+byId[id],0);
  let valid=0;
  for (const ordered of permutations([0,1,2,3])) for(let i=0;i<=4;i++) {
    const answer=[ordered.slice(0,i),ordered.slice(i)];
    const expected=answer.every(group=>sum(group)===7);
    if (expected) valid++;
    assert.equal(checkHarborAnswer(spec,answer),expected,JSON.stringify(answer));
  }
  assert.equal(valid,8);
  assert.equal(checkHarborAnswer(spec,[[0,3],[0,3]]),false);
  assert.deepEqual(moveHarborPiece([[3,0],[2,1]],3,1),[[0],[2,1,3]]);
  assert.deepEqual(moveHarborPiece([[3,0],[2,1]],3,-1),[[0],[2,1]]);
});

test('every plank and money subset accepts its real sum, with every chosen order',()=>{
  const examples=[
    [1,[2,3,5,6],8],
    [14,[1,2,2,5,5,10],10],
    [15,[1,1,2,2,5,5,10],8]
  ];
  for (const [index,values,total] of examples) {
    const valid=orderedSubsets(values.map((_,i)=>i)).map(ids=>{
      const expected=ids.reduce((sum,id)=>sum+values[id],0)===total;
      assert.equal(checkHarborAnswer(HARBOR_MISSIONS[index].spec,[ids]),expected,JSON.stringify(ids));
      return expected;
    });
    assert.ok(valid.filter(Boolean).length>1);
  }
});

test('partition, calendar rollover and invalid dates use the mathematical constraints',()=>{
  const seeds=HARBOR_MISSIONS[7].spec;
  assert.ok(checkHarborAnswer(seeds,[[0,1],[2,3],[4,5],[6,7],[8,9]]));
  assert.ok(checkHarborAnswer(seeds,[[],[0,1,2,3,4],[],[5,6,7,8,9],[]]));
  assert.equal(checkHarborAnswer(seeds,[[0,1],[2,3,4,5,6],[7,8,9],[],[]]),false);
  const {spec}=HARBOR_MISSIONS[23];
  for (const value of ['2026-04-30','2026-05-01','2026-05-02','2026-05-03','2026-04-32']) {
    assert.equal(checkHarborAnswer(spec,value),value==='2026-05-02');
  }
  assert.equal(validHarborAnswer(spec,'2026-04-32'),false);
  assert.ok(checkHarborAnswer({...spec,start:'2028-02-28',days:2},'2028-03-01'));
});

test('all 12 templates generate solvable math across the complete seed cycle and both jobs per site',()=>{
  assert.equal(HARBOR_TEMPLATES.length,12);
  for (let place=0;place<6;place++) assert.equal(HARBOR_TEMPLATES.filter(t=>t.place===place).length,2);
  for (const template of HARBOR_TEMPLATES) {
    assert.ok(topicBySkill.has(template.skill));
    for (let seed=1;seed<=21;seed++) {
      for (let index=0;index<tripSteps(template.id);index++) {
        const total=12+4*(seed%3);
        const {spec}=harborTask({kind:'trip',id:template.id,seed,index},{delivery:{total,baskets:[],boats:[]}});
        assert.ok(checkHarborAnswer(spec,repeatAnswer(template.id,seed,index)),template.id+' '+seed+'/'+index);
        assert.equal(checkHarborAnswer(spec,initialAnswer(spec)),false,template.id);
      }
    }
  }
});
