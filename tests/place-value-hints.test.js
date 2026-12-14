import test from 'node:test';
import assert from 'node:assert/strict';
import {semesterBank} from '../dist/semester.js';
import {nextPlaceValueStep, placeValueHint} from '../dist/math-hints.js';
import {submitQuestion} from '../dist/question-state.js';

const session = (q, hintLevel) => ({
  engine:2, phase:'practice', questions:[q], index:0, score:0,
  attempts:0, answered:false, hintLevel, usedHint:hintLevel>0
});

test('every place-value question advances on first retry, never beyond its last hint', () => {
  const [compose, tens, units] = semesterBank(1);
  for (const q of [...compose, ...tens, ...units]) {
    if (q.prompt.startsWith('Trong ba số')) {
      assert.equal(nextPlaceValueStep(q,1),null);
      continue;
    }
    const limit = q.prompt.startsWith('Số ') ? 2 : 3;
    assert.equal(placeValueHint(q,limit+1),null);
    for (const shown of [0,1,2,3,99]) {
      const before = session(q,shown);
      const snapshot = structuredClone(before);
      const step = nextPlaceValueStep(q,shown);
      const first = submitQuestion(before,false);
      const level = Math.min(shown+1,limit);
      assert.deepEqual(before,snapshot);
      assert.deepEqual(step,{level,exhausted:shown>=limit});
      assert.equal(first.retry,true);
      assert.equal(first.hintExhausted,shown>=limit);
      assert.equal(first.session.hintLevel,level);
      assert.equal(first.session.attempts,1);
      assert.equal(first.session.usedHint,true);
      const restored = JSON.parse(JSON.stringify(first.session));
      const corrected = submitQuestion(restored,true);
      assert.equal(corrected.session.score,0);
      assert.equal(corrected.independent,false);
      const failed = submitQuestion(restored,false);
      assert.equal(failed.retry,false);
      assert.equal(failed.session.hintLevel,level,'the explanation is not a hint');
      assert.equal(failed.session.needsRepair,true);
    }
  }
});

test('no new hint sequence on unrelated questions, custom prompts, tests or legacy attempts', () => {
  const q = semesterBank(1)[0][0];
  for (const unrelated of [{...q,skill:'add20'},{...q,hints:['A','B']},{skill:'number',prompt:'Số nào lớn hơn?'}]) {
    assert.equal(nextPlaceValueStep(unrelated),null);
    assert.equal(submitQuestion(session(unrelated,0),false).session.hintLevel,1);
  }
  for (const flags of [{phase:'test'},{legacy:true},{engine:1}]) {
    const outcome = submitQuestion({...session(q,0),...flags},false);
    assert.equal(outcome.retry,false);
    assert.equal(outcome.session.hintLevel,0);
    assert.equal(outcome.session.usedHint,false);
  }
});
