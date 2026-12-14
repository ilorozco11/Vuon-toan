import {MISSIONS, islandMission} from './island-catalog.js';
export {MISSIONS, REGIONS, missionForLesson, nextIslandMission, semesterMissionScore, SEMESTER_COUNT} from './island-catalog.js';
import {validSemester} from './semester.js';
import {emptyWorld,validWorld,unlockedToys,buildAccess,worldAllowed,missionPassed,rewardsForMission,ISLAND_RULES} from './creative.js';
import {wordQuest} from './quests.js';
import {makeQuestion} from './content.js';
import {fingerprint} from './activity-engine.js';
import {validExploration, explorationMission, explorationUnlocked, recordExploration} from './island-exploration.js';
import {explorationQuestion, EXPLORATION_VARIANTS} from './exploration-engine.js';

export const BLOCKS=['grass','soil','stone','wood','brick','water'];
export const EMPTY_ISLAND=()=>({rulesVersion:ISLAND_RULES,missions:{},dailyBonus:null,activeWorldId:'world-1',worlds:[0,1,2].map(emptyWorld)});
export function validLegacyIsland(i){
 if(!i||typeof i!=='object'||Array.isArray(i)||!Number.isInteger(i.blocks)||i.blocks<0||i.blocks>5000||!Array.isArray(i.grid)||i.grid.length!==144||!i.grid.every(x=>x===null||BLOCKS.includes(x))||!BLOCKS.includes(i.selected)||!i.missions||typeof i.missions!=='object'||Array.isArray(i.missions))return false;
 if(!Object.entries(i.missions).every(([id,r])=>islandMission(id)&&r&&r.completed===true&&Number.isInteger(r.best)&&r.best>=0&&r.best<=3&&Number.isInteger(r.attempts)&&r.attempts>0))return false;
 if(i.dailyBonus!==null&&!(typeof i.dailyBonus==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(i.dailyBonus)&&!isNaN(Date.parse(i.dailyBonus))))return false;
 const e=i.lastEdit;return e===null||e&&Number.isInteger(e.index)&&e.index>=0&&e.index<144&&(e.before===null||BLOCKS.includes(e.before))&&(e.after===null||BLOCKS.includes(e.after));
}
function validRecords(i){return i&&Number.isInteger(i.blocks)&&i.blocks>=0&&i.blocks<=5000&&i.missions&&typeof i.missions==='object'&&!Array.isArray(i.missions)&&Object.entries(i.missions).every(([id,r])=>islandMission(id)&&r&&r.completed===true&&Number.isInteger(r.best)&&r.best>=0&&r.best<=3&&Number.isInteger(r.attempts)&&r.attempts>0)&&(i.dailyBonus===null||typeof i.dailyBonus==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(i.dailyBonus)&&!isNaN(Date.parse(i.dailyBonus)))}
export function validPreviousIsland(i){return !!(validRecords(i)&&Array.isArray(i.worlds)&&i.worlds.length===3&&i.worlds.every(validWorld)&&new Set(i.worlds.map(w=>w.id)).size===3&&i.worlds.some(w=>w.id===i.activeWorldId)&&i.worlds.every(w=>w.objects.every(o=>!['balloon','rainbow','mushroom','portal','spring','robot'].includes(o.kind)||i.missions[{balloon:'m02',rainbow:'m04',mushroom:'m06',portal:'m08',spring:'m10',robot:'m12'}[o.kind]]?.completed)))}
export function validIsland(i,harbor){
 if(!i||(i.starterUnlocked!==undefined&&i.starterUnlocked!==true)||i.rulesVersion!==ISLAND_RULES||!i.missions||typeof i.missions!=='object'||Array.isArray(i.missions)||!validExploration(i)||!validSemester(i.semester))return false;
 if(!Object.entries(i.missions).every(([id,r])=>islandMission(id)&&r&&typeof r.completed==='boolean'&&Number.isInteger(r.best)&&r.best>=0&&r.best<=3&&r.completed===(r.best>=2)&&Number.isInteger(r.attempts)&&r.attempts>0&&islandUnlocked(i,id)))return false;
 if(!(i.dailyBonus===null||typeof i.dailyBonus==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(i.dailyBonus)&&!isNaN(Date.parse(i.dailyBonus))))return false;
 const access=buildAccess(i,harbor);
 return Array.isArray(i.worlds)&&i.worlds.length===3&&i.worlds.every(w=>validWorld(w)&&worldAllowed(w,access))&&new Set(i.worlds.map(w=>w.id)).size===3&&i.worlds.some(w=>w.id===i.activeWorldId);
}
export function migrateIsland(i,harbor){if(!i)return EMPTY_ISLAND();if(!validIsland(i,harbor))throw Error('Dữ liệu đảo mới không hợp lệ.');return JSON.parse(JSON.stringify(i))}
export function islandUnlocked(i,id){if(explorationMission(id))return explorationUnlocked(i,id);const m=islandMission(id);return i?.rulesVersion===ISLAND_RULES&&!!m&&(!m.requires||missionPassed(i,m.requires))}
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
 }const m=islandMission(id);if(!m)throw Error('Không tìm thấy nhiệm vụ.');const used=new Set();return [0,1,2].map((n)=>{let q,tries=0;do{q=missionQuestion(id,Math.floor(Math.random()*36)+n*3);q={...q,prompt:`${m.story} ${q.prompt}`};tries++}while((used.has(q.prompt)||(recent[q.skill]||[]).includes(fingerprint(q)))&&tries<60);used.add(q.prompt);return {...q,islandMission:id}})}

export function missionQuestion(id,variant=0,contentVersion=1){
 const destination=explorationMission(id);
 if(destination)return explorationQuestion(destination,variant%EXPLORATION_VARIANTS,contentVersion);
 const m=islandMission(id);if(!m)throw Error('Unknown mission');
 const world={geometry:'shape',clock:'time',finalcalc:'detective'}[m.skill];
 const q=m.region===2&&world?wordQuest(world,3,variant):makeQuestion(m.skill,variant,m.region+1);
 return {...q,islandMission:id};
}
