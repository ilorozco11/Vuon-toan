import {nextSemesterLesson} from './semester.js';
import {lessons} from './content.js';
import {harborCompassLabel} from './harbor-ui.js';
import {explorationMarkup} from './exploration-ui.js';
import {explorationRegion, allLights} from './island-exploration.js';
import {mountWorkshop} from './workshop-ui.js';
import {SIZE,HEIGHT,groundLevel,MATERIALS,COLORS,COLOR_NAMES,TOYS,DECOR,IDEAS,isToy,unlockedToys,buildAccess,missionPassed,rewardMission,rewardName,rewardsForMission,emptyWorld,objectAt,cellKey,editWorld,history,rememberEdit,undoEdit,redoEdit,traceRun,dailyIdeas} from './creative.js';
import {MISSIONS,REGIONS,islandUnlocked} from './island.js';
import {regionalRewards} from './island-world.js';
import {createTrail,trailIcon} from './island-trail.js';
import {sceneSVG,ghostSVG,objectArt,escapeXML as esc} from './island-scene.js';
const sessions=new WeakMap();
const names=Object.fromEntries([...TOYS.map(t=>[t.id,t.name]),...DECOR.map(d=>[d[0],d[1]]),...MATERIALS.map(d=>[d[0],d[1]])]);
function materialGroup(id) {
 if(['lava','tnt','obsidian','glowstone','coal','iron','water'].includes(id))return 'Đặc biệt';
 if(['wood','oak','birch','brick','glass','sandstone','cobble'].includes(id))return 'Xây dựng';
 return 'Tự nhiên';
}
const toolLabels=[['select','↖','Chọn'],['place','▧','Xây'],['paint','◉','Sơn'],['erase','⌫','Gỡ'],['copy','▣','Chép'],['link','⌁','Nối'],['hand','✋','Kéo']];
const button=(label,action,attrs='',cls='')=>`<button type="button" class="${cls}" data-act="${action}" ${attrs}>${label}</button>`;
function positionInspector(inspector,anchor){
 const a=anchor.getBoundingClientRect(),box=inspector.getBoundingClientRect();
 const maxLeft=window.innerWidth-box.width-8,maxTop=Math.max(70,window.innerHeight-box.height-150);
 let left=a.right+12<=maxLeft?a.right+12:a.left-box.width-12;
 let top=Math.max(70,Math.min(maxTop,a.top));
 // WebKit hit-tests the compatibility click after pointerup. Keep newly
 // mounted command buttons off the selected face when neither side fits.
 if(left<8){
  const above=a.top-box.height-16,below=a.bottom+16;
  if(above>=70||below<=maxTop){
   left=(a.left+a.right-box.width)/2;
   top=above>=70?Math.min(above,maxTop):Math.max(70,below);
  }
 }
 Object.assign(inspector.style,{left:Math.max(8,Math.min(maxLeft,left))+'px',top:top+'px',right:'auto',bottom:'auto'});
}

