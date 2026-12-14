import test from 'node:test';
import assert from 'node:assert/strict';
import {topicBySkill} from '../dist/curriculum.js';
import {fresh} from '../dist/state.js';
import {recordMission} from '../dist/island.js';
import {EXPLORATION_REGIONS,nextExplorationMission} from '../dist/island-exploration.js';
import {emptyWorld} from '../dist/creative.js';
import {home,landmarks,walkRoute,terrain,worldView} from '../dist/island-world.js';

test('each landmark is reachable from home in single block steps, without editing the save',()=>{
  const world=emptyWorld(), snapshot=structuredClone(world), heights=terrain(world);
  for(const site of landmarks) {
    const route=walkRoute(heights,home,site,true), end=route.at(-1);
    assert.equal(Math.abs(end.x-site.x)+Math.abs(end.y-site.y),1,site.id);
    for (let i=1;i<route.length;i++) {
      const a=route[i-1],b=route[i];
      assert.equal(Math.abs(b.x-a.x)+Math.abs(b.y-a.y),1);
      assert.ok(Math.abs(b.z-a.z)<=1);
    }
  }
  assert.deepEqual(world,snapshot);
});

test('a tall wall is not walkable; an alternative route is used when available',()=>{
  const world=emptyWorld();
  world.voxels['9,8,2']={color:0,material:'stone'};
  const heights=terrain(world);
  assert.equal(walkRoute(heights,home,{x:9,y:8}),null);
  assert.equal(walkRoute(heights,home,{x:-1,y:8}),null);
  assert.equal(walkRoute(heights,home,{x:10,y:8}).length,5);
});

test('the 3D viewport keeps the original editor targets reachable on portrait phones',()=>{
  for(const [w,h] of [[360,640],[390,844],[768,1024],[844,390]]){
    const view=worldView(w,h,false);
    assert.ok(view.width>=500);
    assert.ok(view.height>=480);
  }
});

test('each location has a lesson from the start and all six storylines unlock after m01',()=>{
  const {island}=fresh();
  const regions=landmarks.map(m=>m.region||m.id);
  assert.equal(new Set(landmarks.map(m=>m.id)).size,10);
  for(const point of landmarks){
    if(point.id!=='house')assert.ok(topicBySkill.has(point.skill),point.id);
    assert.equal(nextExplorationMission(island,point.region||point.id),null);
  }
  recordMission(island,'m01',3,island.rulesVersion);
  for(const area of EXPLORATION_REGIONS){
    assert.ok(regions.includes(area.id),area.id);
    assert.equal(nextExplorationMission(island,area.id)?.id,area.missions[0].id);
  }
});
