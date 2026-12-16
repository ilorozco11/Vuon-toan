import test from 'node:test';
import assert from 'node:assert/strict';
import { cargoDefinition as def } from '../dist/universe/registry.js';
import { cargoRules } from '../dist/universe/cargo.js';
import { createRun, validRun, transition, describeRun, maxRunEvents } from '../dist/universe/mission.js';
import { emptyUniverse, validUniverse, validObservation } from '../dist/universe/schema.js';

const start = (seed = 0) => createRun(def, { runId: 'r-1', variantId: 'cargo-47-8', seed });
const action = (run, type, targetId) => ({
  runId: run.runId, expectedSeq: run.seq, type, ...(targetId ? {targetId} : {}),
});
function advance(run, step) {
  const event = typeof step === 'number' ? action(run, 'move', 'crate-' + step) : action(run, step);
  const result = transition(run, event);
  assert.ok(result.ok, result.reason);
  assert.ok(validRun(result.run));
  return result.run;
}

test('P0 Q03: independent oracle checks every ordering and legal packing point for all B19 fixtures', () => {
  for (const [initial, incoming, expectedPaths] of [[47,8,241920],[36,7,20160],[28,4,72]]) {
    const id = 'cargo-' + initial + '-' + incoming;
    const problem = cargoRules.make(def, id, 0);
    assert.deepEqual(problem, cargoRules.make(def, id, 0));
    assert.equal(problem.fingerprint, cargoRules.make(def, id, 0xffffffff).fingerprint);
    let paths = 0;
    function walk(steps, remaining, packed) {
      const moved = incoming - remaining.length;
      const tens = Math.floor(initial / 10) + Number(packed);
      const loose = initial % 10 + moved - (packed ? 10 : 0);
      const position = cargoRules.replay(problem, steps);
      assert.equal(position.loose, loose);
      assert.equal(position.tens, tens);
      assert.equal(position.dock, incoming - moved);
      assert.equal(position.tens * 10 + position.loose + position.dock, initial + incoming);
      const ready = !remaining.length && packed;
      const check = cargoRules.check(problem, position);
      assert.equal(check.ready, ready);
      if (ready) { paths++; return; }
      if (loose >= 10) walk([...steps, 'bundle'], remaining, true);
      else assert.equal(cargoRules.replay(problem, [...steps, 'bundle']), null);
      for (const id of remaining) walk([...steps, id], remaining.filter(x => x !== id), packed);
    }
    walk([], Array.from({ length: incoming }, (_, i) => 'crate-' + i), false);
    assert.equal(paths, expectedPaths);
  }
});

test('P0: strict seeds, IDs, data, duplicate command, stale revision and reload integrity', () => {
  const run = start();
  assert.equal(describeRun(run).fingerprint, describeRun(start(1)).fingerprint);
  assert.ok(validRun(start(0xffffffff)));
  for (const seed of [NaN, Infinity, -1, 1.1, '0', 0x100000000]) assert.equal(start(seed), null);
  for (const change of [{seq:1},{ruleVersion:2},{contentVersion:2},{variantId:'unknown'},{maxHint:1},
    {returnAnchor:'home'},{firstCheck:'correct'},{status:'complete'},{correct:true},
    {steps:[{type:'move',targetId:'crate-9'}],seq:1}]) assert.equal(validRun({...run,...change}), false);
  for (const command of [action(run,'check'),action(run,'bundle'),action(run,'undo'),action(run,'move','bundle'),
    {...action(run,'hint'), correct:true}, {...action(run,'hint'), runId:'r-2'}]) {
    assert.equal(transition(run, command).ok, false);
    assert.equal(transition(run, command).run, run);
  }
  const next = advance(run, 0);
  assert.equal(transition(next, action(run,'move','crate-0')).reason, 'stale');
  assert.equal(transition(next, action(next,'move','crate-0')).ok, false);
  const p = cargoRules.make(def, 'cargo-47-8', 1);
  for (const bad of [{tens:6,loose:-5},{tens:5.5,loose:0},{tens:5,loose:5,remaining:p.crates}])
    assert.equal(cargoRules.check(p, { dock:0, remaining:[], ...bad }).ready, false);
});

