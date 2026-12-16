import test from 'node:test';
import assert from 'node:assert/strict';
import { harvest } from '../dist/universe/term1/harvest.js';
import { solution } from './term1-harvest-solver.mjs';

function go(task,state,id) {
  const move = task.describe(state).moves.find(m => m.id === id);
  assert.ok(move?.next,'Cannot apply '+id+' for '+task.prompt+' at '+JSON.stringify(state));
  return move.next;
}
function walk(task,path) {
  return path.reduce((state,id)=>go(task,state,id),task.initial);
}
function reachable(task,verify) {
  const states=[task.initial], seen=new Set([JSON.stringify(task.initial)]);
  for (const s of states) {
    const view=task.describe(Object.freeze(s));
    verify(s,view);
    for (const {next} of view.moves) {
      if (!next) continue;
      const key=JSON.stringify(next);
      if (!seen.has(key)) {
        seen.add(key);
        states.push(next);
      }
    }
  }
}
test('B07, B11: exchange is manual, reversible, and independent of transfer order',()=>{
  const add=harvest('add20',0,0,7), sub=harvest('sub20',0,0,11);
  assert.match(add.prompt,/8 .*7/);
  assert.match(sub.prompt,/14 .*6/);
  assert.equal(add.describe(walk(add,['add5','add2'])).ready,false);
  for (const path of [['add2','bundle','add5'],['add5','add2','bundle']]) {
    const state=walk(add,path);
    assert.deepEqual([state.n,state.bundle],[15,true]);
    assert.ok(add.describe(state).ready);
    assert.equal(add.describe(go(add,state,'bundle')).ready,false);
  }
  for (const path of [['bundle','take2','take2','take2'],['take2','take2','bundle','take2']]) {
    const state=walk(sub,path);
    assert.deepEqual([state.n,state.bundle],[8,false]);
    assert.ok(sub.describe(state).ready);
  }
  for (const [task,total,goal,group] of [[add,15,15,true],[sub,14,8,false]]) {
    reachable(task,(state,view)=>{
      assert.ok(state.n>=Number(state.bundle)*10 && state.n<=total);
      const amounts=view.text.match(/\d+/g).map(Number);
      assert.equal(state.bundle?amounts[0]*10+amounts[1]+amounts[2]:amounts[0]+amounts[1],total);
      assert.equal(view.ready,state.n===goal && state.bundle===group);
    });
  }
});

test('B08 and B12: exactly the 36 ordered crossing facts, without rewarding commuted sums twice',()=>{
  const sums=new Set(), diffs=new Set();
  for (let i=1;i<=9;i++) for(let j=1;j<=9;j++) if(i+j>10) {
    sums.add(i+'+'+j);
    diffs.add((i+j)+'-'+i);
  }
  for(const level of [0,1,2]) {
    const add=new Set(), sub=new Set(), fingerprints=new Set();
    for(let seed=0;seed<36;seed++) {
      const p=harvest('add20',level,seed,8), q=harvest('sub20',level,seed,12);
      add.add(p.prompt.match(/\d+/g).slice(0,2).join('+'));
      sub.add(q.prompt.match(/\d+/g).slice(0,2).join('-'));
      fingerprints.add(p.fingerprint);
    }
    assert.deepEqual(add,sums);
    assert.deepEqual(sub,diffs);
    assert.equal(fingerprints.size,20);
  }
});

test('B09–10: both story directions, no subtraction across ten before B11',()=>{
  for(const lesson of [9,10]) {
    const signs=new Set();
    for(let seed=0;seed<96;seed++) {
      const p=harvest('story20',seed%3,seed,lesson);
      const [a,b]=p.prompt.match(/\d+/g).map(Number);
      const plus=p.prompt.includes('nhận');
      signs.add(plus);
      if (!plus) assert.ok(a%10>=b,p.prompt);
      assert.equal(p.describe({...p.initial,n:a+(plus?-b:b)}).ready,false);
      assert.equal(p.describe({...p.initial,n:a+(plus?b:-b)}).ready,true);
    }
    assert.equal(signs.size,2);
  }
});

test('B13–14: comparison follows the subject, and amount alone cannot replace the reason',()=>{
  const p=harvest('moreless',0,0,13);
  assert.match(p.prompt,/A có 12 hạt\. B ít hơn A 5 hạt/);
  assert.ok(p.describe(walk(p,['take2','take1','take2'])).ready);
  assert.equal(p.describe(walk(p,['add2','add2','add1'])).ready,false);
  const q=harvest('moreless',2,0,14);
  const [a,b]=q.prompt.match(/\d+/g).map(Number);
  assert.match(q.prompt,/A nhiều hơn B/);
  reachable(q,(s,view)=>assert.equal(view.ready,s.n===a-b && s.why==='A > B'));
  for (const kind of ['add20','sub20','moreless','story20']) {
    const task=harvest(kind,0,1,14);
    const path=solution(kind,0,1,14).filter(id=>!id.startsWith('why'));
    const s=walk(task,path);
    assert.ok(!task.describe(s).ready);
    const reasons=['why0','why1'].map(id=>task.describe(go(task,s,id)));
    assert.equal(reasons.filter(r=>r.ready).length,1);
    assert.ok(reasons.find(r=>!r.ready).feedback);
  }
});

