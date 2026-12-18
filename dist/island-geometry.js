// Convert read-only game data to detached buffers at the editor → renderer seam.
// The GPU receives (x, up, z) rather than the editor's (x, y, height).
import { SIZE, groundLevel, MATERIALS, COLORS } from './creative.js';
import { islandAsset } from './island-assets.js';
import { inkPort, inkStation, inkTrail, paperColor } from './island-inkline.js';
import { deltas, inside, near, landmarks, regionalRewards, terrain } from './island-terrain.js';

const noise = (x, y) => Math.abs(((x * 167 + y * 967) ^ (x * y * 43)) % 211) / 211;
const colorFor = Object.fromEntries(MATERIALS.map(([name, , color]) => [name, color]));

export function geometry({ inkline = false } = {}) {
  const out = [], tones = new Map();
  const face = (vertices, color, factor = 1, effect = 0) => {
    let r, g, b;
    if (inkline) {
      const shade = Math.round(factor * 20) / 20;
      const key = color + ':' + shade;
      let tint = tones.get(key);
      if (!tint) {
        tint = paperColor(color, shade);
        tones.set(key, tint);
      }
      [r, g, b] = tint;
    } else {
      const rgb = parseInt(color.slice(1), 16);
      r = (((rgb >> 16) & 255) * factor) / 255;
      g = (((rgb >> 8) & 255) * factor) / 255;
      b = ((rgb & 255) * factor) / 255;
    }
    for (let i = 2; i < vertices.length; i++)
      for (const p of [vertices[0], vertices[i - 1], vertices[i]]) out.push(...p, r, g, b, effect);
  };
  const top = (x, y, z, w, d, color, factor = 1, effect = 0) => {
    face(
      [
        [x - w, y, z - d],
        [x - w, y, z + d],
        [x + w, y, z + d],
        [x + w, y, z - d],
      ],
      color,
      factor,
      effect
    );
  };
  function cube(x, y, z, color, base, hidden = [], side = color, half = .5) {
    const l = x - half,
      r = x + half,
      b = z - half,
      f = z + half;
    if (!hidden[4]) top(x, y, z, half, half, color);
    if (!hidden[0])
      face(
        [
          [r, base, b],
          [r, y, b],
          [r, y, f],
          [r, base, f],
        ],
        side,
        0.73
      );
    if (!hidden[1])
      face(
        [
          [r, base, f],
          [r, y, f],
          [l, y, f],
          [l, base, f],
        ],
        side,
        0.89
      );
    if (!hidden[2])
      face(
        [
          [l, base, f],
          [l, y, f],
          [l, y, b],
          [l, base, b],
        ],
        side,
        0.76
      );
    if (!hidden[3])
      face(
        [
          [l, base, b],
          [l, y, b],
          [r, y, b],
          [r, base, b],
        ],
        side,
        0.86
      );
  }
  function model(kind, x, y, z, scale = 1, turn = 0, variant = 0, effect = 0, paint = 0) {
    const c = Math.cos(turn),
      s = Math.sin(turn);
    for (const { vertices, color } of islandAsset(kind, { variant, paint })) {
      const pts = vertices.map(([u, h, v]) => [
        x + (u * c + v * s) * scale,
        y + h * scale,
        z + (v * c - u * s) * scale,
      ]);
      const [a, b, d] = pts;
      const ux = b[0] - a[0],
        uy = b[1] - a[1],
        uz = b[2] - a[2],
        vx = d[0] - a[0],
        vy = d[1] - a[1],
        vz = d[2] - a[2];
      const nx = uy * vz - uz * vy,
        ny = uz * vx - ux * vz,
        nz = ux * vy - uy * vx;
      const light = (ny * 0.84 + nz * 0.46 - nx * 0.28) / (Math.hypot(nx, ny, nz) || 1);
      face(pts, color, 0.83 + 0.22 * light, effect);
    }
  }
  function shadow(x, y, z, w, d, color, effect = 0) {
    face(
      Array.from({ length: 10 }, (_, i) => {
        const t = (i * Math.PI) / 5;
        return [x + Math.cos(t) * w, y, z + Math.sin(t) * d];
      }),
      color,
      1,
      effect
    );
  }
  return { face, top, cube, shadow, model, array: () => new Float32Array(out) };
}

