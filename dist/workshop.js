import {TOYS,clone,isToy,validWorld,worldAllowed,buildAccess,traceRun} from './creative.js';
export const MAX_CARDS=12,MAX_STEPS=32;
export const EFFECTS=[
 {id:'cakes',name:'Mưa bánh',icon:'🧁',at:1},
 {id:'stars',name:'Bong bóng ngôi sao',icon:'🌟',at:3},
 {id:'choir',name:'Nấm đồng ca',icon:'🍄',at:6},
 {id:'train',name:'Đoàn tàu bánh qua cổng',icon:'🚂',at:10},
 {id:'bounce',name:'Đảo nhún nhảy',icon:'☁️',at:15},
 {id:'festival',name:'Lễ hội cầu vồng',icon:'🌈',at:24}
];
const repeated=(kind,n)=>Array.from({length:n},()=>({kind}));
const notes=sequences=>sequences.map(settings=>settings.map(setting=>({kind:'mushroom',setting})));
const groups=[
 ['balloons','Bóng bay giao hàng',[1,2,3].map(n=>repeated('balloon',n))],
 ['rainbows','Máy cầu vồng',[2,3,4].map(n=>repeated('rainbow',n))],
 ['music','Nấm ngân nga',notes([[0,1,2],[0,2,3],[0,1,2,3]])],
 ['delivery','Bánh qua cổng',[1,2,3].map(n=>[{kind:'portal'},...repeated('robot',n)])],
 ['springs','Sân nhún',[2,3,4].map(n=>repeated('spring',n))],
 ['bakery','Tiệm bánh hình học',[[0,1],[0,1,2],[0,1,0,1]].map(a=>a.map(setting=>({kind:'robot',setting})))],
 ['journey','Chuyến đi kỳ quặc',[[ 'balloon','rainbow'],['spring','mushroom','robot'],['balloon','portal','spring','robot']].map(a=>a.map(kind=>({kind})))],
 ['patterns','Máy theo quy luật',[['balloon','rainbow','balloon','rainbow'],['balloon','balloon','rainbow','balloon','balloon','rainbow'],['balloon','mushroom','rainbow','balloon','mushroom','rainbow']].map(a=>a.map(kind=>({kind})))],
];
const classicOrders=groups.flatMap(([id,title,variants])=>variants.map((target,i)=>({id:`${id}-${i+1}`,title,level:i+1,target,requires:[...new Set(target.map(t=>t.kind))]})));
const mathOrders=[
 {id:'math-mul-1',title:'Hai lần bóng bay',level:1,requireLoopOp:'mul',target:repeated('balloon',2)},
 {id:'math-mul-2',title:'Ba lần cầu vồng',level:2,requireLoopOp:'mul',target:repeated('rainbow',3)},
 {id:'math-mul-3',title:'Bốn chiếc bánh',level:3,requireLoopOp:'mul',target:repeated('robot',4)},
 {id:'math-div-1',title:'Chia thành hai nốt',level:1,requireLoopOp:'div',target:repeated('mushroom',2)},
 {id:'math-div-2',title:'Chia thành ba cú nhún',level:2,requireLoopOp:'div',target:repeated('spring',3)},
 {id:'math-div-3',title:'Chia thành bốn chuyến',level:3,requireLoopOp:'div',target:repeated('balloon',4)}
].map(o=>({...o,requires:[...new Set(o.target.map(t=>t.kind))]}));
export const ORDERS=[...classicOrders,...mathOrders];
export const emptyWorkshop=()=>({pins:0,remainder:0,programs:{'world-1':[],'world-2':[],'world-3':[]},orders:{'world-1':null,'world-2':null,'world-3':null},completed:[],effect:null,run:null});
export const unlockedEffects=w=>EFFECTS.filter(e=>w.completed.length>=e.at);
const int=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const record=v=>v&&typeof v==='object'&&!Array.isArray(v);
const worldId=id=>/^world-[123]$/.test(id);
export function validProgram(program){
 if(!Array.isArray(program))return false;let count=0;
 function card(c,nested=false){count++;if(!record(c))return false;
  if(c.type==='activate')return /^o[1-9]\d*$/.test(c.objectId)&&int(c.setting,0,4);
  if(c.type==='wait')return int(c.beats,1,2);
  if(c.type==='chain')return /^o[1-9]\d*$/.test(c.objectId)&&int(c.maxHops,1,4);
  if(c.type==='repeat')return !nested&&int(c.times,2,3)&&Array.isArray(c.cards)&&c.cards.length<=4&&c.cards.every(x=>card(x,true));
  if(c.type==='repeat-math'){const times=c.op==='mul'?c.a*c.b:c.op==='div'&&c.b!==0&&c.a%c.b===0?c.a/c.b:-1;return !nested&&['mul','div'].includes(c.op)&&int(c.a,2,30)&&int(c.b,1,6)&&int(times,2,6)&&Array.isArray(c.cards)&&c.cards.length<=4&&c.cards.every(x=>card(x,true))}
  return false;
 }
 return program.every(c=>card(c))&&count<=MAX_CARDS;
}
export function countCards(program){return program.reduce((n,c)=>n+1+(['repeat','repeat-math'].includes(c.type)?c.cards.length:0),0)}
export function describeStep(s){if(s.type==='wait')return `Chờ ${s.beats} nhịp`;const toy=TOYS.find(t=>t.id===s.kind);return `${toy?.name||'Chọn lại đồ chơi'}${s.setting===undefined?'':` · ${toy?.settings[s.setting]||''}`}`}
export function compileProgram(program,world,access){
 if(!validProgram(program))throw Error('Chương trình tối đa 12 thẻ, khối lặp chứa tối đa 4 thẻ và không lồng nhau.');
 if(!validWorld(world)||!worldAllowed(world,access))throw Error('Chỉ điều khiển đồ chơi đã mở trên đảo của bé.');
 const steps=[];
 function expand(cards,prefix=''){cards.forEach((c,i)=>{const path=prefix+String(i);
  if(c.type==='repeat'||c.type==='repeat-math'){if(!c.cards.length)throw Error('Thêm thẻ vào khối Lặp nhé.');const times=c.type==='repeat'?c.times:c.op==='mul'?c.a*c.b:c.a/c.b;for(let n=0;n<times;n++){const start=steps.length;expand(c.cards,path+'.');if(c.type==='repeat-math')for(let j=start;j<steps.length;j++)steps[j].sourceLoopOp=c.op}}
  else if(c.type==='chain'){const start=world.objects.find(o=>o.id===c.objectId);if(!start||!isToy(start.kind))throw Error('Chọn lại đồ chơi xuất phát cho thẻ Chuỗi nối nhé.');const run=traceRun(world,start.id),hops=run.steps.slice(0,c.maxHops+1);for(const hop of hops){const object=world.objects.find(o=>o.id===hop.id);if(!object||!access.toys.includes(object.kind))throw Error('Đồ chơi trong chuỗi nối chưa mở.');steps.push({type:'activate',id:object.id,kind:object.kind,setting:object.setting,partnerId:object.partnerId||null,targetId:hop.targetId||null,path,sourceChain:true})}}
  else if(c.type==='wait')steps.push({...c,path});
  else {const object=world.objects.find(o=>o.id===c.objectId),toy=TOYS.find(t=>t.id===object?.kind);if(!toy)throw Error('Chọn lại đồ chơi cho một thẻ Bật nhé.');if(!access.toys.includes(toy.id))throw Error('Đồ chơi này chưa mở.');if(c.setting>=toy.settings.length)throw Error('Chọn lại cách hoạt động của đồ chơi nhé.');steps.push({type:'activate',id:object.id,kind:object.kind,setting:c.setting,partnerId:object.partnerId||null,path});}
  if(steps.length>MAX_STEPS)throw Error('Máy tối đa 32 bước. Bé giảm số lần lặp nhé.');
 });}
 expand(program);if(!steps.some(s=>s.type==='activate'))throw Error('Thêm ít nhất một thẻ Bật đồ chơi nhé.');return steps;
}
export function checkOrder(id,steps,program=[]){
 const order=ORDERS.find(o=>o.id===id);if(!order)return {passed:false,message:'Bé đang chạy phát minh tự do.'};
 const actual=steps.filter(s=>s.type==='activate');
 for(let i=0;i<Math.max(actual.length,order.target.length);i++){
  const want=order.target[i],got=actual[i];
  if(!want)return {passed:false,message:`Sau bước ${order.target.length}, máy đã đủ việc. Bé bỏ bớt bước Bật nhé.`};
  if(!got||want.kind!==got.kind||want.setting!==undefined&&want.setting!==got.setting)return {passed:false,message:`Xem lại bước Bật ${i+1}: cần ${describeStep(want)}.`};
 }
 if(order.requireLoopOp&&!actual.some(s=>s.sourceLoopOp===order.requireLoopOp))return {passed:false,message:`Máy chạy đúng thứ tự rồi! Đơn này mời bé dùng thẻ Lặp phép ${order.requireLoopOp==='mul'?'nhân':'chia'} để chương trình thật gọn nhé.`};
 return {passed:true,message:'Máy làm đúng đơn rồi! Bé là nhà phát minh tài ba!'};
}
export function creditAnswer(workshop,session,correct,units=1){
 if(!correct||session.answered||session.pinCredited||session.wrong||session.usedHint||session.isRepair||session.phase==='result')return false;
 if(!int(units,1,3))return false;session.pinCredited=true;const total=workshop.remainder+units,gained=Math.floor(total/3);workshop.pins+=gained;workshop.remainder=total%3;return gained>0;
}
export function startRun(workshop,world,access){
 if(workshop.run?.status==='active')throw Error('Tiếp tục hoặc kết thúc lượt đang dở trước nhé.');
 if(workshop.pins<1)throw Error('Tự đúng thêm vài câu toán để nạp pin nhé.');
 const program=workshop.programs[world.id],steps=compileProgram(program,world,access),orderId=workshop.orders[world.id];
 const order=ORDERS.find(o=>o.id===orderId);if(order&&!order.requires.every(k=>access.toys.includes(k)))throw Error('Mở các đồ chơi của đơn trước nhé.');
 const next=clone(workshop);next.pins--;next.run={worldId:world.id,world:clone(world),program:clone(program),orderId,cursor:0,status:'active',effect:workshop.effect};return {workshop:next,steps};
}
export function advanceRun(workshop,access){
 const run=workshop.run;if(!run||run.status!=='active')throw Error('Lượt này đã kết thúc.');
 const steps=compileProgram(run.program,run.world,access),next=clone(workshop);next.run.cursor++;
 if(next.run.cursor>=steps.length){next.run.status='done';const result=checkOrder(run.orderId,steps,run.program);if(result.passed&&!next.completed.includes(run.orderId))next.completed.push(run.orderId);const effects=unlockedEffects(next);if(!next.effect&&effects.length)next.effect=effects[0].id;next.run.effect=next.effect;}
 return next;
}
export function validWorkshop(w,island,harbor){
 if(!record(w)||!int(w.pins,0,1e9)||!int(w.remainder,0,2)||!record(w.programs)||!record(w.orders)||!Array.isArray(w.completed)||new Set(w.completed).size!==w.completed.length||!w.completed.every(id=>ORDERS.some(o=>o.id===id)))return false;
 const ids=['world-1','world-2','world-3'],access=buildAccess(island,harbor);
 if(Object.keys(w.programs).length!==3||!ids.every(id=>validProgram(w.programs[id]))||Object.keys(w.orders).length!==3||!ids.every(id=>w.orders[id]===null||ORDERS.some(o=>o.id===w.orders[id]&&o.requires.every(k=>access.toys.includes(k)))))return false;
 if(w.completed.some(id=>!ORDERS.find(o=>o.id===id).requires.every(k=>access.toys.includes(k))))return false;
 if(w.effect!==null&&!unlockedEffects(w).some(e=>e.id===w.effect))return false;
 // Drafts may contain deleted object references; the editor shows them as broken.
 // Runs must always be executable against their saved scene and current unlocks.
 if(w.run!==null){const r=w.run;if(!record(r)||!worldId(r.worldId)||r.world?.id!==r.worldId||!['active','done'].includes(r.status)||!(r.orderId===null||ORDERS.some(o=>o.id===r.orderId&&o.requires.every(k=>access.toys.includes(k))))||!(r.effect===null||unlockedEffects(w).some(e=>e.id===r.effect)))return false;
  try{const steps=compileProgram(r.program,r.world,access);if(!int(r.cursor,0,steps.length)||r.status==='active'&&r.cursor>=steps.length||r.status==='done'&&r.cursor!==steps.length)return false;if(r.status==='done'&&checkOrder(r.orderId,steps,r.program).passed&&!w.completed.includes(r.orderId))return false;}catch{return false}
 }
 return true;
}
