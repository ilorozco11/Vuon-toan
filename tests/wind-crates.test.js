import test from 'node:test';
import assert from 'node:assert/strict';
import { Mesh } from '../dist/island-assets.js';
import { bundle, looseCrate, victoryFlag } from '../dist/wind-crates.js';

const draw = (build, variant) => {
  const mesh = new Mesh();
  build(mesh, variant);
  return mesh.faces;
};
const sub = (a, b) => a.map((x, i) => x - b[i]);
const dot = (a, b) => a.reduce((total, x, i) => total + x * b[i], 0);
const cross = ([a,b,c], [x,y,z]) => [b*z-c*y, c*x-a*z, a*y-b*x];
const topFaces = faces => {
  const top = Math.max(...faces.flatMap(f => f.vertices.map(p => p[1])));
  return faces.filter(f => f.vertices.every(p => p[1] === top));
};

test('Ga Tàu Gió: ten distinct lids in two rows of five, including after the exchange', () => {
  for (const fresh of [false, true]) {
    const lids = topFaces(draw(bundle, fresh));
    assert.equal(lids.length, 10);
    const bounds = lids.map(({ vertices }) => {
      const xs = vertices.map(([x]) => x), zs = vertices.map(([, , z]) => z);
      return { left: Math.min(...xs), right: Math.max(...xs), back: Math.min(...zs), front: Math.max(...zs) };
    });
    const back = bounds.filter(b => b.front < 0);
    const front = bounds.filter(b => b.back > 0);
    for (const row of [back, front]) {
      assert.equal(row.length, 5);
      row.sort((a, b) => a.left - b.left);
      for (let i = 1; i < row.length; i++) assert.ok(row[i - 1].right < row[i].left);
    }
    assert.deepEqual(back.map(b => b.left), front.map(b => b.left));
  }
  assert.equal(topFaces(draw(looseCrate, false)).length, 1);
});

test('Ga Tàu Gió: dock chevron and new belt knots differ by shape, not color alone', () => {
  for (const build of [looseCrate, bundle]) {
    const geometry = variant => draw(build, variant).map(f => f.vertices);
    assert.notDeepEqual(geometry(false), geometry(true));
  }
});

test('Ga Tàu Gió: cargo and flag are bounded, deterministic convex WebGL triangle fans', () => {
  for (const [build, width, height, depth] of [
    [looseCrate, 1, .64, .90], [bundle, 1.37, .90, 1.2], [victoryFlag, 1.3, 1.7, .5]
  ]) {
    for (const variant of [false, true]) {
      const faces = draw(build, variant);
      assert.deepEqual(faces, draw(build, variant));
      assert.ok(faces.length > 0 && faces.length <= 150);
      for (const { vertices: points, color } of faces) {
        assert.match(color, /^#[0-9a-f]{6}$/i);
        const n = cross(sub(points[1], points[0]), sub(points[2], points[0]));
        for (const [i, a] of points.entries()) {
          const [x, y, z] = a, b = points[(i + 1) % points.length], c = points[(i + 2) % points.length];
          assert.ok(Math.abs(x) <= width/2 + 1e-8 && Math.abs(z) <= depth/2 + 1e-8);
          assert.ok(y >= 0 && y <= height + 1e-8);
          assert.ok(dot(n, cross(sub(b, a), sub(c, b))) > 0, build.name + ': concave/degenerate face');
          assert.ok(Math.abs(dot(n, sub(a, points[0]))) < 1e-9, build.name + ': non-planar face');
        }
      }
    }
  }
});
