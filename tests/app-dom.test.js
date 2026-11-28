import test from 'node:test';import assert from 'node:assert/strict';import {parseHTML} from 'linkedom';
import {fresh,KEY} from '../dist/state.js';
const oldProgress=()=>({...fresh(),version:4,rewards:['test:1'],session:{islandMission:'m02',phase:'result',score:3,toysGained:['balloon']},island:{blocks:47,grid:['wood',...Array(143).fill(null)],selected:'wood',lastEdit:null,dailyBonus:null,missions:{m01:{completed:true,best:3,attempts:1},m02:{completed:true,best:3,attempts:1}}}});
function setup(raw){const {window,document}=parseHTML('<html><body><div id="app"></div><div id="toast"></div></body></html>');globalThis.window=window;globalThis.document=document;window.matchMedia=()=>({matches:true});window.scrollTo=()=>{};window.SVGElement.prototype.getScreenCTM=()=>({a:1});const navObservers=[];window.ResizeObserver=class{constructor(callback){this.callback=callback;navObservers.push(this)}observe(el){el.getBoundingClientRect=()=>({height:142});this.callback()}disconnect(){this.disconnected=true}};const store=new Map([[KEY,raw]]),flags={fail:false,writes:0};globalThis.localStorage={getItem:k=>store.get(k)||null,setItem:(k,v)=>{flags.writes++;if(flags.fail)throw Error('QuotaExceededError');store.set(k,v)}};const state=()=>JSON.parse(store.get(KEY));const click=sel=>{const el=document.querySelector(sel);assert.ok(el,'missing '+sel);assert.equal(el.disabled,false,'disabled '+sel);el.click()};return {window,document,navObservers,store,flags,state,click}}
test('real app archives old results, gates 2/3 self-correct answers, opens blocks and toys and preserves the selected world',async t=>{
 t.mock.timers.enable({apis:['setInterval','setTimeout']});const old=oldProgress(),v=setup(JSON.stringify(old)),{document,state,click}=v;
 await import('../dist/app.js?island-v6-learning');
 assert.equal(document.querySelector('.nav [data-nav="games"]').getAttribute('aria-label'),'Sân chơi & cấp độ');assert.equal(document.querySelector('.nav [data-nav="games"] .nav-label').textContent,'Trò chơi');assert.equal(document.documentElement.style.getPropertyValue('--bottom-nav-height'),'142px');
 assert.equal(state().version,14);assert.deepEqual(state().legacyIsland.island,old.island);assert.deepEqual(state().legacyIsland.session,old.session);assert.equal(state().session,null);assert.deepEqual(state().island.missions,{});assert.deepEqual(state().island.worlds[0].voxels,{});
 click('.nav [data-nav="island"]');assert.equal(v.navObservers[0].disconnected,true);assert.ok(document.querySelector('.island-first-mission'));click('[data-world="world-2"]');click('[data-tab="missions"]');assert.ok(document.querySelector('[data-mission="m02"]').disabled);click('[data-mission="m01"]');
 for(let i=0;i<3;i++){const s=state().session,q=s.questions[s.index];if(i<2)click('#hint');click(`[data-answer="${q.choices.indexOf(q.answer)}"]`);click('#next')}
 assert.equal(state().island.semester.best[1],1);assert.equal(state().session.score,1);assert.equal(state().workshop.pins,0);assert.equal(state().workshop.remainder,1);assert.equal(document.querySelector('#island-next'),null);assert.equal(document.querySelector('.toy-unlocked'),null);click('#island-replay');
 // Two wrong attempts lead to a repair question. Neither correction earns self-correct credit.
 let q=state().session.questions[0],wrong=q.choices.findIndex(x=>x!==q.answer);click(`[data-answer="${wrong}"]`);click(`[data-answer="${wrong}"]`);click('#next');assert.equal(state().session.isRepair,true);
 while(state().session.phase!=='result'){const s=state().session;q=s.questions[s.index];click(`[data-answer="${q.choices.indexOf(q.answer)}"]`);click('#next')}
 assert.equal(state().session.score,2);assert.deepEqual(state().session.islandRewards,[]);
 const finish=()=>{while(state().session.phase!=='result'){const session=state().session,q=session.questions[session.index];click(`[data-answer="${q.choices.indexOf(q.answer)}"]`);click('#next')}};
 for(const id of [2,3]){click('#island-replay');assert.equal(state().session.lesson,id);finish()}
 assert.deepEqual(state().session.islandRewards,['grass','tree','flower','leaves','moss','snow']);click('#island-build');assert.equal(state().island.activeWorldId,'world-2');assert.ok(document.querySelector('[data-act="material"][data-material="grass"].active'));assert.ok(document.querySelector('[data-act="preview"][data-material="wood"]'));
 click('[data-tab="missions"]');click('[data-mission="m02"]');for(let i=0;i<3;i++){const s=state().session,q=s.questions[s.index];click(`[data-answer="${q.choices.indexOf(q.answer)}"]`);click('#next')}
 for(const id of [5,6]){click('#island-replay');assert.equal(state().session.lesson,id);finish()}assert.deepEqual(state().session.islandRewards,['balloon']);assert.ok(state().workshop.pins>=2);assert.deepEqual(state().rewards,['test:1']);const attempts=state().island.missions.m02.attempts;
 await import('../dist/app.js?island-v6-reload');assert.equal(document.querySelector('[data-resume]'),null);assert.equal(state().island.missions.m02.attempts,attempts);click('.nav [data-nav="island"]');click('[data-tab="build"]');click('[data-palette="toys"]');assert.equal(state().island.activeWorldId,'world-2');assert.ok(document.querySelector('[data-act="object"][data-kind="balloon"]'));click('.nav [data-nav="home"]');assert.match(document.querySelector('.island-home-link').textContent,/1\/6/);click('[data-nav="parent"]');{const gate=document.querySelector('.parent-gate'),nums=gate.textContent.match(/[0-9]+/g).map(Number),answer=nums[0]*nums[1];gate.querySelector(`[data-parent-answer="${answer}"]`).click()}assert.ok(document.querySelector('#export-legacy'));
});
test('migration storage failure blocks play, preserves the exact old save and offers download and retry',async t=>{
 t.mock.timers.enable({apis:['setInterval','setTimeout']});const raw=JSON.stringify(oldProgress()),v=setup(raw);v.flags.fail=true;await import('../dist/app.js?island-v6-quota');assert.ok(v.document.querySelector('.migration-gate'));assert.equal(v.document.querySelector('.nav'),null);assert.equal(v.store.get(KEY),raw);Object.defineProperty(v.document,'visibilityState',{value:'hidden',configurable:true});v.document.dispatchEvent(new v.window.Event('visibilitychange'));assert.equal(v.store.get(KEY),raw);let backup; t.mock.method(URL,'createObjectURL',blob=>{backup=blob;return 'blob:test'});v.click('#migration-backup');assert.equal(await backup.text(),raw);v.click('#migration-retry');assert.match(v.document.querySelector('#migration-status').textContent,/chưa lưu/);assert.equal(v.store.get(KEY),raw);v.flags.fail=false;v.click('#migration-retry');assert.equal(v.state().version,14);assert.deepEqual(v.state().legacyIsland.island,JSON.parse(raw).island);assert.ok(v.document.querySelector('.nav'));assert.equal(v.document.querySelector('.migration-gate'),null);
});
test('future, corrupt and same-version cross-tab saves are never overwritten',async t=>{
 t.mock.timers.enable({apis:['setInterval','setTimeout']});
 for(const [tag,raw] of [['future',JSON.stringify({version:15,from:'new-app'})],['corrupt','{"version":11,broken']]){
  const v=setup(raw);await import(`../dist/app.js?storage-${tag}`);assert.ok(v.document.querySelector('.migration-gate'));assert.equal(v.store.get(KEY),raw);v.window.dispatchEvent(new v.window.Event('pagehide'));assert.equal(v.store.get(KEY),raw);if(tag==='corrupt')assert.ok(v.document.querySelector('#storage-raw'));
 }
 const v=setup(JSON.stringify(fresh()));await import('../dist/app.js?storage-stale');const newer={...fresh(),storageRevision:7,days:['2026-11-18']},newRaw=JSON.stringify(newer);v.store.set(KEY,newRaw);const event=new v.window.Event('storage');Object.defineProperties(event,{key:{value:KEY},newValue:{value:newRaw}});v.window.dispatchEvent(event);assert.ok(v.document.querySelector('.migration-gate'));v.window.dispatchEvent(new v.window.Event('pagehide'));assert.equal(v.store.get(KEY),newRaw);
});
test('30 seconds of study survive a quota failure and save exactly once later',async t=>{
 t.mock.timers.enable({apis:['setInterval','setTimeout','Date']});const v=setup(JSON.stringify(fresh()));Object.defineProperty(v.document,'visibilityState',{value:'visible',configurable:true});await import('../dist/app.js?storage-seconds');v.click('[data-daily]');v.flags.fail=true;t.mock.timers.tick(30000);assert.equal(v.state().seconds,0);v.flags.fail=false;const live=JSON.parse(v.store.get(KEY)),q=live.session.questions[live.session.index];/* The in-memory question is generated from the same initial session. */v.click(`[data-answer="${q.choices.indexOf(q.answer)}"]`);assert.equal(v.state().seconds,30);t.mock.timers.tick(0);assert.equal(v.state().seconds,30);
});
test('answer quota failure rolls back evidence and rewards, then retry commits them together once',async t=>{
 t.mock.timers.enable({apis:['setInterval','setTimeout']});const v=setup(JSON.stringify(fresh()));await import('../dist/app.js?atomic-answer');v.click('.curriculum-link');v.click('[data-drill="mult2"]');
 const raw=v.store.get(KEY),q=v.state().session.questions[0],selector=`[data-answer="${q.choices.indexOf(q.answer)}"]`;
 v.flags.fail=true;v.click(selector);assert.equal(v.store.get(KEY),raw);assert.equal(v.document.querySelector('#next'),null);assert.match(v.document.querySelector('#storage-note').textContent,/không lưu/);
 v.flags.fail=false;v.click(selector);assert.equal(v.state().learning.skills.mult2.attempts,1);assert.equal(v.state().session.score,1);assert.equal(v.state().workshop.remainder,1);assert.equal(Object.keys(v.state().learningHistory.days).length,1);
 await import('../dist/app.js?atomic-answer-reload');v.click('[data-resume]');assert.equal(v.state().learning.skills.mult2.attempts,1);assert.ok(v.document.querySelector('#next'));
});
test('Today starts six adaptive questions, resumes unfinished work and never resumes results',async t=>{
 t.mock.timers.enable({apis:['setInterval','setTimeout']});const v=setup(JSON.stringify(fresh()));await import('../dist/app.js?today-six');
 assert.equal(v.document.querySelector('.today-more').hasAttribute('open'),false);assert.equal(v.document.querySelectorAll('.hero .btn').length,1);v.click('[data-daily]');assert.equal(v.state().session.questions.length,6);assert.equal(v.state().session.game,'curriculum');
 const initial=v.state().session.questions;v.click('.nav [data-nav="home"]');v.click('[data-resume]');assert.deepEqual(v.state().session.questions,initial);
 for(let i=0;i<6;i++){const s=v.state().session,q=s.questions[s.index];v.click(`[data-answer="${q.choices.indexOf(q.answer)}"]`);v.click('#next');if(v.state().session.halfway)v.click('[data-context="garden"]')}
 assert.equal(v.state().session.phase,'result');v.click('.nav [data-nav="home"]');assert.equal(v.document.querySelector('[data-resume]'),null);v.click('[data-daily]');assert.equal(v.state().session.phase,'practice');assert.equal(v.state().session.questions.length,6);
});
test('activity help survives render and reload until acknowledgement, and can be reopened',async t=>{
 t.mock.timers.enable({apis:['setInterval','setTimeout']});const {activityQuestion}=await import('../dist/activities.js');const old=fresh();old.session={lesson:7,phase:'practice',questions:[activityQuestion('ten',0)],index:0,score:0,matched:[],game:'ten',engine:2,answered:false};
 const v=setup(JSON.stringify(old));await import('../dist/app.js?activity-help-first');v.click('[data-resume]');assert.deepEqual(v.state().seenActivities,[]);assert.ok(v.document.querySelector('.help-target'));v.click('[data-action="move"]');assert.deepEqual(v.state().seenActivities,[]);
 await import('../dist/app.js?activity-help-reload');v.click('[data-resume]');assert.ok(v.document.querySelector('#activity-understood'));v.click('#activity-understood');assert.deepEqual(v.state().seenActivities,['ten']);assert.equal(v.document.querySelector('#activity-help'),null);v.click('#activity-help-again');assert.ok(v.document.querySelector('#activity-help'));
});
test('parent weekly report routes to the evidence-based six-question drill and preserves family isolation',async t=>{
 t.mock.timers.enable({apis:['setInterval','setTimeout']});const {emptyLearningHistory,localDay,shiftDay}=await import('../dist/learning-history.js');const {recordLearning}=await import('../dist/curriculum.js');const old=fresh(),day=localDay();old.learningHistory=emptyLearningHistory(shiftDay(day,-6));
 for(let i=0;i<6;i++)recordLearning(old.learning,{phase:'test'},{skill:'mult2',type:'choice',prompt:'Bài '+i,answer:'2'},false,shiftDay(day,-i%2),old.learningHistory);
 const v=setup(JSON.stringify(old));await import('../dist/app.js?weekly-parent');v.click('[data-nav="parent"]');const gate=v.document.querySelector('.parent-gate'),numbers=gate.textContent.match(/[0-9]+/g).map(Number);v.click(`[data-parent-answer="${numbers[0]*numbers[1]}"]`);
 assert.equal(v.document.querySelector('[data-weekly-drill]').dataset.weeklyDrill,'mult2');v.click('[data-weekly-drill]');assert.equal(v.state().session.curriculum.skill,'mult2');assert.equal(v.state().session.questions.length,6);
 v.click('.nav [data-nav="games"]');const before=JSON.stringify(v.state().learningHistory);v.click('[data-free="family"]');for(const side of ['adult','child'])v.click(`[data-family-answer="${side}:0"]`);assert.equal(JSON.stringify(v.state().learningHistory),before);assert.ok(v.document.querySelector('.family-complete'));
});
test('schema-invalid and unreadable storage remain untouched; invalid sessions cannot erase achievements',async t=>{
 t.mock.timers.enable({apis:['setInterval','setTimeout']});
 const bad={...fresh(),seconds:-1,rewards:['test:1']},raw=JSON.stringify(bad),v=setup(raw);await import('../dist/app.js?invalid-field-recovery');v.window.dispatchEvent(new v.window.Event('pagehide'));assert.equal(v.store.get(KEY),raw);let blob;t.mock.method(URL,'createObjectURL',b=>{blob=b;return 'blob:test'});v.click('#storage-raw');assert.equal(await blob.text(),raw);
 const unread=setup(raw);globalThis.localStorage.getItem=()=>{throw Error('blocked')};await import('../dist/app.js?unreadable-recovery');unread.window.dispatchEvent(new unread.window.Event('pagehide'));assert.equal(unread.store.get(KEY),raw);assert.equal(unread.flags.writes,0);
 const s=fresh();s.rewards=['test:1'];s.session={lesson:7,phase:'result',questions:[],index:0,score:0,matched:[],questId:'ten:1:1',game:'ten',total:6};const valid=setup(JSON.stringify(s));await import('../dist/app.js?invalid-result-session');assert.equal(valid.state().session,null);assert.deepEqual(valid.state().rewards,['test:1']);assert.ok(valid.document.querySelector('[data-daily]'));
});
test('reset cancel and quota failure keep progress; retry commits and survives reload',async t=>{
 t.mock.timers.enable({apis:['setInterval','setTimeout']});const s=fresh();s.rewards=['test:1'];const v=setup(JSON.stringify(s));await import('../dist/app.js?reset-atomic');v.click('[data-nav="parent"]');const gate=v.document.querySelector('.parent-gate'),numbers=gate.textContent.match(/[0-9]+/g).map(Number);v.click(`[data-parent-answer="${numbers[0]*numbers[1]}"]`);
 // linkedom has no native dialog close; remove the test dialog like a browser would.
 const dialogClose=()=>{for(const d of v.document.querySelectorAll('dialog'))d.close=()=>d.remove()};
 v.click('#reset');dialogClose();v.click('#cancel-dialog');assert.deepEqual(v.state().rewards,['test:1']);
 const raw=v.store.get(KEY);v.flags.fail=true;v.click('#reset');dialogClose();v.click('#confirm-dialog');assert.equal(v.store.get(KEY),raw);assert.match(v.document.querySelector('#toast').textContent,/Chưa xóa/);
 v.flags.fail=false;v.click('#reset');dialogClose();v.click('#confirm-dialog');assert.deepEqual(v.state().rewards,[]);assert.ok(v.document.querySelector('#cloud-save'));
 await import('../dist/app.js?reset-reloaded');assert.deepEqual(v.state().rewards,[]);
});
test('final question next rolls back result and rewards on quota failure, then completes once',async t=>{
 t.mock.timers.enable({apis:['setInterval','setTimeout']});const {makeQuestion}=await import('../dist/content.js');const s=fresh();s.session={lesson:7,phase:'test',questions:[makeQuestion('add20',0)],index:0,score:0,matched:[],answered:false,engine:2};const v=setup(JSON.stringify(s));await import('../dist/app.js?result-save-failure');v.click('[data-resume]');const q=v.state().session.questions[0];v.click(`[data-answer="${q.choices.indexOf(q.answer)}"]`);
 const raw=v.store.get(KEY);v.flags.fail=true;v.click('#next');assert.equal(v.store.get(KEY),raw);assert.ok(v.document.querySelector('#next'));assert.equal(v.document.querySelector('.score'),null);
 v.flags.fail=false;v.click('#next');assert.equal(v.state().session.phase,'result');assert.equal(v.state().results[7].attempts,1);assert.deepEqual(v.state().rewards,['test:7']);
 await import('../dist/app.js?result-save-reload');assert.equal(v.state().results[7].attempts,1);assert.deepEqual(v.state().rewards,['test:7']);
});

