import {SIZE,HEIGHT,groundLevel,additions,settleEdit} from './island-materials.js';
export {SIZE,HEIGHT,groundLevel};
import {missionPassed} from './island-rules.js';
export {missionPassed, ISLAND_RULES} from './island-rules.js';
import {explorationDecor, explorationLights, explorationRewardId} from './island-exploration.js';

export const MAX_TOYS=24;
export const MATERIALS=[['grass','Cỏ','#b9d980'],['soil','Đất','#cba887'],['stone','Đá','#bacbd2'],['wood','Gỗ','#e0bc7f'],['brick','Gạch','#eaa18a'],['water','Nước','#93cfe6'],...Object.values(additions).flat()];
export const COLORS=['#b9d980','#ffd66d','#f6a6bd','#a8d8f0','#c5b5ee','#eea982','#f5edd8','#a8b5bd'];
export const COLOR_NAMES=['Xanh lá','Vàng nắng','Hồng','Xanh trời','Tím','Cam','Kem','Xám'];
export const TOYS=[
 {id:'balloon',name:'Bến bóng bay',icon:'🎈',mission:'m02',description:'Đưa Thỏ lên cao, ngắm đảo rồi hạ xuống.',settings:['Bay thấp','Bay vừa','Bay cao']},
 {id:'rainbow',name:'Máy phun cầu vồng',icon:'🌈',mission:'m04',description:'Gửi một cơn mưa màu tới món đồ chơi tiếp theo.',settings:['Tia nhỏ','Xòe rộng','Bùng màu']},
 {id:'mushroom',name:'Vườn nấm âm nhạc',icon:'🍄',mission:'m06',description:'Nấm nhún nhảy và ngân nốt nhạc bé chọn.',settings:['Đô','Rê','Mi','Sol','La']},
 {id:'portal',name:'Cặp cổng ú òa',icon:'🌀',mission:'m08',description:'Đặt hai cửa, cho Thỏ biến mất rồi xuất hiện thật bất ngờ!',settings:['Sao lấp lánh','Bong bóng','Hoa nhỏ']},
 {id:'spring',name:'Bệ nhún trên mây',icon:'☁️',mission:'m10',description:'Cho Thỏ nhảy một vòng trên mây rồi chạm đất.',settings:['Nhún thấp','Nhún vừa','Nhún cao']},
 {id:'robot',name:'Robot làm bánh',icon:'🤖',mission:'m12',description:'Làm một chiếc bánh ngộ nghĩnh, gửi tặng bạn ở cuối đường nối.',settings:['Bánh ngôi sao','Bánh trái tim','Bánh mặt cười']}
];
export {HARBOR_MODELS} from './harbor-catalog.js';
import {HARBOR_MODELS,earnedHarborModels} from './harbor-catalog.js';
export const DECOR=[['tree','Cây','🌳'],['flower','Hoa','🌷'],['flag','Cờ','🚩'],['door','Cửa','🚪'],['window','Cửa sổ','🪟'],['fence','Hàng rào','🪵'],['table','Bàn','🪑'],['chair','Ghế','🪑'],['lamp','Đèn','💡'],['gift','Hộp quà','🎁'],['cloud','Đám mây','☁️'],['sign','Biển hình','⭐'],...explorationDecor,...HARBOR_MODELS];
const ideaGroups=[
 ['Nhà cửa kỳ quặc',['Nhà đội mũ cầu vồng','Lâu đài bánh sinh nhật','Khách sạn cho mây','Trường học của khủng long']],
 ['Công viên ngộ nghĩnh',['Sở thú trên trời','Sân nhún của Thỏ','Đường hầm ú òa','Vườn hoa biết hát']],
 ['Máy móc tưởng tượng',['Máy giao bánh qua cổng','Đồng hồ reo bằng nấm','Nhà máy tạo cầu vồng','Trạm gửi quà bằng bóng']],
 ['Thành phố cổ tích',['Tiệm bánh trên mái nhà','Bến xe bong bóng','Cây cầu âm nhạc','Quảng trường mặt cười']],
 ['Những chuyến phiêu lưu',['Sinh nhật trên mặt trăng','Chuyến dã ngoại xuyên cổng','Giải cứu chiếc bánh đi lạc','Hành trình tìm màu bị mất']],
 ['Thử thách khác thường',['Thành phố chỉ dùng ba màu','Ngôi nhà nhỏ có sân chơi lớn','Hai hòn đảo nối bằng phép màu','Công trình khiến Thỏ bất ngờ']]
];
const pairs=[['balloon','rainbow'],['robot','mushroom'],['balloon','spring'],['mushroom','portal'],['balloon','portal'],['spring','rainbow'],['portal','spring'],['mushroom','rainbow'],['robot','portal'],['mushroom','robot'],['rainbow','spring'],['balloon','robot'],['robot','balloon'],['balloon','portal'],['mushroom','spring'],['rainbow','mushroom'],['robot','spring'],['portal','balloon'],['robot','portal'],['rainbow','mushroom'],['rainbow','robot'],['spring','mushroom'],['portal','balloon'],['robot','rainbow']];
export const IDEAS=ideaGroups.flatMap(([group,titles],g)=>titles.map((title,n)=>({id:g*4+n,title,group,toys:pairs[g*4+n]})));
export const clone=value=>JSON.parse(JSON.stringify(value));
export const cellKey=(x,y,z)=>`${x},${y},${z}`;
export const positionOK=(p)=>p&&[p.x,p.y,p.z].every(Number.isInteger)&&p.x>=0&&p.x<SIZE&&p.y>=0&&p.y<SIZE&&p.z>=groundLevel(p.x,p.y)&&p.z<HEIGHT;
export const isToy=kind=>TOYS.some(t=>t.id===kind);
export const MATERIAL_REWARDS=[
 {mission:'m01',material:'grass',decor:['tree','flower']},
 {mission:'m03',material:'wood',decor:['door','window']},
 {mission:'m05',material:'soil',decor:['fence','flag']},
 {mission:'m07',material:'stone',decor:['table','chair']},
 {mission:'m09',material:'brick',decor:['lamp','sign']},
 {mission:'m11',material:'water',decor:['cloud','gift']}
];
export const unlockedToys=island=>TOYS.filter(t=>missionPassed(island,t.mission)).map(t=>t.id);
export function buildAccess(island,harbor){const rewards=MATERIAL_REWARDS.filter(r=>missionPassed(island,r.mission));return {materials:(island?.starterUnlocked&&!missionPassed(island,'m01')?['grass']:[]).concat(rewards.flatMap(r=>[r.material,...additions[r.material].map(m=>m[0])])),decor:(island?.starterUnlocked&&!missionPassed(island,'m01')?['tree']:[]).concat(rewards.flatMap(r=>r.decor),explorationLights(island || {}).filter(light=>light.lit).map(light=>explorationRewardId(light.region)),earnedHarborModels(harbor)),toys:unlockedToys(island)}}
export const rewardMission=id=>MATERIAL_REWARDS.find(r=>r.material===id||additions[r.material].some(m=>m[0]===id)||r.decor.includes(id))?.mission||TOYS.find(t=>t.id===id)?.mission;
export const rewardName=id=>MATERIALS.find(m=>m[0]===id)?.[1]||DECOR.find(d=>d[0]===id)?.[1]||TOYS.find(t=>t.id===id)?.name||id;
export function rewardsForMission(id){const r=MATERIAL_REWARDS.find(r=>r.mission===id);return r?[r.material,...r.decor,...additions[r.material].map(m=>m[0])]:TOYS.filter(t=>t.mission===id).map(t=>t.id)}
const noAccess=()=>({materials:[],decor:[],toys:[]});
export function worldAllowed(w,access){return !!access&&!Array.isArray(access)&&Object.values(w.voxels).every(b=>access.materials?.includes(b.material))&&w.objects.every(o=>(isToy(o.kind)?access.toys:access.decor)?.includes(o.kind))}