// The little scenes share one vertex buffer with the terrain. Keep their
// animation IDs separate from water, the house star and the walking rabbit.
function completedScene(mesh, region, x, y, z, size) {
  const { model, top } = mesh,
    { effect } = regionalRewards.get(region);
  if (region === 'cloud-bridge') {
    model('bridge', x, z + 0.62, y, size, 0, 3, effect);
    for (const end of [-1, 1]) model('cloud', x + end * 1.22, z + 0.04, y, 1.45, 0, 0, effect);
  } else if (region === 'wind-station') {
    // Station clock and a narrow-gauge platform.
    model('clock', x - 0.89, z + 0.02, y - 0.66, 0.87);
    for (let i = -4; i <= 4; i++) top(x + 0.55 + i * 0.4, z + 0.04, y - 0.2, 0.1, 0.5, '#a2794d');
    for (const side of [-1, 1]) top(x + 0.55, z + 0.06, y - 0.2 + side * 0.29, 1.85, 0.05, '#575568');
    model('train', x + 0.9, z + 0.07, y - 0.2, 1.61, 0, 0, effect);
  } else {
    // The stall becomes a floating market on a small pool.
    top(x - 0.1, z + 0.03, y - 0.13, 1.43, 0.8, '#60cfd5');
    top(x - 0.1, z + 0.04, y - 0.13, 1.26, 0.65, '#2aafc4');
    for (let i = 0; i < 3; i++) top(x - 1.05 + i * 0.84, z + 0.06, y + 0.28, 0.2, 0.028, '#b2fff2');
    model('crate', x - 1.23, z + 0.07, y - 0.3, 0.7);
    model('boat', x + 0.13, z + 0.07, y - 0.05, 1.76, 0, 2, effect);
  }
}

