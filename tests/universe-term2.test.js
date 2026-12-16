import test from 'node:test';
import assert from 'node:assert/strict';
import { registry } from '../dist/universe/registry.js';
import { missions, specials, levels, boards, routeKey } from '../dist/universe/term2/catalog.js';
import { adapter } from '../dist/universe/term1/view.js';
import { createRun, describeRun, validRun, transition } from '../dist/universe/mission.js';
import { solution } from './term2-paths.mjs';

const make=(d,level,seed=0)=>createRun(d,{runId:'qa',variantId:levels[level].variantId,seed});
const event=(r,id)=>({runId:r.runId,expectedSeq:r.seq,
  ...(['hint','undo','check'].includes(id)?{type:id}:{type:'move',targetId:id})});
function advance(r,id) {
  const result=transition(r,event(r,id));
  assert.ok(result.ok,JSON.stringify([id,r.missionId,r.variantId,r.seed,describeRun(r).text]));
  return result.run;
}

test('HKII: seven boards, 39 quests and every declared objective has its own playable field task',()=>{
  assert.equal(boards.length,7);
  assert.equal(new Set(missions.map(d=>d.questId)).size,39);
  assert.equal(new Set(missions.map(d=>d.missionId)).size,109);
  for(const q of registry.lessons.slice(36)) {
    const parts=missions.filter(d=>d.questId===q.questId);
    assert.deepEqual(new Set(parts.map(d=>d.objectiveId)),new Set(q.objectiveIds));
    for(const d of parts) {
      assert.equal(d.boardId,q.boardId);
      assert.ok(boards.find(b=>b.boardId===q.boardId).places.includes(d.placeId));
      assert.equal(d.returnAnchor,registry.places.find(p=>p.placeId===d.placeId).anchorId);
    }
  }
});

test('All 327 objective-mode routes: physical solution, saved replay, finite geometry, touch and stale rejection',()=>{
  for(const d of [...missions,...specials]) for(const {level} of d.variants) for(const seed of [0,1,0xffffffff]) {
    const r=make(d,level,seed), view=describeRun(r);
    assert.ok(view.text && view.confirm && view.actions.length);
    assert.equal(view.check.ready,false);
    assert.equal(transition(r,event(r,'check')).ok,false);
    assert.equal(transition(r,event(r,'unknown-id')).ok,false);
    assert.equal(transition(r,event(r,'undo')).ok,false);
    const path=solution(d.kind,level,seed,d.lesson);
    assert.ok(path.length>0,d.missionId);
    const moved=path.reduce(advance,r);
    assert.equal(transition(moved,event(r,path[0])).reason,'stale');
    const done=advance(moved,'check');
    assert.equal(done.status,'complete',JSON.stringify([d.missionId,level,seed,path]));
    assert.ok(validRun(JSON.parse(JSON.stringify(done))));
    assert.equal(transition(done,event(done,'check')).ok,false);
    assert.equal(done.firstCheck,'correct');
    if(seed) continue;
    for(const [width,height,top,bottom] of [[320,568,180,76],[640,360,88,76],[568,320,78,76],[1280,800,170,72]]) {
      const {vertices,buttons}=adapter(view,false).draw({width,height,top,bottom});
      assert.ok(vertices.length>0 && vertices.every(Number.isFinite));
      assert.ok(buttons.length>0 && buttons.length<=6);
      for(const b of buttons) {
        assert.ok(b.w>=48 && b.h>=48 && b.x>=b.w/2 && b.x+b.w/2<=width && b.y>=top+b.h/2 &&
          b.y+b.h/2<=height-bottom);
        assert.ok(buttons.every(a=>a===b || Math.abs(a.x-b.x)>=(a.w+b.w)/2));
      }
    }
  }
});

test('C01 alternative constructions: equal chains matter, not just twenty lights',()=>{
  const lamp=make(specials.find(d=>d.kind==='lamps'),1);
  for(const k of [2,5]) assert.equal([...Array(20/k).fill('string-'+k),'check'].reduce(advance,lamp).status,'complete');
  const uneven=['string-5','string-5',...Array(5).fill('string-2'),'check'].reduce(advance,lamp);
  assert.equal(uneven.firstCheck,'incorrect');
  assert.equal(uneven.status,'active');
});
