// Ga Tàu Gió • original cargo meshes. View from +Z, looking down on the lids.
// All counting marks are geometry, not textures, fonts or color-only cues.
const ink = '#273554', paper = '#fff3d8', gold = '#ffbd38', teal = '#128677';

// Printed numeral, in local XY; the stem, foot and flag remain legible at low DPI.
function one(m, x, y, z, height, color) {
  m.panel(x, y + .10 * height, z, .24 * height, .80 * height, color);
  m.panel(x, y - .40 * height, z, .66 * height, .20 * height, color);
  m.paint([[-.35, .11], [-.12, .25], [-.12, .5], [-.35, .36]]
    .map(([u, v]) => [x + u * height, y + v * height]), z, color);
}

export function looseCrate(m, incoming = false) {
  // Dark outer edges separate touching crates even without their shadows.
  m.box(0, 0, 0, .94, .52, .86, '#873f21');
  m.box(0, .50, 0, 1, .08, .90, '#b55c21');
  m.box(0, .58, 0, .88, .04, .78, gold);
  m.panel(0, .255, .435, .82, .40, '#ff9d2d');
  one(m, 0, .255, .444, .32, ink);
  if (incoming) {
    // A broad, outlined chevron points from the dock towards the wagon.
    for (const [height, scale, color] of [[.63, 1, ink], [.64, .72, paper]]) {
      for (const side of [-1, 1]) {
        const half = [[0, -.36], [0, -.03], [.39, .30], [.39, -.03]]
          .map(([x, z]) => [side * x * scale, height, z * scale]);
        m.face(side === 1 ? half : half.reverse(), color);
      }
    }
  } else {
    // A single seal on the lid makes a unit easy to spot from above.
    m.post(0, .62, 0, .21, .02, '#ad4819', .21, 8);
  }
}

export function bundle(m, fresh = false) {
  // Wide dark belt. The spaces between lids reveal the belt, not the ground.
  m.box(0, 0, -.02, 1.37, .79, 1.16, '#134554');
  m.panel(0, .40, .57, 1.27, .74, teal);
  for (const z of [-.275, .275]) {
    for (let column = -2; column <= 2; column++) {
      m.box(column * .262, .79, z, .201, .11, .425, '#65ead1');
    }
  }

  // The long strap runs BETWEEN the rows, so it never hides a unit.
  m.box(0, .79, 0, 1.37, .06, .092, fresh ? gold : paper);
  m.panel(0, .40, .58, 1.13, .665, fresh ? gold : paper);
  one(m, -.25, .40, .59, .508, ink);
  m.panel(.05, .40, .59, .12, .51, ink);
  m.panel(.36, .40, .59, .12, .51, ink);
  for (const y of [.205, .595]) m.panel(.205, y, .59, .19, .12, ink);
  if (fresh) {
    // Two knots distinguish the newly made pack even in grayscale.
    for (const x of [-.56, .56]) m.disc(x, .4, .60, .073, ink);
  }
}

export function victoryFlag(m) {
  m.box(-.44, 0, 0, .42, .12, .44, ink);
  m.post(-.44, .12, 0, .056, 1.48, ink);
  m.puff(-.44, 1.50, 0, .103, .20, .103, gold);
  // A swallowtail in two convex halves, with a bold check on the hoist.
  m.relief([[-.40, .72], [.65, .72], [.45, 1.10], [-.40, 1.10]], 0, .07, '#c43152');
  m.relief([[-.40, 1.10], [.45, 1.10], [.65, 1.48], [-.40, 1.48]], 0, .07, '#c43152');
  m.panel(-.32, 1.10, .05, .08, .76, gold);
  m.paint([[-.21, 1.09], [-.01, .89], [.08, .98], [-.12, 1.18]], .06, paper);
  m.paint([[-.01, .89], [.32, 1.24], [.23, 1.33], [-.10, .98]], .061, paper);
}
