import test from 'node:test';
import assert from 'node:assert/strict';
import { registry } from '../dist/universe/registry.js';
import { thousands } from '../dist/universe/term2/thousands.js';
import { diorama } from '../dist/universe/diorama.js';
import { solveThousands } from './helpers/solve-thousands.js';

const arithmetic=['addPlain','addCarry','subPlain','subBorrow','story1000'];
const kinds=['exchange1000','round1000','compare1000','order1000','read1000','place1000',...arithmetic];
const tasks=registry.lessons.slice(36).flatMap(row=>row.objectiveIds.map(id=>id.split('.').at(-1))
  .filter(k=>kinds.includes(k)).map(k=>[k,Number(row.lessonRef.slice(1))]));
const range=n=>Array.from({length:n},(_,i)=>i);
const sum=stock=>stock.reduce((v,d,i)=>v+d*10**i,0);
const levels=[0,1,2];

function play(p,ids,s=p.initial) {
  for(const id of ids) {
    const scene=p.describe(s), m=scene.moves.find(v=>v.id===id);
    assert.ok(m?.next,p.prompt+' / '+id);
    assert.ok(scene.moves.length<=6);
    assert.ok(scene.moves.every(v=>v.title && v.label && /^[a-z0-9-]{1,48}$/.test(v.id)));
    assert.equal(new Set(scene.moves.map(v=>v.id)).size,scene.moves.length);
    s=m.next;
  }
  return s;
}
function render(scene) {
  const d=diorama({width:320,height:568,top:180,bottom:76},12,7.6);
  scene.draw(d);
  const {vertices,labels}=d.finish();
  assert.ok(vertices.length && vertices.every(Number.isFinite));
  assert.ok(labels.length && labels.every(v=>v.x>0 && v.x<320 && v.y>180 && v.y<492));
  return labels.map(l=>l.text);
}

test('Thousands: all 37 lesson-objectives, three levels, deterministic, accessible moves and finite scenes',()=>{
  assert.equal(tasks.length,37);
  for(const [kind,lesson] of tasks) for(const level of levels) {
    const seen=new Set();
    for(const seed of [...range(52),0xffffffff]) {
      const p=thousands(kind,level,seed,lesson);
      if(seed<6) seen.add(p.fingerprint);
      assert.equal(p.hints.length,3);
      const start=p.describe(p.initial);
      assert.ok(!start.attempted && !start.ready);
      const path=solveThousands(p);
      assert.ok(path.length>0 && path.length<32);
      const last=play(p,path), scene=p.describe(last);
      assert.ok(scene.attempted && scene.ready && scene.success && scene.text);
      assert.deepEqual(play(thousands(kind,level,seed,lesson),path),last);
      if(seed===0) {
        render(start);
        render(p.describe(play(p,path.slice(0,1))));
        render(scene);
      }
    }
    assert.equal(seen.size,6,kind+' B'+lesson);
  }
});

test('B48/54/68: a bundle consumes ten, not the remainder. A wrong bay can be repaired.',()=>{
  for(const level of levels) for(const seed of range(21)) {
    const p=thousands('exchange1000',level,seed,48);
    const {unit,loose}=p.params;
    if(!seed) assert.equal(unit,10**level);
    assert.ok(loose>=10 && loose*unit<=1000);
    const bound=play(p,['bind']);
    assert.equal(p.describe(bound).attempted,false);
    for(const w of [10,100,1000]) {
      const dest=play(p,['bay-'+w],bound);
      const right=(loose-10)*unit+w===loose*unit;
      assert.equal(p.describe(dest).ready,right);
      if(!right) assert.equal(p.describe(play(p,['bay-'+10*unit],dest)).ready,true);
    }
  }
  assert.equal(thousands('exchange1000',0,0,68).params.unit,100);
});

test('B49: 200 is eligible for both rails, 240 for tens only. Test every subset.',()=>{
  for(const level of levels) for(const seed of range(16)) {
    const p=thousands('round1000',level,seed,49);
    const {values,unit}=p.params;
    if(!seed && level!==2) assert.ok(values.includes(200) && values.includes(240));
    for(let mask=0;mask<16;mask++) {
      const ids=range(4).filter(i=>(mask>>i)&1).map(i=>'car-'+i);
      const loaded=play(p,ids);
      assert.equal(p.describe(loaded).ready,values.every((v,i)=>
        String(v).endsWith(unit===10?'0':'00')===Boolean((mask>>i)&1)));
      assert.deepEqual(play(p,ids,loaded),p.initial);
    }
  }
});

function* permutations(a) {
  if(!a.length) yield [];
  for(const n of a) for(const rest of permutations(a.filter(v=>v!==n))) yield [n,...rest];
}
test('B50/53: value, not parcel count; equal cars can swap. Reject out-of-order trains.',()=>{
  for(const lesson of [50,53]) for(const level of levels) for(const seed of range(11)) {
    const p=thousands('compare1000',level,seed,lesson);
    const [a,b]=p.params.values;
    if(lesson===53 && !level && !seed) assert.deepEqual([a,b],[609,590]);
    if(lesson===50) assert.ok(a%10===0 && b%10===0);
    for(const [i,id] of ['lt','eq','gt'].entries())
      assert.equal(p.describe(play(p,[id])).ready,Math.sign(a-b)===i-1);
    const q=thousands('order1000',level,seed,lesson), {values,desc}=q.params;
    assert.ok(values.length<=4);
    const ordered=[...values].sort((x,y)=>desc?y-x:x-y);
    let accepted=0;
    for(const order of permutations(range(values.length))) {
      const scene=q.describe(play(q,order.map(i=>'car-'+i)));
      const correct=order.every((k,i)=>ordered[i]===values[k]);
      assert.equal(scene.ready,correct);
      if(scene.ready) accepted++;
    }
    assert.equal(accepted,new Set(values).size===values.length?1:2);
  }
});

