import {validSemester} from './semester.js';
import {emptyWorld,validWorld,unlockedToys,buildAccess,worldAllowed,missionPassed,rewardsForMission,ISLAND_RULES} from './creative.js';
import {wordQuest} from './quests.js';
import {makeQuestion} from './content.js';
import {fingerprint} from './activities.js';
import {validExploration, explorationMission, explorationUnlocked, recordExploration} from './island-exploration.js';
import {explorationQuestion, EXPLORATION_VARIANTS} from './exploration-questions.js';

export const BLOCKS=['grass','soil','stone','wood','brick','water'];
export const REGIONS=[
 {id:'village',name:'Làng đầu tiên',icon:'🏡',color:'#bce4a7',description:'Dọn đất và dựng ngôi nhà đầu tiên.'},
 {id:'farm',name:'Nông trại vui vẻ',icon:'🥕',color:'#ffd777',description:'Trồng rau, thu hoạch và đưa hàng ra chợ.'},
 {id:'workshop',name:'Xưởng khám phá',icon:'🛠️',color:'#a8dcf5',description:'Lắp đường, sửa cầu và mở xưởng.'}
];
export const MISSIONS=[
 {id:'m01',region:0,title:'Dọn bãi đất',icon:'🪨',story:'Đếm số viên đá để dọn chỗ dựng nhà.',skill:'number',build:'cleared'},
 {id:'m02',region:0,title:'Xây móng nhà',icon:'🧱',story:'Gom đủ gạch để ngôi nhà đứng thật vững.',skill:'add20',build:'house'},
 {id:'m03',region:0,title:'Làm cửa sổ',icon:'🪟',story:'Đếm cạnh và ghép hình làm cửa sổ.',skill:'shapes',build:'window'},
 {id:'m04',region:0,title:'Mở cổng làng',icon:'🚪',story:'Tính số khối còn thiếu để mở cổng.',skill:'story20',build:'gate'},
 {id:'m05',region:1,title:'Gieo vườn cà rốt',icon:'🌱',story:'Tính số luống đất để gieo hạt.',skill:'add20',build:'garden'},
 {id:'m06',region:1,title:'Thu hoạch đúng cân',icon:'⚖️',story:'Cân cà rốt và tính số ki-lô-gam.',skill:'kg',build:'harvest'},
 {id:'m07',region:1,title:'Đưa hàng tới chợ',icon:'🧺',story:'Đong nước và chuẩn bị đơn hàng.',skill:'litre',build:'market'},
 {id:'m08',region:1,title:'Nối đường làng',icon:'🛤️',story:'Nhảy trên tia số để tìm đoạn đường còn thiếu.',skill:'line',build:'road'},
 {id:'m09',region:2,title:'Sửa cây cầu',icon:'🌉',story:'Đo các đoạn để sửa cây cầu qua suối.',skill:'geometry',build:'bridge'},
 {id:'m10',region:2,title:'Chuyển vật liệu',icon:'📦',story:'Cộng số thùng hàng chuyển tới xưởng.',skill:'add2',build:'delivery'},
 {id:'m11',region:2,title:'Lắp đồng hồ quảng trường',icon:'🕰️',story:'Đọc giờ để hẹn chuyến giao hàng.',skill:'clock',build:'clock'},
 {id:'m12',region:2,title:'Khánh thành xưởng',icon:'🏭',story:'Giải phép tính cuối để mở cửa xưởng.',skill:'finalcalc',build:'workshop'}
];
export const EMPTY_ISLAND=()=>({rulesVersion:ISLAND_RULES,missions:{},dailyBonus:null,activeWorldId:'world-1',worlds:[0,1,2].map(emptyWorld)});
export function validLegacyIsland(i){
 if(!i||typeof i!=='object'||Array.isArray(i)||!Number.isInteger(i.blocks)||i.blocks<0||i.blocks>5000||!Array.isArray(i.grid)||i.grid.length!==144||!i.grid.every(x=>x===null||BLOCKS.includes(x))||!BLOCKS.includes(i.selected)||!i.missions||typeof i.missions!=='object'||Array.isArray(i.missions))return false;
 if(!Object.entries(i.missions).every(([id,r])=>MISSIONS.some(m=>m.id===id)&&r&&r.completed===true&&Number.isInteger(r.best)&&r.best>=0&&r.best<=3&&Number.isInteger(r.attempts)&&r.attempts>0))return false;
 if(i.dailyBonus!==null&&!(typeof i.dailyBonus==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(i.dailyBonus)&&!isNaN(Date.parse(i.dailyBonus))))return false;
 const e=i.lastEdit;return e===null||e&&Number.isInteger(e.index)&&e.index>=0&&e.index<144&&(e.before===null||BLOCKS.includes(e.before))&&(e.after===null||BLOCKS.includes(e.after));
}
function validRecords(i){return i&&Number.isInteger(i.blocks)&&i.blocks>=0&&i.blocks<=5000&&i.missions&&typeof i.missions==='object'&&!Array.isArray(i.missions)&&Object.entries(i.missions).every(([id,r])=>MISSIONS.some(m=>m.id===id)&&r&&r.completed===true&&Number.isInteger(r.best)&&r.best>=0&&r.best<=3&&Number.isInteger(r.attempts)&&r.attempts>0)&&(i.dailyBonus===null||typeof i.dailyBonus==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(i.dailyBonus)&&!isNaN(Date.parse(i.dailyBonus)))}
export function validPreviousIsland(i){return !!(validRecords(i)&&Array.isArray(i.worlds)&&i.worlds.length===3&&i.worlds.every(validWorld)&&new Set(i.worlds.map(w=>w.id)).size===3&&i.worlds.some(w=>w.id===i.activeWorldId)&&i.worlds.every(w=>w.objects.every(o=>!['balloon','rainbow','mushroom','portal','spring','robot'].includes(o.kind)||i.missions[{balloon:'m02',rainbow:'m04',mushroom:'m06',portal:'m08',spring:'m10',robot:'m12'}[o.kind]]?.completed)))}
export function validIsland(i,harbor){
 if(!i||(i.starterUnlocked!==undefined&&i.starterUnlocked!==true)||i.rulesVersion!==ISLAND_RULES||!i.missions||typeof i.missions!=='object'||Array.isArray(i.missions)||!validExploration(i)||!validSemester(i.semester))return false;
 if(!Object.entries(i.missions).every(([id,r])=>MISSIONS.some(m=>m.id===id)&&r&&typeof r.completed==='boolean'&&Number.isInteger(r.best)&&r.best>=0&&r.best<=3&&r.completed===(r.best>=2)&&Number.isInteger(r.attempts)&&r.attempts>0&&islandUnlocked(i,id)))return false;
 if(!(i.dailyBonus===null||typeof i.dailyBonus==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(i.dailyBonus)&&!isNaN(Date.parse(i.dailyBonus))))return false;
 const access=buildAccess(i,harbor);
 return Array.isArray(i.worlds)&&i.worlds.length===3&&i.worlds.every(w=>validWorld(w)&&worldAllowed(w,access))&&new Set(i.worlds.map(w=>w.id)).size===3&&i.worlds.some(w=>w.id===i.activeWorldId);
}
export function migrateIsland(i,harbor){if(!i)return EMPTY_ISLAND();if(!validIsland(i,harbor))throw Error('Dữ liệu đảo mới không hợp lệ.');return JSON.parse(JSON.stringify(i))}
export function islandUnlocked(i,id){if(explorationMission(id))return explorationUnlocked(i,id);const n=MISSIONS.findIndex(m=>m.id===id);return i?.rulesVersion===ISLAND_RULES&&n>=0&&(n===0||missionPassed(i,MISSIONS[n-1].id))}
export function recordMission(i,id,score,rulesVersion){
 if(rulesVersion!==ISLAND_RULES||i.rulesVersion!==ISLAND_RULES)throw Error('Hãy bắt đầu nhiệm vụ mới trên đảo này.');
 if(!Number.isInteger(score)||score<0||score>3)throw Error('Kết quả nhiệm vụ không hợp lệ.');
 if(!islandUnlocked(i,id))throw Error('Nhiệm vụ này chưa mở.');
 if(explorationMission(id))return recordExploration(i,id,score);
 const wasPassed=missionPassed(i,id),old=i.missions[id],best=Math.max(old?.best??0,score);
 i.missions[id]={completed:best>=2,best,attempts:(old?.attempts||0)+1};
 return {passed:score>=2,newRewards:!wasPassed&&score>=2?rewardsForMission(id).filter(reward=>!(id==='m01'&&i.starterUnlocked&&['grass','tree'].includes(reward))):[]};
}
export function markIslandDay(i,day){if(i.dailyBonus===day)return false;i.dailyBonus=day;return true}
export function missionQuestions(id,recent={}){const destination=explorationMission(id);if(destination){
 const start=Math.floor(Math.random()*EXPLORATION_VARIANTS), used=new Set();
 return [0,1,2].map(n=>{
  let question;
  for(let offset=0;offset<EXPLORATION_VARIANTS;offset++){
   const candidate=missionQuestion(id,(start+n+offset)%EXPLORATION_VARIANTS,n===0?2:1);
   const key=fingerprint(candidate);
   if(used.has(key))continue;
   question??=candidate;
   if(!(recent[candidate.skill]||[]).includes(key)){question=candidate;break}
  }
  used.add(fingerprint(question));
  return question;
 });
 }const m=MISSIONS.find(x=>x.id===id);if(!m)throw Error('Không tìm thấy nhiệm vụ.');const used=new Set();return [0,1,2].map((n)=>{let q,tries=0;do{q=missionQuestion(id,Math.floor(Math.random()*36)+n*3);q={...q,prompt:`${m.story} ${q.prompt}`};tries++}while((used.has(q.prompt)||(recent[q.skill]||[]).includes(fingerprint(q)))&&tries<60);used.add(q.prompt);return {...q,islandMission:id}})}

export function missionQuestion(id,variant=0,policyVersion=1){
 const destination=explorationMission(id);
 if(destination)return explorationQuestion(destination,variant%EXPLORATION_VARIANTS,policyVersion);
 const m=MISSIONS.find(m=>m.id===id);if(!m)throw Error('Unknown mission');
 const world={geometry:'shape',clock:'time',finalcalc:'detective'}[m.skill];
 const q=m.region===2&&world?wordQuest(world,3,variant):makeQuestion(m.skill,variant,m.region+1);
 return {...q,islandMission:id};
}
