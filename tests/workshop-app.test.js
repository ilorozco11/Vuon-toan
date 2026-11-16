import test from 'node:test';import assert from 'node:assert/strict';import {parseHTML} from 'linkedom';
import {fresh,KEY} from '../dist/state.js';import {makeQuestion,makeMatch} from '../dist/content.js';import {activityQuestion} from '../dist/activities.js';import {MISSIONS,recordMission} from '../dist/island.js';import {buildAccess,editWorld} from '../dist/creative.js';
test('real lesson, quest, island, matching and touch activities feed one wallet and the island workshop spends it atomically',async t=>{
 t.mock.timers.enable({apis:['setTimeout','setInterval']});
 for(const source of ['lesson','quest','island']){
  const {window,document}=parseHTML('<html><body><div id="app"></div><div id="toast"></div></body></html>');globalThis.window=window;globalThis.document=document;window.matchMedia=()=>({matches:true});window.scrollTo=()=>{};
  const s=fresh();for(const m of MISSIONS)recordMission(s.island,m.id,3,2);editWorld(s.island.worlds[0],{type:'object',kind:'balloon',position:{x:5,y:5,z:0},color:0},buildAccess(s.island));
  s.session={lesson:7,phase:'practice',index:0,score:0,answered:false,matched:[],wrong:false,usedHint:false,isRepair:false,engine:2,context:'garden',questions:source==='lesson'?[makeQuestion('add20',0),makeMatch('add20'),activityQuestion('ten',0,'add20')]:[0,1,2].map(i=>makeQuestion('add20',i)),...(source==='quest'?{game:'quest',questId:'line:1:1'}:source==='island'?{game:'island',islandMission:'m01',islandRulesVersion:2}:{})};
  const store=new Map([[KEY,JSON.stringify(s)]]),state=()=>JSON.parse(store.get(KEY));let fail=false;globalThis.localStorage={getItem:k=>store.get(k)||null,setItem:(k,v)=>{if(fail)throw Error('quota');store.set(k,v)}};
  const click=sel=>{const el=document.querySelector(sel);assert.ok(el,source+' missing '+sel);assert.equal(el.disabled,false);el.click()};
  await import(`../dist/app.js?workshop-source-${source}`);click('[data-resume]');
  for(let i=0;i<3;i++){const q=state().session.questions[i];
   if(q.type==='match'){q.pairs.forEach((pair,n)=>{click(`[data-left="${n}"]`);click(`[data-right="${q.right.indexOf(pair.answer)}"]`);if(n<2)assert.equal(state().workshop.remainder,1)})}
   else if(q.type==='activity'){for(let n=0;n<q.data.gap;n++)click('[data-action="move"]');assert.equal(state().workshop.remainder,2);click(`[data-action="value"][data-value="${q.answer}"]`);click('#activity-check')}
   else click(`[data-answer="${q.choices.indexOf(q.answer)}"]`);
   if(i<2)click('#next');
  }
  assert.equal(state().workshop.pins,1,source);assert.equal(state().workshop.remainder,0);
  await import(`../dist/app.js?workshop-reload-${source}`);click('[data-resume]');assert.equal(state().workshop.pins,1);assert.equal(state().session.answered,true);
  click('[data-workshop]');assert.equal(document.querySelectorAll('.work-order').length,24);click('[data-work="add-repeat"]');click('[data-work="add-activate"][data-parent="0"]');click('[data-work="order"][data-order="balloons-2"]');fail=true;click('[data-work="start"]');assert.equal(state().workshop.pins,1);assert.equal(state().workshop.run,null);fail=false;click('[data-work="start"]');assert.equal(state().workshop.pins,0);click('[data-work="toggle"]');click('[data-work="step"]');assert.equal(state().workshop.run.status,'done');assert.deepEqual(state().workshop.completed,['balloons-2']);assert.equal(document.querySelector('#pin-count').textContent,'0');
 }
});
