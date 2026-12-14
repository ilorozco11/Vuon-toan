import test from 'node:test';
import assert from 'node:assert/strict';
import {parseHTML} from 'linkedom';
import {fresh,KEY,migrate,inspectStoredVersion} from '../dist/state.js';
import {ProgressStore,IslandDraft} from '../dist/progress-store.js';
import {pullVault,pushVault} from '../dist/sync.js';
import {activityQuestion,initialInteraction} from '../dist/activities.js';
import {makeQuestion,makeMatch} from '../dist/content.js';
import {validSession} from '../dist/session-validation.js';
import {upgradeSession} from '../dist/learning-session.js';
import {makeSpotErrorQuestion} from '../dist/bunny-tutor.js';

const code='ABCDEFGHIJKLMNOPQRSTUVWXY2';
let instance=0;
async function boot(t,initial=fresh()){
 t.mock.timers.enable({apis:['setInterval','setTimeout']});
 const {window,document}=parseHTML('<html><body><div id="app"></div><div id="toast"></div></body></html>');
 globalThis.window=window;globalThis.document=document;
 window.scrollTo=()=>{};window.matchMedia=()=>({matches:true});window.SVGElement.prototype.getScreenCTM=()=>({a:1});
 const disk={raw:JSON.stringify(initial),quota:false,writes:0};
 globalThis.localStorage={
  getItem:key=>key===KEY?disk.raw:null,
  setItem:(key,value)=>{assert.equal(key,KEY);if(disk.quota)throw Error('quota');disk.raw=value;disk.writes++}
 };
 await import('../dist/app.js?progress-guard-'+(++instance));
 const get=selector=>document.querySelector(selector);
 function click(selector){
  const button=get(selector);assert.ok(button,selector);
  const dialog=button.closest('dialog');if(dialog)dialog.close=()=>dialog.remove();
  return button.onclick?button.onclick():button.click();
 }
 function parent(){
  click('[data-nav=parent]');
  const [a,b]=get('.parent-gate').textContent.match(/\d+/g).map(Number);
  click('[data-parent-answer="'+a*b+'"]');
  get('#passport').value=code;
 }
 return {disk,get,click,parent,window,state:()=>JSON.parse(disk.raw)};
}

for(const [label,responses,revision,quota,message] of [
 ['409 twice',[[409,{currentRevision:5}],[409,{conflict:false,currentRevision:6,revision:6}]],0,false,/lại thay đổi/],
 ['confirmed 409 then 200',[[409,{currentRevision:5}],[200,{revision:6}]],6,false,/Đã sao lưu/],
 ['invalid receipt after confirmation',[[409,{currentRevision:5}],[200,{}]],0,false,/không hợp lệ/],
 ['local quota after remote acknowledgement',[[200,{revision:1}]],0,true,/máy chưa lưu/],
 ['quota on conflict retry',[[409,{currentRevision:5}],[200,{revision:6}]],0,true,/máy chưa lưu/]
]){
 test('Hộ Chiếu: '+label,async t=>{
  const {parent,click,disk,get,state,window}=await boot(t);
  const original=disk.raw,requests=[];disk.quota=quota;
  t.mock.method(globalThis,'fetch',async(path,opts)=>{
   assert.equal(path,'/api/sync');assert.equal(opts.method,'PUT');
   const [status,data]=responses[requests.length];
   requests.push(JSON.parse(opts.body).baseRevision);
   return Response.json(data,{status});
  });
  parent();await click('#cloud-save');
  if(responses.length===2){
   assert.equal(disk.raw,original);await click('#confirm-dialog');
  }
  assert.deepEqual(requests,responses.length===2?[0,5]:[0]);
  assert.match(get('#cloud-status').textContent,message);
  assert.equal(get('#cloud-save').disabled,false);
  assert.equal(get('#confirm-dialog'),null);
  if(!revision)assert.equal(disk.raw,original);
  assert.equal(disk.writes,revision?1:0);
  assert.deepEqual(state().sync,{enabled:!!revision,lastSyncedRevision:revision});
  // Recovery/pagehide must not replay an unacknowledged revision.
  disk.quota=false;window.dispatchEvent(new window.Event('pagehide'));
  assert.equal(inspectStoredVersion(disk.raw).status,'known');
  assert.deepEqual(state().sync,{enabled:!!revision,lastSyncedRevision:revision});
 });
}