test('B51–54: 305 ≠ 350, 408 with or without the zero label, and boundary numbers',()=>{
  const r=thousands('read1000',0,0,51);
  assert.match(r.prompt,/ba trăm lẻ năm/);
  const wrong=play(r,['digit-3','digit-5','digit-0']);
  assert.equal(r.describe(wrong).ready,false);
  const right=play(r,['clear','digit-3','digit-0','digit-5'],wrong);
  assert.ok(r.describe(right).ready);
  assert.ok(render(r.describe(right)).includes('Chục 0'));
  const p=thousands('place1000',1,0,52);
  assert.equal(p.params.n,408);
  for(const ids of [['tile-400','tile-8'],['tile-8','tile-0','tile-400']])
    assert.ok(p.describe(play(p,ids)).ready);
  assert.equal(p.describe(play(p,['tile-400','tile-10','tile-8'])).ready,false);
  const cases=new Map(range(12).map(s=>{
    const p=thousands('read1000',0,s,54);
    return [p.params.n,p];
  }));
  for(const n of [0,99,100,999,1000]) {
    const p=cases.get(n);
    assert.ok(p.describe(play(p,[...String(n)].map(v=>'digit-'+v))).ready);
  }
  assert.match(cases.get(1000).prompt,/một nghìn/);
  assert.match(thousands('read1000',0,0,68).prompt,/hai trăm lẻ bốn/);
});

// Count exchanges independently, propagating into the NEXT column. A digit-
// by-digit comparison without propagation would miss 398 + 15 and 400 − 12.
function exchanges(a,b,op) {
  let count=0;
  for(const w of [10,100,1000]) {
    const result=a%w+op*(b%w);
    count+=Number(result<0 || result>=w);
  }
  return count;
}

test('B59–63, 70, 75: only 0 or 1 exchange; maintain stock and direction even on off-path moves',()=>{
  assert.equal(exchanges(398,15,1),2);
  assert.equal(exchanges(400,12,-1),2);
  for(const [kind,lesson] of tasks.filter(([k])=>arithmetic.includes(k))) {
    const classes=new Set();
    for(const level of levels) for(const seed of range(52)) {
      const p=thousands(kind,level,seed,lesson), {a,b,op}=p.params;
      const changes=exchanges(a,b,op);
      classes.add(op+':'+changes);
      assert.ok(changes<=1 && a+op*b>=0 && a+op*b<=1000);
      if(kind!=='story1000') {
        assert.equal(changes,Number(kind==='addCarry'||kind==='subBorrow'));
        assert.equal(op,kind.startsWith('add')?1:-1);
      }
      const ids=solveThousands(p);
      assert.equal(ids.filter(id=>/^(open|bind)-/.test(id)).length,changes);
      let s=p.initial;
      for(const id of ids) {
        for(const {next} of p.describe(s).moves) if(next) {
          assert.ok(next.stock.every(x=>Number.isInteger(x) && x>=0 && x<20));
          assert.equal(sum(next.stock),a+next.sign*sum(next.moved));
          assert.ok(sum(next.stock)<=1000);
        }
        s=p.describe(s).moves.find(m=>m.id===id).next;
      }
      assert.equal(sum(s.moved),b);
      assert.equal(sum(s.stock),a+op*b);
      assert.equal(p.describe(s).ready,true);
    }
    if(kind==='story1000') assert.equal(classes.size,4);
  }
});

test('One exchange at each boundary, wrong direction, wrong quantity and pending 600 + 400',()=>{
  for(const [k,l,a,b,op,result] of [
    ['addPlain',59,246,132,1,378],['addCarry',60,246,138,1,384],
    ['subPlain',61,684,231,-1,453],['subBorrow',62,352,126,-1,226],
  ]) {
    const p=thousands(k,0,0,l);
    assert.deepEqual([p.params.a,p.params.b,p.params.op],[a,b,op]);
    assert.equal(sum(play(p,solveThousands(p)).stock),result);
    const short=p.describe(play(p,['shift-1']));
    assert.ok(short.attempted && !short.ready);
  }
  const tens=thousands('addCarry',1,0,60);
  assert.deepEqual([tens.params.a,tens.params.b],[260,170]);
  assert.ok(solveThousands(tens).includes('bind-10'));
  const p=thousands('addCarry',2,0,60);
  const wrong=p.describe(play(p,['out','shift-100']));
  assert.ok(wrong.attempted && !wrong.ready);
  const loose=play(p,['in',...Array(4).fill('shift-100')]);
  assert.deepEqual(loose.stock,[0,0,10,0]);
  assert.ok(!p.describe(loose).attempted && !p.describe(loose).ready);
  assert.equal(p.describe(loose).moves.find(m=>m.id==='shift-1').next,null);
  const packed=play(p,['bind-100'],loose);
  assert.deepEqual(packed.stock,[0,0,0,1]);
  assert.ok(p.describe(packed).ready);
  assert.ok(render(p.describe(packed)).includes('Nghìn 1'));
});
