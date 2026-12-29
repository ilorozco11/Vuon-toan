import {geometry} from '../island-geometry.js';
import {figure} from './figures.js';
import {footprint} from './life.js';
import {REGIONS} from './catalog.js';

const themes={
 companion:['#acd775','#7fb95f','tree','bush','flower'],
 city:['#b7d492','#83b778','market','house','lamp'],
 detective:['#d1b89c','#c19b79','clock','chest','lamp'],
 dino:['#99c886','#6d9861','pine','rock','dino'],
 ocean:['#7cdbd7','#3cbcbc','shell','fish','crystal'],
 space:['#9590cf','#686cb4','crystal','star','rocket'],
 park:['#b7df8c','#77c79a','fair','balloon','train']
};
const model=(g,id,x,h,z,size,turn=0,paint=0,winged=false,effect=0)=>
 g.mesh(figure(id,{paint,winged}),x,h,z,size,turn,effect);
const sky={dawn:'#ffda99',day:'#94e3ed',dusk:'#eeab95',night:'#203c63'};
function background(region,life){
 if(region==='space'||life.weather==='stars')return sky.night;
 if(life.weather==='rain'||life.weather==='fog')return '#a3c2ce';
 return sky[life.time];
}
function scenery(g,region,life){
 const [,,left,right,extra]=themes[region];
 for(const side of [-1,1]){
  model(g,left,side*4.5,0,-2,1.7);
  model(g,right,side*3.3,0,-2.6,1.2);
  model(g,extra,side*4.4,0,1,.8);
 }
 if(life.weather==='rainbow')model(g,'rainbow',0,1,-3,2.3);
 if(life.weather==='wind')model(g,'windmill',2.1,0,-3,1.3);
 if(life.weather==='snow'||life.weather==='rain'||life.weather==='stars'){
  for(let i=0;i<30;i++){
   const x=(i*73%97)/8-6,h=(i*47%79)/16;
   const wet=life.weather==='rain';
   g.top(x,h,-4,.045,wet?.25:.045,life.weather==='stars'?'#ffe589':'#ffffff',1,1);
  }
 }
}

// paintCargo projects an object at (x,h,z) to (cx+x*u,cy+(.64*z-.905*h)*u).
export function stageScene({width,height,top,bottom,region,life,friend,problem,draft,feature,items,festival,robot}){
 const g=geometry(),space=Math.max(90,height-top-bottom);
 const count=problem?.values.length||0;
 const cols=width>680?Math.min(6,count):Math.min(4,count);
 const rows=cols?Math.ceil(count/cols):0;
 const unit=Math.min(width/10.8,space/(rows===2?6.3:4.7),91);
 const cx=width/2,cy=top+space*.53;
 const [grass,dark]=themes[region];
 g.top(0,-.42,0,18,11,dark);
 g.top(0,-.04,0,5.7,4.8,life.weather==='snow'?'#f7f4ea':grass);
 scenery(g,region,life);
 const icon=feature||REGIONS.find(r=>r.id===region).asset;
 const pet=friend.kind;
 if(robot){
  const span=Math.max(3,Math.abs(robot.x),Math.abs(robot.y));
  const scale=3.2/span;
  for(let x=-span;x<=span;x++)for(let y=-span;y<=span;y++)
   g.top(x*scale,0,y*scale,.48*scale,.48*scale,x||y?(x+y)%2?'#f8f2dc':'#cfebea':'#ffd570');
  model(g,'robot',robot.x*scale,.01,-robot.y*scale,Math.min(1.1,scale*1.65),Math.PI-robot.angle*Math.PI/2);
 }else if(count){
  model(g,icon,-2.2,0,-2.7,1.2);
  if(pet)model(g,pet,2.1,0,-2.7,1,.3,friend.color,true);
 }else{
  model(g,icon,-.92,0,.9,1.85);
  if(pet&&pet!==icon)model(g,pet,1.12,0,.72,1.4,-.35,friend.color,friend.stage>=30);
  model(g,'bunny',2.4,0,.45,.85,-.55);
 }
 if(festival)for(let i=0;i<7;i++)model(g,'balloon',i-3,1.6,-2,.8,0,i+1,false,2);
 if(items&&!robot)items.forEach((item,i)=>model(g,item.kind,i-2,0,2.4,.78,0,item.paint||0));
 const pins=[];
 for(let i=0;i<count;i++){
  const row=Math.floor(i/cols),n=Math.min(cols,count-row*cols);
  const px=cx+((i%cols)-(n-1)/2)*Math.min((width-18)/n,135);
  const py=top+Math.min(space-55,space*(rows===1?.62:.29+row*.47));
  const x=(px-cx)/unit,z=(py-cy)/(.64*unit);
  const active=draft.flat().includes(i);
  g.top(x,0,z,.76,.83,active?'#ffca54':'#fcf1cb');
  const asset=problem.assets?.[i]||problem.asset||'crate';
  model(g,asset,x,.05,z,Math.min(1,space/(rows||1)/unit*.37),-.24,active?1:0);
  pins.push({x:px,y:py,i});
 }
 return {vertices:stageVertices(g),cx,cy,unit,pins,sky:background(region,life)};
}

