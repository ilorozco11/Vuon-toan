import assert from 'node:assert/strict';
import test from 'node:test';
import {parseHTML} from 'linkedom';
import {fresh,KEY,localDate,validState} from '../dist/state.js';
import {MISSIONS,recordMission} from '../dist/island.js';
import {SIZE,HEIGHT,groundLevel,ISLAND_RULES} from '../dist/creative.js';
import {harborCandidate} from '../dist/harbor-state.js';
import {STORY_ANSWERS} from './harbor-oracle.mjs';

let instance = 0;
async function boot(t,initial) {
  assert.ok(validState(initial));
  t.mock.timers.enable({apis:['setInterval','setTimeout']});
  const {window,document} = parseHTML('<html><body><div id="app"></div><div id="toast"></div></body></html>');
  Object.assign(globalThis,{window,document});
  window.matchMedia = () => ({matches:true});
  window.scrollTo = () => {};
  window.SVGElement.prototype.getScreenCTM = () => ({a:1});
  let raw = JSON.stringify(initial);
  globalThis.localStorage = {
    getItem:key => key === KEY ? raw : null,
    setItem:(key,value) => { assert.equal(key,KEY); raw = value; }
  };
  await import('../dist/app.js?island-roundtrip='+(++instance));
  const get = selector => document.querySelector(selector);
  function click(selector) {
    const node = get(selector);
    assert.ok(node,selector);
    assert.equal(node.disabled,false,selector);
    const dialog = node.closest('dialog');
    if (dialog) dialog.close = () => dialog.remove();
    return node.onclick ? node.onclick() : node.click();
  }
  function build(x,y) {
    for (const [selector,type] of [[`[data-cell="${x},${y}"]`,'pointerdown'],['#creative-stage','pointerup']]) {
      const event = new window.Event(type,{bubbles:true});
      Object.assign(event,{pointerId:1,button:0,clientX:20,clientY:20});
      get(selector).dispatchEvent(event);
    }
  }
  function parent() {
    click('[data-nav=parent]');
    const [a,b] = get('.parent-gate').textContent.match(/\d+/g).map(Number);
    click('[data-parent-answer="'+a*b+'"]');
  }
  return {window,get,click,build,parent,state:()=>JSON.parse(raw)};
}

function beforeDock() {
  let state = fresh();
  recordMission(state.island,'m01',3,ISLAND_RULES);
  const day = localDate();
  const act = (type,options={}) => {
    state = harborCandidate(state,{type,...options},day);
    assert.ok(state,type);
  };
  for (let i=0;i<6;i++) {
    act('start');
    act('begin');
    act('draft',{draft:{...state.harbor.activeRun.draft,answer:STORY_ANSWERS[i]}});
    if (i<5) act('check');
  }
  return state;
}

for (const action of ['undo','redo']) {
  test('harbor award invalidates stale '+action+' only on the world that received it',async t=>{
    const v = await boot(t,beforeDock());
    v.click('.nav [data-nav=island]');
    v.click('[data-act=world][data-world=world-2]');
    v.build(8,8);
    v.click('[data-act=world][data-world=world-1]');
    v.build(7,7);
    if (action==='redo') v.click('[data-act=undo]');
    assert.equal(v.get('[data-act='+action+']').disabled,false);

    v.click('[data-act=hud-missions]');
    v.click('[data-act=harbor]');
    v.click('[data-harbor=check]');
    v.click('[data-harbor=reward]');
    const awarded = v.state();
    assert.equal(awarded.harbor.receipt.worldId,'world-1');
    assert.equal(awarded.island.worlds[0].objects[0].kind,'harbor-dock');
    for (const button of ['undo','redo']) assert.equal(v.get('[data-act='+button+']').disabled,true);

    // First edit after remount must undo back to the awarded world, not an older snapshot.
    v.click('[data-act=material][data-material=grass]');
    v.build(11,11);
    assert.ok(v.state().island.worlds[0].voxels['11,11,0']);
    v.click('[data-act=undo]');
    assert.deepEqual(v.state().island.worlds[0],awarded.island.worlds[0]);
    v.click('[data-act=world][data-world=world-2]');
    assert.ok(v.state().island.worlds[1].voxels['8,8,0']);
    v.click('[data-act=undo]');
    assert.deepEqual(v.state().island.worlds[1].voxels,{});
    assert.deepEqual(v.state().island.worlds[0],awarded.island.worlds[0]);
    assert.deepEqual(v.state().harbor,awarded.harbor);
  });
}

function fullIslands() {
  const state = fresh();
  for (const mission of MISSIONS) recordMission(state.island,mission.id,3,ISLAND_RULES);
  for (const world of state.island.worlds) {
    for (let x=0;x<SIZE;x++) for (let y=0;y<SIZE;y++) {
      for (let z=groundLevel(x,y);z<HEIGHT;z++) {
        world.voxels[[x,y,z]] = {material:'glowstone',color:4,painted:true};
      }
    }
  }
  return state;
}

test('oversize encrypted backup stays local; full islands export, locked draft and legacy JSON can be reimported',async t=>{
  const initial = fullIslands();
  const legacy = new Blob([JSON.stringify(initial,null,2)]);
  assert.ok(legacy.size>2_000_000,'full worlds must cross the original import limit when indented');
  const v = await boot(t,initial);
  let file;
  t.mock.method(URL,'createObjectURL',data=>{file=data;return 'blob:local-test';});
  const request = t.mock.method(globalThis,'fetch',async()=>{throw Error('must stay local')});
  v.parent();
  v.get('#passport').value='ABCDEFGHIJKLMNOPQRSTUVWXY2';
  await v.click('#cloud-save');
  assert.match(v.get('#cloud-status').textContent,/512 KB.*JSON/);
  assert.equal(request.mock.callCount(),0);

  v.click('#export');
  const compact = file;
  assert.ok(compact.size<2_000_000);
  assert.deepEqual(JSON.parse(await compact.text()),initial);
  for (const backup of [compact,legacy]) {
    v.click('#reset');
    v.click('#confirm-dialog');
    assert.deepEqual(v.state().island.worlds[0].voxels,{});
    await v.get('#import-file').onchange({target:{files:[backup]}});
    v.click('#confirm-dialog');
    assert.deepEqual(v.state().island,initial.island);
    assert.ok(validState(v.state()));
  }
  file = undefined;
  v.window.dispatchEvent(Object.assign(new v.window.Event('storage'),{key:KEY,newValue:null}));
  v.click('#storage-draft');
  assert.ok(file.size<2_000_000);
  assert.deepEqual(JSON.parse(await file.text()).island,initial.island);
});

test('local import rejects oversize compact data and bounds file reads before parsing',async t=>{
  const initial = fresh(), v = await boot(t,initial);
  v.parent();
  const huge = {size:4_000_001,text:t.mock.fn(async()=>{throw Error('must not read')})};
  for (const file of [huge,new Blob([JSON.stringify({...initial,extra:'đ'.repeat(1_000_000)})])]) {
    await v.get('#import-file').onchange({target:{files:[file]}});
    assert.match(v.get('#import-status').textContent,/Tệp quá lớn/);
    assert.equal(v.get('#confirm-dialog'),null);
    assert.deepEqual(v.state(),initial);
  }
  assert.equal(huge.text.mock.callCount(),0);
});
