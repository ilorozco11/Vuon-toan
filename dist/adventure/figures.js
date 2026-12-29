// Original miniature figures. Feet are on y=0, the character looks along +Z.
import { Mesh, islandAsset } from '../island-assets.js';

const chalk = '#fffaec', honey = '#ffbd39', ink = '#243346', leaf = '#45b879',
  mint = '#9be875', coral = '#ec6553', sea = '#32bdb5', gold = '#ffdb72';
const scarves = [coral, honey, '#ec83ad', '#47b2ea', '#bf93e8', '#f1845f', chalk, '#90aabd'];
const sides = [-1, 1];
const mirror = (points, side) => side === 1 ? points : points.map(([x,y]) => [-x,y]).reverse();

function eyes(m,x,h,z,r) {
  for (const s of sides) {
    m.disc(s*x,h,z,r,ink);
    m.disc(s*x-.23*r,h+.34*r,z+.004,.33*r,chalk);
  }
}

function egg(m) {
  m.post(0,0,0,.68,.154,'#c98042',.78,10);
  m.post(0,.13,0,.76,.09,'#f1b458',.66,10);
  for(let n=0;n<8;n++) {
    const a = n*Math.PI/4;
    m.puff(.6*Math.sin(a),.142,.6*Math.cos(a),.165,.175,.14,n%2?mint:leaf,4);
  }
  m.puff(0,.17,0,.56,1.29,.53,'#fff3c8',9);
  m.post(0,1.46,0,.26,.075,'#fff3c8',.11,9);
  for(const s of sides) {
    m.disc(.245*s,.693,.483,.107,sea);
    m.disc(.143*s,1.181,.346,.068,'#55bf86');
    m.puff(s*.44,.81,.14,.067,.18,.078,sea);
  }
  m.disc(0,.944,.45,.133,sea);
  m.disc(0,.478,.452,.085,honey);
  for (const [x,y] of [[.8,1.15],[-.72,1.48],[.4,1.87]]) {
    m.relief([[x-.062,y],[x,y-.155],[x+.062,y],[x,y+.155]],.05,.064,gold);
    m.relief([[x-.12,y],[x,y-.032],[x+.12,y],[x,y+.032]],.05,.065,chalk);
  }
}

function dragon(m,accent,winged) {
  m.puff(0,.095,0,.395,.73,.334,leaf,8);
  m.puff(0,.138,.155,.244,.523,.239,'#fff3b2',7);
  for (const s of sides) {
    m.puff(s*.213,.012,.182,.139,.193,.18,leaf);
    m.puff(s*.1,.026,.335,.058,.075,.075,chalk,4);
    m.puff(s*.353,.319,.12,.11,.274,.118,'#49c983');
    const span = winged ? 1.38 : .67;
    m.relief(mirror([[.224,.402],[span*.786,.557],[span,1.02],[.47,.859],[.224,.64]],s),-.193,.129,'#239862');
    m.relief(mirror([[.336,.521],[span*.817,.693],[span*.95,.964],[.415,.733]],s),-.11,.045,mint);
    m.relief(mirror([[.293,1.01],[.568,1.118],[.649,1.38],[.367,1.241]],s),.058,.121,'#2f9961');
    m.post(s*.288,1.237,-.018,.125,.307,gold,.033,5);
  }
  // A curled tail, pale belly, scarf knot and the two leaves on its forehead.
  for(let i=0;i<4;i++) m.puff(.182+i*.16,.164+i*i*.022,-.198-i*.062,.211-i*.03,.25-i*.026,.207-i*.029,leaf);
  m.post(0,.586,.024,.369,.119,accent,.389,9);
  m.relief([[.11,.609],[.345,.404],[.296,.689]],.338,.045,accent);
  m.puff(0,.675,.155,.53,.675,.432,'#5ad68b',8);
  m.relief([[0,1.28],[.023,1.577],[.258,1.724],[.219,1.451]],.143,.071,mint);
  m.relief([[-.197,1.402],[-.251,1.565],[-.061,1.508],[0,1.302]],.143,.067,'#24a875');
  eyes(m,.193,1.043,.562,.07);
  for (const s of sides) m.disc(s*.31,.949,.517,.054,'#ff9984');
  m.puff(0,.734,.483,.252,.239,.174,'#bced93',8);
  for (const s of sides) m.disc(s*.078,.897,.648,.021,ink);
}

function creature(m,kind,accent) {
  const fox = kind==='fox', penguin = kind==='penguin', bird = kind==='bird';
  const coat = fox?'#ee8136':penguin?'#3e5075':bird?'#40b4cc':'#ab7050';
  for (const s of sides) {
    m.puff(s*.146,0,.093,.124,.136,.162,fox?ink:honey);
    m.puff(s*.298,.217,0,.119,.341,.157,coat);
    if (!penguin&&!bird) m.relief(mirror([[.067,1.01],[.417,.97],[.375,1.41]],s),-.04,.173,coat);
    if (fox) m.relief(mirror([[.17,1.066],[.361,1.024],[.341,1.293]],s),.054,.013,'#ffa58d');
  }
  m.puff(0,.067,0,.331,.607,.315,coat,8);
  m.puff(0,.106,.148,.237,.395,.194,chalk);
  m.post(0,.477,0,.338,.122,accent,.326,9);
  m.puff(0,.549,0,.443,.626,.356,coat,8);
  for (const s of sides) m.disc(s*.148,.853,.334,fox?.107:.144,chalk);
  eyes(m,.148,.867,.343,.065);
  m.relief([[-.078,.811],[0,.715],[.078,.811]],.378,.091,fox?ink:honey);
  if (fox) {
    m.puff(.358,.183,-.146,.288,.458,.201,coat,6);
    m.puff(.515,.407,-.166,.16,.245,.159,chalk,6);
  }
}

