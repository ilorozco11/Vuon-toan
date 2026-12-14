import test from 'node:test';
import assert from 'node:assert/strict';
import {parseHTML} from 'linkedom';
import {fresh,KEY} from '../dist/state.js';
import {recordMission} from '../dist/island.js';

let instance=0;
async function setup(t){
 t.mock.timers.enable({apis:['setInterval','setTimeout']});
 const {window,document}=parseHTML('<html><body><div id="app"></div><div id="toast"></div></body></html>');
 Object.assign(globalThis,{window,document});
 window.matchMedia=()=>({matches:true});
 window.scrollTo=()=>{};
 window.SVGElement.prototype.getScreenCTM=()=>({a:1});
 const initial=fresh();
 recordMission(initial.island,'m01',3,2);
 const disk={raw:JSON.stringify(initial),full:false};
 globalThis.localStorage={
  getItem:key=>key===KEY?disk.raw:null,
  setItem:(key,value)=>{
   assert.equal(key,KEY);
   if(disk.full)throw Error('QuotaExceededError');
   disk.raw=value;
  }
 };
 const posted=[];
 t.mock.method(globalThis,'fetch',async(url,opts)=>{
  posted.push({url,method:opts.method,body:JSON.parse(opts.body)});
  return Response.json({code:'027418'},{status:201});
 });
 await import('../dist/app.js?draft-'+(++instance));
 const get=selector=>document.querySelector(selector);
 const click=selector=>{
  const el=get(selector);assert.ok(el,selector);
  if(el.onclick)return el.onclick();
  el.click();
 };
 const parent=()=>{
  click('[data-nav=parent]');
  const [a,b]=get('.parent-gate').textContent.match(/\d+/g).map(Number);
  click('[data-parent-answer="'+(a*b)+'"]');
 };
 const unloadBlocked=()=>{
  const event=new window.Event('beforeunload',{cancelable:true});
  window.dispatchEvent(event);
  return event.defaultPrevented;
 };
 const edit=()=>{
  click('.nav [data-nav=island]');
  disk.full=true;
  click('[data-world="world-2"]');
  assert.ok(get('.island-draft'));
 };
 return {disk,posted,get,click,parent,edit,unloadBlocked,saved:()=>JSON.parse(disk.raw)};
}

test('failed world switch survives unrelated saves, exit and re-entry until explicit durable retry',async t=>{
 const v=await setup(t);
 v.edit();
 assert.equal(v.unloadBlocked(),true);
 v.click('[data-act=exit]');
 assert.match(v.get('#draft-notice').textContent,/Vườn trên mây/);
 v.disk.full=false;
 v.click('#sound');
 assert.equal(v.saved().island.activeWorldId,'world-1');
 assert.equal(v.get('#storage-note').hidden,false);
 assert.match(v.get('#draft-notice').textContent,/Vườn trên mây/);
 v.click('.nav [data-nav=island]');
 assert.ok(v.get('.island-draft'));
 assert.match(v.get('[data-act=hud-world]').textContent,/Vườn trên mây/);
 v.click('.island-draft [data-act=retry-save]');
 assert.equal(v.saved().island.activeWorldId,'world-2');
 assert.equal(v.get('.island-draft'),null);
 assert.equal(v.unloadBlocked(),false);
});

test('postcard preview identifies the draft, never POSTs a different world, and exports no names',async t=>{
 const v=await setup(t),original=v.disk.raw;
 v.edit();v.click('[data-act=exit]');v.parent();
 assert.match(v.get('#postcard-world').textContent,/Vườn trên mây/);
 await v.click('#postcard-create');
 assert.match(v.get('#postcard-status').textContent,/Chưa gửi/);
 v.click('#draft-retry');
 assert.equal(v.disk.raw,original);
 v.disk.full=false;
 await v.click('#postcard-create');
 assert.equal(v.posted.length,0);
 v.click('#draft-retry');
 assert.equal(v.get('#draft-notice'),null);
 assert.equal(v.get('#storage-note').hidden,true);
 assert.equal(v.saved().island.activeWorldId,'world-2');
 assert.equal(v.unloadBlocked(),false);
 const pending=v.click('#postcard-create');
 await v.click('#postcard-create');
 await pending;
 assert.equal(v.posted.length,1);
 const {url,method,body}=v.posted[0];
 assert.equal(method,'POST');assert.equal(url,'/api/postcards');
 assert.equal(body.world.id,'world-2');
 assert.equal(body.world.name,undefined);
 assert.deepEqual(Object.keys(body).sort(),['version','world']);
 assert.match(v.get('#postcard-status').textContent,/Vườn trên mây.*027418/);
 v.click('.nav [data-nav=island]');
 assert.equal(v.get('.island-draft'),null);
});

test('postcard preflight rejects out-of-band storage changes before their storage event',async t=>{
 const v=await setup(t);
 v.parent();
 v.disk.raw=JSON.stringify({...v.saved(),seconds:20});
 await v.click('#postcard-create');
 assert.equal(v.posted.length,0);
 assert.match(v.get('#postcard-status').textContent,/Chưa gửi/);
 assert.equal(v.saved().seconds,20);
});

test('a failed island draft blocks harbor awards until its world is durable',async t=>{
 const v=await setup(t);
 v.edit();
 v.click('[data-act=hud-missions]');
 v.click('[data-act=harbor]');
 assert.equal(v.get('.harbor'),null);
 assert.equal(v.saved().island.activeWorldId,'world-1');
 v.disk.full=false;
 v.click('[data-act=harbor]');
 assert.ok(v.get('.harbor'));
 assert.equal(v.saved().island.activeWorldId,'world-2');
 assert.equal(v.unloadBlocked(),false);
});
