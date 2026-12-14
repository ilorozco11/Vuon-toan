// Static glTF 2.0 exporter for the garden. Uses only Node built-ins.
// Run: node scripts/export-island-assets.mjs NEW_OUTPUT_DIRECTORY
import {mkdir, writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {ISLAND_ASSETS, ISLAND_ASSET_ALIASES, islandAsset} from '../dist/island-assets.js';

const dest=resolve(process.argv[2] || 'island-asset-pack');
await mkdir(dest); // Do not overwrite a previous export.
await mkdir(join(dest,'models'));

function linear(hex) {
  return hex.slice(1).match(/../g).map(channel=>{
    const c=parseInt(channel,16)/255;
    return c<=.04045 ? c/12.92 : ((c+.055)/1.055)**2.4;
  });
}
function normal([x,y,z],[a,b,c],[u,v,w]) {
  const nx=(b-y)*(w-z)-(c-z)*(v-y),ny=(c-z)*(u-x)-(a-x)*(w-z),nz=(a-x)*(v-y)-(b-y)*(u-x);
  const length=Math.hypot(nx,ny,nz);
  if(!length) throw Error('Degenerate triangle');
  return [nx/length,ny/length,nz/length];
}
function bounds(vertices) {
  return [Math.min,Math.max].map(f=>[0,1,2].map(i=>f(...vertices.map(p=>Math.fround(p[i])))));
}
function integer(n){
  const data=Buffer.alloc(4);data.writeUInt32LE(n);return data;
}
function pad(data,fill=0){
  return Buffer.concat([data,Buffer.alloc((4-data.length%4)%4,fill)]);
}
// Portable: a single self-contained binary, with linear vertex colors and one
// matte material. Do not need textures, extensions or a particular game engine.
function encode(scene) {
  let bytes=0;
  const meshes=[],nodes=[],accessors=[],bufferViews=[],chunks=[],known=new Map();
  function accessor(values,type,limits={}) {
    const index=type==='SCALAR';
    const raw=index?new Uint16Array(values):new Float32Array(values);
    const data=pad(Buffer.from(raw.buffer));
    const bufferView=bufferViews.push({buffer:0,byteOffset:bytes,byteLength:raw.byteLength,target:index?34963:34962})-1;
    chunks.push(data);bytes+=data.length;
    return accessors.push({bufferView,componentType:index?5123:5126,count:index?values.length:values.length/3,type,...limits})-1;
  }
  for(const {name,model,translation,scale,rotation} of scene) {
    if(!known.has(name)){
      const points=[],normals=[],colors=[],indices=[];
      for(const {vertices,color} of model){
        const n=normal(...vertices),rgb=linear(color),base=points.length;
        for(const p of vertices){points.push(p);normals.push(...n);colors.push(...rgb)}
        for(let i=2;i<vertices.length;i++)indices.push(base,base+i-1,base+i);
      }
      if(!points.length || points.length>65535)throw Error('Invalid vertex count: '+name);
      const [min,max]=bounds(points);
      const attributes={POSITION:accessor(points.flat(),'VEC3',{min,max}),NORMAL:accessor(normals,'VEC3'),COLOR_0:accessor(colors,'VEC3')};
      const primitive={attributes,indices:accessor(indices,'SCALAR'),material:0};
      known.set(name,meshes.push({name,primitives:[primitive]})-1);
    }
    nodes.push({name,mesh:known.get(name),translation,scale,rotation});
  }
  const json=pad(Buffer.from(JSON.stringify({
    asset:{version:'2.0',generator:'Vuon Toan • Island Studio'},scene:0,scenes:[{nodes:nodes.map((_,i)=>i)}],
    nodes,meshes,materials:[{name:'Garden matte',pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:.92}}],
    accessors,bufferViews,buffers:[{byteLength:bytes}],
  })),32);
  return Buffer.concat([Buffer.from('glTF'),integer(2),integer(28+json.length+bytes),integer(json.length),
    Buffer.from('JSON'),json,integer(bytes),Buffer.from('BIN\0'),...chunks]);
}

