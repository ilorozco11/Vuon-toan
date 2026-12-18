import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyWorld } from '../dist/creative.js';
import { createSceneCache, geometry } from '../dist/island-geometry.js';
import { CART_EFFECT, CART_MS, inkPort, inkStation, paperColor, stationCartOffset } from '../dist/island-inkline.js';
import { landmarks } from '../dist/island-terrain.js';

test('paper ink preserves contrast and finite RGB', () => {
  const light = paperColor('#6fbd5c', .84);
  const ink = paperColor('#273554', .84);
  const linear = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
  const luminance = ([r,g,b]) => .2126 * linear(r) + .7152 * linear(g) + .0722 * linear(b);
  assert.ok((luminance(light) + .05) / (luminance(ink) + .05) >= 4.5);
  for (const color of ['#000000','#ffffff','#556568','#f4c253'])
    assert.ok(paperColor(color, 1.06).every(v => v >= 0 && v <= 1));
});

test('pilot art changes only 3D roam scenery, with bounded overhead and no save edits', () => {
  const world = emptyWorld();
  const stored = JSON.stringify(world);
  const base = createSceneCache([]);
  const ink = createSceneCache([], { inkline: true });
  const ordinary = base(world, true, 0, 0);
  const ready = ink(world, true, 0, 0);
  assert.deepEqual(ready.heights, ordinary.heights);
  assert.equal(JSON.stringify(world), stored);
  assert.ok(ready.vertices.length > ordinary.vertices.length);
  assert.ok(ready.vertices.length < ordinary.vertices.length * 1.08,
    'Scenery additions must not blow up the shared vertex buffer');
  assert.equal(ink(world, true, 0, 0), ready);
  assert.deepEqual(ink(world, false, 0, 0), base(world, false, 0, 0));
  const town = { 'wind-station': { phase: 'lit' }};
  const lit = ink(world, true, 0, 0, town);
  assert.notEqual(lit, ready);
  assert.notDeepEqual(lit.vertices, ready.vertices);
  assert.deepEqual(lit.heights, ready.heights);
  assert.equal(ink(world, true, 0, 0, town), lit);
  assert.equal(JSON.stringify(world), stored);
});

test('port art never occupies child-built or uneven adjacent cells', () => {
  const point = landmarks.find(m => m.id === 'clock');
  const blocked = geometry();
  inkPort(blocked, point, 0, () => false, () => 0, {});
  assert.equal(blocked.array().length, 0);
  const clear = (x,y) => x === point.x && y === point.y;
  const landed = geometry(), raised = geometry();
  inkPort(landed, point, 0, clear, () => 0, {});
  inkPort(raised, point, 0, () => true, () => 1, {});
  assert.ok(landed.array().length > 0);
  assert.deepEqual(landed.array(), raised.array(), 'none of the adjacent cells received decoration');
});

test('station cart only occupies a level clear siding and stops in identical reduced pose', () => {
  const point = landmarks.find(m => m.id === 'clock');
  const mesh = geometry();
  assert.equal(inkStation(mesh, point, 0, () => true, () => 0, 'lit'),'lit');
  assert.equal(inkStation(geometry(), point, 0, () => true, () => 0, 'scaffold'),'scaffold');
  const buf = mesh.array();
  assert.ok([...buf].some((n,i) => i % 7 === 6 && n === CART_EFFECT));
  const blocked = geometry();
  assert.equal(inkStation(blocked, point, 0, x => x !== point.x+1, () => 0, 'lit'), false);
  assert.equal(blocked.array().length,0);
  assert.equal(stationCartOffset(0, false),-1.6);
  assert.ok(stationCartOffset(CART_MS/2, false) > -1.6);
  assert.equal(stationCartOffset(CART_MS, false),stationCartOffset(0, true));
});
