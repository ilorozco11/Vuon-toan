// The old builder uses (x, y, z=height). Meshes use (x, up, z), centered on whole
// tiles. The projection is shared with the SVG editor so even fine face hits,
// manual layers and all saved camera transforms match in either presentation.
import {SIZE, groundLevel, MATERIALS, COLORS} from './creative.js';
import {project} from './island-scene.js';
import {islandAsset} from './island-assets.js';

export const home = {x:8,y:8};
// These are visual rewards, derived from completed quests. No extra inventory
// or persistent state; the build grid and the walkable height map never change.
export const regionalRewards = new Map([
  ['cloud-bridge', {effect:5,title:'Cầu Mây',message:'Mây đã nâng nhịp cầu!'}],
  ['wind-station', {effect:6,title:'Ga Tàu Gió',message:'Tàu vừa vào ga!'}],
  ['floating-market', {effect:7,title:'Chợ Nổi',message:'Thuyền đã cập bến!'}],
]);
export const landmarks = [
  {id:'house', label:'Nhà Thỏ', x:4,y:4, size:1.5, roof:1.75, task:'Ôn 3 câu'},
  {id:'farm', label:'Vườn rau', x:6,y:11, size:1.2, roof:1.9, task:'Nhân 2', skill:'mult2'},
  {id:'workshop', label:'Xưởng hình', x:11,y:6, size:1.28, roof:2.15, task:'Tìm hình', skill:'flatshapes'},
  {id:'clock', region:'wind-station', label:'Đồng hồ', x:16,y:11, size:1.23, roof:2.1, task:'Xem giờ',skill:'clock'},
  {id:'bridge', region:'cloud-bridge', label:'Cầu gỗ', x:10,y:15, size:1.62, roof:.78, task:'Đo độ dài',skill:'lengthcalc'},
  {id:'market', region:'floating-market', label:'Chợ nhỏ', x:13,y:14, size:1.16, roof:1.42, task:'Tính tiền',skill:'money'},
  {id:'lighthouse', label:'Bến tàu', x:19,y:8, size:1.35, roof:2.35, task:'Chọn đơn vị',skill:'measurechoice'},
  {id:'turtle-bay', label:'Vịnh Rùa', x:3,y:19, size:1.7, roof:.61, task:'Ghép đủ 10',skill:'pairs10'},
  {id:'firefly-forest', label:'Đom đóm', x:19,y:3, size:1.55, roof:.8, task:'Chia đều',skill:'div2'},
  {id:'star-observatory', label:'Đài sao', x:19,y:18, size:1.45, roof:.98,task:'Đếm sao',skill:'tally'}
];
const deltas=[[1,0],[0,1],[-1,0],[0,-1]];
const inside=(x,y)=> x>=0 && x<SIZE && y>=0 && y<SIZE;
const near=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
const noise=(x,y)=>Math.abs(((x*167+y*967)^(x*y*43))%211)/211;
const colorFor = Object.fromEntries(MATERIALS.map(([name,,color])=>[name,color]));

// Decorations in the promenade are scenery, not new save data. Never reserve
// space on the child's grid: their own blocks and toys always win.
export function terrain(world) {
  const height=Array.from({length:SIZE},(_,x)=>Array.from({length:SIZE},(_,y)=>groundLevel(x,y)));
  for (const key of Object.keys(world.voxels)) {
    const [x,y,z]=key.split(',').map(Number);
    height[x][y]=Math.max(z+1,height[x][y]);
  }
  return height;
}

