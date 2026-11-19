import test from 'node:test';
import assert from 'node:assert/strict';
import {createFamilyRound,answerFamily,familyCoopMarkup} from '../dist/family-coop.js';

test('child and adult sides keep independent answers and complete in either order',()=>{for(const order of [['child','adult'],['adult','child']]){const round=createFamilyRound(3),first=order[0],second=order[1],other=first==='child'?'adult':'child';answerFamily(round,first,round[first].question.answer);assert.equal(round[first].correct,true);assert.equal(round[other].answer,null);assert.equal(round.completed,false);answerFamily(round,second,round[second].question.answer);assert.equal(round.completed,true);assert.match(familyCoopMarkup(round),/Phần của bé/);assert.match(familyCoopMarkup(round),/Phần của người lớn/)}});
