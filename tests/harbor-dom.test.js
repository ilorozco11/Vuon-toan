import test from 'node:test';
import assert from 'node:assert/strict';
import {parseHTML} from 'linkedom';
import {fresh,KEY} from '../dist/state.js';
import {recordMission} from '../dist/island.js';

test('La bàn, restored pipe order, dirty storage and quota retry through the real app',async t=>{
  t.mock.timers.enable({apis:['setInterval','setTimeout']});
  const {window,document}=parseHTML('<html><body><div id="app"></div><div id="toast"></div></body></html>');
  Object.assign(globalThis,{window,document});
  window.matchMedia=()=>({matches:true});
  window.scrollTo=()=>{};
  const state=fresh();
  recordMission(state.island,'m01',3,2);
  let raw=JSON.stringify(state),quota=false;
  globalThis.localStorage={
    getItem:key=>key===KEY?raw:null,
    setItem:(key,value)=>{
      assert.equal(key,KEY);
      if (quota) throw Error('QuotaExceededError');
      raw=value;
    }
  };
  const saved=()=>JSON.parse(raw);
  const click=selector=>{
    const control=document.querySelector(selector);
    assert.ok(control,selector);
    assert.equal(control.disabled,false,selector);
    control.click();
  };
  const act=(kind,value)=>click(`[data-harbor="${kind}"]${value===undefined?'':`[data-value="${value}"]`}`);
  const enter=()=>{
    click('.nav [data-nav=island]');
    click('[data-act=hud-missions]');
    click('[data-act=harbor]');
  };
  const place=(id,bin)=>{act('piece',id);act('target',bin)};

  await import('../dist/app.js?harbor-dom');
  enter();
  assert.match(document.querySelector('.harbor h1').textContent,/Đếm cọc/);
  act('begin');
  act('option',0);
  act('check');
  assert.match(document.querySelector('.harbor-feedback').textContent,/Chưa khớp/);
  act('option',1);
  act('check');
  assert.equal(saved().learning.skills.number.correct,0);
  act('next');
  act('begin');
  place(3,0);

  const before=raw;
  quota=true;
  act('piece',0);
  assert.equal(raw,before);
  assert.equal(document.querySelector('[data-harbor=piece][data-value="0"]').getAttribute('aria-pressed'),'true');
  assert.match(document.querySelector('.harbor-save-error').textContent,/Thử lưu lại/);
  quota=false;
  act('retry');
  assert.equal(saved().harbor.activeRun.draft.selected,0);
  act('target',0);
  assert.deepEqual(saved().harbor.activeRun.draft.answer,[[3,0]]);

  const resumable=saved().harbor.activeRun.draft;
  act('lighthouse');
  assert.match(document.querySelector('.expedition h2').textContent,/Hải đăng/);
  click('[data-act=harbor]');
  assert.deepEqual(saved().harbor.activeRun.draft,resumable);

  const original=raw;
  raw=JSON.stringify({...saved(),storageRevision:saved().storageRevision+1});
  const conflicting=raw;
  act('check');
  assert.equal(raw,conflicting);
  assert.equal(document.querySelector('.harbor-receipt'),null);
  act('retry');
  assert.equal(raw,conflicting);
  raw=original;
  act('retry');
  assert.deepEqual(saved().harbor.builtLayouts.h02,[[3,0]]);
  assert.match(document.querySelector('.harbor-receipt').textContent,/Đã lưu/);
});