// Four-neighbour steps. Rabbit can hop one block, never through a tower.
// A tap on a landmark approaches its doorway instead of hiding inside the mesh.
export function walkRoute(height, start, goal, approach=false) {
  if(!inside(goal.x,goal.y))return null;
  const queue=[{x:start.x,y:start.y,prev:-1}], seen=new Set([start.x*SIZE+start.y]);
  for(let i=0;i<queue.length;i++){
    const tile=queue[i];
    if(near(tile,goal)<=(approach?1:0)){
      const path=[];
      for(let j=i;j>=0;j=queue[j].prev){
        const {x,y}=queue[j];path.unshift({x,y,z:height[x][y]});
      }
      return path;
    }
    for(const [dx,dy] of deltas){
      const x=tile.x+dx,y=tile.y+dy,k=x*SIZE+y;
      if(!inside(x,y)||seen.has(k)||Math.abs(height[x][y]-height[tile.x][tile.y])>1)continue;
      seen.add(k);queue.push({x,y,prev:i});
    }
  }
  return null;
}

export function worldView(width,height,walk=true) {
  // Keep finger targets reasonably large on phones, and leave room under HUD.
  const scale=walk?Math.min(width/440,height/665,Math.max(width/1140,height/925),1.36):
    Math.min(width/500,height/480,Math.max(width/930,height/845),1.68);
  return {scale, width:width/scale,height:height/scale,cx:480,cy:walk?(height<500?395:420):400};
}

const vertexShader = `
attribute vec3 point, tint;
attribute float effect;
uniform vec4 view;
uniform vec4 pose;
uniform vec2 angle;
uniform vec2 center;
uniform float time;
uniform vec2 arrival;
varying lowp vec3 color;
void main(){
  vec3 p=point;
  float offset=0.;
  if(effect==1.) offset=.06*sin(time*1.8+p.x*.68+p.z*.63);
  if(effect==2.) offset=.08*sin(time*2.3+p.y);

  // Only one newly finished scene moves, and only for its first 1.35 s.
  if(effect>=5. && effect==arrival.x) {
    float left=1.-smoothstep(.0,1.,arrival.y);
    if(effect==5.) p.y-=.58*left;
    if(effect==6.) p.x-=1.55*left;
    if(effect==7.) { p.x+=1.23*left; p.y+=.17*sin(arrival.y*6.283185); }
  }

  vec2 d = p.xz - vec2(11.5);
  vec2 q = vec2(dot(angle,d),dot(vec2(-angle.y,angle.x),d))+vec2(11.5);
  float h=p.y+offset;
  if(effect==4.){
    vec2 local=vec2(p.x*pose.z+p.z*pose.y,p.z*pose.z-p.x*pose.y);
    q+=vec2(dot(angle,local-p.xz),dot(vec2(-angle.y,angle.x),local-p.xz));
    q+=center;
    h+=pose.x;
  }
  vec2 screen=vec2((q.x-q.y)*24.,(q.x+q.y)*12.-h*24.);
  gl_Position=vec4(screen*view.xy+view.zw,-(q.x+q.y+h)*.012,1.);
  color=tint;
}`;
const fragmentShader = `
precision mediump float;
varying lowp vec3 color;
void main(){gl_FragColor=vec4(color,1.);}`;

function compile(gl,kind,source) {
  const shader=gl.createShader(kind);
  gl.shaderSource(shader,source);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
  return shader;
}

