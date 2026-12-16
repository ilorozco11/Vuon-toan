// Vườn Toán • original low-poly meshes. Metres = tiles. Base centre is (0,0,0),
// up +Y, front +Z. Faces wind counterclockwise from the outside. No textures,
// network, clock or global RNG: every save recreates the exact same shapes.
const ink = '#273554', timber = '#995230', oak = '#d88d48', honey = '#ffbd38',
  shell = '#fff3d8', chalk = '#fffaf0', teal = '#128677', lagoon = '#48d1c4',
  jade = '#398d56', apple = '#84c83e', berry = '#ec5151', sky = '#83dbed',
  peach = '#ff9770', slate = '#506288', purple = '#835cce';
const palette = {
  fruit: [apple, '#59b262', '#b1cd45', '#ff994e'],
  blossom: ['#f0557c', '#ffae22', '#8956d5', '#fdf5e4'],
  roof: [berry, teal, '#468ae0', purple],
};
const sides = [-1, 1];
const turn = Math.PI * 2;
const circle = (x, y, w, h, n=8) => Array.from({length:n}, (_, i) => {
  const a = (i + .5) * turn / n;
  return [x + w * Math.cos(a), y + h * Math.sin(a)];
});
function ring(x, y, z, rx, rz, n) {
  return circle(x, z, rx, rz, n).reverse().map(([a,b]) => [a,y,b]);
}
function rect(x,y,z,w,d) {
  return [[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2]];
}

// Every face is convex so the renderer can use a triangle fan.
// Front-only decals have physical offsets to prevent depth fighting.
export class Mesh {
  faces = [];
  face(vertices, color) {
    this.faces.push({vertices,color});
  }
  skin(bottom, top, color) {
    for (let i=0; i<bottom.length; i++) {
      const j=(i+1)%bottom.length;
      this.face([bottom[i],bottom[j],top[j],top[i]], color);
    }
  }
  loft(rings, color) {
    this.face([...rings[0]].reverse(), color);
    for (let i=1; i<rings.length; i++) this.skin(rings[i-1],rings[i],color);
    this.face(rings.at(-1), color);
  }
  box(x,base,z,w,h,d,c) {
    this.loft([rect(x,base,z,w,d),rect(x,base+h,z,w,d)],c);
  }
  post(x,base,z,r,h,c,top=r,n=6) {
    this.loft([ring(x,base,z,r,r,n),ring(x,base+h,z,top,top,n)],c);
  }
  puff(x,base,z,rx,h,rz,c,n=6) {
    this.loft([ring(x,base,z,rx*.66,rz*.66,n),ring(x,base+h*.42,z,rx,rz,n),
      ring(x,base+h,z,rx*.47,rz*.47,n)],c);
  }
  // Extrude an XY silhouette, supplied counterclockwise, out towards +Z.
  relief(points,z,d,c) {
    this.loft([z-d/2,z+d/2].map(depth=>points.map(([x,y])=>[x,y,depth])),c);
  }
  paint(points,z,c) {
    this.face(points.map(([x,y])=>[x,y,z]),c);
  }
  panel(x,y,z,w,h,c) {
    this.paint([[x-w/2,y-h/2],[x+w/2,y-h/2],[x+w/2,y+h/2],[x-w/2,y+h/2]],z,c);
  }
  disc(x,y,z,r,c) {
    this.paint(circle(x,y,r,r),z,c);
  }
}