test('Hộ Chiếu: invalid success, conflict and stale history receipts fail closed',async t=>{
 let data,status=200;
 t.mock.method(globalThis,'fetch',async()=>Response.json(data,{status}));
 for(const revision of [null,'3',-1,0,1,2,4,3.5,Number.MAX_SAFE_INTEGER+1]){
  data={revision};await assert.rejects(pushVault(code,fresh(),2),/không hợp lệ/);
 }
 data={revision:3};await assert.rejects(pullVault(code,2),/không hợp lệ/);
 data={conflict:true,revision:3};await assert.rejects(pushVault(code,fresh(),2),/không hợp lệ/);
 status=409;data={};await assert.rejects(pushVault(code,fresh()),/không hợp lệ/);
});

test('Hộ Chiếu: changing passport after first conflict cancels the second PUT',async t=>{
 const v=await boot(t);let requests=0;
 t.mock.method(globalThis,'fetch',async()=>{
  requests++;return Response.json({currentRevision:5},{status:409});
 });
 v.parent();await v.click('#cloud-save');v.click('#passport-new');await v.click('#confirm-dialog');
 assert.equal(requests,1);assert.equal(v.disk.writes,0);
 assert.match(v.get('#cloud-status').textContent,/thay đổi/);
});

test('v15 → v16 and two reloads preserve unfinished sessions and awards',()=>{
 const activity=activityQuestion('ten',0),match=makeMatch('add20');
 const fixtures=[
  [makeQuestion('add20',0),{}],
  [activity,{game:'ten',interaction:initialInteraction(activity)}],
  [match,{game:'match',matched:[match.pairs[0].id]}],
  [makeSpotErrorQuestion('add',0),{game:'bunny',spotPhase:'find-bug'}]
 ];
 for(const [q,extra] of fixtures){
  const prior={...fresh(),version:15,storageRevision:8,rewards:['test:2'],session:{
   lesson:7,index:0,score:0,matched:[],answered:false,phase:'practice',questions:[q],engine:2,...extra
  }};
  delete prior.lastDaily;delete prior.island.starterUnlocked;
  let raw=JSON.stringify(prior);
  for(let i=0;i<3;i++){
   const checked=inspectStoredVersion(raw);assert.equal(checked.status,'known');
   const state=migrate(checked.parsed);
   assert.ok(validSession(state.session,state),q.type);
   upgradeSession(state.session);assert.ok(validSession(state.session,state),q.type);
   assert.equal(state.version,16);assert.deepEqual(state.rewards,['test:2']);
   assert.equal(state.session.questions[0].type,q.type);
   assert.deepEqual(state.session.matched,prior.session.matched);
   assert.equal(state.session.index,0);assert.equal(state.storageRevision,8);
   raw=JSON.stringify(state);
  }
 }
});

test('quota cannot launch a phantom lesson, leak through cosmetics or retry at pagehide',async t=>{
 const v=await boot(t);
 v.click('.curriculum-link');
 const original=v.disk.raw;
 v.disk.quota=true;
 v.click('[data-drill="mult2"]');
 assert.ok(v.get('[data-drill="mult2"]'));
 assert.equal(v.disk.raw,original);
 v.disk.quota=false;
 v.click('#sound');
 assert.equal(v.state().session,null);
 assert.equal(v.state().sound,!JSON.parse(original).sound);
 const committed=v.disk.raw;
 v.window.dispatchEvent(new v.window.Event('pagehide'));
 assert.equal(v.disk.raw,committed);
});

test('failed hint cannot reduce independent credit or survive an unrelated commit',async t=>{
 const v=await boot(t);
 v.click('.curriculum-link');v.click('[data-drill="mult2"]');
 const original=v.disk.raw;
 v.disk.quota=true;v.click('#hint');
 assert.equal(v.disk.raw,original);
 v.disk.quota=false;v.click('#sound');
 assert.deepEqual(v.state().session,JSON.parse(original).session);
 const q=v.state().session.questions[0];
 v.click('[data-answer="'+q.choices.indexOf(q.answer)+'"]');
 assert.equal(v.state().session.score,1);
 assert.equal(v.state().learning.skills.mult2.attempts,1);
});

