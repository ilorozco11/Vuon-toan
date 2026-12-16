// A 3D close-up of the station in the island's own drawing context.
// Coordinates are expressed in toy tiles. Side-on projection: u=x, v=.64*z-.905*y.
// Buttons follow these same projected centres, including on rotation.
import { Mesh } from './island-assets.js';
import { geometry } from './island-geometry.js';
import { looseCrate, bundle, victoryFlag } from './wind-crates.js';
import { locomotive, track, station } from './wind-locomotive.js';
import { cargo } from './wind-cargo.js';

const make = (draw, variant) => {
  const m = new Mesh();
  draw(m, variant);
  return m.faces;
};
const models = {
  unit: make(looseCrate), incoming: make(looseCrate, true),
  bundle: make(bundle), newBundle: make(bundle, true),
  train: make(locomotive), leaving: make(locomotive, true),
  station: make(station), rail: make(track), flag: make(victoryFlag)
};

export function stationLayout(width, height, top, bottom) {
  const gap = Math.max(1, height - top - bottom);
  const wide = width / gap > 1.6;
  const unit = Math.min(width / (wide ? 23.8 : 12.4), gap / (wide ? 7.9 : 13.6), 68);
  return { cx: width / 2, cy: top + gap / 2, unit, wide };
}

export function platform(state, layout, event) {
  const { loose, tens } = cargo(state);
  const { wide, unit, cx, cy } = layout;
  const out = geometry();
  const railX = wide ? -5.7 : 0;
  const railY = wide ? -1.5 : -4.4;
  const pierX = wide ? 6 : 0;
  const pierY = wide ? .1 : 3.43;
  const done = state.complete;
  const shifting = event === 'depart';
  const u = railX + (done ? .4 : -.26);
  // Height, depth and lighting are real geometry; issue just one draw for all props.
  function place(faces, x, v, scale = 1, animate = false, base = 0) {
    for (const {vertices, color} of faces) {
      const [a, b, c] = vertices;
      const nx = (b[1]-a[1])*(c[2]-a[2]) - (b[2]-a[2])*(c[1]-a[1]);
      const ny = (b[2]-a[2])*(c[0]-a[0]) - (b[0]-a[0])*(c[2]-a[2]);
      const nz = (b[0]-a[0])*(c[1]-a[1]) - (b[1]-a[1])*(c[0]-a[0]);
      const light = .85 + .21 * (.85*ny + .38*nz - .2*nx) / (Math.hypot(nx, ny, nz) || 1);
      out.face(vertices.map(([a,h,b]) => [11.5+x+a*scale,h*scale+base,11.5+v/.64+b*scale]),
        color, light, animate ? 8 : 0);
    }
  }
  const ink = '#253655';
  const scene = new Mesh();
  // A broad brass-edged loading deck, with tracks passing behind the counter.
  scene.box(0,-.42,0,11.45,.38,6.26,ink);
  scene.box(0,-.14,0,11.5,.14,6.3,'#dc8d46');
  for(let n=0;n<12;n++) scene.box((n-5.5)*.945,0,0,.928,.06,6.19,n%2?'#ffd483':'#ffca7f');
  place(scene.faces,railX,railY + 2.96);
  for(let n=-5;n<=5;n+=2) place(models.rail,railX+n,railY,1,false,-.12);
  const car = new Mesh();
  car.box(0,.24,0,8.54,.23,1.44,'#148e85');
  car.box(0,.47,0,8.58,.11,1.49,'#ffe7a0');
  for(const x of [-3.6,-2.25,2.25,3.6]) {
    car.disc(x,.24,.765,.25,ink);
    car.disc(x,.24,.781,.12,'#ffb321');
  }
  place(car.faces,u-1.34,railY,1,shifting);
  place(done ? models.leaving : models.train,u+4.26,railY,1,shifting);
  let motion = shifting ? { dx: -.66, dz: 0, lift: 0, duration: 660 } : null;
  for(let i=0;i<tens;i++) {
    const fresh = i === 4;
    const packing = fresh && event === 'bundle';
    place(fresh ? models.newBundle : models.bundle,u-4.55+i*1.58,railY,1,shifting || packing,.59);
    if (packing) motion = {dx: 0, dz: 2.5, lift: 1, duration: 420};
  }
  const slot = new Mesh();
  slot.box(0,-.08,0,1.66,.08,1.78,'#ad663d');
  slot.box(0,0,0,1.53,.025,1.59,'#ffeabe');
  for(let i=0;i<15;i++) {
    const x = railX + (i%5-2)*2.1, v = railY+2.02+Math.floor(i/5)*1.27;
    place(slot.faces,x,v,1,false,.15);
    if (i >= loose) continue;
    const loading = i===loose-1 && typeof event === 'number';
    place(models.unit,x,v,1.03,loading,.18);
    if (loading) {
      const from = berth(event);
      motion = {dx: from.x-x, dz: (from.v-v)/.64, lift: 2.5, duration: 315};
    }
  }

  const pier = new Mesh();
  pier.box(0,-.52,0,11.22,.49,8.06,ink);
  pier.box(0,-.18,0,11.28,.16,8.12,'#008574');
  for(let i=0;i<8;i++) pier.box(0,-.025,(i-3.5)*1.01,11.14,.07,.99,i%2?'#6ac8b0':'#7edbc2');
  place(pier.faces,pierX,pierY);
  const berthSlot = new Mesh();
  berthSlot.box(0,-.08,0,1.72,.08,2.33,'#268f7a');
  berthSlot.box(0,0,0,1.56,.025,2.08,'#afe5cb');
  const buttons = [];
  function berth(i) {
    return {x:pierX-4.16+(i%4)*2.08, v:pierY-.9+Math.floor(i/4)*2.43};
  }
  for(let i=0;i<8;i++) {
    const {x,v} = berth(i);
    place(berthSlot.faces,x,v,1,false,.14);
    if (state.steps.includes(i)) continue;
    place(models.incoming,x,v,1.42,false,.17);
    buttons.push({ id:i, x:cx+x*unit, y:cy+(v-.4)*unit });
  }
  place(models.station,pierX+4.03,pierY-.38,1.23,false,.05);
  out.model('bunny',11.5+pierX+3.51,.05,11.5+(pierY+1.97)/.64,1.72,0,done?2:0);
  if(done) place(models.flag,pierX+4.87,pierY+1.77,1.02);
  return { ...layout, buttons, vertices:out.array(), motion };
}