// White garden rabbit with coral-lined ears, sea-green tunic, tiny satchel.
// Variants 1 and 2 are opposite stride phases; 3 is a blink.
function bunny(m,v) {
  const stride=[0,1,-1,0][v];
  for (const s of sides) {
    m.puff(s*.143,0,.055+s*stride*.11,.129,.155,.17,chalk);
    m.post(s*.266,.20-s*stride*.047,.02-s*stride*.07,.091,.25,chalk,.082);
    const ear = [[.083,.88],[.25,.90],[.313,1.34],[.276,1.416],[.18,1.422],[.13,1.354]];
    const inset = [[.142,1.024],[.221,1.032],[.264,1.337],[.227,1.366],[.18,1.333]];
    const mirror = pts=>s>0 ? pts : pts.map(([x,y])=>[-x,y]).reverse();
    m.relief(mirror(ear),-.023,.14,chalk);
    m.paint(mirror(inset),.063,'#fa9182');
  }
  m.box(0,.165,-.197,.35,.313,.21,oak);
  m.box(0,.35,-.22,.375,.115,.218,honey);
  m.puff(0,.082,0,.275,.406,.23,teal,8);
  m.post(0,.414,0,.294,.108,berry,.27,8);
  m.relief([[.04,.426],[.22,.284],[.206,.41],[.116,.467]],.218,.043,berry);
  const head = [[-.21,.47],[.21,.47],[.369,.61],[.369,.881],[.248,1.017],
    [-.248,1.017],[-.369,.881],[-.369,.61]];
  m.loft([[-.232,.75],[-.115,1],[.19,1],[.301,.84]].map(([z,r])=>
    head.map(([x,y])=>[r*x,.74+(y-.74)*r,z])),chalk);
  for (const s of sides) {
    const x=s*.142;
    if (v===3) m.panel(x,.757,.319,.092,.029,ink);
    else {
      m.paint(circle(x,.762,.043,.057),.318,ink);
      m.disc(x-.011,.783,.334,.015,chalk);
    }
    m.paint(circle(s*.209,.671,.054,.032,6),.318,'#ff9e8d');
  }
  m.paint([[-.044,.708],[0,.665],[.044,.708]],.318,'#a64b41');
  m.paint([[-.069,.656],[0,.612],[0,.636]],.321,ink);
  m.paint([[0,.636],[0,.612],[.069,.656]],.321,ink);
}
function tree(m,v) {
  const c=palette.fruit[v];
  m.post(0,0,0,.16,.95,timber,.105);
  m.puff(0,.534,0,.618,.935,.57,jade,7);
  m.puff(-.085,1.017,-.028,.478,.72,.469,c,7);
  m.puff(.347,.793,.13,.327,.617,.312,c,5);
  for (const [x,y,z] of [[-.284,.98,.412],[.04,.845,.487],[.336,1.312,.236]])
    m.post(x,y,z,.084,.122,v===3?berry:honey,.071,5);
}
function pine(m,v) {
  m.post(0,0,0,.125,.64,timber);
  const snow=v===3;
  m.post(0,.36,0,.651,.95,'#187c65',.05,7);
  m.post(0,.824,0,.542,.84,'#2ca076',.04,7);
  m.post(0,1.215,0,.399,.779,snow?chalk:'#70c674',.018,7);
}
function bush(m,v) {
  m.puff(-.18,0,0,.297,.405,.282,jade);
  m.puff(.154,0,.016,.358,.542,.345,palette.fruit[v]);
}
function flower(m,v) {
  m.post(0,0,0,.035,.473,jade,.034,4);
  for(const s of sides) m.puff(s*.105,.11,.02,.124,.115,.068,apple,4);
  for(let i=0;i<5;i++){
    const a=i*turn/5;
    m.post(.152*Math.sin(a),.425+.072*Math.cos(a),.108*Math.cos(a),
      .124,.151,palette.blossom[v],.115,5);
  }
  m.post(0,.507,.048,.121,.133,honey,.094);
}
function carrot(m) {
  m.post(0,0,0,.038,.379,'#f97926',.184);
  m.post(0,.379,0,.184,.066,'#ff9d29',.142);
  for (const s of sides) m.relief(s===1 ? [[0,.405],[.068,.392],[.205,.655],[.074,.672]]
    : [[-.078,.402],[0,.407],[-.072,.693],[-.218,.61]],0,.092,apple);
  m.post(0,.42,-.04,.057,.341,jade,.075,5);
}
function mushroom(m,v){
  m.post(0,0,0,.139,.39,shell,.096);
  m.puff(0,.288,0,.344,.351,.348,v===0?berry:palette.blossom[v],8);
  m.post(.035,.62,0,.088,.031,chalk,.076);
  for(const s of sides) m.post(s*.187,.50,.132,.065,.062,chalk,.061,5);
}
function rock(m,v){
  m.puff(0,0,0,.381,.366+v*.049,.318,'#8c99aa',5);
  m.puff(.263,0,.183,.18,.214,.143,'#b5c7ce',5);
}
function crystal(m,v){
  for(const [x,z,h,c] of [[-.194,.082,.524,lagoon],[.017,-.048,.926,[sky,purple,honey,peach][v]],[.203,.088,.383,sky]]){
    m.loft([ring(x,0,z,.138,.138,5),ring(x,h*.71,z,.158,.158,5),ring(x,h,z,.016,.016,5)],c);
  }
}
function grass(m,v){
  for (let i=-1;i<2;i++){
    const x=i*.124, y=i===0 ? .348 : .247;
    m.loft([rect(x,0,0,.123,.081),rect(x+i*.097,y,.029,.015,.018)], i===0 ? jade:palette.fruit[v]);
  }
}
function sand(m){
  m.box(0,0,0,1,.084,1,'#f7d689');
  for(const [x,z] of [[-.23,.12],[.11,-.31],[.25,.22]]) m.post(x,.084,z,.051,.017,'#dbac66',.049,5);
}
function path(m,v){
  for (const [x,z,w,d] of [[-.212,-.201,.537,.498],[.275,-.2,.36,.52],[0,.291,.891,.306]]) {
    m.loft([rect(x,0,z,w,d),rect(x,.057,z,w-.042,d-.037)],v===2?'#d0beac':'#fadd9e');
  }
}
function roof(m,x,base,z,w,h,d,c) {
  // Main sloped faces taper to a thin tiled ridge, not a zero-area cap.
  m.loft([rect(x,base,z,w,d),rect(x,base+.084,z,w,d),rect(x,base+h,z,.138,d)],c);
  m.box(x,base+h-.04,z,.177,.082,d+.044,c);
}
function cottage(m,v,style='house'){
  const farm=style==='farm', works=style==='workshop', c=farm?berry:works?teal:palette.roof[v];
  m.box(0,0,0,1.618,.157,1.301,'#b77852');
  m.box(0,.157,0,1.504,.80,1.203,farm?'#ffab57':shell);
  m.box(0,.882,0,1.582,.118,1.288,timber);
  roof(m,0,1,0,1.861,.693,1.544,c);
  m.box(0,.147,.628,.448,.639,.086,farm?timber:teal);
  m.disc(.126,.415,.689,.045,honey);
  m.box(0,0,.757,.557,.145,.286,oak);
  for (const s of sides) {
    m.box(s*.517,.364,.621,.303,.365,.089,timber);
    m.panel(s*.517,.551,.685,.245,.30,sky);
    m.panel(s*.517,.551,.701,.045,.30,chalk);
    m.panel(s*.517,.551,.701,.245,.047,chalk);
    m.box(s*.759,.396,.048,.053,.34,.49,teal);
  }
  if (works) {
    for(const s of sides) {
      m.post(s*.459,.99,-.276,.149,1.015+s*.144,slate);
      m.post(s*.459,1.91+s*.144,-.276,.182,.124,honey);
    }
    m.relief(circle(0,1.238,.17,.17),.799,.097,honey);
    m.disc(0,1.238,.867,.068,ink);
  } else if(farm) {
    m.box(-.665,0,-.483,.53,1.49,.523,shell);
    m.post(-.665,1.49,-.483,.426,.405,teal,.037,8);
    m.panel(0,.505,.69,.337,.251,honey);
  } else {
    m.box(.507,1.109,-.374,.244,.543,.241,timber);
    m.box(.507,1.581,-.374,.302,.132,.307,oak);
    m.relief(circle(0,1.275,.121,.121),.796,.072,shell);
    m.disc(0,1.275,.85,.077,sky);
  }
}
function market(m,v){
  m.box(0,0,0,1.542,.54,.80,oak);
  m.box(0,.454,0,1.635,.114,.873,timber);
  for(const s of sides) m.box(s*.704,.543,-.177,.107,.745,.11,timber);
  for(let i=-3;i<=3;i++){
    const x=i*.257;
    m.loft([rect(x,1.128,0,.257,1.192),rect(x,1.458,-.068,.257,.366)],i%2===0?palette.roof[v]:shell);
  }
  for(let i=-1;i<=1;i++)m.puff(i*.384,.568,.157,.169,.256,.167,[apple,honey,berry][i+1]);
}
function bridge(m,v){
  const rail=v===3?sky:oak;
  for (let i=-3;i<=3;i++) m.box(i*.28,.079-.015*Math.abs(i),0,.27,.173,.885,i%2?oak:'#f1bf74');
  for(const s of sides){
    for(let i=-1;i<=1;i++) m.box(i*.836,0,s*.43,.127,.612,.127,rail);
    m.box(0,.511,s*.43,1.926,.114,.128,rail);
  }
}
function gate(m,v) {
  for(const s of sides) {
    m.box(.666*s,0,0,.229,1.302,.248,timber);
    m.box(.666*s,.104,0,.287,.159,.302,oak);
  }
  m.box(0,1.238,0,1.689,.174,.282,oak);
  m.loft([rect(0,1.395,0,1.92,.71),rect(0,1.792,0,1.426,.107)],palette.roof[v]);
  m.relief(circle(0,1.346,.155,.155),.193,.098,honey);
}
function tower(m,v,kind){
  const c=palette.roof[v];
  if(kind==='lighthouse'){
    for (let i=0;i<4;i++)m.post(0,i*.374,0,.628-i*.073,.374,i%2===0?chalk:c,.555-i*.073,8);
    m.post(0,1.493,0,.547,.095,slate,.547,8);
    m.post(0,1.586,0,.336,.411,honey,.336,8);
    m.post(0,1.983,0,.471,.364,c,.049,8);
    return;
  }
  m.loft([rect(0,0,0,1.12,1.12),rect(0,1.623,0,.875,.875)],shell);
  m.box(0,.021,.542,.363,.563,.084,timber);
  m.box(0,1.518,0,1.044,.134,1.044,timber);
  m.post(0,1.652,0,.956,.667,c,.062,4);
  if(kind==='clock'){
    m.relief(circle(0,1.118,.419,.419,12),.514,.128,teal);
    m.disc(0,1.118,.597,.355,shell);
    m.panel(0,1.232,.613,.052,.278,ink);
    m.panel(.08,1.118,.613,.217,.052,ink);
    m.disc(0,1.118,.631,.051,berry);
  } else {
    for(let i=0;i<4;i++){
      const a=.42+i*Math.PI/2, co=Math.cos(a), si=Math.sin(a);
      const blade=[[0,0],[.969,-.111],[.947,.126],[.216,.078]];
      m.relief(blade.map(([x,y])=>[co*x-si*y,1.215+si*x+co*y]),.645,.076,oak);
    }
    m.relief(circle(0,1.215,.164,.164),.714,.15,berry);
  }
}
function starShape(m,x,y,z,r) {
  const rim=Array.from({length:10},(_,i)=>{
    const a=i*turn/10, length=i%2?r*.532:r;
    return [x-length*Math.sin(a),y+length*Math.cos(a),z];
  });
  for(let i=0;i<10;i++) {
    const p=rim[i],q=rim[(i+1)%10];
    m.face([p,q,[x,y,z+r*.364]],i%2?honey:'#ffe668');
    m.face([q,p,[x,y,z-r*.364]],i%2?'#ffa425':honey);
  }
}
function star(m){starShape(m,0,.46,0,.455)}
function quest(m){
  m.post(0,0,0,.277,.128,teal,.237);
  m.post(0,.09,0,.061,.624,timber);
  starShape(m,0,.837,0,.455);
}
function flag(m,v){
  m.post(-.24,0,0,.051,1.156,oak);
  m.post(-.24,1.124,0,.089,.087,honey,.067);
  m.relief([[-.214,.593],[.482,.884],[-.214,1.109]],0,.038,palette.roof[v]);
  starShape(m,-.011,.875,.029,.117);
}
function lamp(m,v){
  m.post(0,0,0,.153,.127,slate,.126);
  m.post(0,.102,0,.066,.671,timber);
  m.post(0,.708,0,.154,.085,teal,.216);
  m.puff(0,.778,0,.227,.372,.227,'#ffdf59');
  m.post(0,1.106,0,.257,.159,palette.roof[v],.066);
}
function fence(m){
  for(const i of [-1,0,1]){
    m.box(i*.373,0,0,.138,.616,.136,oak);
    m.loft([rect(i*.373,.616,0,.138,.136),rect(i*.373,.732,0,.03,.048)],oak);
  }
  for(const y of [.119,.416])m.box(0,y,.063,.999,.119,.095,timber);
}
function crate(m,v,kind) {
  const gift=kind==='gift', chest=kind==='chest';
  const c=gift?palette.roof[v]:oak, band=gift?chalk:chest?honey:timber;
  m.box(0,0,0,.767,.524,.591,c);
  m.box(0,.465,0,.817,.142,.639,gift?c:timber);
  for(const s of sides) m.box(s*(gift ? .041 : .247),.007,0,.089,.608,.657,band);
  if (chest) {
    m.box(0,.331,.336,.179,.222,.054,honey);
    m.disc(0,.444,.38,.043,ink);
  } else if(gift) {
    m.box(0,.009,0,.83,.608,.093,band);
    for(const s of sides)m.puff(s*.099,.599,0,.12,.175,.101,band,5);
  }
}
function boat(m,v){
  m.loft([rect(0,0,0,.748,.346),rect(0,.212,0,1.144,.482)],timber);
  m.box(0,.178,0,1.136,.083,.499,oak);
  m.post(0,.235,0,.032,.751,timber);
  m.relief([[.024,.359],[.492,.359],[.024,.974]],0,.039,chalk);
  m.relief([[-.402,.355],[-.026,.355],[-.026,.769]],0,.039,palette.roof[v]);
  m.puff(-.231,.234,.153,.095,.153,.103,honey,5);
}
function train(m,v){
  const c=palette.roof[v];
  m.box(0,.114,0,.936,.215,.41,c);
  m.box(-.253,.282,0,.409,.425,.405,c);
  m.box(-.253,.689,0,.513,.093,.518,slate);
  m.panel(-.253,.503,.222,.24,.213,sky);
  m.post(.286,.325,0,.079,.331,ink,.118);
  m.post(.286,.595,0,.139,.084,honey);
  for (const s of sides) {
    for(const x of [-.273,.273]) m.relief(circle(x,.144,.145,.144),s*.225,.096,ink);
    m.disc(s*.273,.144,.292,.058,honey);
  }
}
function turtle(m){
  for(const s of sides)for(const t of sides) m.post(.234*s,0,.184*t,.116,.15,apple,.073,5);
  m.puff(0,.064,0,.413,.341,.384,teal,8);
  m.puff(0,.348,0,.196,.109,.182,jade);
  m.puff(.267,.085,.243,.176,.262,.155,apple);
  for (const s of sides) m.disc(.28+s*.071,.241,.394,.024,ink);
  m.loft([ring(0,.422,0,.06,.03,5),ring(.081,.522,0,.16,.08,5),ring(.187,.588,0,.02,.01,5)],apple);
}
function telescope(m){
  for(const s of sides) m.loft([rect(s*.264,0,0,.074,.099),rect(s*.024,.47,0,.071,.088)],timber);
  m.post(0,0,.127,.052,.456,oak);
  m.relief([[-.375,.29],[.462,.718],[.358,.955],[-.448,.451]],0,.241,teal);
  m.relief([[.276,.623],[.462,.709],[.363,.961],[.185,.85]],0,.314,honey);
  m.relief([[.458,.705],[.507,.735],[.409,.978],[.351,.962]],0,.306,sky);
}
function cloud(m){
  m.puff(0,0,0,.394,.529,.364,chalk);
  for (const s of sides) m.puff(s*.311,.033,.084,.264,.326,.263,'#e6f5ff');
}
function sign(m){
  m.box(0,0,0,.117,.747,.108,timber);
  m.box(0,.477,0,.817,.409,.126,oak);
  starShape(m,0,.676,.129,.176);
}
function furniture(m,v,kind){
  if(kind==='door'||kind==='window') {
    const door=kind==='door';
    m.box(0,0,0,.728,door ? 1.124 : .748,.119,timber);
    m.box(0,.072,.061,.614,door ? .988 : .619,.04,door?teal:sky);
    const y=door ? .759 : .383;
    m.box(0,y-.211,.09,.475,.422,.022,sky);
    m.box(0,y-.015,.109,.596,.046,.024,shell);
    m.box(0,y-(door ? .211 : .304),.109,.046,door ? .422 : .605,.024,shell);
    if(door)m.disc(.204,.377,.111,.062,honey);
    return;
  }
  const chair=kind==='chair', w=chair ? .597 : .934;
  m.box(0,.442,0,w,.107,.597,oak);
  for(const s of sides){
    for(const t of sides)m.box(s*(w/2-.093),0,t*.213,.084,.448,.085,timber);
  }
  if(chair)m.box(0,.527,-.26,w,.413,.093,palette.roof[v]);
}
function jar(m){
  m.puff(0,0,0,.338,.703,.318,'#96dcdb',8);
  m.post(0,.681,0,.244,.11,oak);
  for(const [x,y,z] of [[-.113,.412,.248],[.102,.244,.296],[.074,.522,.235]]) {
    m.post(x,y,z,.064,.084,honey,.061);
  }
}
function patch(m){
  m.box(0,0,0,.943,.11,.797,timber);
  for(const s of sides){
    m.post(s*.221,.096,0,.124,.219,'#ff9237',.155);
    for(const t of sides)m.puff(s*.221+t*.09,.276,0,.109,.166,.107,apple);
  }
}
function mailbox(m){
  m.post(0,0,0,.077,.534,timber);
  m.box(0,.397,0,.764,.419,.415,'#ed6681');
  m.panel(0,.604,.224,.464,.287,chalk);
  m.paint([[-.214,.739],[0,.59],[.214,.739]],.241,'#fec681');
  m.box(.286,.798,0,.041,.302,.042,ink);
  m.box(.371,.977,0,.177,.126,.043,berry);
}
function fair(m){
  m.box(0,0,0,.87,.554,.681,'#ffb84d');
  m.box(0,.005,.343,.312,.429,.054,berry);
  m.post(0,.542,0,.764,.421,purple,.041,4);
  for (let i=-2;i<=2;i++)m.post(i*.189,.489+Math.abs(i)*.021,.411,.068,.084,honey);
}
function balloon(m,v){
  m.box(0,0,0,.399,.241,.32,oak);
  for(const s of sides)m.box(s*.143,.217,0,.031,.391,.042,timber);
  m.puff(0,.513,0,.414,.863,.393,palette.roof[v],8);
  m.post(0,.831,0,.425,.105,shell,.408,8);
  m.post(0,1.361,0,.196,.054,honey,.144);
}
function rainbow(m) {
  // Each arc segment is a convex slice, suitable for triangle-fan tessellation.
  for(const [i,c] of [sky,honey,berry].entries()){
    const pt=(n,r)=>[Math.cos(n*Math.PI/6)*r,.09+Math.sin(n*Math.PI/6)*r];
    const r=.277+i*.092;
    for (let j=0;j<6;j++)m.relief([pt(j,r),pt(j,r+.092),pt(j+1,r+.092),pt(j+1,r)],0,.092,c);
  }
  for(const s of sides)m.post(s*.403,0,0,.172,.137,sky,.129);
}
function portal(m){
  m.post(0,0,0,.432,.092,slate,.391,8);
  m.relief(circle(0,.596,.458,.596,12),0,.185,purple);
  m.relief(circle(0,.607,.331,.446,12),0,.224,ink);
  starShape(m,0,.612,.168,.159);
}
function spring(m){
  m.post(0,0,0,.377,.125,teal);
  for(let i=0;i<3;i++)m.post(0,.151+i*.126,0,.209,.077,slate,.233);
  m.post(0,.504,0,.397,.133,sky,.424);
  m.post(0,.634,0,.324,.035,chalk);
}
function robot(m,v){
  for (const s of sides) {
    m.box(s*.154,0,0,.153,.219,.264,slate);
    m.box(s*.342,.248,0,.104,.327,.214,slate);
  }
  m.box(0,.173,0,.557,.583,.424,palette.roof[v]);
  m.box(0,.452,.216,.489,.251,.052,ink);
  for(const s of sides)m.disc(s*.117,.589,.259,.049,sky);
  starShape(m,0,.314,.254,.107);
  m.post(0,.747,0,.027,.189,ink);
  m.puff(0,.884,0,.088,.137,.083,honey);
}

