import test from 'node:test';
import assert from 'node:assert/strict';
import { time } from '../dist/universe/term1/time.js';
import { solution } from './term1-time-solver.mjs';

const DAY=86400000;
const civil=iso=>Date.parse(iso+'T00:00:00Z')/DAY;
const iso=day=>new Date(day*DAY).toISOString().slice(0,10);
const weekday=['Chủ nhật','Thứ Hai','Thứ Ba','Thứ Tư','Thứ Năm','Thứ Sáu','Thứ Bảy'];
function play(kind,level,seed,lesson) {
  const args=[kind,level,seed,lesson], task=time(...args);
  assert.equal(task.hints.length,3);
  assert.ok(task.hints[1].includes('Ví dụ'));
  const start=task.describe(task.initial);
  assert.equal(start.ready,false);
  assert.equal(start.attempted,false);
  assert.ok(start.feedback);
  assert.deepEqual(time(...args).initial,task.initial);
  let state=task.initial;
  const path=solution(...args);
  assert.ok(path.length>0&&path.length<=4,task.prompt);
  for (const id of path) {
    const {moves}=task.describe(state);
    assert.equal(moves.length,6);
    assert.equal(new Set(moves.map(m=>m.id)).size,moves.length);
    assert.ok(moves.every(m=>m.title&&m.label.length<=5));
    state=moves.find(m=>m.id===id).next;
    assert.ok(state);
  }
  const view=task.describe(state);
  assert.ok(view.attempted&&view.ready&&view.success,task.prompt);
  return {task,state,view};
}

function render(view) {
  const labels=[], lines=[];
  const inBounds=(x,y)=>assert.ok(Math.abs(x)<=5.6&&y>=-3.25&&y<=.95,[x,y].join(','));
  view.draw({
    label:(text,x,y)=>{inBounds(x,y); labels.push({text,x,y});},
    poly:points=>points.forEach(([x,y])=>inBounds(x,y)),
    line:(x,y,u,v)=>{inBounds(x,y); inBounds(u,v); lines.push([x,y,u,v]);},
    slab:(x,y,w,h)=>{inBounds(x-w/2,y-h/2); inBounds(x+w/2,y+h/2);},
  });
  return {labels,lines};
}

test('B29: 8:15, 8 AM vs 8 PM, full and half hours; continuous hour hand on actual geometry',()=>{
  for (const [seed,hour,minute] of [[0,8,15],[1,8,0],[2,20,0],[3,20,30]]) {
    const {task,state,view}=play('clock',0,seed,29);
    assert.deepEqual(state,{hour,minute,reason:''});
    assert.match(task.hints[0],/60 phút.*24 giờ/);
    assert.equal(task.describe({...state,hour:(hour+12)%24}).ready,false);
    const {labels,lines}=render(view);
    assert.equal(lines.length,62); // 60 ticks + hour and minute hands
    assert.ok(labels.some(l=>l.text===String(hour).padStart(2,'0')+':'+String(minute).padStart(2,'0')));
    const angle=([x,y,u,v])=>(360+Math.atan2(u-x,y-v)*180/Math.PI)%360;
    assert.ok(Math.abs(angle(lines[60])-(hour===8&&minute===15?247.5:240+minute/2))<1e-8);
    assert.ok(Math.abs(angle(lines[61])-minute*6)<1e-8);
    const length=([x,y,u,v])=>Math.hypot(u-x,v-y);
    assert.ok(length(lines[60])<length(lines[61]));
  }
});

test('B30: yesterday/tomorrow through real month, leap and year transitions',()=>{
  const examples=[
    ['2026-04-30','2026-05-01'],['2026-05-31','2026-06-01'],
    ['2026-02-28','2026-03-01'],['2028-02-29','2028-03-01'],
    ['2028-02-28','2028-02-29'],['2026-12-31','2027-01-01'],
    ['2026-09-14','2026-09-15'],
  ];
  for (const [seed,[before,after]] of examples.entries()) {
    for (const reverse of [0,1]) {
      const {task,state}=play('calendar',0,seed+reverse*7,30);
      assert.equal(iso(state.day),reverse?before:after);
      assert.equal(task.describe({day:civil(reverse?after:before),reason:''}).ready,false);
      assert.ok(task.prompt.includes(reverse?'trước':'sau'));
    }
  }
});

