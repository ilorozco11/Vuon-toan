import { test } from 'node:test';
import assert from 'node:assert/strict';
import { placeValueHint } from '../dist/math-hints.js';
import { firstBlockProgress, semesterBank } from '../dist/semester.js';
import { emptyWorld, editWorld, traceRun } from '../dist/creative.js';
import { sceneSVG } from '../dist/island-scene.js';

test('place-value hints scaffold grouping, addition and position across lesson 1', () => {
  const [compose, tens, units] = semesterBank(1);
  assert.ok(compose.length > 60);
  for (const q of compose) {
    const n = Number(q.answer);
    assert.ok(placeValueHint(q, 1).includes(Math.floor(n / 10) + ' bó que'));
    assert.ok(placeValueHint(q, 2).includes((n - n % 10) + ' + ' + n % 10 + ' = ?'));
    assert.match(placeValueHint(q, 3), /hàng đơn vị bên phải/);
  }
  for (const q of tens) assert.match(placeValueHint(q, 1), /bên trái/);
  for (const q of units) {
    if (q.prompt.startsWith('Trong ba số')) assert.equal(placeValueHint(q, 1), null);
    else assert.match(placeValueHint(q, 1), /bên phải/);
  }
  assert.equal(placeValueHint({skill:'add20', prompt:compose[0].prompt}), null);
});

test('starter message counts distinct 2/3 lessons, not attempts or total score', () => {
  const island = {semester:{best:{1:2, 2:1, 4:3}}, missions:{}};
  assert.equal(firstBlockProgress(island), 'Còn 2 bài để mở Cỏ');
  island.semester.best[3] = 3;
  assert.equal(firstBlockProgress(island), 'Còn 1 bài để mở Cỏ');
  assert.equal(firstBlockProgress({...island, starterUnlocked:true}), '');
  assert.equal(firstBlockProgress({...island, missions:{m01:{completed:true}}}), '');
  island.semester.best[2] = 2;
  assert.equal(firstBlockProgress(island), '');
});

test('3D overlay marks only the active robot or both portals, independently of selection and motion', () => {
  const world = emptyWorld();
  const rights = {toys:['robot','portal'], materials:[], decor:[]};
  const point = x => ({x,y:4,z:0});
  editWorld(world, {type:'object',kind:'robot',position:point(3),color:2}, rights);
  editWorld(world, {type:'object',kind:'portal',position:point(4),partner:point(7),color:3}, rights);
  const [robot, start, end] = world.objects;
  editWorld(world, {type:'link',from:robot.id,to:start.id}, rights);
  const original = structuredClone(world);
  const {steps} = traceRun(world, robot.id);
  assert.equal(steps.length, 2);
  for (const selection of [null, robot, start])
    for (const reduced of [true, false]) {
      const markers = active => {
        const svg = sceneSVG(world, {mesh:true,running:true,selection,reduced,active});
        return Array.from(svg.matchAll(/data-active-toy="([^"]+)" pointer-events="none"/g), m=>m[1]);
      };
      assert.deepEqual(markers(steps[0]), [robot.id]);
      assert.deepEqual(markers(steps[1]), [start.id, end.id]);
      assert.deepEqual(markers(null), []);
    }
  assert.deepEqual(world, original);
});
