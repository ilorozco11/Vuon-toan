import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh, validState, migrate, normalizeImport} from '../dist/state.js';
import {islandUnlocked,recordMission} from '../dist/island.js';
import {MISSIONS, islandMission, missionForLesson, nextIslandMission, semesterMissionScore, SEMESTER_COUNT} from '../dist/island-catalog.js';
import {nextSemesterLesson} from '../dist/semester.js';
import {buildAccess, editWorld, missionPassed, rewardsForMission} from '../dist/creative.js';
import {EXPLORATION_MISSIONS, EXPLORATION_REGIONS, explorationMission, explorationRegion,
  nextExplorationMission, dailyExploration, explorationProgress, explorationLights} from '../dist/island-exploration.js';
import {explorationMarkup} from '../dist/exploration-ui.js';

const regions = ['turtle-bay','firefly-forest','floating-market','cloud-bridge','wind-station','star-observatory'];
const base = Array.from({length:12},(_,i) => 'm'+String(i+1).padStart(2,'0'));
const copy = x => JSON.parse(JSON.stringify(x));

test('the 36 semester lessons and 24 exploration gates are unique, acyclic and match v16 save keys', () => {
  assert.equal(MISSIONS.length,12);
  assert.equal(SEMESTER_COUNT,36);
  assert.equal(MISSIONS.flatMap(m => m.lessons).length,36);
  for (const [i,id] of base.entries()) {
    const m = islandMission(id);
    assert.equal(m.requires,base[i-1]??null);
    assert.equal(nextIslandMission(id)?.id,base[i+1]);
    assert.deepEqual(m.lessons,[i*3+1,i*3+2,i*3+3]);
    const semester = {best:{}};
    for (const n of m.lessons) {
      assert.equal(missionForLesson(n),m);
      assert.equal(nextSemesterLesson({semester},id),n);
      assert.equal(semesterMissionScore(semester,n),null);
      semester.best[n] = n%3 ? 3 : 2;
    }
    assert.equal(nextSemesterLesson({semester},id),m.lessons[0]);
    assert.equal(semesterMissionScore(semester,m.lessons[0]),2);
  }
  assert.equal(EXPLORATION_MISSIONS.length,24);
  assert.equal(EXPLORATION_REGIONS.length,6);
  assert.deepEqual(EXPLORATION_MISSIONS.map(m => m.dailySlot),Array.from({length:24},(_,i) => i));
  for (const region of regions) {
    assert.equal(explorationRegion(region).missions.length,4);
    for (let n=1; n<=4; n++) {
      const m = explorationMission(region+'-'+n);
      assert.equal(m.region,region);
      assert.equal(m.requires,n===1?null:region+'-'+(n-1));
      assert.ok(m.landmark);
    }
  }
  assert.equal(dailyExploration('1969-12-31').id,'star-observatory-4');
  assert.equal(dailyExploration('1970-01-25').id,'turtle-bay-1');
});

function runCampaign() {
  const s = fresh(), island = s.island;
  const awards = [];
  assert.ok(!islandUnlocked(island,'turtle-bay-1'));
  for (const [i,id] of base.entries()) {
    assert.ok(islandUnlocked(island,id));
    assert.equal(nextIslandMission(id)?.id,base[i+1]);
    assert.ok(!missionPassed(island,id));
    assert.ok(!islandUnlocked(island,base[i+1]));
    const result = recordMission(island,id,2,2);
    assert.deepEqual(result.newRewards,rewardsForMission(id));
    assert.deepEqual(recordMission(island,id,3,2).newRewards,[]);
    awards.push(...result.newRewards);
  }
  for (const [i,region] of regions.entries()) {
    for (let n=1; n<=4; n++) {
      const id = region+'-'+n;
      assert.equal(nextExplorationMission(island,region).id,id);
      assert.deepEqual(recordMission(island,id,1,2).newRewards,[]);
      assert.equal(nextExplorationMission(island,region).id,id);
      const result = recordMission(island,id,2,2);
      assert.deepEqual(result.newRewards,n===4?['gift-'+region]:[]);
      assert.deepEqual(recordMission(island,id,3,2).newRewards,[]);
      awards.push(...result.newRewards);
      const {lit,done,total} = explorationProgress(island);
      assert.equal(done,i*4+n);
      assert.equal(total,24);
      assert.equal(lit,i+Number(n===4));
    }
    assert.equal(nextExplorationMission(island,region),null);
    editWorld(island.worlds[0],{type:'object',kind:'gift-'+region,position:{x:i,y:0,z:0},color:2},buildAccess(island));
  }
  island.beacon = true;
  assert.ok(validState(s));
  assert.deepEqual(s.learningHistory,fresh().learningHistory);
  assert.deepEqual(s.learning,fresh().learning);
  const data = copy(s);
  assert.match(explorationMarkup(island,{day:'2026-10-01'}),/24\/24 nhiệm vụ khám phá · 6\/6 màu đèn/);
  const lights = explorationLights(island).filter(l => l.lit).map(l => l.region).sort();
  assert.deepEqual(lights,[...regions].sort());
  assert.deepEqual(s,data,'viewing progress does not grant a reward or write learning evidence');
  const access = buildAccess(island);
  return {island,awards,lights,access:{...access,decor:[...access.decor].sort()}};
}

test('reversing display order cannot move gates, rewards, milestones, six lights or saved builds', () => {
  const normal = runCampaign();
  // Simulate designers reordering both the map and its cards, then restore the shared exports.
  const lists = [MISSIONS,EXPLORATION_REGIONS,...EXPLORATION_REGIONS.map(region=>region.missions)];
  try {
    for (const list of lists) list.reverse();
    assert.deepEqual(runCampaign(),normal);
    for (const version of [15,16]) {
      const snapshot = {...fresh(),version,island:copy(normal.island)};
      assert.deepEqual(migrate(snapshot).island,normal.island);
      assert.deepEqual(normalizeImport(copy(snapshot)).island,normal.island);
      const broken = copy(snapshot);
      delete broken.island.exploration['cloud-bridge-1'];
      assert.equal(validState(broken),false);
      delete snapshot.island.missions.m03;
      assert.equal(missionPassed(snapshot.island,'m12'),false);
      assert.equal(validState(snapshot),false);
    }
  } finally {
    for (const list of lists) list.reverse();
  }
});

test('progress denominator comes from the selected catalog, not the number of saved records', () => {
  const island = fresh().island;
  recordMission(island,'m01',2,2);
  recordMission(island,'turtle-bay-1',2,2);
  const place = explorationRegion('turtle-bay');
  const report = explorationProgress(island,[{...place,missions:place.missions.slice(0,2)}]);
  assert.equal(report.done,1);
  assert.equal(report.total,2);
  assert.equal(report.lit,0);
});
