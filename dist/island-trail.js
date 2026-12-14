import {home,landmarks,createIslandView} from './island-world.js';
import {project} from './island-scene.js';

export function createTrail(onLoss) {
  let view=createIslandView(()=>{view=null;onLoss()});
  const actions={house:'Ôn 3 câu',farm:'Học hôm nay',workshop:'Vào xưởng',lighthouse:'Xem bến tàu'};
  const action=region=>actions[region.id]||region.label;
  let flat=false,revision=0,walking=!!view,place=null,stage=null,actor=null;
  const mesh=()=>!!view&&!flat;
  const roam=()=>mesh()&&walking;
  const stop=()=>{view?.stop();stage=null};
  function mode(walk){walking=walk;place=null;stop()}
  function toggle(){
    if(!view)return;
    flat=!flat;
    if(flat)mode(false);
  }
  function mount(node,world,ui,done,reduced) {
    if(!mesh()||!node)return;
    actor=ui.rabbit??={...home};
    stage=node;
    stage.dataset.rabbit=[actor.x,actor.y].join(',');
    view.attach(stage,{data:world,position:actor,walk:walking,revision,done,reduced});
  }
  function centre(world,x,y,z) {
    const c=world.camera,p=project(x,y,z-1,c.rotation);
    c.panX=Math.max(-800,Math.min(800,(480-p.x)*c.zoom));
    c.panY=Math.max(-800,Math.min(800,90+(310-p.y)*c.zoom));
  }
  function walk(world,point,destination){
    if(!roam()||!stage)return;
    const region=destination||landmarks.find(m=>m.x===point.x&&m.y===point.y);
    const message=stage.parentElement.querySelector('.trail-message');
    const say=text=>{if(message)message.textContent=text};
    const update=()=>{
      stage.dataset.rabbit=[actor.x,actor.y].join(',');
      place=region;
      const target=stage.parentElement.querySelector('.trail-action');
      if(target){
        target.hidden=!region;
        if(region)target.textContent=action(region)+' →';
      }
      say(region?'Đến nơi rồi!':'Chạm tên để khám phá');
      const p=project(actor.x,actor.y,actor.z-1,world.camera.rotation);
      const c=world.camera,svg=stage.querySelector('svg');
      const rect=svg.getBoundingClientRect(),m=svg.getScreenCTM();
      const x=(480+(p.x-480)*c.zoom+c.panX)*m.a+m.e-rect.x;
      const y=(310+(p.y-310)*c.zoom+c.panY)*m.d+m.f-rect.y;
      if(x<45||x>rect.width-45||y<145||y>rect.height-165)centre(world,actor.x,actor.y,actor.z);
      sync(world);view.refresh();
    };
    stage.parentElement.querySelector('.trail-action').hidden=true;
    place=null;
    say(region?'Đến '+region.label+'…':'Thỏ đang đi…');
    if(!view.go(point,!!region,update))say('Dốc cao quá. Chọn ô khác nhé!');
  }
  function sync(world) {
    const c=world.camera;
    stage?.querySelector('[data-camera-world]')?.setAttribute('transform',
      `translate(${c.panX} ${c.panY}) translate(480 310) scale(${c.zoom}) translate(-480 -310)`);
  }
  function step(world,key){
    if(!roam()||!stage)return;
    const dirs=[[0,-1],[1,0],[0,1],[-1,0]];
    const index=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].indexOf(key);
    const [dx,dy]=dirs[(index-world.camera.rotation+4)%4];
    const point={x:actor.x+dx,y:actor.y+dy};
    walk(world,point,null);
  }
  function reset(world) {
    if(actor)Object.assign(actor,home);
    place=null;
    Object.assign(world.camera,{zoom:1,rotation:0,panX:0,panY:0});
  }
  function controls(){
    if(!view)return '';
    return `<div class="trail-controls" role="group" aria-label="Chế độ đảo">
      ${mesh()?`<button data-act="trail-walk" aria-pressed="${walking}">Đi dạo</button>
      <button data-act="trail-build" aria-pressed="${!walking}">Xây</button>`:''}
      <button data-act="trail-view" aria-label="Chuyển sang ${flat?'3D':'2D'}">${flat?'3D':'2D'}</button>
      ${roam()?'<button data-act="trail-home" aria-label="Đưa Thỏ về đường mòn">⌂</button>':''}
    </div>
    ${roam()?`<div class="trail-pins" aria-label="Địa điểm trên đảo">${landmarks.map(m=>
      `<button type="button" data-act="trail-mark" data-landmark="${m.id}" aria-label="Đi tới ${m.label}"><span>${m.label}</span></button>`
    ).join('')}</div>
    <div class="trail-prompt">
      <span class="trail-message" role="status">${place?'Đến nơi rồi!':'Chạm đất để đi · Chạm tên để ghé thăm'}</span>
      <button class="trail-action" data-act="trail-interact" ${place?'':'hidden'}>${place?action(place)+' →':''}</button>
    </div>`:''}`;
  }
  return {mesh,roam,mode,toggle,stop,walk,reset,step,controls,mount,refresh:()=>view?.refresh(),
    mark:id=>landmarks.find(m=>m.id===id),destination:()=>place?.id,
    dirty:()=>revision++,dispose:()=>view?.dispose()};
}
