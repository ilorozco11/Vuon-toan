import {button,choice,heading,escapeText,labelSelect} from './display.js';
import {pets,blueprints,colors,weatherNames,times,events,residents,shipment,newLine,machineSnapshot,readyPlans,tilesFor,footprint,fits} from './life.js';
import {REGIONS,JOBS,EXTRAS,MISSIONS} from './catalog.js';
import {canFly,companions,progress,gems,available,unlocked,suggestedReview,suggestedJob} from './state.js';
import {friendOptions} from './companion.js';

const care=['Vuốt ve','Cho ăn','Chơi cùng'];
const responses=['dụi má vào tay bé','đã ăn hết đĩa quả','nhảy lên bắt bóng'];
const arrows=[['west','←'],['north','↑'],['south','↓'],['east','→']];
const directions=()=>arrows.map(([key,label])=>button(key,label,'','aria-label="Di chuyển '+label+'"')).join('');
const commandNames={forward:'Tiến',left:'Trái',right:'Phải'};
export const specials=['Cửa hàng gia đình','Kiến trúc sư','Thám tử đôi','Bé làm thầy cô'];

export function getDistrict(view,profile){
 const region=view.region;
 const count=progress(profile.adventure,region);
 const level=Math.floor(count/(region==='companion'?5:region==='space'?8:6));
 const plans=readyPlans(region,level);
 const key=[profile.island.activeWorldId,region,view.lot].join('/');
 const buildings=profile.adventure.life.districts[key]||[];
 const cursor={...view.cursor,kind:plans[view.plan]?.[0]||plans[0][0]};
 return {level,plans,key,buildings,cursor,blocked:!fits(buildings,cursor)};
}

