import test from 'node:test';
import assert from 'node:assert/strict';
import { cargo, validCargo, nextCargo, openCargo } from '../dist/wind-cargo.js';

const start = { version: 1, steps: [], assisted: false, complete: false };
const items = [6, 1, 5, 3, 2, 0, 7, 4];
for (let after = 3; after <= 8; after++) {
  test('47 + 8: regroup after moving ' + after, () => {
    const steps = items.slice();
    steps.splice(after, 0, 'bundle');
    let state = start;
    for (const step of steps) {
      const prior = cargo(state);
      const next = nextCargo(state, step);
      const c = cargo(next);
      assert.notEqual(next, state);
      if (step === 'bundle') {
        assert.equal(c.loose, after - 3);
        assert.equal(c.dock, prior.dock);
        assert.equal(c.tens, 5);
      } else {
        assert.equal(c.dock, prior.dock - 1);
        assert.equal(c.loose, prior.loose + 1);
      }
      assert.equal(c.tens * 10 + c.loose + c.dock, 55);
      assert.deepEqual(nextCargo(next, 'undo'), state);
      assert.equal(nextCargo(next, step), next);
      state = next;
    }
    assert.deepEqual(cargo(state), { moved: 8, bundled: true, tens: 5, loose: 5, dock: 0, phase: 'ready' });
    const complete = nextCargo(state, 'depart');
    assert.equal(cargo(complete).phase, 'complete');
    assert.equal(complete.assisted, false);
    for (const action of ['undo', 'hint', 'depart', 3, 'bundle']) assert.equal(nextCargo(complete, action), complete);
  });
}

test('no fake boxes, early packing, forged completion or duplicate rewards', () => {
  for (const step of [null, true, '3', 2.5, -1, 8, 'bundle', 'undo', 'depart', {}, NaN])
    assert.equal(nextCargo(start, step), start);
  for (const steps of [[1,1], [1,2,'bundle'], [1,2,3,'bundle','bundle'], [...items,8]])
    assert.equal(validCargo({ ...start, steps }), false);
  for (const value of [null, {version:2}, {assisted:1}, {steps:'abc'}, {complete:true}, {reward:1}])
    assert.equal(validCargo(value ? {...start,...value} : null), false);
});

test('save first, preserve assistance across reload/undo, reject stale tabs and malformed data', () => {
  const db = new Map([['vuontoan-v1', 'unchanged']]);
  let quota = false, owns = true;
  const open = () => openCargo('world-1', () => owns, () => ({
    getItem: key => db.get(key) ?? null,
    setItem(key, value) { if (quota) throw Error(); db.set(key, value); },
  }));
  const stale = open(), journal = open();
  owns = false;
  assert.ok(journal.commit(4));
  owns = true;
  for (const step of [0,1,2,'bundle','hint',3]) assert.equal(journal.commit(step), '');
  const resumed = open();
  resumed.commit('undo');
  assert.deepEqual(resumed.state.steps, [0,1,2,'bundle']);
  resumed.commit('undo');
  assert.deepEqual(resumed.state.steps, [0,1,2]);
  assert.equal(open().state.assisted, true);
  for (const step of [3,4,5,6,7,'bundle']) resumed.commit(step);
  quota = true;
  assert.ok(resumed.commit('depart'));
  assert.equal(cargo(resumed.state).phase, 'ready');
  quota = false;
  assert.equal(resumed.commit('depart'), '');
  assert.ok(stale.commit(4));
  assert.equal(open().state.complete, true);
  assert.equal(db.get('vuontoan-v1'), 'unchanged');
  for (const raw of ['{', 'null', JSON.stringify({...start, complete:true})]) {
    db.set('vuontoan-pilot:ga-gio:world-1', raw);
    const invalid = open();
    assert.ok(invalid.error);
    assert.ok(invalid.commit(2));
    assert.equal(invalid.state.complete, false);
    assert.equal(db.get('vuontoan-pilot:ga-gio:world-1'), raw);
  }
});
