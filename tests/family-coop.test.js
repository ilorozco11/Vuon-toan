import test from 'node:test';
import assert from 'node:assert/strict';
import {createFamilyRound,answerFamily,familyCoopMarkup} from '../dist/family-coop.js';

test('child and adult sides keep independent answers and complete in either order',()=>{for(const order of [['child','adult'],['adult','child']]){const round=createFamilyRound(3),first=order[0],second=order[1],other=first==='child'?'adult':'child';answerFamily(round,first,round[first].question.answer);assert.equal(round[first].correct,true);assert.equal(round[other].answer,null);assert.equal(round.completed,false);answerFamily(round,second,round[second].question.answer);assert.equal(round.completed,true);assert.match(familyCoopMarkup(round),/Phần của bé/);assert.match(familyCoopMarkup(round),/Phần của người lớn/)}});
test('wrong answers show the question explanation and shared completion waits for both players',()=>{
 const r=createFamilyRound(0);assert.doesNotMatch(familyCoopMarkup(r),/Cả nhà đã hoàn thành/);assert.ok(!familyCoopMarkup(r).includes(r.child.question.explanation));
 answerFamily(r,'child','__wrong__');assert.ok(familyCoopMarkup(r).includes(r.child.question.explanation));assert.doesNotMatch(familyCoopMarkup(r),/Cả nhà đã hoàn thành/);
 answerFamily(r,'child',r.child.question.answer);assert.equal(r.child.correct,false);answerFamily(r,'adult',r.adult.question.answer);assert.match(familyCoopMarkup(r),/Cả nhà đã hoàn thành/);
});