function geometry(){
  const out=[];
  const face=(vertices,color,factor=1,effect=0)=>{
    const rgb=parseInt(color.slice(1),16),r=((rgb>>16)&255)*factor/255,g=((rgb>>8)&255)*factor/255,b=(rgb&255)*factor/255;
    for(let i=2;i<vertices.length;i++)
      for(const p of [vertices[0],vertices[i-1],vertices[i]])out.push(...p,r,g,b,effect);
  };
  const top=(x,y,z,w,d,color,factor=1,effect=0)=>{
    face([[x-w,y,z-d],[x-w,y,z+d],[x+w,y,z+d],[x+w,y,z-d]],color,factor,effect);
  };
  function cube(x,y,z,color,base,hidden=[],side=color){
    const l=x-.5,r=x+.5,b=z-.5,f=z+.5;
    if(!hidden[4])top(x,y,z,.5,.5,color);
    if(!hidden[0])face([[r,base,b],[r,y,b],[r,y,f],[r,base,f]],side,.73);
    if(!hidden[1])face([[r,base,f],[r,y,f],[l,y,f],[l,base,f]],side,.89);
    if(!hidden[2])face([[l,base,f],[l,y,f],[l,y,b],[l,base,b]],side,.76);
    if(!hidden[3])face([[l,base,b],[l,y,b],[r,y,b],[r,base,b]],side,.86);
  }
  function model(kind,x,y,z,scale=1,turn=0,variant=0,effect=0,paint=0){
    const c=Math.cos(turn),s=Math.sin(turn);
    for(const {vertices,color} of islandAsset(kind,{variant,paint})){
      const pts=vertices.map(([u,h,v])=>[x+(u*c+v*s)*scale,y+h*scale,z+(v*c-u*s)*scale]);
      const [a,b,d]=pts;
      const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2];
      const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
      const light=(ny*.84+nz*.46-nx*.28)/(Math.hypot(nx,ny,nz)||1);
      face(pts,color,.83+.22*light,effect);
    }
  }
  function shadow(x,y,z,w,d,color,effect=0){
    face(Array.from({length:10},(_,i)=>{
      const t=i*Math.PI/5;
      return [x+Math.cos(t)*w,y,z+Math.sin(t)*d];
    }),color,1,effect);
  }
  return {top,cube,shadow,model,array:()=>new Float32Array(out)};
}

// The little scenes share one vertex buffer with the terrain. Keep their
// animation IDs separate from water, the house star and the walking rabbit.
function completedScene(mesh,region,x,y,z,size) {
  const {model,top}=mesh, {effect}=regionalRewards.get(region);
  if(region==='cloud-bridge'){
    model('bridge',x,z+.62,y,size,0,3,effect);
    for(const end of [-1,1])model('cloud',x+end*1.22,z+.04,y,1.45,0,0,effect);
  }else if(region==='wind-station'){
    // Station clock and a narrow-gauge platform.
    model('clock',x-.89,z+.02,y-.66,.87);
    for(let i=-4;i<=4;i++)top(x+.55+i*.4,z+.04,y-.2,.1,.5,'#a2794d');
    for(const side of [-1,1])top(x+.55,z+.06,y-.2+side*.29,1.85,.05,'#575568');
    model('train',x+.9,z+.07,y-.2,1.61,0,0,effect);
  }else{
    // The stall becomes a floating market on a small pool.
    top(x-.1,z+.03,y-.13,1.43,.8,'#60cfd5');
    top(x-.1,z+.04,y-.13,1.26,.65,'#2aafc4');
    for(let i=0;i<3;i++)top(x-1.05+i*.84,z+.06,y+.28,.2,.028,'#b2fff2');
    model('crate',x-1.23,z+.07,y-.3,.7);
    model('boat',x+.13,z+.07,y-.05,1.76,0,2,effect);
  }
}