test('P0: undo respects the real packing point; a correction does not erase a hint or failed check', () => {
  for (const [steps,tens,loose] of [
    [[0,1,2,'bundle',3,'undo'], 5, 0],
    [[0,1,2,3,'bundle','undo'], 4, 11],
  ]) {
    const view = describeRun(steps.reduce(advance, start()));
    assert.equal(view.position.tens, tens);
    assert.equal(view.position.loose, loose);
  }
  const wrong = [0,1,2,3,4,5,6,7,'check'].reduce(advance, start());
  assert.equal(describeRun(wrong).actions.some(a => a.type === 'check'), false);
  const run = ['hint','undo',7,'bundle','check'].reduce(advance, JSON.parse(JSON.stringify(wrong)));
  assert.equal(run.firstCheck, 'incorrect');
  assert.equal(run.maxHint, 1);
  assert.equal(run.status, 'complete');
  assert.equal(transition(run, action(run,'undo')).ok, false);
  assert.deepEqual(describeRun(run).actions, []);
  const o = { objectiveId:def.objectiveId, family:'cargo', fingerprint:describeRun(run).fingerprint,
    localDay:'2026-12-17', checkedAtMs: Date.UTC(2026,11,16,18), offsetMinutes:420,
    firstOutcome:'incorrect', maxHint:1, corrected:true, context:'practice' };
  assert.ok(validObservation(o, run));
  for (const changes of [{firstOutcome:'correct'},{maxHint:0},{corrected:false},{childName:'private'},
    {localDay:'2026-12-16'},{checkedAtMs:NaN},{independent:true},{fingerprint:'blue'}])
    assert.equal(validObservation({...o,...changes}, run), false);
  assert.equal(def.independent, false);
  assert.deepEqual(def.grants, []);
});

test('P0: reserve capacity to finish instead of silently truncating history or leaving a stuck run', () => {
  let run = start();
  for (let i = 0; i < 123; i++) run = advance(advance(run, 0), 'undo');
  assert.equal(describeRun(run).nearLimit, true);
  assert.equal(transition(run, action(run,'hint')).reason, 'event-limit');
  assert.equal(describeRun(run).actions.some(a => a.type === 'hint'), false);
  run = [0,1,2,3,4,5,6,7,'bundle','check'].reduce(advance, run);
  assert.equal(run.status, 'complete');
  assert.equal(run.seq, maxRunEvents);
});

test('P0: three suspended runs, one owner, exact world and anchor, no unbacked awards', () => {
  const state = emptyUniverse('world-2');
  const run = start();
  Object.assign(state.location, {placeId:def.placeId, anchorId:def.returnAnchor});
  state.runs = [run, {...run,runId:'r-2'}, {...run,runId:'r-3'}];
  state.activeRunId = 'r-2';
  assert.ok(validUniverse(state, 'world-2'));
  assert.equal(validUniverse(state, 'world-1'), false);
  for (const mutate of [
    s => s.runs.push({...run,runId:'r-4'}), s => s.runs[0].runId = 'r-2',
    s => s.activeRunId = 'r-4', s => s.runs[1].ruleVersion++,
    s => s.location = emptyUniverse('world-2').location,
    s => s.grants.flag = true, s => s.milestones[def.missionId] = true,
    s => s.evidence.objectiveAnchors.add1 = [{}], s => s.creations.house = {},
    s => s.format++, s => s.catalogVersion++, s => s.token = 'test',
  ]) {
    const changed = structuredClone(state);
    mutate(changed);
    assert.equal(validUniverse(changed, 'world-2'), false);
  }
});
