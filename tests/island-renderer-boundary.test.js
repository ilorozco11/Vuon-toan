import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyWorld } from '../dist/creative.js';
import { createSceneCache } from '../dist/island-geometry.js';
import { landmarks, terrain } from '../dist/island-terrain.js';
import { cameraFrame, project, landmarkLayout } from '../dist/island-camera.js';

test('mesh snapshots are detached from saved blocks, reused only for unchanged geometry', () => {
  const world = emptyWorld();
  const sceneFor = createSceneCache(['cloud-bridge']);
  const initial = sceneFor(world, true, 0, 1);
  assert.ok(initial.vertices instanceof Float32Array);
  assert.equal(initial.vertices.length % 21, 0); // whole triangles, 7 floats per vertex
  const firstHeight = initial.heights[7][7];
  world.camera.zoom = 2;
  assert.equal(sceneFor(world, true, 0, 1), initial);
  world.voxels['7,7,0'] = { material: 'grass', color: 0 };
  const edited = sceneFor(world, true, 1, 1);
  assert.equal(initial.heights[7][7], firstHeight);
  assert.equal(edited.heights[7][7], 1);
  assert.notEqual(edited, initial);
  const build = sceneFor(world, false, 1, 1);
  assert.notEqual(build, edited);
  const earned = sceneFor(world, false, 1, 2);
  assert.notEqual(earned, build);
  const swapped = sceneFor(emptyWorld(1), false, 1, 2);
  assert.notEqual(swapped, earned);
  assert.equal(swapped.heights[7][7], firstHeight);
});

test('WebGL clip coordinates match SVG top-face centres under every camera rotation', () => {
  for (const [w, h] of [
    [390, 844],
    [844, 390],
    [1280, 960],
  ])
    for (const walk of [true, false])
      for (let rotation = 0; rotation < 4; rotation++)
        for (const zoom of [0.65, 1, 2.5]) {
          const panX = -75,
            panY = 42;
          const {
            angle: [c, s],
            view: [sx, sy, ox, oy],
            viewBox,
          } = cameraFrame(w, h, walk, { rotation, zoom, panX, panY });
          const [left, top, width, height] = viewBox.split(' ').map(Number);
          for (const [x, y, z] of [
            [0, 0, 0],
            [5, 12, 1],
            [23, 23, 10],
            [7, 7, 3],
          ]) {
            // Independent application of the vertex shader to a 24-cell island.
            const qx = (x - 11.5) * c + (y - 11.5) * s + 11.5,
              qy = (11.5 - x) * s + (y - 11.5) * c + 11.5;
            const glX = ((1 + 24 * (qx - qy) * sx + ox) * w) / 2,
              glY = ((1 - (12 * (qx + qy) - 24 * z) * sy - oy) * h) / 2;
            const svg = project(x, y, z - 1, rotation);
            const svgX = ((480 + (svg.x - 480) * zoom + panX - left) * w) / width;
            const svgY = ((310 + (svg.y - 310) * zoom + panY - top) * h) / height;
            assert.ok(Math.abs(glX - svgX) < 1e-8 && Math.abs(glY - svgY) < 1e-8);
          }
        }
});

test('visible landmark labels fit their viewport without collisions in both phone orientations', () => {
  const world = emptyWorld(),
    heights = terrain(world);
  const markers = landmarks.map(({ id }) => ({ id, selected: false }));
  for (const [w, h] of [
    [390, 844],
    [844, 390],
    [1280, 960],
  ]) {
    const { focus } = cameraFrame(w, h, true, world.camera);
    const pins = landmarkLayout(markers, w, h, focus, heights, world.camera).filter(Boolean);
    assert.ok(pins.length > 1);
    for (const [i, p] of pins.entries()) {
      assert.ok(p.left > 0 && p.left < w && p.top > 0 && p.top < h);
      for (const q of pins.slice(i + 1))
        assert.ok(Math.abs(p.left - q.left) >= (w < 600 ? 80 : 98) || Math.abs(p.top - q.top) >= 42);
    }
  }
});
