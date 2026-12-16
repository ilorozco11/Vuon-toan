import test from 'node:test';
import assert from 'node:assert/strict';
import { Mesh } from '../dist/island-assets.js';
import { locomotive, station, track } from '../dist/wind-locomotive.js';

const subtract = (a, b) => a.map((value, i) => value - b[i]);
const dot = (a, b) => a.reduce((sum, value, i) => sum + value * b[i], 0);
const cross = ([a,b,c], [u,v,w]) => [b*w-c*v, c*u-a*w, a*v-b*u];

function build(draw, done) {
  const mesh = new Mesh();
  draw(mesh, done);
  return mesh.faces;
}

test('wind station meshes fit the plot and meet the island triangle-fan budget', () => {
  for (const [draw, done, width, height, depth] of [
    [locomotive, false, 2.75, 2.15, 1.65], [locomotive, true, 2.75, 2.15, 1.65],
    [track, false, 2, .12, 1.65], [station, false, 2, 2.5, 2],
  ]) {
    const model = build(draw, done);
    assert.deepEqual(model, build(draw, done));
    assert.ok(model.length > 0 && model.length <= 150);
    assert.ok(model.reduce((n, f) => n + f.vertices.length - 2, 0) <= 400);
    for (const {color, vertices} of model) {
      assert.match(color, /^#[0-9a-f]{6}$/i);
      const [p, q, r] = vertices;
      const normal = cross(subtract(q, p), subtract(r, p));
      for (let i = 0; i < vertices.length; i++) {
        const a = vertices[i], b = vertices[(i+1)%vertices.length], c = vertices[(i+2)%vertices.length];
        const [x, y, z] = a;
        assert.ok(a.length === 3 && a.every(Number.isFinite));
        assert.ok(Math.abs(x) <= width/2 + 1e-8 && Math.abs(z) <= depth/2 + 1e-8);
        assert.ok(y >= -1e-8 && y <= height + 1e-8);
        assert.ok(Math.abs(dot(normal, subtract(a, p))) < 1e-9, 'face must be planar');
        assert.ok(dot(normal, cross(subtract(b, a), subtract(c, a))) > 0, 'strictly convex');
      }
    }
  }
});

test('the departure mesh adds steam without moving the six wheel contact patches', () => {
  const idle = build(locomotive, false), moving = build(locomotive, true);
  assert.deepEqual(moving.slice(0, idle.length), idle);
  assert.ok(moving.length > idle.length);
  assert.ok(moving.slice(idle.length).flatMap(f => f.vertices).every(([, y]) => y > 1.92));
  const centres = (faces, height) => faces
    .filter(f => f.vertices.every(([, y]) => Math.abs(y - height) < 1e-8))
    .map(f => +(f.vertices.reduce((n, v) => n + v[2], 0) / f.vertices.length).toFixed(3))
    .sort((a, b) => a - b);
  const rails = centres(build(track), .12);
  assert.deepEqual(rails, [-.63, .63]);
  assert.deepEqual(centres(idle, 0), rails.flatMap(z => [z, z, z]));
});
