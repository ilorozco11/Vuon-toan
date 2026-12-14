import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyWorld, TOYS } from '../dist/creative.js';
import { defaults, selectTarget, planPlacement, targetAt } from '../dist/island-editor.js';
import { createGestures } from '../dist/island-input.js';

test('only taps commit edits; drag starts beyond 8 CSS px and uses stage scale', () => {
  const input = createGestures();
  input.down(3, 10, 20, 2, 1);
  assert.equal(input.move(3, 18, 20), null);
  assert.equal(input.up(3), 'tap');
  input.down(3, 10, 20, 2, 1);
  assert.deepEqual(input.move(3, 19, 20), { type: 'pan', start: true, dx: 4.5, dy: 0 });
  assert.deepEqual(input.move(3, 13, 22), { type: 'pan', start: false, dx: -3, dy: 1 });
  assert.equal(input.up(3), 'pan');
  input.down(3, 10, 20, 2, 1);
  input.cancel();
  assert.equal(input.up(3), null);
});

test('pinch clamps, survives either release order and cannot leave a tap behind', () => {
  for (const [a, b] of [
    [1, 2],
    [2, 1],
  ]) {
    const input = createGestures();
    assert.equal(input.down(1, 0, 5, 1, 1), 'start');
    assert.equal(input.down(2, 10, 5, 1, 1), 'pinch');
    for (const [x, zoom] of [
      [13, 1.3],
      [0, 0.65],
      [80, 2.5],
    ])
      assert.deepEqual(input.move(2, x, 5), { type: 'zoom', zoom });
    assert.equal(input.up(a), null);
    assert.equal(input.move(b, 200, 10), null);
    assert.equal(input.up(b), 'zoom');
    assert.equal(input.up(b), null);
  }
});

test('picking follows camera rotation and tool; manual layers ignore terrain', () => {
  const face = (side) => ({ closest: () => ({ dataset: { block: '5,5,3', face: side } }) });
  const ui = defaults();
  for (const [rotation, [x, y]] of [
    [5, 6],
    [4, 5],
    [5, 4],
    [6, 5],
  ].entries()) {
    assert.deepEqual(targetAt(face('left'), ui, rotation), { x, y, z: 3 });
    assert.deepEqual(targetAt(face('top'), ui, rotation), { x: 5, y: 5, z: 4 });
    assert.deepEqual(targetAt(face('left'), { ...ui, mode: 'erase' }, rotation), { x: 5, y: 5, z: 3 });
  }
  const cell = { closest: (sel) => (sel === '[data-cell]' ? { dataset: { cell: '5,6' } } : null) };
  assert.deepEqual(targetAt(cell, { ...ui, manualLayer: true, layer: 7 }, 0), { x: 5, y: 6, z: 7 });
});

test('locked preview and two-step portals return plans without editing the world or selection', () => {
  const world = emptyWorld(),
    before = structuredClone(world);
  const start = Object.freeze({ ...defaults(), kind: 'portal', point: { x: 1, y: 2, z: 0 } });
  assert.deepEqual(
    planPlacement(world, start, () => false),
    { preview: 'portal' }
  );
  const { patch } = planPlacement(world, start, () => true);
  assert.deepEqual(patch, { portalFirst: start.point, point: null });
  const second = { x: 5, y: 5, z: 0 };
  const selection = selectTarget(world, { ...start, ...patch }, second);
  const { action } = planPlacement(world, selection.ui, () => true);
  assert.equal(action.kind, 'portal');
  assert.deepEqual(action.position, start.point);
  assert.deepEqual(action.partner, second);
  assert.deepEqual(world, before);
});

test('link and copy resolve the selected object without mutating either the toys or their links', () => {
  const world = emptyWorld();
  world.objects = TOYS.slice(0, 2).map(({ id }, x) => ({
    id: 'item' + x,
    kind: id,
    x,
    y: 1,
    z: 2,
    color: 4,
  }));
  const [a, b] = world.objects;
  const before = structuredClone(world);
  const first = selectTarget(world, { ...defaults(), mode: 'link' }, a, a.id);
  assert.equal(first.ui.linkFrom, a.id);
  const next = selectTarget(world, Object.freeze(first.ui), b, b.id);
  assert.deepEqual(next.action, { type: 'link', from: a.id, to: b.id });
  const copy = selectTarget(world, { ...defaults(), mode: 'copy' }, a, a.id);
  assert.equal(copy.ui.kind, a.kind);
  assert.equal(copy.ui.color, 4);
  assert.equal(copy.ui.mode, 'place');
  assert.deepEqual(world, before);
});