test('all 36 semester milestones unlock 12 island rewards with distinct displayed questions',async t=>{
 t.mock.timers.enable({apis:['setInterval','setTimeout']});
 const {click,state}=setup(JSON.stringify(fresh()));
 await import('../dist/app.js?semester-playthrough');
 click('.nav [data-nav="island"]');click('[data-mission="m01"]');
 const shown=new Set();
 for(let lesson=1;lesson<=36;lesson++){
   for(let index=0;index<3;index++){
     const s=state().session,q=s.questions[index];
     assert.equal(s.lesson,lesson);
     assert.ok(!shown.has(q.semesterKey));shown.add(q.semesterKey);
     click(`[data-answer="${q.choices.indexOf(q.answer)}"]`);click('#next');
   }
   assert.equal(state().island.semester.best[lesson],3);
   assert.equal(Object.keys(state().island.missions).length,Math.floor(lesson/3));
   if(lesson<36)click('#island-replay');
 }
 assert.equal(state().island.semester.seen.length,108);
 assert.equal(Object.keys(state().island.missions).length,12);
});

test('an exhausted semester lesson can still unlock its mission with independent answers',async t=>{
 t.mock.timers.enable({apis:['setInterval','setTimeout']});
 const {semesterBank}=await import('../dist/semester.js');
 const saved=fresh();
 saved.island.semester={best:{1:2,2:2,3:1},seen:semesterBank(3).flat().map(q=>q.semesterKey)};
 const {click,state,document}=setup(JSON.stringify(saved));
 await import('../dist/app.js?completed-review-bank');
 click('.nav [data-nav="island"]');click('[data-mission="m01"]');
 const dialog=document.querySelector('dialog');dialog.close=()=>dialog.remove();click('#confirm-dialog');
 for(let i=0;i<3;i++){
   const s=state().session,q=s.questions[i];assert.equal(s.semesterLesson,3);
   if(i===2)click('#hint');
   click(`[data-answer="${q.choices.indexOf(q.answer)}"]`);click('#next');
 }
 assert.equal(state().island.semester.best[3],2);
 assert.equal(state().island.missions.m01.completed,true);
});
