// Ga Tàu Gió. Original meshes for island-assets' Mesh, one tile = one unit.
// +Y up, +Z audience. Decorations face the fixed station camera.
const navy = '#273554', teal = '#128677', mint = '#48d1c4', cherry = '#ec5151',
  honey = '#ffbd38', cream = '#fff3d8', glass = '#83dbed', timber = '#995230';

// Regular polygon with a level base and specified inradius, so the tyres
// actually rest on both rails even when the scene is scaled.
function rim(x, y, radius, count = 8) {
  const r = radius / Math.cos(Math.PI / count);
  return Array.from({ length: count }, (_, i) => {
    const angle = (2 * i + 1) * Math.PI / count - Math.PI / 2;
    return [x + r * Math.cos(angle), y + r * Math.sin(angle)];
  });
}

// Wheel contact plane y=0; faces +X. Footprint 2.75 x 1.65, max height 2.15.
// Smoke is part of the departure pose only, with no clock or per-frame RNG.
export function locomotive(m, done = false) {
  for (const x of [-.86, -.06, .74]) {
    m.relief(rim(x, .292, .292, 6), -.63, .18, navy);
    m.relief(rim(x, .292, .292), .63, .18, navy);
    m.disc(x, .292, .731, .224, cherry);
    m.disc(x, .292, .745, .128, honey);
  }
  m.panel(-.06, .292, .759, 1.67, .065, cream);
  m.box(-.04, .48, 0, 2.67, .17, 1.26, cherry);
  m.box(1.232, .296, 0, .286, .2, 1.48, navy);

  // Amber cab, arched skylight, and a curved roof.
  m.box(-.783, .65, 0, .93, 1.046, 1.12, honey);
  m.paint([[-1.099,.985],[-.467,.985],[-.467,1.411],[-.615,1.554],
    [-.951,1.554],[-1.099,1.411]], .572, navy);
  m.paint([[-1.029,1.055],[-.537,1.055],[-.537,1.38],[-.649,1.482],
    [-.917,1.482],[-1.029,1.38]], .585, glass);
  m.paint([[-1.005,1.174],[-.755,1.45],[-.891,1.45],[-1.005,1.334]], .597, cream);
  m.panel(-.783, .866, .577, .89, .069, cream);
  m.relief([[-1.375,1.658],[-.191,1.658],[-.191,1.776],[-.446,1.902],
    [-1.12,1.902],[-1.375,1.776]], 0, 1.65, teal);

  // Continuous boiler: the brass band shares rings to avoid overlapping faces.
  const section = x => rim(1.048, 0, .466).map(([y, z]) => [x, y, z]);
  const barrel = [section(-.36), section(.826), section(.94), section(1.131)];
  m.face([...barrel[0]].reverse(), teal);
  [teal, honey, navy].forEach((color, i) => m.skin(barrel[i], barrel[i + 1], color));
  m.face(barrel[3], navy);
  m.post(.556, 1.504, 0, .146, .33, navy, .211);
  m.post(.556, 1.808, 0, .236, .107, cherry);
  m.face(rim(.556, 0, .139, 6).map(([x, z]) => [x, 1.921, -z]), navy);
  m.disc(.164, 1.048, .48, .177, cream);
  m.disc(.164, 1.048, .492, .113, mint);
  if (done) {
    // Two wisps drift back along -X above the cab window.
    m.post(.416, 1.923, -.12, .102, .161, '#ffffff', .146, 5);
    m.post(.174, 1.983, -.229, .14, .167, '#e4faff', .171, 5);
  }
}

// 2-tile segment, centred on X. Place the wheels .12 above its base.
export function track(m) {
  for (const x of [-.75, -.25, .25, .75]) m.box(x, 0, 0, .186, .063, 1.65, timber);
  for (const z of [-.63, .63]) m.box(0, .063, z, 2, .057, .114, '#506288');
}

// Overworld station: pitched copper canopy, open waiting area and clock.
// Fits a 2 x 2 plot. No signs, item counts or answer-dependent decoration.
export function station(m) {
  m.box(0, 0, 0, 1.98, .142, 1.66, '#bf7741');
  m.box(0, .142, 0, 1.943, .068, 1.614, '#f5bd76');
  m.box(0, .21, -.355, 1.66, 1.026, .586, cream);
  for (const side of [-1, 1]) {
    m.box(side * .762, .21, .499, .129, 1.026, .129, timber);
    m.box(side * .762, .21, .499, .209, .219, .209, teal);
    m.panel(side * .523, .754, -.04, .429, .526, navy);
    m.panel(side * .523, .754, -.025, .349, .446, glass);
    m.panel(side * .523, .754, -.013, .037, .446, cream);
    m.post(side * .544, .849, .498, .088, .241, honey, .114);
    m.post(side * .544, 1.09, .498, .04, .148, timber);
  }
  m.box(0, .21, -.044, .422, .806, .073, teal);
  m.disc(.128, .56, .014, .044, honey);
  m.box(0, 1.205, 0, 1.971, .132, 1.524, teal);
  m.relief([[-1,1.337],[1,1.337],[.595,1.798],[-.595,1.798]], 0, 1.571, cherry);
  m.box(0, 1.796, 0, 1.246, .094, 1.598, timber);
  m.relief(rim(0, 1.694, .392, 12), .786, .177, teal);
  m.disc(0, 1.694, .89, .351, cream);
  m.panel(0, 1.799, .905, .051, .252, navy);
  m.panel(.089, 1.694, .916, .201, .051, navy);
  m.disc(0, 1.694, .928, .05, cherry);
  // A windmill, not a pennant: only the earned reward may show a flag.
  m.post(0, 1.887, 0, .044, .337, navy, .044, 4);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2, c = Math.cos(a), s = Math.sin(a);
    const blade = [[0, 0], [.182, .164], [0, .278]];
    m.relief(blade.map(([x, y]) => [c*x - s*y, 2.213 + s*x + c*y]), .049, .045, i%2 ? mint : honey);
  }
  m.disc(0, 2.213, .085, .064, navy);
}
