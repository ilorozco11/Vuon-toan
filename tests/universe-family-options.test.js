import test from 'node:test';
import assert from 'node:assert/strict';
import { familyOptions } from '../dist/universe/term2/family-options.js';

const key='vuontoan-pilot:prefs:world-1';
const defaults={format:1,slot:'world-1',large:false,reduced:false,restMinutes:15,lesson:0};
function setup(raw=null,slot='world-1') {
  const surface={dataset:{voyagePlace:'home'}};
  const storage={
    raw,writable:true,writes:0,full:false,
    getItem(k){assert.equal(k,key);return this.raw;},
    setItem(k,v){assert.equal(k,key);if(this.full) throw Error('quota');this.writes++;this.raw=v;},
  };
  const ui={
    buttons:[], focusCount:0,
    add(label,note,attrs,click){this.buttons.push({label,note,attrs,click});},
    clear(message){this.message=message;this.buttons=[];},
    focus(){this.focusCount++;},
  };
  const mount=()=>familyOptions(slot,surface,()=>storage.writable,()=>storage);
  const prefs=mount();
  const option=(id,attr='data-pref')=>{
    const el=ui.buttons.find(b=>b.attrs[attr]===String(id));
    assert.ok(el,attr+'='+id);
    return el;
  };
  prefs.open(ui,()=>{ui.returned=true;});
  return {storage,surface,ui,mount,prefs,option};
}

test('Local options preserve keyboard focus, rest can be disabled and the same slot reloads',()=>{
  const {storage,surface,ui,mount,prefs,option}=setup();
  assert.equal(storage.writes,0);
  assert.equal(prefs.lesson,0);
  assert.equal(prefs.restMinutes,15);
  const stale=option('large');
  stale.click();
  stale.click();
  assert.equal(storage.writes,1);
  assert.equal(option('large').attrs['aria-pressed'],'true');
  assert.equal(option('large').attrs.class,'voyage-primary');
  option('reduced').click();
  assert.ok(prefs.reduced);
  for(const value of [10,15,20,0]) {
    option('rest').click();
    option(value,'data-pref-rest').click();
    assert.equal(prefs.restMinutes,value);
    assert.equal(surface.dataset.restMinutes,String(value));
  }
  assert.ok(ui.focusCount>4);
  assert.deepEqual(surface.dataset,{voyagePlace:'home',motion:'reduced',text:'large',restMinutes:'0'});
  const staleLarge=option('large');
  option('back').click();
  staleLarge.click();
  assert.ok(ui.returned);
  assert.equal(surface.dataset.text,'large');
  prefs.dispose();
  assert.deepEqual(surface.dataset,{voyagePlace:'home'});
  const updated=mount();
  assert.equal(updated.restMinutes,0);
  assert.ok(updated.reduced && surface.dataset.text==='large');
  assert.deepEqual(JSON.parse(storage.raw),{...defaults,reduced:true,large:true,restMinutes:0});
});

test('Choose every B01–B75 priority via the real boards; trips never become lessons',()=>{
  const {storage,prefs,option,ui}=setup();
  const values=attr=>ui.buttons.map(b=>b.attrs[attr]).filter(Boolean);
  option('lesson').click();
  const boards=values('data-pref-board');
  assert.equal(boards.length,14);
  const seen=[];
  for (const board of boards) {
    option(board,'data-pref-board').click();
    for (const lesson of values('data-pref-lesson')) {
      if(!values('data-pref-lesson').includes(lesson)) option(board,'data-pref-board').click();
      option(lesson,'data-pref-lesson').click();
      seen.push(Number(lesson));
      assert.equal(prefs.lesson,Number(lesson));
      assert.equal(option('lesson').note,'B'+lesson.padStart(2,'0'));
      option('lesson').click();
    }
  }
  assert.deepEqual(seen,Array.from({length:75},(_,i)=>i+1));
  option('0','data-pref-lesson').click();
  assert.equal(prefs.lesson,0);
  assert.deepEqual(JSON.parse(storage.raw),defaults);
});

test('Malformed, oversized, cross-slot and future data are never overwritten',()=>{
  const cases=[{format:2},{slot:'world-2'},{extra:1},{large:'false'},{reduced:0},{lesson:-1},{lesson:76},
    {lesson:1.5},{lesson:'55'},{restMinutes:1},{restMinutes:'0'}];
  for(const raw of ['null','{','[]',' '.repeat(193)+JSON.stringify(defaults),...cases.map(c=>JSON.stringify({...defaults,...c}))]) {
    const {storage,prefs,ui,option,surface}=setup(raw);
    option('large').click();
    assert.match(ui.message,/Chưa đọc/);
    assert.equal(storage.writes,0);
    assert.equal(storage.raw,raw);
    assert.equal(prefs.lesson,0);
    assert.deepEqual(surface.dataset,{voyagePlace:'home',restMinutes:'15'});
  }
  const invalid=setup(null,'world-4');
  invalid.option('large').click();
  assert.equal(invalid.storage.writes,0);
});

test('Lease loss, stale snapshot, disk-full, disposed and unavailable store all fail closed',()=>{
  const {storage,prefs,ui,option,surface}=setup();
  storage.writable=false;
  option('large').click();
  assert.match(ui.message,/Tải lại/);
  storage.writable=true;
  storage.raw=JSON.stringify({...defaults,lesson:23});
  option('large').click();
  assert.equal(JSON.parse(storage.raw).lesson,23);
  assert.equal(prefs.lesson,0);
  storage.raw=null;
  storage.full=true;
  option('large').click();
  assert.match(ui.message,/Chưa lưu/);
  assert.equal(surface.dataset.text,undefined);
  assert.equal(storage.writes,0);
  storage.full=false;
  option('large').click();
  assert.equal(storage.writes,1);
  assert.equal(surface.dataset.text,'large');
  prefs.dispose();
  option('large').click();
  assert.equal(storage.writes,1);
  const denied=familyOptions('world-1',surface,()=>true,()=>{throw Error('blocked');});
  denied.open(ui,()=>{});
  option('large').click();
  assert.match(ui.message,/Chưa đọc/);
});