function buildMesh(world,heights,walk,earned,completed) {
  const mesh=geometry(), {cube,top,model}=mesh;
  const isCloud=world.id==='world-2', isAutumn=world.id==='world-3';
  const grass=isCloud?['#a3dbb6','#a6dfba','#97d7ad']:isAutumn?['#edc473','#e9bc6d','#f3c87a']:['#9fdb6a','#a9df70','#98d568'];
  const water=isCloud?'#9cccf8':isAutumn?'#46bfc0':'#39b9c6';
  const blocked=new Set(world.objects.map(o=>o.x*SIZE+o.y));
  const free=(x,y)=>!blocked.has(x*SIZE+y)&&heights[x][y]===groundLevel(x,y);
  // Ocean with irregular shallows, tiny crests and three bands of beach.
  top(12,-1.5,12,90,90,water);
  for(let x=-10;x<SIZE+10;x++)for(let y=-10;y<SIZE+10;y++){
    const n=noise(x,y),edge=Math.max(-x,-y,x-SIZE+1,y-SIZE+1);
    if(edge>0){
      const waves=.7*Math.sin(x*.46+y*.84)+.4*Math.sin(x*1.3-y*.93);
      if(edge<3.8+waves)top(x,-1.49,y,.51,.51,isCloud?'#c4ecff':'#48cbd0');
      if(edge<2.6+waves)top(x,-1.46,y,.51,.51,isCloud?'#d6efff':'#71dbcf');
      if(edge===1&&n+waves>.47){
        cube(x,-.54,y,'#f5d793',-1.52,[],'#d1ab71');
        if(n>.66)model('rock',x,-.53,y,.88);
      }
      if(n<.17){
        top(x,-1.32,y,.16+n*2,.033,'#dafbfa',1,1);
        top(x+.16,-1.3,y+.21,.09+n,.028,'#8ceff3',1,1);
      }
      continue;
    }
    const z=groundLevel(x,y),border=Math.min(x,y,SIZE-x-1,SIZE-y-1);
    const shore=border<=.75+n, trail=walk&&((Math.abs(x-y)<2&&x>=4&&x<14)||
      (Math.abs(x+y-16)<2&&x>=4&&x<12)||
      (Math.abs(x+y-25)<2&&x>=10&&x<16)||
      (Math.abs(x-y-5)<1&&x>10&&x<16)||
      (Math.abs(x-y+5)<1&&y>10&&y<16));
    const color=shore?'#ffe099':trail?'#f5d795':z===3?'#f0f9ef':z?'#86bb75':grass[Math.floor(n*3)];
    const hidden=deltas.map(([dx,dy])=>inside(x+dx,y+dy)&&groundLevel(x+dx,y+dy)>=z);
    cube(x,z,y,color,-1.5,hidden,shore?'#e3a766':'#bc8956');
    if(hidden.includes(false)&&!shore)cube(x,z-.012,y,color,z-.25,[...hidden,true],'#82b65b');
    // A broken tessellation in walk mode, a careful unobtrusive grid in build.
    if(!walk) {
      top(x+.485,z+.008,y,.015,.5,color,.88);
      top(x,z+.008,y+.485,.5,.015,color,.88);
    }
    if(n<.42 && free(x,y)){
      top(x-.23,z+.016,y+.16,.105,.06,color,.9);
      top(x+.12,z+.016,y-.08,.06,.055,color,1.06);
    }
    if(!free(x,y)||trail||shore||landmarks.some(k=>near(k,{x,y})<3))continue;
    if(walk&&completed.has('floating-market')&&x>=13&&x<=16&&y>=15&&y<=17)continue;
    if(!walk){
      if(border===2&&n>.75)model('grass',x,z+.04,y,.52,n);
      continue;
    }
    if(n>.845) {
      top(x+.12,z+.02,y+.07,.42,.39,color,.79);
      model(z?'pine':n>.95?'tree':'bush',x,z+.025,y,.88+n*.21,n,Math.floor(n*47)%3);
    } else if(n<.046) model('flower',x,z,y,.75,0,(x+y)%4);
    else if(n>.58 && n<.61)model('rock',x,z,y,.72);
  }
  const sides=[...deltas.map(([x,y])=>[x,y,0]),[0,0,1]];
  for(const [key,b] of Object.entries(world.voxels)){
    const [x,y,z]=key.split(',').map(Number);
    const covered=sides.map(([dx,dy,dz])=>!!world.voxels[[x+dx,y+dy,z+dz]]);
    if(covered.every(Boolean))continue;
    const color=b.painted||b.color?COLORS[b.color]:colorFor[b.material];
    cube(x,z+1,y,color,z,covered,b.material==='grass'&&!b.painted?'#bd8658':color);
    if(!covered[4]){
      top(x,z+1.01,y,.465,.465,color,1.045);
      top(x-.15,z+1.018,y+.15,.085,.07,color,.88);
      top(x+.19,z+1.018,y-.16,.12,.055,color,.89);
    }
    if(b.material==='grass'&&!b.painted)cube(x,z+.99,y,color,z+.78,[...covered.slice(0,4),true]);
  }
  for(const o of world.objects){
    top(o.x,o.z+.015,o.y,.4,.33,'#72a354');
    model(o.kind,o.x,o.z+.02,o.y,1,o.rotation*Math.PI/2,o.setting,0,o.color);
  }
  if(walk){
    for(const point of landmarks){
      const {id,x,y,size}=point;
      const floor=heights[x][y];
      const footprint=['house','farm','workshop'].includes(id)?.94:.48;
      mesh.shadow(x+.15,floor+.02,y+.08,size*footprint,size*footprint*.86,
        id==='star-observatory'?'#c2dacc':id==='house'||id==='lighthouse'?'#d7b666':'#82b657');
      const complete=point.region&&completed.has(point.region);
      if(!complete)model(id,x,floor+.035,y,size,0,0);
      if(complete)completedScene(mesh,point.region,x,y,floor,size);
      if(id==='farm'){
        for(let i=0;i<3;i++)model('carrot',x+i-1,floor+.03,y+1.35,.73,.66,i);
        model('fence',x-1.5,floor+.03,y,.95,Math.PI/2);
      }
      if(id==='workshop')model('crate',x+1.4,floor+.03,y+.5,.94);
      if(earned && id==='house')model('star',x,heights[x][y]+3.55,y,.76,.65,0,2);
    }
    // Each earned building project adds another sprout along the route.
    for(let n=0;n<earned;n++){
      const x=4+n%6,y=13+Math.floor(n/6);
      if(free(x,y))model('carrot',x,heights[x][y],y,.79,.65,n%3);
    }
  }
  model('boat',-3,-1.39,3,1.8,.7,0,1);
  model('boat',3,-1.39,-3,1.45,-.42,1,1);
  model('boat',15,-1.39,-2,1.46,-.6,1,1);
  return mesh.array();
}