const models = {
  bunny,tree,pine,bush,flower,carrot,mushroom,rock,crystal,grass,sand,path,
  house:cottage,farm:cottage,workshop:cottage,market,bridge,gate,
  clock:tower,lighthouse:tower,windmill:tower,
  star,quest,flag,lamp,fence,crate,chest:crate,gift:crate,boat,train,turtle,telescope,
  cloud,sign,door:furniture,window:furniture,table:furniture,chair:furniture,
  jar,patch,mailbox,fair,balloon,rainbow,portal,spring,robot,
};
const aliases = {
  player:'bunny', village:'house', 'turtle-bay':'turtle', 'firefly-forest':'jar',
  'floating-market':'boat', 'cloud-bridge':'bridge', 'wind-station':'train',
  'star-observatory':'telescope', 'harbor-dock':'boat', 'harbor-garden':'patch',
  'harbor-market':'market', 'harbor-rail':'train','harbor-post':'mailbox','harbor-fair':'fair',
};
for(const id of ['turtle-bay','firefly-forest','floating-market','cloud-bridge','wind-station','star-observatory'])
  aliases['gift-'+id]=aliases[id];
export const ISLAND_ASSET_ALIASES = Object.freeze(aliases);
export const ISLAND_ASSETS = Object.freeze(Object.keys(models));
// Keep the game's save colors in sync without importing any game runtime.
const paints = [null,'#ffd66d','#f6a6bd','#a8d8f0','#c5b5ee','#eea982','#f5edd8','#a8b5bd'];
function accent(name,v) {
  switch(name) {
    case 'tree': return palette.fruit[v];
    case 'flower': return palette.blossom[v];
    case 'mushroom': return v===0?berry:palette.blossom[v];
    case 'fence': case 'table': case 'bridge': case 'sign': case 'jar': return oak;
    case 'window': case 'spring': case 'rainbow': return sky;
    case 'turtle': case 'door': case 'telescope': return teal;
    case 'portal': case 'fair': return purple;
    case 'cloud': return chalk;
    case 'patch': return apple;
    case 'mailbox': return '#ed6681';
    default: return palette.roof[v];
  }
}
const cached = new Map();
const none = Object.freeze([]);
export function islandAsset(kind,{variant=0,paint=0}={}) {
  if(typeof kind!=='string')return none;
  const name=Object.hasOwn(aliases,kind)?aliases[kind]:kind;
  if(!Object.hasOwn(models,name))return none;
  const v=Number.isSafeInteger(variant)?(variant%4+4)%4:0;
  const tint=Number.isInteger(paint)&&paint>0&&paint<paints.length?paint:0;
  const key=name+':'+v+':'+tint;
  if(cached.has(key))return cached.get(key);
  const m=new Mesh();
  models[name](m,v,name);
  const surface=accent(name,v);
  for(const face of m.faces) {
    if(tint && face.color===surface)face.color=paints[tint];
    for (const point of face.vertices) Object.freeze(point);
    Object.freeze(face.vertices);
    Object.freeze(face);
  }
  cached.set(key,Object.freeze(m.faces));
  return m.faces;
}