export function activityScreen(view,profile,day){
 const {adventure:a,learning}=profile, life=a.life, region=view.region;
 const {level,plans,buildings,cursor,blocked}=getDistrict(view,profile);
 const friend=friendOptions(profile);
 const screen={header:'',foot:'',items:[],feature:null};
 const job=(m,label)=>m?button('start-'+m.id,label||m.title):'';
 const badge=REGIONS.find(r=>r.id===region);
 switch(view.page){
  case 'district':{
   screen.header=heading(badge.title+' · Khu đất '+(view.lot+1), 'Chạm ô đất hoặc dùng phím mũi tên. '+(blocked?'Ô này chưa đủ chỗ.':''));
   screen.foot='<div class="gem-row">'+labelSelect('plan','Mẫu',plans.map(p=>p[1]),view.plan)+labelSelect('paint','Màu',colors,cursor.paint)+button('rotate','Xoay')+'</div>'+
    '<div class="gem-row">'+directions()+button('place','Xây','gold',blocked?'disabled':'')+
    button('erase','Gỡ')+button('undo','↶','',view.undo.length?'aria-label="Hoàn tác"':'disabled')+'</div>'+
    (tilesFor(level)>1?labelSelect('lot','Khu đất',Array.from({length:tilesFor(level)},(_,i)=>'Ô đất '+(i+1)),view.lot):'');
   screen.land={cursor:{...cursor,blocked},buildings};break;
  }
  case 'ride':{
   const {x,y,z}=view.position;
   const dive=view.vehicle==='submarine';
   const landed=[[1,1],[14,14],[1,14],[14,1],[8,8]].some(([u,v])=>u===x&&v===y);
   screen.header=heading({dragon:'Cưỡi Rồng',boat:'Đi thuyền',submarine:'Tàu ngầm',rocket:'Tên lửa',train:'Tàu mini'}[view.vehicle],
    'Kéo trên cảnh để đi · '+x+', '+y+' · '+(dive?'Độ sâu ':'Độ cao ')+z+' · '+(landed?'Đã đến cờ.':'Đến một lá cờ để dừng.'));
   screen.land={vehicle:view.vehicle,position:view.position,buildings};
   const travel=REGIONS.filter(r=>unlocked(a,r.id)).map(r=>button('travel-'+r.id,r.title)).join('');
   screen.foot='<div class="gem-row">'+directions()+(view.vehicle==='boat'||view.vehicle==='train'?'':button('up',dive?'Lặn':'Lên')+button('down',dive?'Nổi':'Xuống'))+button('land',dive?'Về bến':'Dừng','gold',landed?'':'disabled')+button('home','Về nhà')+'</div>'+
    '<details><summary>Chọn điểm đến</summary>'+travel+'</details>';break;
  }
  case 'friends':{
   const group=companions(profile);
   const id=group.includes(view.pet)?view.pet:group[0];
   const pet=life.friends[id]||{name:pets[id]?.[0],paint:0};
   screen.feature=id;
   screen.header=heading('Bạn đồng hành',id?pets[id][2]:'Giúp quả trứng nở để gặp Rồng Lá.');
   if(!id){screen.foot=button('region-companion','Tới tổ trứng','gold');break}
   screen.foot=group.map(kind=>choice('friend-'+kind,pets[kind][1]+' '+escapeText(life.friends[kind]?.name||pets[kind][0]),kind===id)).join('')+
   '<div class="gem-row"><input data-name aria-label="Tên bạn" maxlength="24" value="'+escapeText(pet.name)+'">'+button('name','Đặt tên')+labelSelect('scarf','Khăn',colors,pet.paint)+'</div>'+
   care.map((label,i)=>button('care-'+i,label)).join('')+button('rest',life.active==='rest'?'Gọi bạn':'Về tổ')+
   (id==='dragon'&&canFly(a)?button('ride-dragon','Cưỡi Rồng','gold'):'')+
   (id==='penguin'?button('ride-submarine','Lặn biển'):id==='turtle'?button('ride-boat','Đi thuyền'):id==='owl'?button('stars','Tìm sao'):id==='fox'?button('region-detective','Tìm manh mối'):id==='robot'?button('machine','Chạy máy'):'');
   screen.friend={...friend,kind:id,color:pet.paint};break;
  }
  case 'jobs':{
   const review=suggestedReview(a,learning,day),next=suggestedJob(a,learning,day);
   screen.header=heading('Việc cư dân',next?'Chọn một việc hoặc ghé thăm các bạn.':'Hoàn thành chương đầu để nhận đơn.');
   screen.foot=job(review,review&&'Ôn lại · '+review.title)+job(next,next&&'Hôm nay · '+next.title)+
   REGIONS.map(r=>{
    const jobs=JOBS.filter(m=>m.region===r.id&&available(a,m.id));
    if(!jobs.length)return '';
    const extra=EXTRAS.find(m=>m.region===r.id);
    return '<details><summary>'+r.title+'</summary>'+jobs.map(m=>job(m)).join('')+job(extra,'☆ '+extra.title)+'</details>';
   }).join('');break;
  }
  case 'town':{
   const t=Object.keys(times).indexOf(life.time);
   screen.header=heading('Ghé thăm cư dân',times[life.time]+' · '+weatherNames[life.weather]);
   screen.foot=residents.map(([name,role,icon,...actions],i)=>{
    const mission=JOBS.filter(m=>m.region==='city')[i];
    const done=a.lastPlayed[mission.id];
    return button('start-'+mission.id,icon+' '+name+' · '+role+'<small>'+actions[t]+(done?' · ♥':'')+'</small>','',available(a,mission.id)?'':'disabled');
   }).join('')+button('parcel','Chuyến cam liên vùng','gold');
   break;
  }
  case 'parcel':{
   const step=life.parcel?.index||0,p=shipment(life.deliveries)[step];
   screen.header=heading('Chuyến cam '+(life.deliveries+1)+' · '+(step+1)+'/4',p.story);
   screen.feature=['farm','train','crate','market'][step];
   screen.foot='<p>'+p.prompt+'</p>'+[-1,0,1].map((_,i)=>p.answer-1+(i+life.deliveries+step)%3).map(n=>button('answer-'+n,n)).join('');break;
  }
  case 'machine':{
   const line=life.lines[profile.island.activeWorldId+'/'+view.line]||newLine();
   const target=view.line===6?10:20;
   const snap=machineSnapshot(line,target);
   const robot=view.line===7;
   const list=Array.from({length:10},(_,i)=>String(i+1));
   if(robot)screen.robot=robotStatus(line);
   screen.feature=robot?'robot':view.line===6?'jar':'crate';
   screen.header=heading('Xưởng thử',robot?'Lập đường đi cho Thỏ Máy.':target+' đầu vào · '+snap.packed+' hộp · '+snap.left+' còn lại');
   screen.items=Array.from({length:Math.min(5,snap.packed)},()=>({kind:'crate'}));
   screen.foot=labelSelect('line','Máy',{5:'Đóng hộp',6:'Nước quả',7:'Robot'},view.line)+
    (robot?'<p>'+line.program.map(x=>commandNames[x]).join(' → ')+'</p>'+Object.entries(commandNames).map(([k,v])=>button('cmd-'+k,v)).join('')+button('pop','↶'):
     '<div class="gem-row">'+labelSelect('batch','Mỗi hộp',Object.fromEntries(list.map(n=>[n,n])),line.batch)+labelSelect('loops','Số lần',Object.fromEntries(list.map(n=>[n,n])),line.loops)+'</div>')+
    '<div class="gem-row">'+button('step','Một bước')+button('play',view.playing?'Tạm dừng':line.step?'Tiếp tục':'Chạy thử','gold')+button('reset','Từ đầu')+'</div>'+
    (robot?'<p>'+screen.robot.label+'</p>':line.step===line.loops?(snap.exact?'Vừa đủ cả chuyến!':snap.left?'Còn hàng trên băng chuyền.':'Thiếu hàng để đóng đủ hộp.'):'Đã chạy '+line.step+'/'+line.loops);
   break;
  }
  case 'calendar':{
   screen.header=heading('Lịch lễ hội',times[life.time]+' · '+weatherNames[life.weather]);
   screen.foot=labelSelect('time','Buổi',times,life.time)+labelSelect('weather','Trời',weatherNames,life.weather)+
    '<div>'+events.map(([name,r],i)=>button('event-'+i,(life.festivals.includes(i)?'✓ ':'')+name,'',unlocked(a,r)?'':'disabled')).join('')+'</div>';break;
  }
  case 'album':{
   screen.header=heading('Sổ kỷ niệm',progress(a)+' việc · '+gems(a).length+' viên ngọc · '+life.deliveries+' chuyến hàng');
   screen.foot=button('photo','Chụp cùng bạn','gold')+life.album.map((photo,i)=>button('photo-'+i,photo.day+' · '+REGIONS.find(r=>r.id===photo.region).title)).join('')+
    REGIONS.map(r=>'<details><summary>'+r.title+(gems(a).includes(r.id)?' · 💎 '+r.gem:'')+'</summary>'+
      MISSIONS.filter(m=>m.region===r.id&&a.completed[m.id]).map(m=>job(m,m.place+' · '+m.title)).join('')+'</details>').join('');
   break;
  }
  case 'photo':{
   const photo=life.album[view.photo];
   screen.header=heading('Một ngày trên đảo',photo.day+' · '+times[photo.time]+' · '+weatherNames[photo.weather]);
   screen.region=photo.region;screen.friend={kind:photo.friend,stage:photo.stage,color:photo.paint};screen.life=photo;
   screen.foot=button('download','Tải ảnh','gold')+button('album','Về sổ kỷ niệm');break;
  }
  case 'family':{
   screen.header=heading('Chơi cùng gia đình','Hai người thay phiên trên cùng thiết bị. Đã hoàn thành '+life.family+' lượt có trợ giúp.');
   screen.foot=specials.map((s,i)=>button('duo-'+i,s)).join('');break;
  }
 }
 return screen;
}

function robotStatus(line){
 let x=0,y=0,angle=0;
 for(const command of line.program.slice(0,line.step)){
  if(command==='left')angle=(angle+3)%4;
  if(command==='right')angle=(angle+1)%4;
  if(command==='forward'){x+=[0,1,0,-1][angle];y+=[1,0,-1,0][angle]}
 }
 return {x,y,angle,label:'Bước '+line.step+' · Vị trí '+x+', '+y+' · Hướng '+['bắc','đông','nam','tây'][angle]};
}

export function changeFriend(life,id,key,value){
 const info=life.friends[id]||{name:pets[id][0],paint:0,care:0};
 if(key==='care')info.care|=1<<value;
 else info[key]=value;
 life.friends[id]=info;
 life.active=id;
 return key==='care'?info.name+' '+responses[value]+'!':'';
}