// One GL context per island visit. All scenery is a single static draw and
// only the rabbit's transform moves. No external assets or network requests.
export function createIslandView(onLoss){
  if(!globalThis.document?.createElement||!window.requestAnimationFrame)return null;
  const canvas=document.createElement('canvas');
  canvas.className='island-mesh';canvas.setAttribute('aria-hidden','true');
  let gl;
  try {
    gl=canvas.getContext('webgl',{alpha:false,antialias:true,powerPreference:'low-power'});
    if(!gl)return null;
    const program=gl.createProgram();
    const vs=compile(gl,gl.VERTEX_SHADER,vertexShader),fs=compile(gl,gl.FRAGMENT_SHADER,fragmentShader);
    gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
    const loc=name=>gl.getUniformLocation(program,name);
    const uniforms=Object.fromEntries(['view','pose','angle','time','center','arrival'].map(k=>[k,loc(k)]));
    const attributes=['point','tint','effect'].map(name=>gl.getAttribLocation(program,name));
    const buffers=[gl.createBuffer(),gl.createBuffer()],counts=[0,0];
    const upload=(i,data)=>{
      counts[i]=data.length/7;
      gl.bindBuffer(gl.ARRAY_BUFFER,buffers[i]);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
    };
    const draw=i=>{
      gl.bindBuffer(gl.ARRAY_BUFFER,buffers[i]);
      attributes.forEach((loc,index)=>{
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc,index===2?1:3,gl.FLOAT,false,28,index*12);
      });
      gl.drawArrays(gl.TRIANGLES,0,counts[i]);
    };
    const hero=geometry();
    hero.shadow(0,.022,0,.47,.36,'#bba464',4);
    hero.model('bunny',0,0,0,1.5,0,0,4);
    upload(1,hero.array());
    let stage=null,world,walking,heights,reduced=false,focus,camera,actor;
    let frame=0,previous=0,journey=null,sceneKey,version,earnings,lastWorld;
    let firstEffect=0,arrivedAt=0;
    function stop(){cancelAnimationFrame(frame);frame=0;journey=null;stage=null;}
    function lost(){stop();onLoss()}
    canvas.addEventListener('webglcontextlost',lost);
    function dispose(){
      stop();canvas.removeEventListener('webglcontextlost',lost);
      for(const buffer of buffers)gl.deleteBuffer(buffer);
      gl.deleteProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
    function attach(node,options){
      const {data,walk,position,revision,done}=options;
      stage=node;world=data;actor=position;reduced=options.reduced;
      if(lastWorld!==world||sceneKey!==walk||version!==revision||earnings!==done){
        heights=terrain(world);
        upload(0,buildMesh(world,heights,walk,done,options.completed));
        lastWorld=world;sceneKey=walk;version=revision;earnings=done;
      }
      firstEffect=!reduced&&walk?regionalRewards.get(options.reward)?.effect||0:0;
      arrivedAt=performance.now();
      walking=walk;actor.z=heights[actor.x][actor.y];
      stage.prepend(canvas);
      refresh();
    }
    function refresh(){
      if(!stage)return;
      const w=stage.clientWidth,h=stage.clientHeight;
      if(!w||!h)return;
      const dpr=Math.min(2,window.devicePixelRatio||1);
      const iw=Math.round(w*dpr),ih=Math.round(h*dpr);
      if(canvas.width!==iw||canvas.height!==ih){canvas.width=iw;canvas.height=ih;gl.viewport(0,0,iw,ih)}
      camera=world.camera;focus=worldView(w,h,walking);
      const {cx,cy,width,height}=focus;
      const svg=stage.querySelector('svg');
      svg.setAttribute('viewBox', [cx-width/2,cy-height/2,width,height].join(' '));
      const {zoom,rotation,panX,panY}=camera;
      const a=-rotation*Math.PI/2;
      gl.uniform2f(uniforms.angle,Math.cos(a),Math.sin(a));
      gl.uniform4f(uniforms.view,2*zoom/width,-2*zoom/height,
        (480+panX-cx)*2/width,(cy-310-panY+(310-169)*zoom)*2/height);
      if(walking){
        // Labels are laid out anew after every camera move. Prefer above roofs,
        // but keep text out of the HUD and don't stack names on small devices.
        const placed=[];
        const atPhone=w<600, low=h<500;
        for(const el of stage.parentElement.querySelectorAll('[data-landmark]')){
          const point=landmarks.find(m=>m.id===el.dataset.landmark);
          const {x,y}=point,p=project(x,y,heights[x][y]-1,rotation);
          const left=(p.x-480)*zoom+480+panX-cx,top=(p.y-310)*zoom+310+panY-cy;
          const u=w/2+left*focus.scale,foot=h/2+top*focus.scale;
          const v=foot-24*point.roof*point.size*zoom*focus.scale-5;
          const half=atPhone?39:48;
          const candidates=[[u,v],[u-62,v+22],[u+62,v+22],[u,foot+44],[u-66,foot+6],[u+66,foot+6]];
          if(point.id==='market')candidates.unshift([u,v-7]);
          if(point.id==='star-observatory')candidates.unshift([u+(atPhone?37:60),v+8]);
          if(point.id==='house'&&low)candidates.unshift([u,foot-39]);
          const ok=([cx,cy])=>cx>half&&cx<w-half&&cy>(low?50:99)&&cy<h-(low?76:160)&&
            !(cx>w-80&&cy<166)&&!(cx<215&&cy<96)&&
            !placed.some(([ox,oy])=>Math.abs(cx-ox)<2*half+2&&Math.abs(cy-oy)<42);
          const slot=candidates.find(ok);
          // Landscape phones use six central pins. All locations stay one
          // tap away in the journal list, including any off-screen marker.
          const sparse=low&&w<940&&['market','star-observatory','firefly-forest','lighthouse'].includes(point.id);
          el.hidden=(sparse&&el.getAttribute('aria-pressed')!=='true')||!slot||u<0||u>w||foot<38||foot>h-65;
          if(!el.hidden){
            const [px,py]=slot;placed.push(slot);
            el.style.left=px+'px';el.style.top=py+'px';
            el.style.setProperty('--pin-x',Math.max(-16,Math.min(16,u-px))+'px');
          }
        }
      }
      paint(performance.now());
    }
    function paint(now){
      if(!stage||!focus||!stage.isConnected||gl.isContextLost())return;
      previous=now;
      let {x,y,z}=actor,yaw=Math.PI/4-world.camera.rotation*Math.PI/2;
      if(journey){
        const {path,start,arrive}=journey;
        const step=Math.max(0,(now-start)/Math.min(155,2000/path.length));
        if(step>=path.length-1){
          Object.assign(actor,path.at(-1));journey=null;stage.querySelector('[data-route]')?.remove();
          arrive();return;
        }
        const a=path[Math.floor(step)],b=path[Math.floor(step)+1],f=step%1;
        const dx=b.x-a.x,dy=b.y-a.y;
        x=a.x+dx*f;y=a.y+dy*f;z=a.z+(b.z-a.z)*f+.35*Math.sin(f*Math.PI);
        yaw=Math.atan2(dx,dy);
        Object.assign(actor,a);
      } else if(!reduced)z+=.035*(1+Math.sin(now/440));
      gl.clearColor(.32,.8,.86,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      const progress=Math.min(1,(now-arrivedAt)/1350);
      gl.uniform2f(uniforms.arrival,progress<1?firstEffect:0,progress);
      gl.uniform1f(uniforms.time,reduced?0:now/1000);
      gl.uniform4f(uniforms.pose,z,Math.sin(yaw),Math.cos(yaw),1);
      const angle=-camera.rotation*Math.PI/2,c=Math.cos(angle),s=Math.sin(angle);
      gl.uniform2f(uniforms.center,x*c+y*s,y*c-x*s);
      draw(0);
      if(walking){
        // Keep the explorer visible when crossing a tall plant or walking behind a roof.
        gl.clear(gl.DEPTH_BUFFER_BIT);draw(1);
      }
      if(!reduced&&!frame&&!document.hidden)frame=requestAnimationFrame(tick);
    }
    function tick(now){
      frame=0;
      if(!stage||!stage.isConnected||document.hidden)return;
      const moving=journey||(firstEffect&&now-arrivedAt<1400);
      if(now-previous>=(moving?30:90))paint(now);
      else frame=requestAnimationFrame(tick);
    }
    function go(point,approach,arrive){
      if(!walking||!heights)return false;
      const path=walkRoute(heights,actor,point,approach);
      if(!path)return false;
      const map=stage.querySelector('[data-camera-world]');
      map?.querySelector('[data-route]')?.remove();
      if(!reduced&&path.length>1){
        const points=path.map(tile=>{
          const p=project(tile.x,tile.y,tile.z-1,world.camera.rotation);
          return [p.x,p.y].join(',');
        }).join(' ');
        map?.insertAdjacentHTML('beforeend',`<polyline data-route="" points="${points}" fill="none" pointer-events="none" stroke="#fff9cb" stroke-width="6" stroke-linecap="round" stroke-dasharray=".1 12"/>`);
      }
      if(journey){
        if(near(journey.path.at(-1),path.at(-1))===0)return true;
        journey=null;
      }
      if(reduced||path.length<2){Object.assign(actor,path.at(-1));arrive()}
      else {journey={path,start:performance.now(),arrive};paint(performance.now())}
      return true;
    }
    return {attach,stop,dispose,go,refresh};
  } catch {
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return null;
  }
}
