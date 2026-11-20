import test from 'node:test';
import assert from 'node:assert/strict';
import {makeSpotErrorQuestion,spotErrorSet,validSpotError} from '../dist/bunny-tutor.js';
import {specificRegroupHint} from '../dist/math-hints.js';

test('all six deterministic misconceptions expose one canonical first bug and valid fixes',()=>{
 const questions=spotErrorSet();assert.equal(questions.length,6);assert.equal(new Set(questions.map(q=>q.misconception)).size,6);
 for(const q of questions){assert.equal(validSpotError(q),true,q.misconception);assert.ok(q.choices.includes(q.answer));assert.ok(q.choices.includes(q.wrongAnswer));assert.equal(new Set(q.choices).size,q.choices.length);assert.ok(!q.choices.includes('NaN'));assert.equal(makeSpotErrorQuestion(q.misconception,0).model.misconception,q.misconception)}
});

test('specific regroup hints only diagnose matching carry or borrow errors',()=>{
 assert.equal(specificRegroupHint(123,214,false,327),null);
 assert.equal(specificRegroupHint(246,138,false,284),null);
 assert.match(specificRegroupHint(246,138,false,374),/đơn vị/);
 assert.match(specificRegroupHint(180,40,false,120),/trăm/);
 assert.match(specificRegroupHint(320,140,true,280),/hàng trăm/);
});

// Independent oracle: explicit first-error locations and arithmetic from the story's data.
test('all variants agree with independently solved stories and first wrong steps',()=>{
 const cases=[['FORGOT_CARRY',1,(a,b)=>a+b],['REVERSE_UNIT_SUB',0,(a,b)=>a-b],['SWAPPED_HANDS',0,a=>`${a}:30`],['RULER_FROM_ONE',1,(a,b)=>b-a],['ADD_FOR_MULT',1,(a,b)=>a*b],['MORE_LESS_TRAP',1,(a,b)=>a-b]];
 for(const [id,bug,solve] of cases)for(let n=0;n<24;n++){
  const q=makeSpotErrorQuestion(id,n),expected=String(solve(q.model.a,q.model.b));
  assert.equal(q.answer,expected,`${id}/${n}`);assert.notEqual(q.wrongAnswer,expected);
  assert.equal(q.bugStepIndex,bug);assert.ok(q.choices.includes(expected));
  assert.ok(q.problemText.includes(String(q.model.a)));assert.ok(q.explanation.length>40);
 }
 const ruler=makeSpotErrorQuestion('RULER_FROM_ONE',0);
 assert.match(ruler.bunnySteps[0],/2 cm và 7 cm/);assert.match(ruler.bunnySteps[1],/vạch cuối làm độ dài/);
 const flowers=makeSpotErrorQuestion('MORE_LESS_TRAP',0);
 assert.match(flowers.problemText,/Lan nhiều hơn Nga 3/);assert.equal(flowers.answer,'5');assert.match(flowers.bunnySteps[1],/Nga có nhiều hơn Lan/);
 const subtraction=makeSpotErrorQuestion('REVERSE_UNIT_SUB',2);assert.match(subtraction.bunnySteps[1],/7 trừ 2 bằng 5/);
});

test('pending old tutor content is repaired once; scored questions and rewards stay intact',async()=>{
 const {upgradeSession}=await import('../dist/learning-session.js');
 const old=makeSpotErrorQuestion('MORE_LESS_TRAP',0);delete old.contentVersion;old.answer='11';
 const s={lesson:7,phase:'practice',questions:[old],index:0,score:2,answered:false,wrong:true,spotPhase:'pick-fix',spotFoundStep:1};
 assert.equal(upgradeSession(s),true);assert.equal(s.questions[0].answer,'5');assert.equal(s.score,2);assert.equal(s.spotPhase,'find-bug');assert.equal(s.wrong,false);assert.equal(upgradeSession(s),false);
 const done={...s,questions:[old],answered:true};upgradeSession(done);assert.equal(done.questions[0].answer,'11');
});