function dinosaur(m) {
  for (const x of [-.327,.248]) for (const s of sides) m.post(x,0,s*.181,.116,.417,'#369684');
  m.puff(0,.259,0,.566,.536,.327,sea,8);
  m.puff(-.527,.411,0,.201,.705,.178,sea);
  m.puff(-.62,.856,.032,.304,.361,.252,'#82d393');
  m.puff(.555,.363,0,.324,.194,.163,'#34b49a');
  for(let i=0;i<4;i++) m.post(-.27+.19*i,.689,0,.095,.224,gold,.014,4);
  m.disc(-.658,1.041,.274,.048,ink);
}

function sub(m) {
  m.puff(0,.174,0,.855,.794,.476,honey,10);
  m.box(-.1,.826,0,.641,.331,.428,'#ec7639');
  m.post(-.169,1.12,0,.073,.183,ink);
  m.box(-.248,1.262,0,.266,.133,.147,'#466477');
  for(const x of [-.426,0,.426]) {
    m.disc(x,.571,.458,.173,ink);
    m.disc(x,.571,.47,.126,'#8cf2f6');
    m.disc(x-.027,.617,.48,.046,chalk);
  }
  m.relief([[.589,.514],[.956,.231],[.956,.826]],0,.159,coral);
  m.disc(-.658,.673,.219,.119,chalk);
}

function rocket(m) {
  m.post(0,.316,0,.325,1.036,chalk,.261,8);
  m.post(0,1.324,0,.278,.426,coral,.026,8);
  m.post(0,.208,0,.229,.188,ink,.265);
  m.disc(0,.956,.286,.162,ink);
  m.disc(0,.956,.294,.124,'#56d6ee');
  for(const s of sides) m.relief(mirror([[.22,.324],[.521,.049],[.479,.509],[.22,.735]],s),0,.122,coral);
  m.post(0,-.077,0,.033,.32,honey,.146);
}

const props = {
  leaf(m) {
    m.relief([[-.429,.044],[-.312,.537],[.385,.949],[.337,.382]],0,.091,leaf);
    m.relief([[-.46,0],[.198,.732],[.032,.326]],.059,.029,mint);
  },
  foot(m) {
    m.puff(0,0,.072,.242,.192,.237,'#986342');
    for(const s of [-1,0,1]) m.puff(.215*s,0,-.24+.063*s*s,.092,.129,.098,'#986342');
  },
  coin(m) {
    m.post(0,0,0,.392,.14,honey,.392,12);
    m.post(0,.14,0,.296,.028,gold,.296,12);
  },
  fruit(m) {
    m.puff(0,0,0,.39,.66,.39,'#ff9330',9);
    m.post(0,.57,0,.039,.22,'#805533');
    m.puff(.103,.659,0,.19,.117,.11,leaf,4);
  },
  berry(m) {
    m.puff(0,0,0,.312,.539,.304,'#e85056',8);
    m.post(0,.514,0,.211,.073,leaf,.039);
  },
  bone(m) {
    m.box(0,.13,0,.741,.157,.16,chalk);
    for(const s of sides) for(const y of [0,.19]) m.puff(s*.384,y,0,.138,.238,.123,chalk);
  },
  shell(m) {
    for(let i=-2;i<=2;i++) m.puff(.113*i,.02,0,.133,.679-.058*i*i,.154,i%2?'#ffd3a3':'#ff9784');
    m.puff(0,0,0,.205,.192,.2,'#eb846b');
  },
  magnifier(m) {
    m.relief([[-.472,0],[-.349,0],[.078,.437],[-.042,.437]],0,.119,'#8e5529');
    m.disc(.121,.646,.061,.35,ink);
    m.disc(.121,.646,.063,.281,'#a2e5ec');
    m.disc(.025,.735,.068,.077,chalk);
  },
  plank(m) {
    m.box(0,0,0,.978,.185,.381,'#f6b052');
    for(const x of [-.338,.338]) m.post(x,.183,0,.045,.016,ink);
  },
  gear(m) {
    m.post(0,0,0,.378,.261,'#6f88a0',.378,9);
    m.post(0,.261,0,.221,.034,ink,.221,8);
    for(let i=0;i<8;i++) m.box(.381*Math.sin(i*Math.PI/4),.025,.381*Math.cos(i*Math.PI/4),.138,.216,.151,'#829cb5');
  },
  fish(m) {
    m.puff(0,.092,0,.412,.468,.211,'#ff974e',8);
    m.relief([[.24,.302],[.546,.029],[.546,.61]],0,.096,coral);
    m.disc(-.185,.351,.218,.047,ink);
  },
};

const cached = new Map();
export function figure(kind, {paint=0, variant=0, winged=false}={}) {
  const original = islandAsset(kind,{paint,variant});
  if (original.length) return original;
  const key = [kind,paint,winged].join(':');
  if (cached.has(key)) return cached.get(key);
  const m = new Mesh(), accent = scarves[paint] || coral;
  if (kind==='egg') egg(m);
  else if (kind==='dragon') dragon(m,accent,winged);
  else if (['fox','penguin','bird','owl'].includes(kind)) creature(m,kind,accent);
  else if (kind==='dino'||kind==='dinosaur') dinosaur(m);
  else if (kind==='submarine') sub(m);
  else if (kind==='rocket') rocket(m);
  else if (Object.hasOwn(props,kind)) props[kind](m);
  else return islandAsset('crate');
  cached.set(key,m.faces);
  return m.faces;
}
