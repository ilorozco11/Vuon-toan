import test from 'node:test';
import assert from 'node:assert/strict';
import {EXPLORATION_REGIONS, EXPLORATION_MISSIONS, explorationUnlocked, recordExploration, validExploration} from '../dist/island-exploration.js';

test('exploration regions unlock independently and preserve the best score', () => {
  assert.equal(EXPLORATION_MISSIONS.length, 24);
  assert.equal(new Set(EXPLORATION_MISSIONS.map(m => m.id)).size, 24);
  const island = {rulesVersion:2, missions:{}, exploration:{}};
  const [first, second] = EXPLORATION_REGIONS[0].missions;
  assert.equal(explorationUnlocked(island, first.id), false);
  island.missions.m01 = {completed:true, best:2, attempts:1};
  assert.equal(explorationUnlocked(island, first.id), true);
  assert.throws(() => recordExploration(island, second.id, 3));
  assert.equal(recordExploration(island, first.id, 1).passed, false);
  assert.equal(explorationUnlocked(island, second.id), false);
  assert.equal(recordExploration(island, first.id, 2).newlyCompleted, true);
  assert.equal(recordExploration(island, first.id, 0).newlyCompleted, false);
  assert.equal(island.exploration[first.id].best, 2);
  assert.equal(explorationUnlocked(island, second.id), true);
  assert.equal(explorationUnlocked(island, EXPLORATION_REGIONS[1].missions[0].id), true);
  assert.equal(validExploration(island), true);
  island.exploration[second.id] = {best:1, completed:true, attempts:1};
  assert.equal(validExploration(island), false);
});

test('exploration records survive migration and backup and reject invalid chains', async () => {
  const {fresh, migrate, normalizeImport, validState} = await import('../dist/state.js');
  const {recordMission} = await import('../dist/island.js');
  const state = fresh();
  recordMission(state.island, 'm01', 2, 2);
  const [first, second] = EXPLORATION_REGIONS[0].missions;
  recordExploration(state.island, first.id, 3);
  recordExploration(state.island, second.id, 2);
  assert.equal(validState(state), true);
  assert.deepEqual(migrate(state).island.exploration, state.island.exploration);
  assert.deepEqual(normalizeImport(state).island.exploration, state.island.exploration);
  delete state.island.exploration[first.id];
  assert.equal(validState(state), false);
});

test('a light turns on only after all four regional missions pass', async () => {
  const {nextExplorationMission, explorationLights} = await import('../dist/island-exploration.js');
  const island = {rulesVersion:2, missions:{m01:{completed:true,best:2,attempts:1}}};
  const region = EXPLORATION_REGIONS[0];
  assert.equal(explorationLights(island)[0].lit, false);
  for (const mission of region.missions) {
    assert.equal(nextExplorationMission(island, region.id).id, mission.id);
    recordExploration(island, mission.id, 2);
  }
  assert.equal(nextExplorationMission(island, region.id), null);
  assert.equal(explorationLights(island)[0].lit, true);
  assert.equal(explorationLights(island).filter(light => light.lit).length, 1);
});

test('v12 migration retains island scenes, cameras and workshop state', async () => {
  const {fresh, migrate, validState} = await import('../dist/state.js');
  const old = fresh();
  old.version = 12;
  old.island.worlds[1].camera = {zoom:1.5, rotation:2, panX:12, panY:-10};
  old.island.activeWorldId = 'world-2';
  const snapshot = structuredClone(old);
  const next = migrate(old);
  assert.equal(next.version, 13);
  assert.deepEqual(next.island, old.island);
  assert.deepEqual(next.workshop, old.workshop);
  assert.deepEqual(old, snapshot);
  assert.equal(validState(next), true);
});