export function landscape({width,height,top,bottom,region,life,buildings,cursor,vehicle,friend,position,actor=0}){
 const g=geometry(),cells=[],space=Math.max(100,height-top-bottom);
 const unit=Math.min(width/24,space/17,47)*(vehicle?1.58:1);
 const cx=width/2,cy=top+space*.53;
 const [light,dark]=themes[region];
 const dx=vehicle?position.x:7.5,dy=vehicle?position.y:7.5;
 const point=(x,y)=>[(x-dx-y+dy)*Math.SQRT1_2,(x-dx+y-dy)*Math.SQRT1_2];
 g.top(0,-.4,0,40,36,region==='space'?'#38346e':'#52bdcc');
 for(let x=0;x<16;x++)for(let y=0;y<16;y++){
  const [u,v]=point(x,y);
  const color=life.weather==='snow'?'#f4f9fd':(x+y)%2?light:dark;
  const mark=cursor&&footprint(cursor).some(([a,b])=>a===x&&b===y);
  g.face([[u-.7,0,v],[u,0,v+.7],[u+.7,0,v],[u,0,v-.7]],mark?(cursor.blocked?'#fa775b':'#ffdc59'):color);
  cells.push({x,y,px:cx+u*unit,py:cy+v*unit*.64});
 }
 const place=(kind,x,y,h,size,rotation=0,paint=0)=>{
  const [u,v]=point(x,y);
  model(g,kind,u,h,v,size,rotation*Math.PI/2+.78,paint,true);
 };
 for(const b of buildings){
  const span=footprint(b);
  const [endX,endY]=span.at(-1);
  place(b.kind,(b.x+endX)/2,(b.y+endY)/2,0,span.length>1?1.08:.69,b.rotation,b.paint);
 }
 if(cursor&&!cursor.blocked)place(cursor.kind,cursor.x,cursor.y,.24,.85,cursor.rotation,cursor.paint);
 if(vehicle){
  for(const [x,y] of [[1,1],[14,14],[1,14],[14,1],[8,8]])place('flag',x,y,0,.92);
  place(vehicle,position.x,position.y,position.z,1.3,0,friend.color);
  if(vehicle==='dragon')place('bunny',position.x,position.y,position.z+.7,.65);
 }else if(buildings.length){
  const paths=buildings.filter(b=>b.kind==='path'||b.kind==='bridge');
  const pos=paths.length?paths[actor%paths.length]:buildings[actor%buildings.length];
  place('bunny',pos.x,paths.length?pos.y:Math.min(15,pos.y+1),.12,.75);
 }
 return {vertices:stageVertices(g),unit,cx,cy,cells,sky:background(region,life)};
}

// The shared shader rotates around the island centre, not the scene origin.
function stageVertices(g){
 const vertices=g.array();
 for(let i=0;i<vertices.length;i+=7){
  vertices[i]+=11.5;
  vertices[i+2]+=11.5;
 }
 return vertices;
}
