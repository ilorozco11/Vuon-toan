import {REGIONS,MISSIONS,JOBS,missionById} from './catalog.js';
import {progress,unlocked,nextMission,available,gems,companions,canFly,suggested} from './state.js';
import {problemFor,placeItem,beginAnswer} from './math.js';
import {times,events,newLine,fits,footprint,shipment} from './life.js';
import {stageScene,landscape} from './scene.js';
import {friendOptions} from './companion.js';
import {button,heading,work} from './display.js';
import {activityScreen,getDistrict,changeFriend,specials} from './activities.js';
import {speakPrompt,stopSpeech} from '../speech.js';

const regionById=id=>REGIONS.find(r=>r.id===id);
const directions={west:[-1,0],east:[1,0],north:[0,-1],south:[0,1]};
const bound=(n,max)=>Math.max(0,Math.min(max,n));
const startButton=(m,label)=>button('start-'+m.id,label||m.title,'gold');
const cleanView=()=>({region:'companion',page:'map',pet:null,actor:0,line:5,lot:0,plan:0,undo:[],cursor:{x:7,y:7,paint:0,rotation:0},position:{x:8,y:8,z:0}});

function mapScreen(profile,day){
 const a=profile.adventure,next=suggested(a,profile.learning,day);
 const gemsFound=gems(a);
 const header=heading(gemsFound.length===7?'Lễ hội Cây Thế Giới':'Bảy Viên Ngọc',progress(a)+' / 420 việc · '+gemsFound.length+' / 7 ngọc');
 const resume=next?startButton(next,(a.checkpoints[next.region]?'Tiếp tục · ':'')+next.title):'';
 const places=REGIONS.map(r=>{
  const open=unlocked(a,r.id),done=progress(a,r.id);
  return button('region-'+r.id,'<b>'+r.title+'</b><small>'+(open?(gemsFound.includes(r.id)?'💎 '+r.gem:done+' / '+MISSIONS.filter(m=>m.region===r.id).length+' việc'):'🔒 '+r.gate)+'</small>','',open?'':'disabled');
 }).join('');
 const foot=resume+'<div class="gem-places">'+places+'</div><div class="gem-row">'+
  button('friends','Bạn đồng hành')+button('jobs','Việc cư dân')+button('calendar','Lịch hội')+
  button('album','Kỷ niệm')+button('family','Gia đình')+button('other','Hành trình khác')+'</div>';
 return {header,foot,festival:gemsFound.length===7,feature:'tree'};
}
function regionScreen(view,profile){
 const {region}=view,a=profile.adventure,r=regionById(region);
 const run=a.checkpoints[region];
 if(run){
  const m=missionById(run.id),p=problemFor(run.id,run.seed);
  return {...work(m,p,run),problem:{...p,asset:m.asset},draft:run.draft,feature:region==='companion'&&progress(a,region)<5?'egg':r.asset};
 }
 const m=nextMission(a,region),receipt=a.receipt,last=receipt&&missionById(receipt.id);
 const done=last?.region===region?last:null;
 const count=progress(a,region);
 let story=done?(done.outcome||'Đã xong · '+done.title):m?.story||'Ngọc '+r.gem+' đã về với Cây Thế Giới.';
 if(done&&receipt.helped)story+=' Bé có thể ôn lại ở Việc cư dân.';
 const title=done?'✓ '+done.place:m?.place||r.title;
 const header=heading(title,story);
 const next=m?startButton(m,(done?'Tiếp theo · ':'')+m.title):button('jobs','Nhận việc mới','gold');
 let actions=button('district','Qua cầu xây dựng');
 if(region==='city')actions+=button('town','Cư dân')+button('parcel','Giao cam');
 if(region==='park')actions+=button('machine','Xưởng thử')+button('ride-train','Đi tàu');
 if(region==='ocean')actions+=button('ride-boat','Đi thuyền')+(count>=6?button('ride-submarine','Lặn biển'):'');
 if(canFly(a))actions+=button('ride-dragon','Cưỡi Rồng');
 if(region==='space')actions+=button('ride-rocket','Lên tên lửa');
 if(count>=5||region!=='companion')actions+=button('friends','Bạn đồng hành');
 return {header,foot:next+'<div class="gem-row">'+actions+'</div>',feature:region==='companion'&&count<5?'egg':r.asset,festival:!m};
}