test('every generated activity matches an independent answer and begins unsolved', async () => {
  const {missionQuestion, missionQuestions} = await import('../dist/island.js');
  const {initialInteraction, isActivityCorrect, demonstrate, fingerprint} = await import('../dist/activities.js');
  for (const [index, mission] of EXPLORATION_MISSIONS.entries()) {
    for (let variant = 0; variant < 48; variant++) {
      const q = missionQuestion(mission.id, variant), d = q.data;
      const a = variant % 8 + 2, b = Math.floor(variant / 8) + 1;
      const monthLengths = [31, (2026 + b) % 4 === 0 ? 29 : 28, 31,30,31,30,31,31,30,31,30,31];
      const expected = [
        a, 10-a, a+2*b, a, a+a, 5, b,
        ['Lối Sồi','Lối Tre','Lối Thông'][variant%3],
        a+b, a+b, (a+1)*1000, (b%2?10000:20000)-a*1000,
        ['hình vuông','hình chữ nhật','hình tam giác'][variant%3],
        a, a+b+3, 2*(a+b)+1,
        [10*a+b,100*a+b,100*a+10*b].join(' → '), (a-1)*100+10*b+1,
        `${a+1}:${b%4*15}`, monthLengths[variant%12]-a%4,
        ['khối lập phương','khối trụ','khối cầu'][variant%3], a+b, b, b+3
      ][index];
      assert.equal(q.answer, String(expected), mission.id);
      assert.equal(isActivityCorrect(q,initialInteraction(q)), false);
      assert.equal(isActivityCorrect(q,demonstrate(q,3)), true);
      if(d.mode==='calendar') assert.equal(d.labels.length,monthLengths[d.month-1]);
    }
    assert.equal(new Set(missionQuestions(mission.id).map(fingerprint)).size,3);
  }
});

test('different pairs of planks and different banknotes can solve the same challenge', async () => {
  const {missionQuestion} = await import('../dist/island.js');
  const {isActivityCorrect, initialInteraction, updateInteraction} = await import('../dist/activities.js');
  for (const [id, variant, solutions] of [
    ['cloud-bridge-3',0,[[0,1],[2,3]]],
    ['floating-market-3',2,[[0],[1,2,3],[6]]]
  ]) {
    const q = missionQuestion(id,variant);
    for (const indexes of solutions) {
      const x = initialInteraction(q);
      for (const i of indexes) updateInteraction(q,x,'choose',i);
      assert.equal(isActivityCorrect(q,x),true);
    }
  }
});

test('a regional gift becomes buildable once, survives undo and backup, and gates the beacon', async () => {
  const {fresh, normalizeImport, validState} = await import('../dist/state.js');
  const {recordMission} = await import('../dist/island.js');
  const {buildAccess, editWorld, history, rememberEdit, undoEdit, redoEdit} = await import('../dist/creative.js');
  const state = fresh(), island = state.island;
  recordMission(island,'m01',2,2);
  const region = EXPLORATION_REGIONS[0], gift = 'gift-' + region.id;
  const world = island.worlds[0], position = {x:7,y:7,z:0};
  assert.throws(()=>editWorld(world,{type:'object',kind:gift,position},buildAccess(island)));
  for (const mission of region.missions.slice(0,3)) assert.deepEqual(recordExploration(island,mission.id,2).newRewards,[]);
  assert.deepEqual(recordExploration(island,region.missions[3].id,2).newRewards,[gift]);
  assert.deepEqual(recordExploration(island,region.missions[3].id,3).newRewards,[]);
  const access = buildAccess(island), undo = history();
  rememberEdit(undo,editWorld(world,{type:'object',kind:gift,position,color:0},access));
  assert.equal(undoEdit(world,undo,access),true);
  assert.equal(redoEdit(world,undo,access),true);
  assert.deepEqual(normalizeImport(state).island,island);
  island.beacon = true;
  assert.equal(validState(state),false);
  for (const place of EXPLORATION_REGIONS.slice(1)) for (const mission of place.missions) recordExploration(island,mission.id,2);
  assert.equal(validState(state),true);
});
