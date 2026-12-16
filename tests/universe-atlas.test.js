import {test} from 'node:test';
import assert from 'node:assert/strict';
import {atlasView,destinations} from '../dist/universe/atlas.js';
import {adapter} from '../dist/universe/term1/view.js';
import {routeInfo} from '../dist/universe/fields.js';

test('Every free landing has a trial, return path and a guided task in that place',()=>{
  const state=Object.freeze({runs:Object.freeze([])});
  const visited=new Set(['atlas:home']);
  for (const key of visited) {
    const site=destinations.get(key);
    const first=atlasView(key,state);
    assert.equal(first.prompt,site.name);
    assert.equal(routeInfo(first.launch).d.placeId,site.placeId);
    assert.equal(routeInfo(first.launch).v.variantId,'guide');
    for(const move of first.scene.moves) {
      visited.add(move.id);
      assert.ok(atlasView(move.id,state).scene.moves.some(m=>m.id===key));
    }
    let count=0;
    for (let n=0;n<=3;n++) {
      const view=atlasView(key,state,n);
      const frame=adapter(view,false);
      assert.ok(frame.note.includes(n+'/3'));
      const shot=frame.draw({width:320,height:568,top:148,bottom:72});
      assert.ok(shot.vertices.length>count && shot.vertices.every(Number.isFinite));
      count=shot.vertices.length;
      assert.deepEqual(new Set(shot.buttons.map(b=>b.id)),new Set(view.actions.map(a=>a.targetId)));
      for(const b of shot.buttons) {
        assert.ok(b.title && b.x>=b.w/2 && b.x+b.w/2<=320 && b.w>=48 && b.h>=48);
      }
    }
  }
  assert.equal(visited.size,11);
  assert.equal(visited.size,destinations.size);
});
