import test from 'node:test';
import assert from 'node:assert/strict';
import { survey } from '../dist/universe/term2/survey.js';
import { diorama } from '../dist/universe/diorama.js';
import { solveSurvey } from './helpers/solve-survey.js';

const tasks={tally:[64,67,74,75],pictograph:[65,67,74,75],chance:[66,74,75]};
const range=n=>Array.from({length:n},(_,i)=>i);
function advance(p,s,id) {
  const scene=p.describe(s);
  const next=scene.moves.find(m=>m.id===id)?.next;
  assert.ok(next,p.prompt+' '+id+' at '+JSON.stringify(s));
  assert.ok(scene.moves.length<=6);
  assert.ok(scene.moves.every(m=>m.title&&m.label));
  assert.equal(new Set(scene.moves.map(m=>m.id)).size,scene.moves.length);
  return next;
}
const play=(p,ids,s=p.initial)=>ids.reduce((pos,id)=>advance(p,pos,id),s);
function render(scene) {
  const d=diorama({width:320,height:568,top:175,bottom:76},12,7.6);
  scene.draw(d);
  const {vertices,labels}=d.finish();
  assert.ok(vertices.length&&vertices.every(Number.isFinite));
  assert.ok(labels.every(v=>v.x>0&&v.x<320&&v.y>175&&v.y<492));
}

test('Survey: 11 tasks × 3 modes, deterministic routes, six+ distinct examples, bounded geometry',()=>{
  for(const [kind,lessons] of Object.entries(tasks)) for(const lesson of lessons) for(const level of [0,1,2]) {
    const seen=new Set();
    for(const seed of [...range(42),0xffffffff]) {
      const p=survey(kind,level,seed,lesson);
      seen.add(p.fingerprint);
      assert.equal(p.hints.length,3);
      const start=p.describe(p.initial);
      assert.ok(!start.attempted&&!start.ready);
      for(const site of lesson===67?[0,1]:[0]) {
        const path=solveSurvey(p,site), state=play(p,path);
        assert.ok(path.length>=2&&path.length<=14);
        const v=p.describe(state);
        assert.ok(v.ready&&v.attempted&&v.text&&v.success);
        const replay=survey(kind,level,seed,lesson);
        assert.deepEqual(play(replay,JSON.parse(JSON.stringify(path))),state);
        if(seed===0) {
          render(start);
          render(p.describe(advance(p,p.initial,path[0])));
          render(v);
        }
      }
    }
    assert.ok(seen.size>=6);
  }
});

test('B64, B67: one tag per ID, not just correct totals. Both trails and editable repairs.',()=>{
  for(const level of [0,1,2]) for(const seed of range(14)) for(const site of [0,1]) {
    const p=survey('tally',level,seed,67);
    const initial=play(p,['visit-'+site]);
    const source=site?[...p.params.tokens].reverse():p.params.tokens;
    assert.equal(initial.marks.filter(v=>v!==null).length,Number(level===2));
    const correct=play(p,solveSurvey(p,site));
    assert.deepEqual(correct.marks,source);
    const n=source.length;
    for(let mask=0;mask<2**n;mask++) {
      const marks=range(n).map(i=>(mask>>i)&1);
      assert.equal(p.describe({...correct,marks}).ready,marks.every((v,i)=>v===source[i]));
    }
    const t=source[correct.at];
    const wrong=play(p,['tag-'+(1-t)],correct);
    assert.equal(wrong.marks.length,n);
    assert.equal(p.describe(wrong).ready,false);
    assert.equal(p.describe(play(p,['tag-'+t],wrong)).ready,true);
  }
});

test('B65, B67, B74–75: both row orders, ties, zero rows and a wrong total can be repaired',()=>{
  let zero=false,equal=false;
  for(const lesson of tasks.pictograph) for(const level of [0,1,2]) for(const seed of range(14)) {
    const p=survey('pictograph',level,seed,lesson);
    const {tokens,less}=p.params;
    const a=tokens.filter(i=>!i).length,b=tokens.length-a;
    const wanted=a===b?2:less===Boolean(a<b)?0:1;
    zero||=!a||!b;
    equal||=a===b;
    const assembled=play(p,solveSurvey(p));
    assert.deepEqual(assembled.bars,[a,b]);
    assert.equal(assembled.pick,wanted);
    const flipped=play(p,['swap'],assembled);
    assert.equal(p.describe(flipped).ready,true);
    const bad=play(p,['edit',a>0?'cut-0':'add-0','compare','pick-'+wanted],flipped);
    assert.ok(p.describe(bad).attempted&&!p.describe(bad).ready);
    const fixed=play(p,['edit',a>0?'add-0':'cut-0','compare','pick-'+wanted],bad);
    assert.ok(p.describe(fixed).ready);
    assert.equal(p.describe(play(p,['pick-'+((wanted+1)%3)],fixed)).ready,false);
    if(lesson===74) assert.match(p.describe(fixed).success,/Đồi/);
  }
  assert.ok(zero&&equal);
});

test('B66: forecast before drawing, with replacement, never score by luck',()=>{
  const seen=new Set();
  let unfavourable=false;
  for(const seed of range(84)) for(const level of [0,1,2]) {
    const p=survey('chance',level,seed,66);
    const {box,target}=p.params;
    assert.ok(box.length>0);
    const count=box.filter(t=>t===target).length;
    const answer=count===0?2:count===box.length?0:1;
    seen.add(answer);
    assert.equal(p.describe(p.initial).moves.find(m=>m.id==='draw').next,null);
    for(const pick of [0,1,2]) {
      let s=play(p,['say-'+pick]);
      assert.equal(p.describe(s).attempted,false);
      for(let i=0;i<3;i++) {
        s=play(p,['draw'],s);
        assert.deepEqual(s.list,box);
        assert.ok(s.draws.every(t=>box.includes(t)));
        assert.equal(p.describe(s).ready,pick===answer);
        unfavourable||=answer===1&&pick===1&&!s.draws.includes(target);
      }
      assert.equal(p.describe(s).moves.find(m=>m.id==='draw').next,null);
    }
  }
  assert.ok(unfavourable);
  assert.deepEqual([...seen].sort(),[0,1,2]);
});

test('B74–75: create boxes of many shapes; no empty draw or fixed arrangement',()=>{
  for(const lesson of [74,75]) for(const seed of range(18)) {
    const p=survey('chance',2,seed,lesson);
    const {target,goal,count}=p.params;
    let valid=0;
    for(let mask=0;mask<2**count;mask++) {
      const list=range(count).map(i=>(mask>>i)&1);
      const result=play(p,list.map(t=>'put-'+t));
      const n=list.filter(t=>t===target).length;
      const pass=goal===1?n>0&&n<count:goal===0?n===count:n===0;
      assert.equal(p.describe(result).ready,pass);
      assert.deepEqual(play(p,['empty'],result),p.initial);
      if(pass) valid++;
    }
    assert.equal(valid,goal===1?2**count-2:1);
  }
});