export function emptyWorld(index=0){return {id:`world-${index+1}`,name:['Đảo của bé','Vườn trên mây','Xưởng bất ngờ'][index],voxels:{},objects:[],links:{},nextId:1,camera:{zoom:1,rotation:0,panX:0,panY:0}}}
export function dailyIdeas(day){let hash=0;for(const c of day)hash=(hash*31+c.charCodeAt(0))>>>0;const start=hash%24;return [0,7,15].map(n=>IDEAS[(start+n)%24])}
const record=v=>v&&typeof v==='object'&&!Array.isArray(v);
export function validWorld(w){
 if(!record(w)||!/^world-[123]$/.test(w.id)||typeof w.name!=='string'||w.name.length>60||!record(w.voxels)||Object.keys(w.voxels).length>SIZE*SIZE*HEIGHT||!Array.isArray(w.objects)||w.objects.length>256||!record(w.links)||!Number.isInteger(w.nextId)||w.nextId<1||w.nextId>1e9)return false;
 const occupied=new Set();
 for(const [key,b] of Object.entries(w.voxels)){const a=key.split(',').map(Number),p={x:a[0],y:a[1],z:a[2]};if(a.length!==3||!positionOK(p)||key!==cellKey(...a)||!b||!MATERIALS.some(m=>m[0]===b.material)||!Number.isInteger(b.color)||b.color<0||b.color>7)return false;occupied.add(key)}
 const ids=new Set();let toyCount=0;
 for(const o of w.objects){if(!record(o)||!/^o[1-9]\d*$/.test(o.id)||Number(o.id.slice(1))>=w.nextId||ids.has(o.id)||!positionOK(o)||!Number.isInteger(o.rotation)||o.rotation<0||o.rotation>3||!Number.isInteger(o.color)||o.color<0||o.color>7||!Number.isInteger(o.setting)||o.setting<0)return false;const toy=TOYS.find(t=>t.id===o.kind);if(!toy&&!DECOR.some(d=>d[0]===o.kind))return false;if(o.setting>=(toy?.settings.length||1))return false;if(toy)toyCount++;const key=cellKey(o.x,o.y,o.z);if(occupied.has(key))return false;occupied.add(key);ids.add(o.id)}
 if(toyCount>MAX_TOYS)return false;
 for(const o of w.objects){if(o.kind==='portal'){const partner=w.objects.find(p=>p.id===o.partnerId);if(!partner||partner.id===o.id||partner.kind!=='portal'||partner.partnerId!==o.id)return false}else if(o.partnerId)return false}
 for(const [from,to] of Object.entries(w.links)){if(!isToy(w.objects.find(o=>o.id===from)?.kind)||!isToy(w.objects.find(o=>o.id===to)?.kind))return false}
 const c=w.camera;return record(c)&&Number.isFinite(c.zoom)&&c.zoom>=.65&&c.zoom<=2.5&&Number.isInteger(c.rotation)&&c.rotation>=0&&c.rotation<4&&Number.isFinite(c.panX)&&Math.abs(c.panX)<=800&&Number.isFinite(c.panY)&&Math.abs(c.panY)<=800;
}
export const objectAt=(w,p)=>w.objects.find(o=>o.x===p.x&&o.y===p.y&&o.z===p.z);
export const occupied=(w,p)=>!!w.voxels[cellKey(p.x,p.y,p.z)]||!!objectAt(w,p);
const eraseObject=(w,id)=>{const o=w.objects.find(o=>o.id===id);const ids=[id,...(o?.partnerId?[o.partnerId]:[])];w.objects=w.objects.filter(o=>!ids.includes(o.id));for(const [a,b] of Object.entries(w.links))if(ids.includes(a)||ids.includes(b))delete w.links[a]};
function applyEdit(w,a,allowed){
 let extraFalls=[];
 const p=a.position,key=p&&cellKey(p.x,p.y,p.z),o=p&&objectAt(w,p);
 if(['block','erase','paint','object','detonate'].includes(a.type)&&!positionOK(p))throw Error('Chọn một ô trên đảo, ở tầng 1 đến 10 nhé.');
 if(a.type==='block'){if(!allowed.materials?.includes(a.material))throw Error('Làm nhiệm vụ để mở loại khối này nhé.');if(occupied(w,p))throw Error('Ô này đã có vật. Bé chọn ô trống hoặc dùng bút sơn nhé.');if(!MATERIALS.some(m=>m[0]===a.material))throw Error('Vật liệu không hợp lệ.');w.voxels[key]={material:a.material,color:a.color};if(a.painted===true)w.voxels[key].painted=true}
 else if(a.type==='detonate'){if(w.voxels[key]?.material!=='tnt')throw Error('Chọn một khối TNT nhé.');delete w.voxels[key]}
 else if(a.type==='erase'){
  const partner=o?.partnerId?w.objects.find(item=>item.id===o.partnerId):null;
  delete w.voxels[key];
  if(o)eraseObject(w,o.id);
  if(partner)extraFalls=settleEdit(w,{type:'erase',position:partner});
 }
 else if(a.type==='paint'){if(o)o.color=a.color;else if(w.voxels[key]){w.voxels[key].color=a.color;if(Object.values(additions).some(group=>group.some(m=>m[0]===w.voxels[key].material)))w.voxels[key].painted=true;}else throw Error('Chọn khối hoặc đồ chơi để sơn nhé.')}
 else if(a.type==='object'){
  const toy=TOYS.find(t=>t.id===a.kind);if(!(toy?allowed.toys:allowed.decor)?.includes(a.kind))throw Error('Hoàn thành nhiệm vụ để mở bộ đồ chơi này nhé.');if(!toy&&!DECOR.some(d=>d[0]===a.kind))throw Error('Đồ vật không hợp lệ.');
  const positions=a.kind==='portal'?[p,a.partner]:[p];if(positions.some(p=>!positionOK(p)||occupied(w,p))||(positions.length===2&&cellKey(p.x,p.y,p.z)===cellKey(a.partner.x,a.partner.y,a.partner.z)))throw Error('Bé chọn hai ô trống khác nhau cho cặp cổng nhé.');
  if(w.objects.length+positions.length>256)throw Error('Đảo đã có nhiều đồ trang trí. Bé thử một thế giới khác nhé!');if(toy&&w.objects.filter(o=>isToy(o.kind)).length+positions.length>MAX_TOYS)throw Error('Mỗi đảo có tối đa 24 món đồ chơi. Bé vẫn xây khối thoải mái nhé!');
  const added=positions.map(pos=>({id:'o'+w.nextId++,kind:a.kind,...pos,color:a.color,rotation:a.rotation||0,setting:a.setting||0}));if(added.length===2){added[0].partnerId=added[1].id;added[1].partnerId=added[0].id}w.objects.push(...added);
 }
 else if(a.type==='link'){if(![a.from,a.to].every(id=>isToy(w.objects.find(o=>o.id===id)?.kind)))throw Error('Chạm hai đồ chơi để nối phép màu nhé.');w.links[a.from]=a.to}
 else if(a.type==='unlink'){delete w.links[a.id]}
 else if(a.type==='configure'){const item=w.objects.find(o=>o.id===a.id);if(!item)throw Error('Chọn một đồ vật trước nhé.');if(a.rotation!==undefined)item.rotation=a.rotation;if(a.setting!==undefined)item.setting=a.setting}
 else if(a.type==='clear'){w.voxels={};w.objects=[];w.links={}}
 else throw Error('Thao tác không hợp lệ.');
 const falls=settleEdit(w,a);
 if(!validWorld(w))throw Error('Thao tác vượt giới hạn của thế giới.');
 return [...falls,...extraFalls];
}
const editableFields=w=>({voxels:w.voxels,objects:w.objects,links:w.links,nextId:w.nextId});
const snapshot=w=>clone(editableFields(w));
// A harbor award can change a world outside the editor. Undo/redo restores
// whole snapshots, so only reuse a stack if its cursor still matches that world.
export function historyMatchesWorld(world,edits) {
  const cursor=edits.past.at(-1)?.after ?? edits.future.at(-1)?.before;
  return !cursor || JSON.stringify(cursor)===JSON.stringify(editableFields(world));
}
export function editWorld(world,action,allowed=noAccess()) {const next=clone(world);const falls=applyEdit(next,action,allowed);if(!worldAllowed(next,allowed))throw Error('Công trình có vật liệu chưa mở.');const before=snapshot(world),after=snapshot(next);if(JSON.stringify(before)===JSON.stringify(after))return null;Object.assign(world,after);return {before,after,falls}}
export function history(){return {past:[],future:[]}}
export function rememberEdit(h,edit){if(!edit)return false;h.past.push(edit);if(h.past.length>30)h.past.shift();h.future=[];return true}
function restoreEdit(w,from,to,key,access){const e=from.at(-1);if(!e)return false;const restored={...w,...clone(e[key])};if(!validWorld(restored)||!worldAllowed(restored,access))throw Error('Cần mở vật liệu trước khi khôi phục bước này.');from.pop();Object.assign(w,clone(e[key]));to.push(e);return true}
export function undoEdit(w,h,access=noAccess()){return restoreEdit(w,h.past,h.future,'before',access)}
export function redoEdit(w,h,access=noAccess()){return restoreEdit(w,h.future,h.past,'after',access)}
// Simulations describe a journey; they never change the saved world.
export function traceRun(w,start){const visited=new Set(),steps=[];let id=start,reason='complete';while(id){if(visited.has(id)){reason='cycle';break}const o=w.objects.find(o=>o.id===id);if(!o||!isToy(o.kind))break;visited.add(id);let end=o;if(o.kind==='portal'){end=w.objects.find(p=>p.id===o.partnerId);if(!end)break;if(visited.has(end.id)){reason='cycle';break}visited.add(end.id)}const targetId=w.links[end.id]||w.links[o.id]||null;steps.push({id:o.id,kind:o.kind,partnerId:o.partnerId||null,targetId});id=targetId}return {steps,reason}}
