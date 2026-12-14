/**
 * Differential checks for the refactor only (not an immutable product spec).
 * Compare independent historical trees. No DOM, network, live storage or fixtures
 * generated from child data. Run separately from tests/*.test.js.
 */
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {parseArgs} from 'node:util';

const {values} = parseArgs({options: {
  v15: {type:'string'},
  rollback: {type:'string'},
  candidate: {type:'string', default:fileURLToPath(new URL('../', import.meta.url))}
}});
if (!values.v15 || !values.rollback) {
  throw Error('Usage: node tests/release-equivalence.mjs --v15 PATH --rollback PATH [--candidate PATH]');
}

async function modules(root) {
  const read = name => import(pathToFileURL(resolve(root,'dist',name+'.js')));
  return {
    state:await read('state'),
    sessions:await read('session-validation'),
    upgrades:await read('learning-session'),
    island:await read('island'),
    catalog:await read('island-exploration'),
    quests:await read('quests'),
    activity:await read('activities'),
    help:await read('activity-help')
  };
}

const v15 = await modules(values.v15);
const baseline = await modules(values.rollback);
const candidate = await modules(values.candidate);
assert.equal(v15.state.CURRENT_VERSION,15);
assert.equal(baseline.state.CURRENT_VERSION,16);
assert.equal(candidate.state.CURRENT_VERSION,16);
assert.notEqual(candidate.state,baseline.state,'provide independent candidate and rollback trees');
assert.deepEqual(candidate.activity.ACTIVITY_FAMILIES,baseline.activity.ACTIVITY_FAMILIES);
for (const catalog of [o=>o.quests.worlds,o=>o.island.MISSIONS,o=>o.catalog.EXPLORATION_MISSIONS]) {
  assert.deepEqual(catalog(candidate).map(x=>x.id),catalog(baseline).map(x=>x.id));
}
const counters = new Map();
function count(category) {
  counters.set(category,(counters.get(category) || 0)+1);
}

// The app uses Math.random during generation. Give both builds the same stream
// for each call, restoring the original even when the generator throws.
function seeded(seed,fn) {
  const original = Math.random;
  let state = seed;
  Math.random = () => ((state = (Math.imul(state,1664525)+1013904223) >>> 0) / 4294967296);
  try { return fn(); } finally { Math.random = original; }
}

// Exploration now stores contentVersion separately and mirrors policyVersion
// for the old v16 reader. No other payload or display differences are ignored.
function compatible(q) {
  if (q.family !== 'exploration' || !('contentVersion' in q)) return q;
  const {contentVersion,...wire} = q;
  assert.equal(contentVersion,wire.policyVersion,'mismatched version mirror');
  return wire;
}

let seed = 0xcafe0123;
function compare(category,label,fn,normalize=x=>x) {
  seed++;
  const expected = seeded(seed,()=>fn(baseline));
  const actual = seeded(seed,()=>fn(candidate));
  assert.deepEqual(normalize(actual),expected,category+' changed: '+label);
  count(category);
  return expected;
}

function exercise(name,q) {
  // Feed the historical card directly into the new implementation: a new
  // generator and a new grader must not silently agree on a changed rule.
  compare('help',name,o=>o.help.activityHelp(q));
  compare('fingerprint',name,o=>o.activity.fingerprint(q));
  const initial = compare('initial',name,o=>o.activity.initialInteraction(q));
  for (let step=0;step<=3;step++) {
    const x = step===0 ? initial : compare('demo',name,o=>o.activity.demonstrate(q,step));
    compare('grade',name,o=>o.activity.isActivityCorrect(q,x));
    if (step===0 || step===3) {
      compare('render',name,o=>o.activity.renderActivity(q,x,step===3));
      if (q.family !== 'exploration') {
        compare('picnic',name,o=>o.activity.renderActivity(q,x,step===3,'picnic'));
      }
    }
  }
}

function resumeLegacy() {
  const state = v15.state.fresh();
  v15.island.recordMission(state.island,'m01',3,2);
  for (const {id} of v15.catalog.EXPLORATION_MISSIONS) {
    v15.island.recordMission(state.island,id,2,2);
    for (let variant=0;variant<48;variant++) {
      const label = id+':'+variant;
      const q = seeded(++seed,()=>v15.island.missionQuestion(id,variant));
      state.session = {
        engine:2, lesson:7, phase:'practice', matched:[], index:0, score:0,
        wrong:false, answered:false, attempts:0, context:'garden', game:'island',
        islandMission:id, islandRulesVersion:2, questions:[q],
        interaction:v15.activity.initialInteraction(q)
      };
      assert.ok(v15.sessions.validSession(state.session,state),'invalid source: '+label);
      const upgraded = candidate.state.migrate(structuredClone(state));
      assert.ok(candidate.sessions.validSession(upgraded.session,upgraded),'upgrade: '+label);
      candidate.upgrades.upgradeSession(upgraded.session);
      const reloaded = JSON.parse(JSON.stringify(upgraded));
      assert.ok(candidate.sessions.validSession(reloaded.session,reloaded),'reload: '+label);
      assert.deepEqual(reloaded.session,state.session,'legacy session drift: '+label);
      count('legacy');
    }
  }
}

function milestones(o) {
  const island = o.island.EMPTY_ISLAND();
  const history = [];
  for (const {id} of [...baseline.island.MISSIONS,...baseline.catalog.EXPLORATION_MISSIONS]) {
    assert.ok(o.island.islandUnlocked(island,id),'expected unlocked: '+id);
    for (const score of [1,3,2]) {
      const result = o.island.recordMission(island,id,score,2);
      const earned = o.catalog.recordShowcase(island,id,true,result.passed);
      assert.ok(o.island.validIsland(island),'invalid after '+id);
      history.push([id,score,result,earned,o.catalog.completedShowcases(island),o.catalog.explorationLights(island)]);
    }
  }
  return {island,history};
}

resumeLegacy();
for (const family of baseline.activity.ACTIVITY_FAMILIES) {
  for (let v=0;v<6;v++) for (let trial=0;trial<12;trial++) {
    const name = [family,v,trial].join(':');
    exercise(name,compare('activity',name,o=>o.activity.activityQuestion(family,v)));
  }
}

const featured = new Set(['cloud-bridge-3','cloud-bridge-4','floating-market-3','floating-market-4','wind-station-1']);
for (const {id} of baseline.catalog.EXPLORATION_MISSIONS) {
  for (let variant=0;variant<48;variant++) {
    for (const version of featured.has(id) ? [1,2] : [1]) {
      const name = [id,variant,version].join(':');
      exercise(name,compare('exploration',name,o=>o.island.missionQuestion(id,variant,version),compatible));
    }
  }
}
for (const {id} of baseline.quests.worlds) {
  for (let level=1;level<=3;level++) for (let stage=1;stage<=4;stage++) {
    const key = [id,level,stage].join(':');
    for (let trial=0;trial<8;trial++) compare('quest',key+':'+trial,o=>o.quests.stageQuestions(key,{}));
  }
}
for (const {id} of [...baseline.island.MISSIONS,...baseline.catalog.EXPLORATION_MISSIONS]) {
  for (let trial=0;trial<12;trial++) {
    compare('trip',id+':'+trial,o=>o.island.missionQuestions(id),qs=>qs.map(compatible));
  }
}
compare('milestones','failure, completion and replay across every mission',milestones);
console.log('PASS: seeded v15 migration and v16 equivalence',Object.fromEntries(counters));
