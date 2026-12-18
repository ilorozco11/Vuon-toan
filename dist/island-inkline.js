// Original art direction: colored ink on warm paper. These treatments only
// affect scenery; the camera, terrain, collision, and learning state are shared.
export const paperBackground = [0.89, 0.94, 0.94];
const paper = [252, 247, 235];
const outline = '#435356';

export function paperColor(color, light) {
  // Preserve dark ink and original hand-painted identifiers. Lightening
  // midtones makes the pale palette, not a filter over interactive UI.
  const value = Number.parseInt(color.slice(1), 16);
  const rgb = [(value >> 16) & 255, (value >> 8) & 255, value & 255];
  const lum = .213 * rgb[0] + .715 * rgb[1] + .072 * rgb[2];
  const lift = lum < 90 ? .035 : lum < 148 ? .27 : .49;
  const shade = .92 + .08 * light;
  return rgb.map((c, i) => Math.min(1, ((c * (1 - lift) + paper[i] * lift) * shade) / 255));
}

const ports = {
  house: ['home', '#d49b65', 'lantern'],
  farm: ['farm', '#688f62', 'planter'],
  workshop: ['workshop', '#a382b7', 'planter'],
  clock: ['wind-station', '#577fa2', 'lantern'],
  bridge: ['cloud-bridge', '#73978e', 'guide'],
  market: ['floating-market', '#ba785d', 'planter'],
  lighthouse: ['lighthouse', '#b9835d', 'lantern'],
  'turtle-bay': ['turtle-bay', '#5b9889', 'guide'],
  'firefly-forest': ['firefly-forest', '#698c69', 'lantern'],
  'star-observatory': ['star-observatory', '#887caa', 'guide'],
};

function faceOutline(top, x, y, z, w, d, color, width = .021) {
  for (const side of [-1, 1]) {
    top(x, y, z + side * d, w, width, color);
    top(x + side * w, y, z, width, d, color);
  }
}

export function inkTrail(mesh, x, y, z, seed, shore) {
  const tone = shore ? '#91856a' : '#777d71';
  const along = ((x - y) & 1) === 0;
  mesh.top(x + .31, z + .031, y - .1, along ? .11 : .015, along ? .015 : .11, tone);
  if (seed > .39) mesh.top(x - .29, z + .031, y + .16, .11, .016, tone);
}

// One original visual vocabulary per destination: outlined plinth, local accent,
// and a small marker. The given free-cell predicate forbids covering builds.
export function inkPort(mesh, point, floor, free, heightAt, town) {
  const id = point.id;
  const style = ports[id];
  if (!style || !free(point.x, point.y)) return;
  const { x, y, size } = point;
  const [place, accent, motif] = style;
  const start = floor + .037;
  const panel = id === 'bridge' || id === 'turtle-bay' ? .54 : .70;
  faceOutline(mesh.top, x, start, y, size * panel, size * panel, outline);
  faceOutline(mesh.top, x, start, y, size * (panel + .08), size * (panel + .08), accent, .014);
  for (const [dx, dz] of [[1, 1], [-1, -1]]) {
    const xx = x + dx, zz = y + dz;
    if (!free(xx, zz)) continue;
    // Adjacent terrain need not be level; check before raising a post.
    if (heightAt(xx, zz) !== floor) continue;
    const px = x + dx * .92, pz = y + dz * .92;
    mesh.top(px, start, pz, .16, .16, accent);
    faceOutline(mesh.top, px, start + .008, pz, .12, .12, outline, .016);
    if (dx < 0) continue;
    const phase = town?.[place]?.phase;
    if (phase === 'lit') {
      mesh.cube(px, start + .24, pz, accent, start, [], accent, .054);
      mesh.cube(px, start + .39, pz, '#fff5b2', start + .24, [], '#f4c253', .11);
    } else if (phase === 'scaffold') {
      for (const corner of [-1, 1]) {
        mesh.cube(px + .102 * corner, start + .26, pz, accent, start, [], accent, .026);
      }
      mesh.top(px, start + .265, pz, .13, .028, outline);
    } else if (motif === 'lantern') {
      mesh.cube(px, start + .28, pz, accent, start, [], accent, .054);
      mesh.cube(px, start + .355, pz, accent, start + .28, [], accent, .073);
    } else if (motif === 'planter') {
      mesh.top(px, start + .021, pz, .076, .076, '#6b8565');
    } else {
      mesh.top(px, start + .021, pz, .074, .074, '#fbf4d8');
    }
  }
}

// Short, real motion on a 3-cell siding, not an academic achievement counter.
// The geometry is authored in the final parked pose. The renderer offsets it
// once on arrival, or displays that exact pose immediately in reduced motion.
export const CART_EFFECT = 9;
export const CART_MS = 920;
export function stationCartOffset(elapsed, reduced) {
  if (reduced || elapsed >= CART_MS) return 0;
  const t = Math.max(0, Math.min(1, elapsed / CART_MS));
  return -1.6 * (1 - t * t * (3 - 2 * t));
}
export function inkStation(mesh, { x, y }, floor, isFree, heightAt, phase) {
  const z = y - 2;
  // Keep the whole path clear and level, including both end positions.
  if (![x, x+1, x+2].every(x => isFree(x, z) && heightAt(x, z) === floor)) return false;
  const deck = floor + .05;
  for (const side of [-1, 1])
    mesh.top(x+1, deck, z+.16*side, 1.22, .023, outline);
  for (let i=0; i<7; i++)
    mesh.top(x-.11+i*.37, deck-.005, z, .048, .235, '#a4896d');
  if (phase !== 'scaffold' && phase !== 'lit') return false;
  const e = CART_EFFECT, c = x+1.8;
  const face = (pts, color) => mesh.face(pts, color, 1, e);
  const plate = (r, f, h, color) => mesh.top(c, deck+h, z, r, f, color, 1, e);
  plate(.41,.24,.12,outline);
  plate(.36,.23,.32,'#b37a55');
  for (const side of [-1,1]) {
    face([[c-.36,deck+.12,z+side*.23],[c+.36,deck+.12,z+side*.23],
      [c+.36,deck+.32,z+side*.23],[c-.36,deck+.32,z+side*.23]], '#918089');
    face([[c+side*.36,deck+.12,z-.23],[c+side*.36,deck+.12,z+.23],
      [c+side*.36,deck+.32,z+.23],[c+side*.36,deck+.32,z-.23]], '#777a86');
    for (const axle of [-1,1]) {
      const xx = c + .25*axle;
      face(Array.from({length:8},(_,i)=>{
        const a = i*Math.PI/4;
        return [xx+Math.cos(a)*.071,deck+.076+Math.sin(a)*.071,z+side*.245];
      }), outline);
    }
  }
  plate(.25,.175,.355,phase === 'lit' ? '#f7d69f' : '#ebd8b2');
  return phase;
}