test('B15–16: identical mass regardless of size, physical stops for scales and jars',()=>{
  const task=harvest('kg',0,0,15);
  reachable(task,(s,v)=>{
    assert.equal(v.ready,s.n===3);
    assert.ok(v.text.includes(s.n===3?'thăng bằng':s.n<3?'Bao nặng':'Quả cân nặng'));
  });
  const jug=harvest('litre',0,0,16);
  reachable(jug,(s,v)=>{
    assert.ok(s.n>=0 && s.n<=10);
    assert.equal(v.ready,s.n===4);
    if (s.n===10) assert.equal(v.moves.filter(m=>m.id.startsWith('add') && m.next).length,0);
    assert.equal(!!v.moves.find(m=>m.id==='take1').next,s.n>0);
  });
});

test('B17–18: two separate orders, correct unit/tool required even with the correct amount',()=>{
  for(const kind of ['kg','litre']) {
    for(const [lesson,seed,goal] of [[17,0,kind==='kg'?3:4],[18,0,4],[18,1,7]]) {
      const task=harvest(kind,0,seed,lesson);
      if (lesson===18) assert.deepEqual(task.prompt.match(/\d+/g).slice(0,2).map(Number),seed?[3,4]:[6,2]);
      const unit=kind==='kg'?'kg':'lít';
      assert.ok(task.prompt.includes(unit));
      assert.ok(!task.prompt.includes(kind==='kg'?'lít':'kg'));
      reachable(task,(s,v)=>{
        assert.equal(v.ready,s.n===goal && s.tool===kind);
        if (s.tool!==kind) {
          assert.ok(v.feedback);
          assert.ok(!v.moves.some(m=>m.id.startsWith('add') && m.next));
          assert.ok(!/\d/.test(v.text));
        }
      });
    }
  }
});

const families = {
  add20:[7,8,10,14,33,36], sub20:[11,12,14,33,36], moreless:[13,14,36], story20:[9,10,14,36],
  kg:[15,17,18,35,36], litre:[16,17,18,35,36],
};
test('All harvest objectives, levels, seeds and controls: results agree with the child-facing question',()=>{
  for(const [kind,lessons] of Object.entries(families)) for (const lesson of lessons) {
    for (const level of [0,1,2]) for (const seed of [0,1,2,3,5,9,14,17,19,24,31,35,0xffffffff]) {
      const p=harvest(kind,level,seed,lesson);
      const first=p.describe(p.initial);
      assert.ok(!first.ready && !first.attempted);
      assert.equal(p.hints.length,3);
      assert.ok(p.hints.every(h=>h.length>5));
      assert.ok(p.hints[1].startsWith('Ví dụ:'));
      assert.equal(new Set(first.moves.map(m=>m.id)).size,first.moves.length);
      assert.ok(first.moves.length<=6);
      assert.ok(first.moves.every(m=>m.title && m.label.length<=(first.moves.length>4?5:8)));
      const state=walk(p,solution(kind,level,seed,lesson)), end=p.describe(state);
      assert.ok(end.ready && end.attempted,p.prompt);
      assert.ok(end.success && !end.feedback);
      const [a,b]=p.prompt.match(/\d+/g)?.map(Number)??[];
      let expected;
      if (lesson===15) expected=3+(seed+level*5)%7;
      else if (kind==='kg'||kind==='litre') {
        expected=lesson===18||lesson===36 ? (p.prompt.includes('Gộp')?a+b:a-b) : a;
      } else if (kind==='moreless') expected=/B nhiều hơn A|A ít hơn B/.test(p.prompt)?a+b:a-b;
      else expected=p.prompt.includes('nhận')?a+b:a-b;
      assert.equal(state.n,expected,p.prompt);
      assert.ok(Number.isInteger(state.n)&&state.n>=0&&state.n<=20);
      if (kind==='add20') assert.equal(state.bundle,true);
      if (kind==='sub20') assert.equal(state.bundle,false);
      if (lesson===14) {
        const reason=kind==='moreless' ? (expected>a?'B > A':'A > B') : (expected>a?'Nhận':'Gửi');
        assert.equal(state.why,reason);
      }
    }
  }
});

test('Each 3D scene fits the stage, and projection does not change the mathematical state',()=>{
  let count=0;
  const point=(x,y)=>{
    assert.ok(Math.abs(x)<=5.6 && y>=-3.25 && y<=.95,'Out of area: '+x+', '+y);
    count++;
  };
  const camera={
    slab(x,y,w,h){point(x-w/2,y-h/2);point(x+w/2,y+h/2);},
    label(text,x,y){point(x,y);assert.ok(text);},
    line(x,y,u,v){point(x,y);point(u,v);},
    poly(points){for(const p of points) point(...p);},
  };
  for(const [kind,lessons] of Object.entries(families)) {
    for (const lesson of lessons) {
      const p=harvest(kind,2,5,lesson);
      reachable(p,(s,view)=>{view.draw(camera);assert.equal(p.describe(s).ready,view.ready);});
    }
  }
  assert.ok(count>1000);
});