test('stale confirmation cannot replace a second tab’s progress during reset',async t=>{
 const v=await boot(t);
 v.parent();v.click('#reset');
 const other=JSON.stringify({...fresh(),rewards:['test:2']});
 v.disk.raw=other;
 v.click('#confirm-dialog');
 assert.equal(v.disk.raw,other);
 assert.ok(v.get('#storage-reload'));
});



test('only durable writes move the baseline; two tabs, quota, lock loss and malformed candidates',()=>{
 const disk={raw:null,quota:false,writes:0},writer={owned:true};
 const make=()=>new ProgressStore({writer,read:()=>disk.raw,write:raw=>{
  if(disk.quota)throw Error('quota');
  disk.writes++;disk.raw=raw;
 }});
 const a=make(),b=make();
 assert.equal(a.commit(fresh()).reason,'read_error');
 a.open();b.open();
 const one=a.commit(fresh());
 assert.equal(one.status,'saved');
 assert.equal(one.state.storageRevision,1);
 const first=disk.raw;
 assert.equal(b.commit(fresh()).reason,'stale_tab');
 disk.quota=true;
 assert.equal(a.commit({...one.state,seconds:5}).reason,'quota');
 assert.ok(a.matches(first));assert.equal(disk.raw,first);
 disk.quota=false;
 for(const extra of [{version:41},{sync:{enabled:true}},{session:{phase:'bad'}},{storageRevision:Number.MAX_SAFE_INTEGER}]){
  assert.equal(a.commit({...one.state,...extra}).reason,'invalid');
  assert.equal(disk.raw,first);
 }
 writer.owned=false;
 assert.equal(a.commit(one.state).reason,'other_writer');
 writer.owned=true;
 disk.raw=JSON.stringify({...one.state,seconds:10});
 assert.equal(a.commit(one.state,{retry:true}).reason,'stale_tab');
 disk.raw=first;
 assert.equal(a.commit(one.state,{locked:true}).status,'conflict');
 const two=a.commit({...one.state,seconds:5},{locked:true,retry:true});
 assert.equal(two.status,'saved');assert.equal(two.state.storageRevision,2);
 assert.equal(disk.writes,2);
 for(const [raw,reason] of [['{','corrupt'],['{"version":55}','newer_version'],[null,'stale_tab']]){
  disk.raw=raw;
  assert.equal(a.commit(two.state).reason,reason);
  assert.equal(disk.raw,raw);
 }
});

test('editor drafts cannot mutate committed worlds, lose later missions or survive a replacement',()=>{
 const d=new IslandDraft(),state=fresh();
 const editor=d.open(state.island);
 editor.activeWorldId='world-2';
 editor.worlds[1].voxels.example='wood';d.pending();
 assert.notEqual(state.island.activeWorldId,'world-2');
 assert.deepEqual(state.island.worlds[1].voxels,{});
 const earned={...state.island,missions:{m01:{completed:true}}};
 assert.equal(d.open(earned),editor);
 assert.deepEqual(editor.missions,earned.missions);
 assert.equal(editor.worlds[1].voxels.example,'wood');
 d.discard();
 assert.equal(d.dirty,false);
 assert.deepEqual(d.open(state.island),state.island);
});

test('a remembered revision is not permission to overwrite an unverified passport',async t=>{
 const v=await boot(t,{...fresh(),sync:{enabled:true,lastSyncedRevision:3}});
 const bases=[],original=v.disk.raw;
 t.mock.method(globalThis,'fetch',async(path,opts)=>{
  const {baseRevision}=JSON.parse(opts.body);bases.push(baseRevision);
  return baseRevision===0?Response.json({currentRevision:3},{status:409}):Response.json({revision:baseRevision+1});
 });
 v.parent();await v.click('#cloud-save');
 assert.equal(v.disk.raw,original);
 await v.click('#confirm-dialog');
 assert.equal(v.state().sync.lastSyncedRevision,4);
 await v.click('#cloud-save');
 assert.equal(v.state().sync.lastSyncedRevision,5);
 v.click('#passport-new');await v.click('#cloud-save');
 assert.deepEqual(bases,[0,3,4,0]);
 assert.equal(v.state().sync.lastSyncedRevision,5);
});