export function mountIsland(root,island,api){
 let editEffect=null;
 let workshopDispose=null;let session=sessions.get(island);if(!session){session={histories:{},worldUI:{}};sessions.set(island,session)}
 let world=island.worlds.find(w=>w.id===island.activeWorldId),disposed=false,timer=null,audioContext=null,gesture=null,frame=null,pointers=new Map(),pinch=null;
 const defaults=()=>({layer:0,mode:'place',palette:'blocks',material:'grass',kind:null,color:0,painted:false,rotation:0,setting:0,point:null,selectedId:null,portalFirst:null,linkFrom:null,tab:'build',idea:null,rewardTarget:null,manualLayer:false});
 let regionId=api.explorationRegion||null,voyage=false;
 let hudPanel=null,confirmPlacement=false,cameraOpen=false;let ui=session.worldUI[world.id]||(session.worldUI[world.id]=defaults()),run=null,preview=null,notice='Chọn vật liệu, rồi chạm để xây. Kéo để nhìn quanh.',saved=session.saved??true;
 let celebration=api.questReward;
 const returning=regionalRewards.has(celebration);
 const completed=new Set(api.specialCompleted||[]);
 if(returning)completed.add(celebration);
 const trail=api.creativeDirect?createTrail(()=>{if(!disposed){stop();onPointerCancel();render()}},island,[...completed]):null;
 if(!returning&&(api.openBuild||api.focusReward||api.focusToy))trail?.mode(false);
 const mesh=()=>!!trail?.mesh();
 const roaming=()=>mesh()&&trail.roam();
 const slots=()=>{const items=MATERIALS.slice(0,6);if(!ui.kind&&!items.some(([id])=>id===ui.material))items[5]=MATERIALS.find(([id])=>id===ui.material);return items};
 if(api.openBuild)ui.tab='build';
 if(api.openExploration)ui.tab='explore';
 if(buildAccess(island,api.getHarbor?.()).decor.includes(api.focusReward)){
  Object.assign(ui,{tab:'build',kind:api.focusReward,palette:'decor',color:0,mode:'place',rotation:0,setting:0,point:null,portalFirst:null});
  notice='Chọn một chỗ để đặt món quà của bé.';
  if(api.focusReward.startsWith('harbor-')){
   const model=api.focusPlaced&&world.objects.find(object=>object.kind===api.focusReward);
   hudPanel=model?'inspect':'inventory';
   if(model){Object.assign(ui,{mode:'select',selectedId:model.id,point:{x:model.x,y:model.y,z:model.z}});notice='Đây là mô hình bé đã mang về từ làng.'}
  }
 }
 if(api.openWorkshop)ui.tab='workshop';if(api.focusReward&&buildAccess(island).materials.includes(api.focusReward)){Object.assign(ui,{kind:null,material:api.focusReward,painted:false,palette:'blocks',mode:'place',point:null});notice='Khối mới đã mở. Chọn ô trống để bắt đầu xây nhé!';if(api.creativeDirect&&!session.helpDone){hudPanel='help';session.guideStep='choose'}}if(api.focusToy&&unlockedToys(island).includes(api.focusToy)){Object.assign(ui,{kind:api.focusToy,palette:'toys',mode:'place',setting:0,rotation:0,portalFirst:null,point:null});notice='Đồ chơi mới đã sẵn sàng. Chọn một ô trống để đặt nhé!'}
 if(returning)ui.tab='build';
 const reduced=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const h=()=>session.histories[world.id]||(session.histories[world.id]=history());
 const currentObject=()=>world.objects.find(o=>o.id===ui.selectedId);
 const allowed=()=>unlockedToys(island);
 const access=()=>buildAccess(island,api.getHarbor?.());
 const hasReward=id=>Object.values(access()).some(ids=>ids.includes(id));
 function persist(){saved=api.save()!==false;session.saved=saved;return saved}
 function stop(){clearTimeout(timer);timer=null;run=null;if(audioContext){audioContext.close().catch(()=>{});audioContext=null}}
 function commit(action){try{const queuedReward=action.type==='object'&&api.getHarbor?.().rewardQueue.includes(action.kind);
  const target=queuedReward?structuredClone(world):world;
  const edit=editWorld(target,action,access());
  if(queuedReward&&(!edit||!api.commitHarborReward(world,target,action.kind)))throw Error('Chưa lưu được mô hình. Bé thử đặt lại nhé.');
  if(queuedReward)Object.assign(world,target);if(rememberEdit(h(),edit)){if(['block','object','erase'].includes(action.type))buildSound(action.type);trail?.dirty();const savedEdit=queuedReward||persist();if(savedEdit&&action.type==='block'&&session.guideStep)session.guideStep='undo';if(savedEdit&&!reduced())editEffect={spark:['object','block'].includes(action.type)?action.position:null,falls:edit.falls,blast:action.type==='detonate'?action.position:null};notice=savedEdit?'Đã lưu công trình. Bé thử thêm điều gì nữa?':'Chưa lưu được công trình. Bé có thể xuất tiến độ ngay.'}ui.selectedId=objectAt(world,ui.point||{})?.id||null;render();editEffect=null}catch(e){notice=e.message;api.toast(e.message);render()}}
 function mutateCamera(fn){fn(world.camera);world.camera.zoom=Math.max(.65,Math.min(2.5,world.camera.zoom));world.camera.panX=Math.max(-800,Math.min(800,world.camera.panX));world.camera.panY=Math.max(-800,Math.min(800,world.camera.panY));if(persist()&&!mesh())renderScene();else render()}
 function sceneOptions(){return {mesh:!!api.creativeDirect,effect:editEffect,layer:ui.layer,hitLayer:ui.manualLayer?ui.layer:0,showAll:!!api.creativeDirect,selection:currentObject(),ghost:ui.point&&!roaming()&&!editEffect?.spark?{...ui.point,kind:ui.mode==='place'?ui.kind:null,color:ui.color,invalid:ui.mode==='place'&&(ui.point.x<0||ui.point.x>=SIZE||ui.point.y<0||ui.point.y>=SIZE||ui.point.z<groundLevel(ui.point.x,ui.point.y)||ui.point.z>=HEIGHT||!!(world.voxels[cellKey(ui.point.x,ui.point.y,ui.point.z)]||objectAt(world,ui.point)))}:null,pendingPortal:ui.portalFirst,active:run?.steps[run.index],running:!!run,reduced:reduced()}}
 function scheduleScene(){if(!window.requestAnimationFrame){renderScene();return}if(frame!==null)return;frame=window.requestAnimationFrame(()=>{frame=null;if(!disposed)renderScene()})}
 function renderScene(){const stage=root.querySelector('#creative-stage');
  if(mesh()&&stage){
   const map=stage.querySelector('[data-camera-world]');
   map?.querySelector('[data-ghost]')?.remove();
   if(map&&!roaming())map.insertAdjacentHTML('beforeend',ghostSVG(sceneOptions().ghost,world.camera.rotation));
   trail.refresh();
  }else if(stage)stage.innerHTML=sceneSVG(world,sceneOptions());root.querySelector('#camera-percent')?.replaceChildren(document.createTextNode(Math.round(world.camera.zoom*100)+'%'))}
 function renderCamera(){if(mesh())trail.refresh();const c=world.camera,group=root.querySelector('#creative-stage [data-camera-world]');group?.setAttribute('transform',`translate(${c.panX} ${c.panY}) translate(480 310) scale(${c.zoom}) translate(-480 -310)`);root.querySelector('#camera-percent')?.replaceChildren(document.createTextNode(Math.round(c.zoom*100)+'%'))}
 function scheduleCamera(){if(!window.requestAnimationFrame){renderCamera();return}if(frame!==null)return;frame=window.requestAnimationFrame(()=>{frame=null;if(!disposed)renderCamera()})}
 function dock(){
  const item=(id,label,act)=>button(trailIcon(id)+'<span>'+label+'</span>',act);
  if(roaming())return item('map','Điểm đến','trail-map')+item('cube','Xây đảo','trail-build')+
   item('bag','Kho đồ','hud-inventory')+item('home','Về nhà','trail-home');
  const slotsHTML=slots().map(([id,label,c],slot)=>button(`<i class="mini-cube" style="--cube:${c}"></i><span>${label}${hasReward(id)?'':' 🔒'}</span><kbd>${slot+1}</kbd>`,
   hasReward(id)?'material':'preview',`data-material="${id}" data-kind="${id}" aria-keyshortcuts="${slot+1}" aria-label="${label}${hasReward(id)?'':' · chưa mở'}" aria-pressed="${!ui.kind&&ui.material===id}"`,!ui.kind&&ui.material===id?'active':'')).join('');
  const held=ui.kind?button('✦ '+esc(names[ui.kind]),'hud-inventory',`aria-label="Đang cầm ${esc(names[ui.kind])}. Mở kho"`,'held-item'):'';
  return (mesh()?item('map','Đi dạo','trail-walk'):'')+slotsHTML+held+item('bag','Kho đồ','hud-inventory');
 }
 function journal(done){
  if(!roaming())return '';
  const pending=api.pendingMission?.();
  const quest=pending||MISSIONS.find(m=>!missionPassed(island,m.id))?.id||'m01';
  const primary=api.canResumeLearning?.()?button('Tiếp tục →','trail-daily'):
    pending||!hasReward('grass')?
    button(pending?'Tiếp tục →':`Ôn bài ${nextSemesterLesson(island,quest)} →`,'mission',`data-mission="${quest}"`):
    button('Học 6 câu →','trail-daily');
  return trail.controls(primary,done,celebration);
 }
 function render(){
  if(disposed)return;trail?.stop();const focused=root.contains(document.activeElement)?document.activeElement:null,focusAct=focused?.dataset?.act,focusAttrs=focused?['world','tab','material','kind','palette','tool','color','layer','region','mission'].filter(k=>focused.dataset[k]!==undefined).map(k=>`[data-${k}="${focused.dataset[k]}"]`).join(''):'',focusStage=focused?.id==='creative-stage';workshopDispose?.();workshopDispose=null;const unlocked=allowed(),done=Object.values(island.missions).filter(r=>r.completed).length,next=MISSIONS.find(m=>!island.missions[m.id]?.completed&&islandUnlocked(island,m.id)),obj=currentObject();
  if(api.creativeDirect&&typeof window.requestAnimationFrame==='function'&&!mesh()){
   root.classList.add('island-game');root.dataset.view='unavailable';root.dataset.walk='false';root.dataset.panel='';
   root.innerHTML=`<section class="trail-offline" role="alert">${trailIcon('cube')}<h2>Chưa mở được đảo 3D</h2>
    <p>Đồ họa WebGL đang tạm ngưng hoặc chưa được bật. Bé thử lại hoặc về Hôm nay để tiếp tục học nhé.</p>
    ${saved?'':`<p>Thay đổi mới nhất chưa được lưu.</p>${button('Lưu bản sao','backup')}`}
    ${button('Thử lại','trail-retry')}${button('Về Hôm nay','exit')}</section>`;
   return;
  }
  const actionText=ui.mode==='erase'?'Xóa ở đây':ui.mode==='paint'?'Sơn màu này':ui.kind?(ui.kind==='portal'?(ui.portalFirst?'Đặt cửa thứ hai':'Đặt cửa thứ nhất'):'Đặt '+names[ui.kind]):'Đặt khối';
  root.innerHTML=`${api.creativeDirect?`<div class="island-hud-top">${button(trailIcon('back'),'exit','aria-label="Về Hôm nay"','hud-exit')}${button(esc(world.name)+' ▾','hud-world')}${button(trailIcon('compass')+'La bàn','hud-missions')}${button(trailIcon('menu'),'hud-menu','aria-label="Menu"')}</div>${ui.tab==='build'&&session.guideStep&&!hudPanel&&!roaming()?`<section class="island-guide" aria-label="Hướng dẫn xây đầu tiên"><b>${session.guideStep==='choose'?'Chọn cỏ để bắt đầu':session.guideStep==='build'?'Chạm một ô đất để đặt khối':'Thử nút Hoàn tác ↶'}</b>${session.guideStep==='choose'?button('Chọn cỏ','guide-grass','','btn'):''}${button('Bỏ qua','guide-skip','','text-btn')}</section>`:''}${ui.tab==='build'?`<div class="island-hotbar" role="group" aria-label="Thanh đồ nhanh">${dock()}</div>`:''}`:''}${api.creativeDirect&&ui.tab!=='build'?`<div class="island-panel-scene">${sceneSVG(world,{running:true})}</div><div class="island-panel-close">${button('← Về bàn xây','tab','data-tab="build"')}</div>`:''}<div class="creative-heading"><div><div class="eyebrow">Xưởng ý tưởng của bé · Thử, sửa, rồi bất ngờ!</div><h1>Đảo phát minh <span>kỳ quặc.</span></h1><p>Xây một điều chưa từng có. Cho những món đồ chơi kể chuyện cùng nhau.</p></div><div class="creative-unlimited"><b>🧩</b><span>Mở khối bằng toán</span></div></div><div class="creative-world-tabs" role="group" aria-label="Chọn thế giới">${island.worlds.map((w,i)=>button(`<span>${['🏝️','☁️','🛠️'][i]}</span><div><b>${esc(w.name)}</b><small>${Object.keys(w.voxels).length} khối · ${w.objects.length} đồ vật</small></div>`, 'world',`data-world="${w.id}" aria-pressed="${w.id===world.id}"`,w.id===world.id?'active':'')).join('')}</div><div class="creative-tabs" role="group" aria-label="Góc khám phá">${[['build','▧ Bàn xây'],['workshop','⚙ Xưởng máy'],['ideas','✦ 24 ý tưởng'],['missions',`🎁 Học & mở khối · ${unlocked.length}/6`]].map(([id,label])=>button(label,'tab',`data-tab="${id}" aria-pressed="${ui.tab===id}"`,ui.tab===id?'active':'')).join('')}${api.creativeDirect&&ui.tab==='build'?`${api.startLearning?button('6 câu hôm nay','trail-daily'):''}${api.openParent?button('Góc phụ huynh','trail-parent'):''}${button('📷 Chụp công trình','photo')}${button('↓ Lưu bản sao','backup')}${button('Xóa thế giới này','clear','','creative-danger')}`:''}${ui.tab==='build'?button(run?'■ Dừng xem thử':'▶ Xem thử','run',`${!run&&!world.objects.some(o=>isToy(o.kind))?'disabled':''}`):''}${button('❔ Hướng dẫn','hud-help')}${button(api.isSoundEnabled()?'♫ Tắt âm thanh':'♪ Bật âm thanh','hud-sound',`aria-pressed="${api.isSoundEnabled()}"`)}${button(confirmPlacement?'✓ Chọn rồi đặt':'Chạm để xây','hud-confirm',`aria-pressed="${confirmPlacement}"`)}${button('✕ Đóng','hud-menu')}</div>
 ${ui.tab==='build'?`${!roaming()&&!hasReward('grass')?`<div class="panel island-first-mission"><h2>Mở khối đầu tiên</h2><p>Đúng 2/3 câu mỗi bài 1–3 để mở bộ cỏ, cây và hoa.</p>${button(`Ôn bài ${nextSemesterLesson(island,'m01')} →`,'mission','data-mission="m01"','btn')}</div>`:''}<div class="creative-layout"><section class="creative-workbench"><div class="creative-stage-frame"><div class="creative-stage-label"><span class="live-dot"></span> ${run?'Sân khấu của bé':`Bàn xây · Tầng ${ui.layer+1}/${HEIGHT}`}</div><div class="creative-camera">${api.creativeDirect?button(trailIcon('view'),'hud-camera',`aria-label="Góc nhìn" aria-expanded="${cameraOpen}"`,'camera-toggle'):''}${button('−','zoom-out','aria-label="Thu nhỏ"')}<span id="camera-percent">${Math.round(world.camera.zoom*100)}%</span>${button('+','zoom-in','aria-label="Phóng to"')}${button('↻','camera-rotate','aria-label="Xoay góc nhìn 90 độ"')}${button('⌂','camera-home','aria-label="Về góc nhìn ban đầu"')}</div><div id="creative-stage" tabindex="0" aria-label="${roaming()?'Đảo 3D. Chạm đất hoặc dùng mũi tên để đi. Chạm tên để tới địa điểm.':'Bàn xây. Phím mũi tên chọn ô, Enter đặt vật.'}">${sceneSVG(world,sceneOptions())}</div>${!run?journal(done):''}<div class="creative-stage-hint ${run||ui.portalFirst||ui.mode==='link'?'important':''}">${run?`${run.finished?'✨': '▶'} ${esc(run.message)}`:ui.portalFirst?'🌀 Đã chọn cửa vào. Chọn một ô khác cho cửa ra.':ui.mode==='link'?`⌁ ${ui.linkFrom?'Chạm đồ chơi tiếp theo để nối.':'Chạm đồ chơi bắt đầu, rồi chạm món tiếp theo.'}`:'💡 Chạm để xây · Kéo để nhìn quanh'}</div></div>
 <div class="creative-tools" role="group" aria-label="Công cụ xây">${toolLabels.map(([id,icon,label])=>button(`<span>${icon}</span>${label}`,'tool',`data-tool="${id}" aria-pressed="${ui.mode===id}" ${run?'disabled':''}`,ui.mode===id?'active':'')).join('')}</div><div class="creative-layer-row"><span>Tầng xây</span><div>${api.creativeDirect?button('Tự động','layer-auto',`aria-pressed="${!ui.manualLayer}"`,!ui.manualLayer?'active':''):''}${Array.from({length:HEIGHT},(_,n)=>n).map(n=>button(n+1,'layer',`data-layer="${n}" aria-label="Tầng ${n+1}" aria-pressed="${ui.layer===n}" ${run?'disabled':''}`,ui.layer===n?'active':'')).join('')}</div></div>
 <div class="creative-action-row">${run?button('✎ Về bàn xây','stop','','btn secondary'):button(actionText,'place',`${!ui.point||!['place','paint','erase'].includes(ui.mode)?'disabled':''}`,'btn')}<div>${button('↶','undo',`aria-label="Hoàn tác" ${!h().past.length||run?'disabled':''}`)}${button('↷','redo',`aria-label="Làm lại" ${!h().future.length||run?'disabled':''}`)}</div>${button(run?'▶ Chạy lại':'▶ Chạy thử','run',`${!world.objects.some(o=>isToy(o.kind))?'disabled':''}`,'btn creative-play')}</div><p class="creative-status" role="status">${esc(notice)}${ui.point?` <span>Ô ${ui.point.x+1}, ${ui.point.y+1} · tầng ${ui.point.z+1}</span>`:''}</p>${!saved?'<div class="storage-warning">Chưa lưu được vào trình duyệt. Công trình vẫn còn trong phiên này. '+button('↓ Xuất tiến độ ngay','backup','','btn secondary')+'</div>':''}
 <div class="creative-bottom-actions">${button('📷 Chụp công trình','photo')}${button('↓ Lưu bản sao','backup')}${button('Xóa thế giới này','clear','','creative-danger')}</div></section>
 <aside class="creative-palette">${api.creativeDirect?`<section class="creative-advanced" aria-label="Công cụ bổ sung"><b>Công cụ bổ sung</b><div>${toolLabels.filter(([id])=>['paint','copy','link'].includes(id)).map(([id,icon,label])=>button(`${icon} ${label}`,'tool',`data-tool="${id}" aria-pressed="${ui.mode===id}" ${run?'disabled':''}`,ui.mode===id?'active':'')).join('')}</div><b>Tầng xây</b><div>${button('Tự động','layer-auto',`aria-pressed="${!ui.manualLayer}"`,!ui.manualLayer?'active':'')}${Array.from({length:HEIGHT},(_,n)=>n).map(n=>button(n+1,'layer',`data-layer="${n}" aria-label="Tầng ${n+1}" aria-pressed="${!!ui.manualLayer&&ui.layer===n}"`,ui.manualLayer&&ui.layer===n?'active':'')).join('')}</div></section>`:''}<div class="creative-palette-tabs">${[['blocks','Khối'],['toys','Đồ chơi'],['decor','Trang trí']].map(([id,label])=>button(label,'palette',`data-palette="${id}" aria-pressed="${ui.palette===id}" ${run?'disabled':''}`,ui.palette===id?'active':'')).join('')}</div><h2>${ui.palette==='blocks'?'Bắt đầu từ một khối.':ui.palette==='toys'?'Một chút phép màu.':'Thêm nét riêng nhé.'}</h2><p class="muted">${ui.palette==='toys'?'Mở bằng toán · dùng mãi mãi':'Chọn món bé thích rồi chạm một ô trên đảo.'}</p>
 <div class="creative-items ${ui.palette==='toys'?'toy-items':''}">${ui.palette==='blocks'?['Tự nhiên','Xây dựng','Đặc biệt'].map(group=>`<h3 class="material-group">${group}</h3>`+MATERIALS.filter(([id])=>materialGroup(id)===group).map(([id,label,c])=>button(`<i class="mini-cube" style="--cube:${c}"></i><b>${label}</b><small>${hasReward(id)?api.getHarbor?.().rewardQueue.includes(id)?'Đang chờ đặt':'Đã mở · dùng thoải mái':`🔒 Nhiệm vụ ${Number(rewardMission(id).slice(1))}`}</small>`,hasReward(id)?'material':'preview',`data-kind="${id}" data-material="${id}" ${run?'disabled':''} aria-pressed="${hasReward(id)&&!ui.kind&&ui.material===id}"`,hasReward(id)&&!ui.kind&&ui.material===id?'active':'')).join('')).join(''):ui.palette==='toys'?TOYS.map(t=>`<div class="toy-card ${unlocked.includes(t.id)?'':'locked'} ${ui.kind===t.id?'active':''}">${button(`<svg viewBox="-55 -95 110 120" aria-hidden="true">${objectArt(t.id,TOYS.indexOf(t)%8)}</svg><b>${t.name}</b><small>${unlocked.includes(t.id)?'Đã mở · đặt thoải mái':`🔒 Nhiệm vụ ${Number(t.mission.slice(1))}`}</small>`,unlocked.includes(t.id)?'object':'preview',`data-kind="${t.id}" ${run?'disabled':''}`)}${button('Xem thử ↗','preview',`data-kind="${t.id}"`,'toy-preview')}</div>`).join(''):DECOR.filter(([id])=>!id.startsWith('harbor-')||hasReward(id)).map(([id,label,icon])=>button(`<span>${icon}</span><b>${label}</b><small>${hasReward(id)?api.getHarbor?.().rewardQueue.includes(id)?'Đang chờ đặt':'Đã mở · dùng thoải mái':`🔒 ${explorationRegion(id.slice(5))?.name||'Nhiệm vụ '+Number(rewardMission(id).slice(1))}`}</small>`,hasReward(id)?'object':'preview',`data-kind="${id}" ${run?'disabled':''} aria-pressed="${ui.kind===id}"`,ui.kind===id?'active':'')).join('')}</div>
 <div class="creative-colors"><h3>Màu của bé</h3>${!missionPassed(island,'m01')?'<p>Mở sau nhiệm vụ 1.</p>':''}<div>${COLORS.map((c,i)=>button(ui.color===i?'✓':'','color',`data-color="${i}" style="--swatch:${c}" aria-label="${COLOR_NAMES[i]}" aria-pressed="${ui.color===i}" ${run||!missionPassed(island,'m01')?'disabled':''}`,ui.color===i?'active':'')).join('')}</div></div>
 ${obj?`<section class="creative-inspector"><div class="eyebrow">Đang chọn</div><h3>${names[obj.kind]}</h3>${button('↻ Xoay đồ vật','object-rotate',run?'disabled':'')}${isToy(obj.kind)?`<div class="setting-options">${TOYS.find(t=>t.id===obj.kind).settings.map((s,i)=>button(s,'setting',`data-setting="${i}" aria-pressed="${obj.setting===i}" ${run?'disabled':''}`,obj.setting===i?'active':'')).join('')}</div><p class="muted">${world.links[obj.id]?'Đã nối tới '+names[world.objects.find(o=>o.id===world.links[obj.id])?.kind]:obj.kind==='portal'?'Hai cổng đã ghép cặp. Nối tiếp từ cửa ra.':'Chọn Nối để kết hợp món này với món khác.'}</p>${world.links[obj.id]?button('Tháo đường nối','unlink',run?'disabled':''):''}`:''}</section>`:''}
 <div class="creative-learning-nudge"><span>🎁</span><b>${unlocked.length}/6 bộ đồ chơi</b><p>${next?'Ba câu toán nhỏ, thêm một bước tới phép màu mới.':'Bé đã mở đủ sáu bộ. Nối chúng thành câu chuyện riêng nhé!'}</p>${button(next?'Xem nhiệm vụ →':'Xem bộ sưu tập →','tab','data-tab="missions"')}</div></aside></div>`:ui.tab==='workshop'?'<div id="workshop-root"></div>':ui.tab==='ideas'?ideasMarkup():ui.tab==='explore'?explorationMarkup(island,{
  regionId,pending:api.pendingMission?.(),day:api.day(),voyage,
  arch:api.getArchipelago?.(),harborLabel:api.openHarbor&&harborCompassLabel(api.getHarbor())
 }):missionsMarkup()}
 ${hudPanel==='routes'?trail.destinations():''}${hudPanel==='inspect'?`<section class="island-inspector" aria-label="Chỉnh vật đang chọn"><b>${esc(obj?names[obj.kind]:'Khối')}</b>${ui.point && world.voxels[cellKey(ui.point.x,ui.point.y,ui.point.z)]?.material==='tnt'?button('Kích nổ','detonate'):''}${button('🎨 Màu','inspect-color')}${button('▣ Chép','inspect-copy')}${obj?button('↻ Xoay','object-rotate'):''}${obj&&isToy(obj.kind)?button('⚙ Thiết lập / Nối','hud-inventory'):''}${button('⌫ Gỡ','inspect-remove')}${button('✕','inspect-close','aria-label="Đóng chỉnh vật"')}</section>`:''}${hudPanel==='help'?`<div class="creative-modal-backdrop"><section class="creative-modal" role="dialog" aria-modal="true" aria-label="Hướng dẫn xây"><h2>Cùng xây đảo nhé!</h2><p>Chọn vật liệu trong thanh đồ. Chạm vào đất hoặc mặt khối để xây. Kéo để nhìn quanh, chụm hai ngón để phóng to hoặc thu nhỏ.</p><p>Chọn Gỡ để tháo, dùng ↶ để hoàn tác. Kho đồ có thêm đồ trang trí và đồ chơi. Mở Menu để xem lại hướng dẫn.</p>${button('Mình hiểu rồi','hud-close-help','','btn close-help')}${button('Bỏ qua','hud-close-help','','btn secondary')}</section></div>`:''}${preview?previewMarkup():''}`;
 if(api.creativeDirect){
  root.classList.add('island-game');
  root.dataset.view='3d';root.dataset.walk=String(roaming());
  if(mesh()&&ui.tab==='build'){trail.mount(root.querySelector('#creative-stage'),world,ui,done,reduced(),celebration);celebration=null}root.dataset.panel=hudPanel||'';root.dataset.confirm=String(confirmPlacement);root.dataset.camera=String(cameraOpen)}if(api.creativeDirect&&hudPanel==='inspect'&&ui.point){const inspector=root.querySelector('.island-inspector'),anchor=ui.selectedId?root.querySelector(`[data-object="${ui.selectedId}"]`):root.querySelector(`[data-block="${ui.point.x},${ui.point.y},${ui.point.z}"][data-face="top"]`);if(inspector?.getBoundingClientRect&&anchor?.getBoundingClientRect&&Number.isFinite(window.innerWidth))positionInspector(inspector,anchor);}if(focused){const target=focusStage?root.querySelector('#creative-stage'):focusAct?[...root.querySelectorAll(`[data-act="${focusAct}"]${focusAttrs}`)].find(el=>el.getClientRects?.().length):null;(target?.getClientRects?.().length?target:root.querySelector('#creative-stage'))?.focus()}if(ui.tab==='workshop')workshopDispose=mountWorkshop(root.querySelector('#workshop-root'),island,world,{...api,placeToy:kind=>{ui.tab='build';ui.palette='toys';ui.kind=kind;ui.mode='place';ui.point=null;notice='Chọn một ô trống để đặt máy, rồi trở lại Xưởng máy nhé.';render()},changeWorld:id=>{island.activeWorldId=id;world=island.worlds.find(w=>w.id===id);ui=session.worldUI[id]||(session.worldUI[id]=defaults());ui.tab='workshop';persist();render()}});
 }
 function ideasMarkup(){const daily=dailyIdeas(api.day());const ids=new Set(daily.map(i=>i.id));const list=[...daily,...IDEAS.filter(i=>!ids.has(i.id))];return `<section class="creative-ideas"><div class="creative-section-heading"><span>✦</span><div><h2>Một ý tưởng nhỏ. Một thế giới rất riêng.</h2><p>Không có bài mẫu phải giống. Bé có thể làm khác, làm lạ và làm lại!</p></div></div>${ui.idea!==null?`<div class="active-idea">Đang tưởng tượng: <b>${IDEAS[ui.idea].title}</b> ${button('Về bàn xây →','tab','data-tab="build"','btn secondary')}</div>`:''}<div class="creative-idea-grid">${list.map(i=>`<article class="creative-idea-card ${ids.has(i.id)?'daily':''}"><small>${ids.has(i.id)?'☀ Gợi ý hôm nay':esc(i.group)}</small><span>${TOYS.find(t=>t.id===i.toys[0]).icon} ${TOYS.find(t=>t.id===i.toys[1]).icon}</span><h3>${i.title}</h3><p>Thử kết hợp ${i.toys.map(id=>TOYS.find(t=>t.id===id).name.toLowerCase()).join(' và ')}. Mở khối bằng các nhiệm vụ toán, rồi dựng cảnh theo ý bé nhé.</p><b>Bé muốn làm khác thế nào?</b>${button('Mình thử ý tưởng này →','idea',`data-idea="${i.id}"`)}</article>`).join('')}</div></section>`}
 function missionsMarkup(){
 const unlocked=allowed();
 const nextLesson=lessons.slice(0,36).find(l=>(island.semester?.best[l.id]||0)<2);
 const nextMission=api.pendingMission?.()|| (nextLesson&&MISSIONS[Math.floor((nextLesson.id-1)/3)].id);
 return `<section class="creative-mission-page"><div class="creative-section-heading"><span>🎁</span><div><h2>Ôn học kỳ I · ${Object.values(island.semester?.best||{}).filter(n=>n>=2).length}/36 bài đạt</h2><p>${Object.values(island.missions).filter(r=>r.completed).length}/12 nhiệm vụ · ${unlocked.length}/6 bộ đồ chơi · ${island.dailyBonus===api.day()?'🌻 Bé đã học hôm nay':'Tự đúng 2/3 câu để mở phần thưởng nhé.'}</p></div></div>${ui.rewardTarget?`<div class="panel"><h3>Mở ${esc(rewardName(ui.rewardTarget))}</h3><p>Phần thưởng ở nhiệm vụ ${Number(rewardMission(ui.rewardTarget).slice(1))}. Mình hoàn thành lần lượt nhé.</p>${button('Làm nhiệm vụ tiếp theo →','mission',`data-mission="${MISSIONS.find(m=>!missionPassed(island,m.id)&&islandUnlocked(island,m.id))?.id||'m01'}"`,'btn')}</div>`:''}${nextMission?button(api.pendingMission?.()?'Tiếp tục lượt đang làm →':`Ôn bài ${nextLesson.id} →`,'semester-lesson',`data-mission="${nextMission}"`,'btn'):''}<details><summary>Xem 36 bài ôn</summary>${lessons.slice(0,36).map(l=>{const m=MISSIONS[Math.floor((l.id-1)/3)];return button(`${(island.semester?.best[l.id]||0)>=2?'✓ ':''}Bài ${l.id} · ${esc(l.title)}`,'semester-lesson',`data-lesson="${l.id}" data-mission="${m.id}" ${islandUnlocked(island,m.id)?'':'disabled'}`)}).join('')}</details><div class="creative-unlock-track">${TOYS.map(t=>button(`<span>${unlocked.includes(t.id)?t.icon:'🔒'}</span><b>${t.name}</b><small>Nhiệm vụ ${Number(t.mission.slice(1))} · ${unlocked.includes(t.id)?'Đã mở':'Xem thử'}</small>`,'preview',`data-kind="${t.id}"`)).join('')}</div><div class="creative-mission-regions">${REGIONS.map((r,i)=>`<section><h3>${r.icon} ${r.name}</h3><p>${r.description}</p>${MISSIONS.filter(m=>m.region===i).map(m=>{const record=island.missions[m.id],complete=missionPassed(island,m.id),open=islandUnlocked(island,m.id),toy=TOYS.find(t=>t.mission===m.id);return button(`<span>${complete?'✓':open?m.icon:'🔒'}</span><div><b>${m.title}</b><small>${complete?`${record.best}/3 tự làm đúng`:open?'Tự đúng 2/3 câu để mở':'Hoàn thành nhiệm vụ trước'} · Mở ${rewardsForMission(m.id).map(rewardName).join(', ')}</small></div>`,'mission',`data-mission="${m.id}" ${open?'':'disabled'}`,'creative-mission '+(complete?'complete':''))}).join('')}</section>`).join('')}</div></section>`}
 function previewMarkup(){
 const region=explorationRegion(preview.slice(5));
 if(region)return `<div class="creative-modal-backdrop"><section class="creative-modal" role="dialog" aria-modal="true" aria-label="${esc(region.reward)}">
  ${button('×','close-preview','aria-label="Đóng xem thử"','close-preview')}
  <h2>${esc(region.reward)}</h2><div class="reward-emoji" aria-hidden="true">${region.icon}</div>
  <p>Hoàn thành bốn thử thách ở ${region.name} để mang quà về đảo.</p>
  ${button('Mở hải đồ →','exp-region',`data-region="${region.id}"`,'btn')}
 </section></div>`;
 const t=TOYS.find(t=>t.id===preview);if(!t){const material=MATERIALS.find(m=>m[0]===preview),decor=DECOR.find(d=>d[0]===preview);return `<div class="creative-modal-backdrop"><section class="creative-modal" role="dialog" aria-modal="true" aria-label="Xem ${esc(rewardName(preview))}">${button('×','close-preview','aria-label="Đóng xem thử"','close-preview')}<div class="eyebrow">Khám phá phần thưởng</div><h2>${esc(rewardName(preview))}</h2>${material?`<i class="mini-cube reward-cube" style="--cube:${material[2]}" aria-hidden="true"></i>`:`<div class="reward-emoji" aria-hidden="true">${decor?.[2]||'🎁'}</div>`}<p>Đạt cả ba bài, mỗi bài tự đúng ít nhất 2/3 câu, ở nhiệm vụ ${Number(rewardMission(preview).slice(1))} để mở. Sau đó bé được dùng thoải mái!</p>${button('Xem nhiệm vụ để mở →','preview-next',`data-kind="${preview}"`,'btn')}</section></div>`}const demo=emptyWorld();demo.objects=[{id:'o1',kind:t.id,x:7,y:8,z:0,color:TOYS.indexOf(t),setting:1,rotation:0}];if(t.id==='portal'){demo.objects[0].partnerId='o2';demo.objects.push({...demo.objects[0],id:'o2',partnerId:'o1',x:10,y:6})}demo.camera.zoom=1.65;return `<div class="creative-modal-backdrop"><section class="creative-modal" role="dialog" aria-modal="true" aria-label="Xem thử ${t.name}">${button('×','close-preview','aria-label="Đóng xem thử"','close-preview')}<div class="eyebrow">Một chút phép màu</div><h2>${t.icon} ${t.name}</h2><div class="toy-demo">${sceneSVG(demo,{running:true,reduced:reduced(),active:{id:'o1',partnerId:t.id==='portal'?'o2':null}})}</div><p>${t.description}</p><p class="muted">${allowed().includes(t.id)?'Bộ này đã mở. Bé có thể đặt vào cả ba thế giới.':`Hoàn thành nhiệm vụ ${Number(t.mission.slice(1))} để dùng bộ này mãi mãi.`}</p>${button(allowed().includes(t.id)?'Mang vào bàn xây →':'Xem nhiệm vụ để mở →','preview-next',`data-kind="${t.id}"`,'btn')}</section></div>`}
 function pick(point,id=null,renderNow=true){if(run)return;ui.point={...point};ui.layer=point.z;ui.selectedId=id||objectAt(world,point)?.id||null;const obj=currentObject();if(ui.mode==='link'){if(!obj||!isToy(obj.kind)){notice='Chạm một đồ chơi nhé. Khối và đồ trang trí không có đường nối.'}else if(!ui.linkFrom){ui.linkFrom=obj.id;notice='Đã chọn '+names[obj.kind]+'. Chạm món tiếp theo.'}else {const from=ui.linkFrom;ui.linkFrom=null;commit({type:'link',from,to:obj.id});return}}
 else if(ui.mode==='copy'){const block=world.voxels[cellKey(point.x,point.y,point.z)];if(obj){ui.kind=obj.kind;ui.color=obj.color;ui.rotation=obj.rotation;ui.setting=obj.setting;ui.palette=isToy(obj.kind)?'toys':'decor';ui.mode='place';ui.portalFirst=null;notice='Đã lấy mẫu. Chọn ô trống để đặt bản sao.'}else if(block){ui.kind=null;ui.material=block.material;ui.color=block.color;ui.painted=block.painted===true;ui.palette='blocks';ui.mode='place';notice='Đã lấy mẫu khối. Chọn ô trống để đặt bản sao.'}else notice='Chọn một khối hoặc đồ vật đang có để lấy mẫu nhé.'}
 else notice=obj?`Đang chọn ${names[obj.kind]}. Bé có thể xoay, đổi màu hoặc nối phép màu.`:'Ô đã sẵn sàng. Chạm nút bên dưới để thực hiện.';if(renderNow)render()}
 function place(){if(run||!ui.point)return;if(ui.mode==='place'&&!hasReward(ui.kind||ui.material)){preview=ui.kind||ui.material;render();return}const position={...ui.point};if(ui.mode==='erase'||ui.mode==='paint'){commit({type:ui.mode,position,color:ui.color});return}if(ui.mode!=='place')return;
  if(ui.kind==='portal'&&!ui.portalFirst){if(objectAt(world,position)||world.voxels[cellKey(position.x,position.y,position.z)]){notice='Chọn một ô trống cho cửa đầu tiên nhé.';render();return}ui.portalFirst=position;ui.point=null;notice='Cửa đầu đã được chọn. Chạm ô khác để đặt cửa thứ hai.';render();return}
  const action=ui.kind?{type:'object',kind:ui.kind,position:ui.kind==='portal'?ui.portalFirst:position,partner:position,color:ui.color,rotation:ui.rotation,setting:ui.setting}:{type:'block',position,material:ui.material,color:ui.color,painted:ui.painted};
  const before=world.objects.length;commit(action);if(ui.kind==='portal'&&world.objects.length>before){ui.portalFirst=null;render()}
 }
 function buildSound(type){if(!api.isSoundEnabled())return;try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;audioContext=audioContext||new C();audioContext.resume();const osc=audioContext.createOscillator(),gain=audioContext.createGain(),now=audioContext.currentTime;osc.frequency.value=type==='erase'?220:440;gain.gain.setValueAtTime(.025,now);gain.gain.exponentialRampToValueAtTime(.001,now+.08);osc.connect(gain);gain.connect(audioContext.destination);osc.start();osc.stop(now+.08)}catch{}}
 function note(o){if(!api.isSoundEnabled()||!o||o.kind!=='mushroom')return;try{const C=window.AudioContext||window.webkitAudioContext;audioContext=audioContext||new C();audioContext.resume();const osc=audioContext.createOscillator(),gain=audioContext.createGain();osc.frequency.value=[261.63,293.66,329.63,392,440][o.setting];gain.gain.setValueAtTime(.08,audioContext.currentTime);gain.gain.exponentialRampToValueAtTime(.001,audioContext.currentTime+.45);osc.connect(gain);gain.connect(audioContext.destination);osc.start();osc.stop(audioContext.currentTime+.45)}catch{}}
 function play(){stop();const start=isToy(currentObject()?.kind)?ui.selectedId:world.objects.find(o=>isToy(o.kind))?.id;const journey=traceRun(world,start);if(!journey.steps.length){notice='Đặt một đồ chơi đã mở để chạy thử nhé.';render();return}ui.portalFirst=null;run={...journey,index:0,finished:false,message:''};
  function advance(){if(!run||disposed)return;if(run.index>=run.steps.length){run.finished=true;run.message=run.reason==='cycle'?'Chuyến đi đã về đầu! Bé có thể chạy lại.':'Xong chuyến phiêu lưu! Bé muốn thay đổi điều gì?';render();return}const step=run.steps[run.index],o=world.objects.find(o=>o.id===step.id);run.message=`${run.index+1}/${run.steps.length} · ${names[step.kind]} đang hoạt động`;note(o);render();timer=setTimeout(()=>{if(run){run.index++;advance()}},reduced()?550:1000)}advance();
 }
 async function photo(){const fileWorld=world.id;try{const svg=sceneSVG({...world,camera:{zoom:.85,rotation:world.camera.rotation,panX:0,panY:0}},{exporting:true,running:true,reduced:true}).replace('<svg ','<svg width="1920" height="1240" '),url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml;charset=utf-8'}));const image=new Image();try{await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=reject;image.src=url});const canvas=document.createElement('canvas');canvas.width=1920;canvas.height=1240;canvas.getContext('2d').drawImage(image,0,0,1920,1240);const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(!blob)throw Error();const download=URL.createObjectURL(blob),a=document.createElement('a');a.href=download;a.download=`dao-phat-minh-${fileWorld}.png`;a.click();setTimeout(()=>URL.revokeObjectURL(download),30000);api.toast('Đã tạo ảnh công trình của bé.')}finally{URL.revokeObjectURL(url)}}catch{api.toast('Chưa tạo được ảnh. Bé thử lại hoặc lưu bản sao tiến độ nhé.')}}
 function onClick(e){const b=e.target.closest('[data-act]');if(!b||!root.contains(b)||b.disabled)return;const act=b.dataset.act;
  if((act==='material'&&!hasReward(b.dataset.material))||(act==='object'&&!hasReward(b.dataset.kind))){preview=b.dataset.material||b.dataset.kind;render();return}
  if(act==='color'&&!missionPassed(island,'m01'))return;
  if(run&&!['stop','run','photo','backup','preview','close-preview','world','tab','zoom-in','zoom-out','camera-rotate','camera-home','exit','hud-menu','hud-camera','hud-help','hud-close-help','hud-sound','hud-missions'].includes(act))return;
  if(act.startsWith('trail-')&&trail){
   if(act==='trail-retry'){trail.retry();render();return}
   if(act==='trail-daily'){api.startLearning?.();return}
   if(act==='trail-parent'){api.openParent?.();return}
   if(act==='trail-map'||act==='trail-close'){
    hudPanel=act==='trail-map'?'routes':null;render();
    root.querySelector(hudPanel?'[data-act=trail-close]':'[data-act=trail-map]')?.focus();return
   }
   if(act==='trail-stop'){
    const target=trail.mark(b.dataset.stop);hudPanel=null;render();
    root.querySelector('#creative-stage')?.focus();if(target)trail.walk(world,target,target);return
   }
   if(act==='trail-mark'){const mark=trail.mark(b.dataset.landmark);if(mark)trail.walk(world,mark,mark);return}
   if(act==='trail-interact'){
    const here=trail.destination();
    if(here==='house'){
     const quest=api.pendingMission?.()||MISSIONS.find(m=>!missionPassed(island,m.id))?.id||'m01';
     api.startMission(quest);return;
    }
    const point=trail.mark(here);
    if(!point)return;
    const mission=trail.goal(point);
    if(mission)api.startMission(mission.id);
    else if(point.skill)(api.startTrailSkill||api.startPractice||api.startLearning)?.(point.skill);
    return;
   }else if(act==='trail-home'){trail.reset(world);persist()}
   else {
    trail.mode(act==='trail-walk');ui.point=null;ui.portalFirst=null;ui.linkFrom=null;ui.selectedId=null;
    if(!roaming()){ui.mode='place';notice='Chọn một ô để xây nhé.'}
   }
   hudPanel=null;render();root.querySelector('#creative-stage')?.focus();return
  }
  if(['material','object','tool','guide-grass','idea','preview-next','undo','redo','run','layer','layer-auto'].includes(act)||act==='tab'&&b.dataset.tab==='build')trail?.mode(false);
  if(act==='archipelago'&&missionPassed(island,'m01')){api.openArchipelago?.();return}
  if(act==='harbor'&&missionPassed(island,'m01')){api.openHarbor?.();return}
  if(act==='exit'){api.exit?.();return}
  if(act==='guide-skip'){session.guideStep=null;render();return}
  if(act==='detonate'){hudPanel=null;commit({type:'detonate',position:ui.point});return}
  if(act==='guide-grass'){ui.kind=null;ui.material='grass';ui.painted=false;ui.color=0;ui.mode='place';session.guideStep='build';notice='Chạm một ô đất để đặt khối cỏ.';render();return}
  if(act==='hud-camera'){cameraOpen=!cameraOpen;render();root.querySelector('[data-act="hud-camera"]')?.focus();return}
  if(act==='hud-world'||act==='hud-menu'||act==='hud-inventory'){const panel=act.slice(4);hudPanel=hudPanel===panel?null:panel;render();if(hudPanel)root.querySelector(({world:'.creative-world-tabs',menu:'.creative-tabs',inventory:'.creative-palette'})[panel]+' button')?.focus();else root.querySelector(`[data-act="hud-${panel}"]`)?.focus();return}
  if(act==='hud-help'){hudPanel='help';render();root.querySelector('.close-help')?.focus();return}
  if(act==='hud-close-help'){session.helpDone=true;hudPanel=null;render();root.querySelector('#creative-stage')?.focus();return}
  if(act==='hud-sound'){api.toggleSound?.();notice=api.isSoundEnabled()?'Đã bật âm thanh.':'Đã tắt âm thanh.';render();return}
  if(act==='hud-confirm'){confirmPlacement=!confirmPlacement;notice=confirmPlacement?'Chạm chọn ô, rồi bấm Đặt.':'Chạm để xây trực tiếp.';render();return}
  if(act==='inspect-close'){hudPanel=null;render();root.querySelector('#creative-stage')?.focus();return}
  if(act==='inspect-color'){hudPanel='inventory';ui.mode='paint';notice='Chọn màu, rồi chạm lại vật để sơn.';render();return}
  if(act==='inspect-copy'){hudPanel=null;ui.mode='copy';pick(ui.point,ui.selectedId);return}
  if(act==='inspect-remove'){hudPanel=null;ui.mode='erase';place();return}
  if(['hud-missions','exp-region','exp-map'].includes(act)){
   stop();hudPanel=null;preview=null;ui.tab='explore';
   regionId=act==='exp-region'?b.dataset.region:null;
   render();root.querySelector('.expedition h2')?.focus();return;
  }
  if(act==='exp-beacon'){
   if(!allLights(island))return;
   if(!island.beacon){
    island.beacon=true;
    if(!persist()){delete island.beacon;api.toast('Chưa lưu được hải đăng. Bé thử lại nhé.');return}
   }
   voyage=true;render();root.querySelector('[data-act="exp-beacon"]')?.focus();return;
  }
  if(act==='world'){trail?.mode(roaming());hudPanel=null;stop();island.activeWorldId=b.dataset.world;world=island.worlds.find(w=>w.id===island.activeWorldId);ui=session.worldUI[world.id]||(session.worldUI[world.id]=defaults());preview=null;notice='Thế giới này có câu chuyện gì nhỉ?';persist()}
  else if(act==='tab'){hudPanel=null;stop();ui.tab=b.dataset.tab;ui.portalFirst=null}
  else if(act==='palette'){ui.palette=b.dataset.palette;ui.portalFirst=null}
  else if(act==='material'){hudPanel=null;if(b.dataset.material==='grass'&&session.guideStep==='choose')session.guideStep='build';ui.material=b.dataset.material;ui.painted=false;ui.kind=null;ui.mode='place';ui.portalFirst=null;ui.color={grass:0,soil:5,stone:7,wood:1,brick:5,water:3}[ui.material]??0}
  else if(act==='object'){hudPanel=null;ui.kind=b.dataset.kind;ui.rotation=0;ui.setting=0;ui.mode='place';ui.portalFirst=null;notice=`Chọn ô trống cho ${names[ui.kind]}.`}
  else if(act==='color'){ui.color=Number(b.dataset.color);ui.painted=true;if(api.creativeDirect&&ui.mode==='paint'&&ui.point){hudPanel=null;place();return}}
  else if(act==='tool'){hudPanel=null;ui.mode=b.dataset.tool;ui.linkFrom=null;ui.portalFirst=null;notice=ui.mode==='copy'?'Chạm vật muốn sao chép, rồi chọn nơi đặt mới.':ui.mode==='hand'?'Kéo bàn xây để nhìn quanh. Chọn Đặt khi muốn xây tiếp.':'Chọn ô hoặc đồ chơi để bắt đầu.'}
  else if(act==='layer-auto'){ui.manualLayer=false;ui.layer=0;ui.point=null;ui.selectedId=null;notice='Đang nhắm theo mặt khối và mặt đất.'}
  else if(act==='layer'){ui.manualLayer=true;ui.layer=Number(b.dataset.layer);if(ui.point)ui.point.z=ui.layer;ui.selectedId=null}
  else if(act==='place'){place();return}
  else if(act==='undo'||act==='redo'){ui.portalFirst=null;ui.linkFrom=null;ui.selectedId=null;try{if((act==='undo'?undoEdit:redoEdit)(world,h(),access())){trail?.dirty();if(act==='undo'&&session.guideStep==='undo')session.guideStep=null;notice=persist()?(act==='undo'?'Đã quay lại một bước.':'Đã làm lại một bước.'):'Chưa lưu được công trình. Bé có thể xuất tiến độ ngay.'}}catch(e){notice=e.message;api.toast(e.message)}}
  else if(act==='object-rotate'){if(currentObject())commit({type:'configure',id:ui.selectedId,rotation:(currentObject().rotation+1)%4});return}
  else if(act==='setting'){commit({type:'configure',id:ui.selectedId,setting:Number(b.dataset.setting)});return}
  else if(act==='unlink'){commit({type:'unlink',id:ui.selectedId});return}
  else if(act==='run'){hudPanel=null;if(run){stop();notice='Đã dừng xem thử.';render()}else play();return}
  else if(act==='stop'){stop();notice='Công trình vẫn nguyên vẹn. Mình thử ý tưởng khác nhé.'}
  else if(act.startsWith('zoom-')){mutateCamera(c=>c.zoom+=act==='zoom-in'?.2:-.2);return}
  else if(act==='camera-rotate'){mutateCamera(c=>c.rotation=(c.rotation+1)%4);return}
  else if(act==='camera-home'){mutateCamera(c=>Object.assign(c,{zoom:1,rotation:0,panX:0,panY:0}));return}
  else if(act==='idea'){ui.idea=Number(b.dataset.idea);ui.tab='build';notice=IDEAS[ui.idea].title+' — Bé muốn làm khác thế nào?'}
  else if(act==='preview'){stop();hudPanel=null;preview=b.dataset.kind}
  else if(act==='close-preview'){preview=null;hudPanel='inventory'}
  else if(act==='preview-next'){preview=null;if(allowed().includes(b.dataset.kind)){ui.tab='build';ui.palette='toys';ui.kind=b.dataset.kind;ui.setting=0;ui.rotation=0;ui.mode='place';ui.portalFirst=null}else {ui.rewardTarget=b.dataset.kind;ui.tab='missions'}}
  else if(act==='mission'||act==='semester-lesson'){stop();api.startMission(b.dataset.mission,Number(b.dataset.lesson)||undefined);return}
  else if(act==='backup'){api.exportBackup();return}
  else if(act==='photo'){photo();return}
  else if(act==='clear'){api.confirm('Xóa thế giới này?',`Các khối, đồ vật và đường nối trong “${world.name}” sẽ được dọn hết. Hai thế giới còn lại và thành tích học vẫn được giữ.`,()=>{ui.point=null;ui.selectedId=null;ui.portalFirst=null;commit({type:'clear'})});return}
  render();if(act==='preview')root.querySelector('.close-preview')?.focus();
 }
 function targetAt(target){const face=target.closest('[data-block]');if(face){const [x,y,z]=face.dataset.block.split(',').map(Number);if(ui.mode!=='place')return {x,y,z};if(face.dataset.face==='top')return {x,y,z:z+1};const dirs=[[[0,1],[1,0]],[[-1,0],[0,1]],[[0,-1],[-1,0]],[[1,0],[0,-1]]],d=dirs[world.camera.rotation][face.dataset.face==='left'?0:1];return {x:x+d[0],y:y+d[1],z}}const cell=target.closest('[data-cell]');if(cell){const [x,y]=cell.dataset.cell.split(',').map(Number);return {x,y,z:ui.manualLayer?ui.layer:groundLevel(x,y)}}return null}
 function directPick(target){const obj=target.closest('[data-object]');if(obj){const o=world.objects.find(o=>o.id===obj.dataset.object);if(o){pick({x:o.x,y:o.y,z:o.z},o.id,!(ui.mode==='erase'&&!confirmPlacement));if(ui.mode==='select'){hudPanel='inspect';render()}else if(!confirmPlacement&&ui.mode==='erase')place()}return}const p=targetAt(target);if(!p)return;if(p.x<0||p.x>=SIZE||p.y<0||p.y>=SIZE||p.z<0||p.z>=HEIGHT){notice='Vị trí này ở ngoài đảo hoặc vượt tầng 10.';render();return}const direct=!confirmPlacement&&(ui.mode==='place'||ui.mode==='erase');pick(p,null,!direct);if(ui.mode==='select'){hudPanel='inspect';render()}else if(direct)place()}
 function onPointerDown(e){const stage=e.target.closest('#creative-stage');if(!stage||preview||e.button>0)return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});root.setPointerCapture?.(e.pointerId);if(pointers.size>1){if(gesture){gesture.multi=true;ui.point=gesture.priorPoint}root.querySelector('#creative-stage [data-ghost]')?.remove();const pts=[...pointers.values()];pinch={distance:Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y)||1,zoom:world.camera.zoom};return}const svg=stage.querySelector('svg'),scale=svg.getScreenCTM()?.a||1;gesture={id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,scale,drag:false,target:e.target,priorPoint:ui.point?{...ui.point}:null};if(api.creativeDirect&&!roaming()&&ui.mode==='place'){const p=targetAt(e.target);if(p){ui.point=p;renderScene()}}}
 function onPointerMove(e){if(pointers.has(e.pointerId))pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pinch&&pointers.size>=2){const pts=[...pointers.values()],distance=Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y);world.camera.zoom=Math.max(.65,Math.min(2.5,pinch.zoom*distance/pinch.distance));scheduleCamera();return}if(!gesture){if(api.creativeDirect&&!roaming()&&e.target.closest('#creative-stage')&&ui.mode==='place'){const p=targetAt(e.target);if(p&&(!ui.point||p.x!==ui.point.x||p.y!==ui.point.y||p.z!==ui.point.z)){ui.point=p;scheduleScene()}}return}if(gesture.id!==e.pointerId||gesture.multi)return;const g=gesture;if(!g.drag&&Math.hypot(e.clientX-g.x,e.clientY-g.y)>8){g.drag=true;ui.point=g.priorPoint;root.querySelector('#creative-stage [data-ghost]')?.remove()}if(g.drag){const c=world.camera;c.panX=Math.max(-800,Math.min(800,c.panX+(e.clientX-g.lastX)/g.scale));c.panY=Math.max(-800,Math.min(800,c.panY+(e.clientY-g.lastY)/g.scale));g.lastX=e.clientX;g.lastY=e.clientY;scheduleCamera()}}
 function onPointerUp(e){pointers.delete(e.pointerId);root.releasePointerCapture?.(e.pointerId);if(pinch){if(!pointers.size){pinch=null;gesture=null;persist();render()}return}if(!gesture||gesture.id!==e.pointerId)return;const g=gesture;gesture=null;if(g.drag){if(frame!==null){window.cancelAnimationFrame(frame);frame=null;renderCamera()}if(!persist())render();return}if(g.multi||run)return;if(roaming()){
  const obj=world.objects.find(o=>o.id===g.target.closest('[data-object]')?.dataset.object);
  const block=g.target.closest('[data-block]')?.dataset.block.split(',').map(Number);
  const p=obj||(block?{x:block[0],y:block[1]}:targetAt(g.target));
  if(p)trail.walk(world,p);
  return
 }if(ui.mode==='hand')return;if(api.creativeDirect){directPick(g.target);return}const object=g.target.closest('[data-object]'),cell=g.target.closest('[data-cell]');if(object){const o=world.objects.find(o=>o.id===object.dataset.object);if(o)pick({x:o.x,y:o.y,z:o.z},o.id)}else if(cell){const [x,y]=cell.dataset.cell.split(',').map(Number);pick({x,y,z:ui.layer})}}
 function onPointerCancel(){if(gesture)ui.point=gesture.priorPoint;gesture=null;pinch=null;pointers.clear();if(!disposed)renderScene()}
 function onKey(e){if(e.key==='Escape'&&hudPanel){const previous=hudPanel;hudPanel=null;render();root.querySelector(previous==='routes'?'[data-act=trail-map]':`[data-act="hud-${previous==='help'?'menu':previous}"]`)?.focus();return}if(e.key==='Escape'&&preview){preview=null;hudPanel='inventory';render();root.querySelector('[data-act="hud-inventory"]')?.focus();return}if((preview||hudPanel==='help'||hudPanel==='routes')&&e.key==='Tab'){const buttons=[...root.querySelectorAll('.creative-modal button')],first=buttons[0],last=buttons.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}return}if(run)return;if(ui.tab==='build'&&!preview&&!hudPanel&&!e.target.closest('input,textarea,select,[contenteditable="true"]')&&/^[1-6]$/.test(e.key)){const material=slots()[Number(e.key)-1][0];trail?.mode(false);if(hasReward(material)){ui.material=material;ui.painted=false;ui.kind=null;ui.mode='place';ui.color={grass:0,soil:5,stone:7,wood:1,brick:5,water:3}[material]??0;notice='Đang chọn: '+names[material];render();root.querySelector('#creative-stage')?.focus()}else{preview=material;render();root.querySelector('.close-preview')?.focus()}return}if(roaming()&&!hudPanel&&!preview&&ui.tab==='build'){
   const key=({w:'ArrowUp',s:'ArrowDown',a:'ArrowLeft',d:'ArrowRight'})[e.key]||e.key;
   if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(key)){e.preventDefault();trail.step(world,key)}
   else if(e.key==='Enter'&&e.target.closest('#creative-stage')&&trail.destination()){e.preventDefault();root.querySelector('.trail-action')?.click()}
   return
  }
  if(!e.target.closest('#creative-stage'))return;if(e.key==='Enter'){e.preventDefault();place()}else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();const p=ui.point||{x:7,y:7,z:ui.layer};const x=Math.max(0,Math.min(SIZE-1,p.x+(e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0)));
 const y=Math.max(0,Math.min(SIZE-1,p.y+(e.key==='ArrowUp'?-1:e.key==='ArrowDown'?1:0)));
 pick({x,y,z:ui.manualLayer?ui.layer:groundLevel(x,y)});root.querySelector('#creative-stage')?.focus()}}
 function onResize(){if(mesh())trail.refresh();if(hudPanel==='inspect')render()}
 function onHidden(){if(!document.hidden&&mesh())trail.refresh();if(document.hidden)onPointerCancel();if(document.hidden&&run){stop();notice=saved?'Đã dừng chạy thử. Công trình đã được lưu.':'Đã dừng chạy thử. Công trình chưa được lưu.';render()}}
 root.addEventListener('click',onClick);root.addEventListener('pointerdown',onPointerDown);root.addEventListener('pointermove',onPointerMove);root.addEventListener('pointerup',onPointerUp);root.addEventListener('pointercancel',onPointerCancel);root.addEventListener('keydown',onKey);window.addEventListener('blur',onPointerCancel);window.addEventListener('resize',onResize);document.addEventListener('visibilitychange',onHidden);
 render();if(hudPanel==='help')root.querySelector('.close-help')?.focus();return ()=>{disposed=true;trail?.dispose();workshopDispose?.();stop();if(frame!==null)window.cancelAnimationFrame(frame);root.removeEventListener('click',onClick);root.removeEventListener('pointerdown',onPointerDown);root.removeEventListener('pointermove',onPointerMove);root.removeEventListener('pointerup',onPointerUp);root.removeEventListener('pointercancel',onPointerCancel);root.removeEventListener('keydown',onKey);window.removeEventListener('blur',onPointerCancel);window.removeEventListener('resize',onResize);document.removeEventListener('visibilitychange',onHidden)};
}