function buildMesh(world, heights, walk, earned, completed, inkline, town) {
  const mesh = geometry({ inkline }),
    { cube, top, model } = mesh;
  const isCloud = world.id === 'world-2',
    isAutumn = world.id === 'world-3';
  const grass = isCloud
    ? ['#a3dbb6', '#a6dfba', '#97d7ad']
    : isAutumn
      ? ['#edc473', '#e9bc6d', '#f3c87a']
      : ['#9fdb6a', '#a9df70', '#98d568'];
  const water = inkline ? '#b3d5dc' : isCloud ? '#9cccf8' : isAutumn ? '#46bfc0' : '#39b9c6';
  const blocked = new Set(world.objects.map((o) => o.x * SIZE + o.y));
  const free = (x, y) => !blocked.has(x * SIZE + y) && heights[x][y] === groundLevel(x, y);
  // Ocean with irregular shallows, tiny crests and three bands of beach.
  top(12, -1.5, 12, 90, 90, water);
  for (let x = -10; x < SIZE + 10; x++)
    for (let y = -10; y < SIZE + 10; y++) {
      const n = noise(x, y),
        edge = Math.max(-x, -y, x - SIZE + 1, y - SIZE + 1);
      if (edge > 0) {
        const waves = 0.7 * Math.sin(x * 0.46 + y * 0.84) + 0.4 * Math.sin(x * 1.3 - y * 0.93);
        if (edge < 3.8 + waves) top(x, -1.49, y, 0.51, 0.51, isCloud ? '#c4ecff' : '#48cbd0');
        if (edge < 2.6 + waves) top(x, -1.46, y, 0.51, 0.51, isCloud ? '#d6efff' : '#71dbcf');
        if (edge === 1 && n + waves > 0.47) {
          cube(x, -0.54, y, '#f5d793', -1.52, [], '#d1ab71');
          if (n > 0.66) model('rock', x, -0.53, y, 0.88);
        }
        if (n < 0.17) {
          top(x, -1.32, y, 0.16 + n * 2, 0.033, '#dafbfa', 1, 1);
          top(x + 0.16, -1.3, y + 0.21, 0.09 + n, 0.028, '#8ceff3', 1, 1);
        }
        continue;
      }
      const z = groundLevel(x, y),
        border = Math.min(x, y, SIZE - x - 1, SIZE - y - 1);
      const shore = border <= 0.75 + n,
        trail =
          walk &&
          ((Math.abs(x - y) < 2 && x >= 4 && x < 14) ||
            (Math.abs(x + y - 16) < 2 && x >= 4 && x < 12) ||
            (Math.abs(x + y - 25) < 2 && x >= 10 && x < 16) ||
            (Math.abs(x - y - 5) < 1 && x > 10 && x < 16) ||
            (Math.abs(x - y + 5) < 1 && y > 10 && y < 16));
      const color = shore
        ? '#ffe099'
        : trail
          ? '#f5d795'
          : z === 3
            ? '#f0f9ef'
            : z
              ? '#86bb75'
              : grass[Math.floor(n * 3)];
      const hidden = deltas.map(([dx, dy]) => inside(x + dx, y + dy) && groundLevel(x + dx, y + dy) >= z);
      cube(x, z, y, color, -1.5, hidden, shore ? '#e3a766' : '#bc8956');
      if (hidden.includes(false) && !shore)
        cube(x, z - 0.012, y, color, z - 0.25, [...hidden, true], '#82b65b');
      // A broken tessellation in walk mode, a careful unobtrusive grid in build.
      if (!walk) {
        top(x + 0.485, z + 0.008, y, 0.015, 0.5, color, 0.88);
        top(x, z + 0.008, y + 0.485, 0.5, 0.015, color, 0.88);
      }
      if (n < 0.42 && free(x, y)) {
        top(x - 0.23, z + 0.016, y + 0.16, 0.105, 0.06, color, 0.9);
        top(x + 0.12, z + 0.016, y - 0.08, 0.06, 0.055, color, 1.06);
      }
      if (inkline && free(x, y) && (trail || (shore && n > .62))) inkTrail(mesh, x, y, z, n, shore);
      if (!free(x, y) || trail || shore || landmarks.some((k) => near(k, { x, y }) < 3)) continue;
      if (walk && completed.has('floating-market') && x >= 13 && x <= 16 && y >= 15 && y <= 17) continue;
      if (!walk) {
        if (border === 2 && n > 0.75) model('grass', x, z + 0.04, y, 0.52, n);
        continue;
      }
      if (n > 0.845) {
        top(x + 0.12, z + 0.02, y + 0.07, 0.42, 0.39, color, 0.79);
        model(
          z ? 'pine' : n > 0.95 ? 'tree' : 'bush',
          x,
          z + 0.025,
          y,
          0.88 + n * 0.21,
          n,
          Math.floor(n * 47) % 3
        );
      } else if (n < 0.046) model('flower', x, z, y, 0.75, 0, (x + y) % 4);
      else if (n > 0.58 && n < 0.61) model('rock', x, z, y, 0.72);
    }
  const sides = [...deltas.map(([x, y]) => [x, y, 0]), [0, 0, 1]];
  for (const [key, b] of Object.entries(world.voxels)) {
    const [x, y, z] = key.split(',').map(Number);
    const covered = sides.map(([dx, dy, dz]) => !!world.voxels[[x + dx, y + dy, z + dz]]);
    if (covered.every(Boolean)) continue;
    const color = b.painted || b.color ? COLORS[b.color] : colorFor[b.material];
    cube(x, z + 1, y, color, z, covered, b.material === 'grass' && !b.painted ? '#bd8658' : color);
    if (!covered[4]) {
      top(x, z + 1.01, y, 0.465, 0.465, color, 1.045);
      top(x - 0.15, z + 1.018, y + 0.15, 0.085, 0.07, color, 0.88);
      top(x + 0.19, z + 1.018, y - 0.16, 0.12, 0.055, color, 0.89);
    }
    if (b.material === 'grass' && !b.painted)
      cube(x, z + 0.99, y, color, z + 0.78, [...covered.slice(0, 4), true]);
  }
  for (const o of world.objects) {
    top(o.x, o.z + 0.015, o.y, 0.4, 0.33, '#72a354');
    model(o.kind, o.x, o.z + 0.02, o.y, 1, (o.rotation * Math.PI) / 2, o.setting, 0, o.color);
  }
  let stationCart = false;
  if (walk) {
    for (const point of landmarks) {
      const { id, x, y, size } = point;
      const floor = heights[x][y];
      const footprint = ['house', 'farm', 'workshop'].includes(id) ? 0.94 : 0.48;
      mesh.shadow(
        x + 0.15,
        floor + 0.02,
        y + 0.08,
        size * footprint,
        size * footprint * 0.86,
        id === 'star-observatory' ? '#c2dacc' : id === 'house' || id === 'lighthouse' ? '#d7b666' : '#82b657'
      );
      const complete = point.region && completed.has(point.region);
      if (inkline) inkPort(mesh, point, floor, (x, y) => inside(x, y) && free(x, y), (x, y) => heights[x][y], town);
      if (!complete) model(id, x, floor + 0.035, y, size, 0, 0);
      if (complete) completedScene(mesh, point.region, x, y, floor, size);
      if (inkline && id === 'clock') {
        stationCart = inkStation(mesh, point, floor, (x, y) => inside(x,y) && free(x,y), (x, y) => heights[x][y], town?.['wind-station']?.phase);
      }
      if (id === 'farm') {
        for (let i = 0; i < 3; i++) model('carrot', x + i - 1, floor + 0.03, y + 1.35, 0.73, 0.66, i);
        model('fence', x - 1.5, floor + 0.03, y, 0.95, Math.PI / 2);
      }
      if (id === 'workshop') model('crate', x + 1.4, floor + 0.03, y + 0.5, 0.94);
      if (earned && id === 'house') model('star', x, heights[x][y] + 3.55, y, 0.76, 0.65, 0, 2);
    }
    // Each earned building project adds another sprout along the route.
    for (let n = 0; n < earned; n++) {
      const x = 4 + (n % 6),
        y = 13 + Math.floor(n / 6);
      if (free(x, y)) model('carrot', x, heights[x][y], y, 0.79, 0.65, n % 3);
    }
  }
  model('boat', -3, -1.39, 3, 1.8, 0.7, 0, 1);
  model('boat', 3, -1.39, -3, 1.45, -0.42, 1, 1);
  model('boat', 15, -1.39, -2, 1.46, -0.6, 1, 1);
  return { vertices: mesh.array(), stationCart };
}

export function rabbitMesh() {
  const hero = geometry();
  hero.shadow(0, 0.022, 0, 0.47, 0.36, '#bba464', 4);
  hero.model('bunny', 0, 0, 0, 1.5, 0, 0, 4);
  return hero.array();
}

// Lifetime: one trail visit, one active snapshot. An edit dirties revision;
// moving the rabbit, panning, zooming or opening a dialog must not re-mesh.
export function createSceneCache(completed, { inkline = false } = {}) {
  const rewards = new Set(completed);
  let key = null,
    snapshot = null;
  return (world, walk, revision, done, town) => {
    const art = walk && inkline, data = art ? town : undefined;
    if (key?.world === world && key.walk === walk && key.revision === revision && key.done === done && key.data === data)
      return snapshot;
    const heights = terrain(world);
    snapshot = { heights, townKnown: !!data, ...buildMesh(world, heights, walk, done, rewards, art, data) };
    key = { world, walk, revision, done, data };
    return snapshot;
  };
}
