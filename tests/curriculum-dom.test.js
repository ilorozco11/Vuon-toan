import test from 'node:test';
import assert from 'node:assert/strict';
import {parseHTML} from 'linkedom';
import {fresh,KEY,validState} from '../dist/state.js';
function setup(raw){
 const {window,document}=parseHTML('<html><body><div id="app"></div><div id="toast"></div></body></html>');globalThis.window=window;globalThis.document=document;window.matchMedia=()=>({matches:true});window.scrollTo=()=>{};
 const store=new Map([[KEY,JSON.stringify(raw)]]);globalThis.localStorage={getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)};
 const state=()=>JSON.parse(store.get(KEY));const click=selector=>{const el=document.querySelector(selector);assert.ok(el,'Missing '+selector);assert.equal(el.disabled,false,'Disabled '+selector);el.click()};
 const answer=()=>{const s=state().session,q=s.questions[s.index];click(`[data-answer="${q.choices.indexOf(q.answer)}"]`)};
 return {document,state,click,answer};
}
test('full-year map filters and plays a trip; first-attempt evidence and pins survive reload without duplication',async t=>{
 t.mock.timers.enable({apis:['setInterval','setTimeout']});
 const old={...fresh(),version:7,results:{36:{best:5,last:5,attempts:2}},rewards:['test:36']};delete old.learning;
 const {document,state,click,answer}=setup(old);await import('../dist/app.js?curriculum-map');
 assert.equal(state().version,16);assert.deepEqual(state().learning.skills,{});click('.curriculum-link');
 assert.equal(document.querySelectorAll('[data-drill]').length,57);assert.equal(document.querySelector('[data-drill="perimeter"]'),null);
 click('[data-curriculum-scope="extension"]');assert.equal(document.querySelectorAll('[data-drill]').length,12);assert.ok(document.querySelector('[data-drill="perimeter"]'));
 click('[data-curriculum-scope="core"]');click('[data-curriculum-level="3"]');click('[data-drill="mult2"]');assert.equal(state().session.curriculum.level,3);
 for(let i=0;i<6;i++){
  const q=state().session.questions[i];if(i===0){click(`[data-answer="${q.choices.findIndex(x=>x!==q.answer)}"]`);assert.equal(state().learning.skills.mult2.attempts,1)}
  if(i===1)click('#hint');answer();
  if(i===0){await import('../dist/app.js?curriculum-resume');click('[data-resume]');assert.equal(state().learning.skills.mult2.attempts,1);assert.equal(state().learning.skills.mult2.correct,0)}
  click('#next');if(state().session.halfway)click('[data-context="garden"]');
 }
 assert.equal(state().session.phase,'result');assert.equal(state().session.score,4);assert.equal(state().learning.skills.mult2.attempts,6);assert.equal(state().learning.skills.mult2.correct,4);assert.equal(state().workshop.pins,1);assert.equal(state().workshop.remainder,1);assert.equal(state().days.length,1);assert.deepEqual(state().results,old.results);assert.ok(validState(state()));
 click('#retry');assert.equal(state().session.game,'curriculum');assert.equal(state().session.curriculum.skill,'mult2');assert.equal(state().session.questions.length,6);
});
test('an added lesson completes practice and assessment, stores its result and stays valid after reload',async t=>{
 t.mock.timers.enable({apis:['setInterval','setTimeout']});const {document,state,click,answer}=setup(fresh());await import('../dist/app.js?curriculum-lesson');
 click('.nav [data-nav="map"]');assert.match(document.querySelector('h1').textContent,/Bản đồ/);click('[data-lesson="84"]');assert.match(document.querySelector('h1').textContent,/quy luật/);click('#practice');
 assert.equal(state().session.questions[0].level,3);
 for(let i=0;i<8;i++){answer();click('#next');if(state().session.halfway)click('[data-context="picnic"]')}
 assert.equal(state().session.phase,'test');for(let i=0;i<5;i++){answer();click('#next')}
 assert.equal(state().session.phase,'result');assert.equal(state().results[84].best,5);assert.ok(state().rewards.includes('test:84'));assert.ok(validState(state()));
 await import('../dist/app.js?curriculum-new-result-reload');assert.equal(state().results[84].best,5);click('.nav [data-nav="home"]');click('.curriculum-link');click('[data-curriculum-scope="extension"]');assert.ok(document.querySelector('.curriculum-topic.learning [data-drill="patterns"]'));click('[data-curriculum-scope="review"]');assert.equal(document.querySelector('[data-drill="patterns"]'),null);
});

test('first daily trip unlocks only grass and a tree mid-trip, remains resumable, and completes once',async t=>{
 t.mock.timers.enable({apis:['setInterval','setTimeout']});
 const {document,state,click,answer}=setup(fresh());
 await import('../dist/app.js?daily-starter');
 click('[data-daily]');
 assert.equal(state().session.dailyJourney,true);
 for(let i=0;i<3;i++){answer();click('#next')}
 assert.equal(state().island.starterUnlocked,true);
 assert.deepEqual(state().island.missions,{});
 assert.ok(document.querySelector('#daily-build'));
 assert.equal(state().lastDaily,null);
 click('#daily-build');
 assert.ok(document.querySelector('#creative-island'));
 await import('../dist/app.js?daily-starter-resume');
 click('[data-resume]');
 assert.equal(state().session.index,3);
 click('[data-context="garden"]');
 for(let i=3;i<6;i++){answer();click('#next')}
 assert.equal(state().session.phase,'result');
 assert.ok(state().lastDaily);
 assert.ok(validState(state()));
 click('#finish');
 assert.match(document.querySelector('.hero-copy').textContent,/Hôm nay xong rồi/);
 click('[data-daily]');
 assert.equal(state().session.dailyJourney,undefined);
 assert.ok(state().lastDaily);
});
