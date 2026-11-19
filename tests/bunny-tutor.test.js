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