test('B31, B35, B36 have distinct clock and date tasks, including non-whole hours',()=>{
  for (const lesson of [31,35,36]) {
    const fingerprints=new Set();
    for (const level of [0,1,2]) {
      const clock=play('clock',level,0,lesson), date=play('calendar',level,0,lesson);
      assert.equal(clock.state.minute,level*15);
      assert.equal(date.task.describe(date.task.initial).ready,false);
      assert.equal(clock.task.describe(clock.task.initial).ready,false);
      fingerprints.add(clock.task.fingerprint);
      fingerprints.add(date.task.fingerprint);
    }
    assert.equal(fingerprints.size,6);
  }
});

test('B32: no credit for repairing only the value, only the reason, or giving the wrong reason',()=>{
  for (const kind of ['calendar','clock']) for (let seed=0;seed<22;seed++) {
    const {task,state}=play(kind,0,seed,32);
    const options=kind==='calendar'?['row','column']:['hour','minute'];
    const reason=kind==='calendar' ? (Math.abs(task.initial.day-state.day)===7?'row':'column') :
      task.initial.hour!==state.hour?'hour':'minute';
    assert.equal(state.reason,reason);
    assert.equal(task.describe({...task.initial,reason}).ready,false);
    for (const value of ['',...options.filter(k=>k!==reason)]) {
      const checked=task.describe({...state,reason:value});
      assert.equal(checked.ready,false);
      assert.ok(checked.feedback);
    }
  }
});

test('Every generated month page places each real date under its UTC weekday; reasons match the displayed row',()=>{
  for (const seed of [...Array(56).keys(),0xffffffff]) for (const lesson of [30,32]) {
    const {state,view,task}=play('calendar',0,seed,lesson);
    for (const s of [task.initial,state]) {
      const {labels}=render(task.describe(s));
      const date=new Date(s.day*DAY), year=date.getUTCFullYear(), month=date.getUTCMonth()+1;
      const col=labels.filter(l=>/^(T[2-7]|CN)$/.test(l.text));
      assert.deepEqual(col.map(l=>l.text),['T2','T3','T4','T5','T6','T7','CN']);
      assert.ok(labels.some(l=>l.text==='Tháng '+month));
      assert.ok(labels.some(l=>l.text===String(year)));
      const cells=labels.filter(l=>l.x>=col[0].x&&!col.includes(l));
      const count=new Date(Date.UTC(year,month,0)).getUTCDate();
      assert.equal(cells.length,count);
      let previous;
      for (let day=1;day<=count;day++) {
        const current=cells.find(l=>l.text===String(day));
        const wd=new Date(Date.UTC(year,month-1,day)).getUTCDay();
        assert.equal(current.x,col[(wd+6)%7].x);
        if (previous) assert.equal(current.y>previous.y,wd===1);
        previous=current;
      }
      if (lesson===32&&s===state) {
        const selected=cells.find(l=>l.text===String(date.getUTCDate()));
        const actualRow=[...new Set(cells.map(l=>l.y))].indexOf(selected.y)+1;
        assert.ok(task.prompt.includes(weekday[date.getUTCDay()]+', hàng '+actualRow));
        assert.ok(view.success.includes(weekday[date.getUTCDay()]));
      }
    }
  }
});

test('Generated clocks agree with the stated appointment; no second time accepted',()=>{
  for (const lesson of [29,31,32,35,36]) for (const level of [0,1,2]) {
    for (const seed of [...Array(24).keys(),0xffffffff]) {
      const {state,task}=play('clock',level,seed,lesson);
      const {prompt}=task;
      const goal=Array.from(prompt.matchAll(/(\d\d):(\d\d)/g)).at(-1);
      const words=prompt.match(/(\d+) giờ( rưỡi| 15 phút)? (sáng|tối)/);
      const expected=goal?[Number(goal[1]),Number(goal[2])]:
        [Number(words[1])+(words[3]==='tối'?12:0),words[2]===' rưỡi'?30:words[2]?15:0];
      assert.deepEqual([state.hour,state.minute],expected);
      if (lesson!==29) continue;
      for (let h=0;h<24;h++) for (const m of [0,15,30]) {
        assert.equal(task.describe({hour:h,minute:m,reason:''}).ready,h===expected[0]&&m===expected[1]);
      }
    }
  }
});
