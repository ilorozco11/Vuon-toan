import test from 'node:test';import assert from 'node:assert/strict';import {parseHTML} from 'linkedom';
import {ACTIVITY_FAMILIES,activityQuestion,initialInteraction,renderActivity} from '../dist/activities.js';
import {activityHelp} from '../dist/activity-help.js';
test('each activity family and variant identifies an available first control with contextual instructions',()=>{
 for(const family of ACTIVITY_FAMILIES)for(let variant=0;variant<6;variant++){
  const q=activityQuestion(family,variant),guide=activityHelp(q),{document}=parseHTML(renderActivity(q,initialInteraction(q)));
  assert.ok(guide.text.length>35);assert.ok([...document.querySelectorAll(guide.selector)].some(el=>!el.disabled),`${family}/${variant}`);
 }
});