const pack={
  name:'Vườn Toán • Đảo của bé',format:'glTF 2.0 binary',unit:'tile',up:'+Y',front:'+Z',
  pivot:'bottom-center',materials:'matte, linear COLOR_0, flat normals',
  aliases:ISLAND_ASSET_ALIASES,scene:'dao-cua-be.glb',models:[]
};
const exported=ISLAND_ASSETS.map(id=>[id,id,0]);
exported.push(['bunny-step-left','bunny',1],['bunny-step-right','bunny',2],['bunny-blink','bunny',3]);
for(const [name,id,variant] of exported){
  const model=islandAsset(id,{variant}), file='models/'+name+'.glb';
  const [min,max]=bounds(model.flatMap(f=>f.vertices));
  const dimensions=max.map((n,i)=>Number((n-min[i]).toFixed(4)));
  const triangles=model.reduce((sum,f)=>sum+f.vertices.length-2,0);
  pack.models.push({name,file,id,variant,dimensions,faces:model.length,triangles});
  await writeFile(join(dest,file),encode([{name,model}]));
}

// A small diorama, independent of user saves and of the app's navigation map.
function shoal() {
  const shape=[];
  function layer(r,y,h,base,top,side,n=12) {
    const ring=(depth,b)=>Array.from({length:n},(_,i)=>{
      const a=i*Math.PI*2/n;
      return [Math.sin(a)*r*b,depth,Math.cos(a)*r*b*.85];
    });
    const lo=ring(y,base),hi=ring(y+h,1);
    shape.push({vertices:hi,color:top},{vertices:[...lo].reverse(),color:side});
    for(let i=0;i<n;i++){
      const j=(i+1)%n;
      shape.push({vertices:[lo[i],lo[j],hi[j],hi[i]],color:side});
    }
  }
  layer(5.66,-1.02,.57,.959,'#45cdd4','#2ba5bd',16);
  layer(4.43,-.49,.267,.96,'#ffde8b','#de9c4c');
  layer(3.96,-.259,.259,.96,'#a6d965','#5eae51');
  return shape;
}
const scene=[{name:'garden-shoal',model:shoal()}];
function place(name,x,z,s=1,yaw=0,y=.002){
  scene.push({name,model:islandAsset(name),translation:[x,y,z],scale:[s,s,s],rotation:[0,Math.sin(yaw/2),0,Math.cos(yaw/2)]});
}
place('house',-.68,-1.32,1.38,.21);
place('windmill',1.69,-1.63,1.07,-.22);
place('tree',-2.21,-1.12,1.25);
place('tree',-2.65,-.21,1.04);
place('pine',-.057,-2.47,.97);
place('pine',-.82,-2.2,1.13);
place('pine',2.79,-.69,1.08);
place('bush',2.93,-.06,.91);
place('bush',-2.414,.422,.93);
for(let i=0;i<4;i++)place('path',-.418+.117*i,.123+i*.726,.856,.045*i);
place('quest',.617,.195,.94,.41);
place('bunny',-.128,1.491,1.18,.519,.068);
place('chest',1.427,.508,.896,-.404);
place('lamp',-.962,.634,.92);
place('market',-1.676,1.239,.848,.626);
place('flower',-.784,1.948,.931);
place('flower',.668,2.521,.7);
place('flower',.972,2.147,.583);
place('flower',-1.498,1.962,.795);
place('patch',1.827,1.326,.834,.347);
place('patch',2.541,1.089,.78,.347);
place('fence',2.837,.481,.882,.347);
place('fence',2.165,.735,.812,.347);
place('turtle',2.387,2.625,.987,.275,-.222);
place('crystal',-3.494,.81,.756,.103);
place('mushroom',-2.65,1.071,.74);
place('boat',-.654,4.066,1.276,-.225,-.445);
place('boat',4.373,.928,1.19,.448,-.445);
place('lighthouse',-3.876,-.597,.827,.454,-.222);
place('cloud',1.294,-.919,1.189,0,3.069);
place('cloud',-2.79,-.866,1.711,0,2.767);
place('balloon',-1.546,.443,.731,.31,2.833);
await writeFile(join(dest,pack.scene),encode(scene));
pack.sceneNodes=scene.length;
await writeFile(join(dest,'manifest.json'),JSON.stringify(pack,null,2)+'\n');
console.log(pack.models.length+' model files, '+pack.sceneNodes+' scene nodes in '+dest);