export function mountAdventure(root,api){
 const panel=document.createElement('section');
 panel.className='gems-panel';
 panel.setAttribute('role','dialog');
 panel.setAttribute('aria-modal','true');
 panel.setAttribute('aria-label','Bảy Viên Ngọc');
 const under=[...root.children].filter(el=>!el.inert);
 under.forEach(el=>el.inert=true);
 root.dataset.gems='';
 root.append(panel);
 const view=cleanView();
 if(api.entry==='adventure-egg'){
  view.page='region';
  view.region=api.profile().adventure.lastRegion||'companion';
 }
 let screen,shot,disposed=false,timer=null,retry=null,notice='';
 const get=()=>api.profile().adventure;
 const find=selector=>panel.querySelector(selector);
 const message=text=>{notice=text;find('[role=alert]').textContent=text};
 function commit(action,success=()=>{}){
  const result=api.commit(action);
  if(!result.ok){
   stop();
   retry=()=>commit(action,success);
   message('Chưa lưu được. Hãy thử lại trước khi đi tiếp.');
   find('[data-gem=retry]').hidden=false;
   return;
  }
  retry=null;
  success();
  render();
 }
 function lifeChange(edit,success){
  const life=structuredClone(get().life);
  edit(life);
  commit({type:'life',life},success);
 }
 function stop(){
  clearInterval(timer);timer=null;view.playing=false;
 }
 function show(page){
  stop();notice='';retry=null;
  view.page=page;render();
 }
 function visit(region){
  if(!unlocked(get(),region))return;
  view.region=region;view.plan=view.lot=0;view.undo=[];
  show('region');
 }
 function start(id,family=false,replace=false){
  const m=missionById(id);
  if(!available(get(),id))return;
  const prior=get().checkpoints[m.region];
  if(prior&&prior.id!==id&&!replace){
   view.swap={id,family};
   show('replace');return;
  }
  commit({type:'start',id,family,replace},()=>{
   view.region=m.region;view.page='region';view.lot=view.plan=0;view.undo=[];
  });
 }
 function paint(){
  if(disposed||!screen||!panel.isConnected)return;
  const stage=find('.gem-stage');
  const width=stage.clientWidth,height=panel.clientHeight;
  const head=find('.gem-top'),dock=find('.gem-bottom');
  const sides=width<panel.clientWidth;
  const top=sides?12:head.offsetHeight,bottom=sides?16:dock.offsetHeight+10;
  const props={width,height,top,bottom,region:view.region,life:get().life,friend:friendOptions(api.profile()),actor:view.actor,...screen};
  shot=screen.land?landscape({...props,...screen.land}):stageScene(props);
  shot.cx+=stage.offsetLeft;
  api.draw(shot);
  for(const pin of shot.pins||[]){
   const el=find('[data-gem="pick-'+pin.i+'"]');
   el.style.left=pin.x+'px';
   el.style.top=pin.y+'px';
  }
 }
 function render(){
  if(disposed)return;
  const profile=api.profile(),a=profile.adventure;
  const focus=document.activeElement?.dataset.gem;
  const scroll=find('.gem-bottom')?.scrollTop||0;
  const oldPage=panel.dataset.page;
  panel.dataset.page=view.page;
  if(view.page==='map')screen=mapScreen(profile,api.day());
  else if(view.page==='region')screen=regionScreen(view,profile);
  else if(view.page==='replace')screen={header:heading('Đổi việc đang làm?','Việc dở ở vùng này sẽ bắt đầu lại.'),foot:button('cancel','Tiếp tục việc cũ')+button('replace','Đổi việc')};
  else if(view.page==='duo')screen=familyScreen();
  else screen=activityScreen(view,profile,api.day());
  let pieces='';
  if(screen.problem){
   const run=a.checkpoints[view.region];
   pieces=screen.problem.values.map((value,i)=>{
    const row=run.draft.findIndex(bin=>bin.includes(i));
    return button('pick-'+i,value,'gem-pin','aria-pressed="'+(row!==-1)+'" aria-label="'+value+(row===-1?'':' · '+screen.problem.bins[row])+'"');
   }).join('');
  }
  const back=view.page==='map'?'exit':'map';
  panel.innerHTML='<div class="gem-top"><nav>'+button(back,back==='map'?'☷ La bàn':'← Về đảo')+
   (view.page!=='map'?button('exit','Về đảo'):'')+button('speak','Nghe')+'</nav>'+screen.header+'</div>'+
   '<div class="gem-stage">'+pieces+'</div><div class="gem-bottom"><span role="alert"></span>'+
   button('retry','Thử lưu lại','','hidden')+screen.foot+'</div>';
  find('[role=alert]').textContent=notice;
  if(oldPage===view.page)find('.gem-bottom').scrollTop=scroll;
  paint();
  const target=[...panel.querySelectorAll('[data-gem]')].find(x=>x.dataset.gem===focus&&!x.disabled&&!x.hidden);
  (target||find('h2')||find('button')).focus({preventScroll:true});
 }
 function familyScreen(){
  const phase=view.duo;
  const examples=[
   ['Bố mẹ chọn giỏ hàng.','Bé chọn đủ tiền trả cho cả giỏ.',['Trả đúng giá','Trả tiền thừa'],['city-02-04','city-02-05']],
   ['Bố mẹ chọn mẫu.','Bé ghép vật liệu theo mẫu.',['Chia ván làm nhà','Chia đất nông trại'],['companion-02-04','city-01-01']],
   ['Một người đọc thước.','Người kia đối chiếu giờ.',['Đo dấu chân','Xem giờ'],['detective-01-03','detective-01-04']],
   ['Bố mẹ chọn bài để Thỏ làm thử.','Bé chỉ cho Thỏ cách sửa.',['Ghép đủ 10','Xếp số'],['companion-01-03','companion-01-04']]
  ][phase];
  return {header:heading(specials[phase],examples[0]+' '+examples[1]),foot:examples[2].map((s,i)=>button('familytask-'+examples[3][i],s,'',available(get(),examples[3][i])?'':'disabled')).join('')+'<p>Mở từng việc trong hành trình để chơi cùng nhau.</p>'};
 }
 function move(id){
  const v=view.page==='ride'?view.position:view.cursor;
  if(directions[id]){
   const [x,y]=directions[id];
   v.x=bound(v.x+x,15);v.y=bound(v.y+y,15);
  }else if(view.page==='ride')v.z=bound(v.z+(id==='up'?1:-1),6);
  render();
 }
 function edit(id){
  const {key,buildings,cursor,blocked}=getDistrict(view,api.profile());
  const next=buildings.slice();
  if(id==='undo'){
   if(!view.undo.length)return;
  }else if(id==='place'){
   if(blocked)return;
   next.push(cursor);
  }else{
   const index=next.findIndex(b=>footprint(b).some(([x,y])=>x===cursor.x&&y===cursor.y));
   if(index<0)return message('Chạm công trình muốn gỡ.');
   next.splice(index,1);
  }
  lifeChange(l=>{l.districts[key]=id==='undo'?view.undo.at(-1):next},()=>{
   if(id==='undo')view.undo.pop();
   else view.undo=[...view.undo.slice(-19),buildings];
  });
 }
 function machine(edit){
  const key=api.worldId+'/'+view.line;
  lifeChange(l=>{
   const line=l.lines[key]||newLine();
   edit(line);
   if(view.line===7)line.loops=Math.max(1,line.program.length);
   l.lines[key]=line;
   if(line.step>=line.loops)stop();
  });
 }
 function step(){
  machine(line=>{line.step=Math.min(line.step+1,line.loops)});
 }
 function petId(){
  const group=companions(api.profile());
  return group.includes(view.pet)?view.pet:group[0];
 }
 function handle(id){
  if(!id||disposed)return;
  if(id==='retry')return retry?.();
  notice='';retry=null;
  const a=get(),region=view.region,run=a.checkpoints[region];
  const [op,...parts]=id.split('-'),arg=parts.join('-'),n=Number(arg);
  if(id==='exit')return api.exit();
  if(id==='other')return api.exit(true);
  if(id==='speak'){
   if(!speakPrompt(find('.gem-top').innerText))message('Thiết bị chưa có giọng đọc tiếng Việt.');
   return;
  }
  if(id==='map')return show('map');
  if(op==='region'||op==='travel')return visit(arg);
  if(op==='start'||op==='familytask')return start(arg,op==='familytask');
  if(id==='cancel')return visit(missionById(view.swap.id).region);
  if(id==='replace')return start(view.swap.id,view.swap.family,true);
  if(op==='duo'){view.duo=n;return show('duo')}
  if(op==='pick'||op==='bin'||['clear','hint','submit'].includes(id)){
   if(!run)return;
   const p=screen.problem;
   const action={region,id:run.id,type:['submit','hint'].includes(id)?id:'input'};
   if(op==='pick')action.draft=placeItem(p,run.draft,n,run.bin);
   if(op==='bin')action.bin=n;
   if(id==='clear')action.draft=beginAnswer(p);
   return commit(action,()=>{
    if(id==='submit'&&get().checkpoints[region])notice='Thử lại nhé!';
   });
  }
  if(op==='ride'){
   view.vehicle=arg;view.position={x:8,y:8,z:arg==='dragon'?2:0};return show('ride');
  }
  if(id==='home')return api.exit();
  if(id==='land')return visit(region);
  if(directions[id]||id==='up'||id==='down')return move(id);
  if(id==='rotate'){view.cursor.rotation=(view.cursor.rotation+1)%4;return render()}
  if(['place','erase','undo'].includes(id))return edit(id);
  if(id==='stars')return lifeChange(l=>{l.time='night';l.weather='stars'});
  if(id==='rest')return lifeChange(l=>{l.active=l.active==='rest'?petId():'rest'});
  if(op==='friend'){
   view.pet=arg;return lifeChange(l=>{l.active=arg});
  }
  if(op==='care'||id==='name'){
   const value=id==='name'?find('[data-name]').value.trim():n;
   if(value==='')return message('Chọn một tên cho bạn nhé.');
   let feedback;
   return lifeChange(l=>{feedback=changeFriend(l,petId(),id==='name'?'name':'care',value)},()=>{notice=feedback});
  }
  if(op==='event'){
   const [,r,chapter,weather]=events[n];
   return lifeChange(l=>{
    l.weather=weather;l.time=weather==='stars'?'night':'day';

   },()=>{view.region=r;view.page='region';view.plan=view.lot=0;view.undo=[];notice=events[n][0]+' · Hoàn thành chương '+chapter+' để nhận dấu hội.'});
  }
  if(id==='download'){
   const canvas=root.querySelector('canvas.island-mesh');
   if(!canvas)return message('Chưa có ảnh để tải.');
   paint();
   {
    const link=document.createElement('a');
    link.download='ky-niem-'+a.life.album[view.photo].day+'.png';
    link.href=canvas.toDataURL('image/png');
    link.click();
   }
   return;
  }
  if(id==='photo'){
   const friend=friendOptions(api.profile());
   return lifeChange(l=>{
    l.album.unshift({region,friend:friend.kind==='egg'?null:friend.kind,stage:friend.stage,paint:friend.color,day:api.day(),weather:l.weather,time:l.time});
    l.album=l.album.slice(0,24);
   },()=>{notice='Đã lưu kỷ niệm.'});
  }
  if(op==='photo'){view.photo=n;return show('photo')}
  if(op==='answer'){
   const index=a.life.parcel?.index||0,correct=n===shipment(a.life.deliveries)[index].answer;
   return lifeChange(l=>{
    if(correct&&index===3){l.deliveries++;l.parcel=null}
    else l.parcel={index:index+Number(correct),mistakes:!correct||!!l.parcel?.mistakes};
   },()=>{notice=!correct?'Kiểm tra lại số giỏ và số quả nhé.':index===3?'Đã giao xong chuyến!':'Đúng rồi!'});
  }
  if(id==='step')return step();
  if(id==='reset'||id==='pop'||op==='cmd'){
   stop();
   return machine(line=>{
    line.step=0;
    if(id==='pop')line.program.pop();
    if(op==='cmd'&&line.program.length<10)line.program.push(arg);
   });
  }
  if(id==='play'){
   if(view.playing)stop();
   else {view.playing=true;timer=setInterval(step,950)}
   return render();
  }
  if(['friends','jobs','album','calendar','town','machine','district','family','parcel'].includes(id))show(id);
 }
 // Keep capture on the dialog as movement redraws the scene controls.
 let stick=null;
 function releaseStick(){
  if(!stick)return;
  clearInterval(stick.timer);
  stick=null;
 }
 panel.onpointerdown=e=>{
  if(view.page!=='ride'||!e.target.closest('.gem-stage')||stick)return;
  panel.setPointerCapture(e.pointerId);
  stick={x:e.clientX,y:e.clientY,id:e.pointerId,timer:setInterval(()=>{
   if(view.page!=='ride')return releaseStick();
   if(stick?.direction)move(stick.direction);
  },220)};
 };
 panel.onpointermove=e=>{
  if(stick?.id!==e.pointerId)return;
  const x=e.clientX-stick.x,y=(e.clientY-stick.y)/.64;
  const next=Math.hypot(x,y)<16?null:x+y>0?(y>x?'south':'east'):(y>x?'west':'north');
  if(next!==stick.direction&&next)move(next);
  stick.direction=next;
 };
 panel.onlostpointercapture=panel.onpointercancel=panel.onpointerup=releaseStick;
 window.addEventListener('blur',releaseStick);
 panel.onclick=e=>{
  const button=e.target.closest('[data-gem]');
  if(button&&panel.contains(button)&&!button.disabled)return handle(button.dataset.gem);
  if(view.page==='district'&&e.target.closest('.gem-stage')){
   const rect=find('.gem-stage').getBoundingClientRect();
   const dist=c=>Math.hypot(e.clientX-rect.left-c.px,e.clientY-rect.top-c.py);
   const cell=shot.cells.reduce((best,c)=>dist(c)<dist(best)?c:best);
   if(dist(cell)<=shot.unit){view.cursor.x=cell.x;view.cursor.y=cell.y;render()}
  }
 };
 panel.onchange=e=>{
  const select=e.target.dataset.select,value=e.target.value;
  if(!select)return;
  stop();
  if(select==='scarf')return lifeChange(l=>changeFriend(l,petId(),'paint',Number(value)));
  if(['time','weather'].includes(select))return lifeChange(l=>{l[select]=value});
  if(['batch','loops'].includes(select))return machine(l=>{l.step=0;l[select]=Number(value)});
  if(select==='paint')view.cursor.paint=Number(value);
  else view[select]=Number(value);
  if(select==='lot')view.undo=[];
  render();
  find('[data-select="'+select+'"]')?.focus();
 };
 panel.onkeydown=e=>{
  if(e.key==='Escape'){e.preventDefault();return view.page==='map'?api.exit():show('map')}
  if(e.key==='Tab'){
   const controls=[...panel.querySelectorAll('button:not(:disabled),summary,input,select')].filter(el=>el.getClientRects().length);
   if(e.shiftKey&&controls[0]===e.target){e.preventDefault();controls.at(-1).focus()}
   else if(!e.shiftKey&&controls.at(-1)===e.target){e.preventDefault();controls[0].focus()}
  }
  if(!['ride','district'].includes(view.page)||e.target.closest('input,select'))return;
  const moveId={arrowup:'north',arrowleft:'west',arrowright:'east',arrowdown:'south',w:'north',a:'west',s:'south',d:'east',' ':'up',shift:'down',e:'land'}[e.key.toLowerCase()];
  if(moveId&&(!['land','up','down'].includes(moveId)||view.page==='ride')){
   e.preventDefault();
   find('[data-gem="'+moveId+'"]:enabled')?.click();
  }
 };
 function pause(){if(document.hidden){releaseStick();stop();stopSpeech()}}
 document.addEventListener('visibilitychange',pause);
 const observer=new ResizeObserver(paint);
 observer.observe(panel);
 const animation=setInterval(()=>{
  if(!document.hidden&&view.page==='district'&&!matchMedia('(prefers-reduced-motion: reduce)').matches){view.actor++;paint()}
 },1400);
 render();
 return {dispose(){
  disposed=true;releaseStick();window.removeEventListener("blur",releaseStick);stop();clearInterval(animation);stopSpeech();
  observer.disconnect();document.removeEventListener('visibilitychange',pause);
  panel.remove();delete root.dataset.gems;
  under.forEach(el=>el.inert=false);api.draw(null);
 }};
}
