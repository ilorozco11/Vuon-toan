import {semesterBank} from './semester.js';
import {lessons} from './content.js';
import {topicBySkill} from './curriculum.js';
import {parseStage} from './quests.js';
import {islandUnlocked} from './island.js';
import {ISLAND_RULES} from './creative.js';
import {ACTIVITY_FAMILIES,initialInteraction} from './activities.js';
import {explorationMission} from './island-exploration.js';
import {explorationModel, validExplorationInteraction, EXPLORATION_VARIANTS} from './exploration-questions.js';
import {validSpotError} from './bunny-tutor.js';
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const integer=(x,min=0,max=10000)=>Number.isInteger(x)&&x>=min&&x<=max;
function questionOK(q){
 if(!object(q)||typeof q.prompt!=='string'||typeof q.explanation!=='string'||typeof q.answer!=='string')return false;
 if(q.type==='activity'&&q.family==='exploration'){
  const mission=explorationMission(q.islandMission);
  if(!mission||q.skill!==mission.skill||!integer(q.variant,0,EXPLORATION_VARIANTS-1)||!object(q.data)||
   !Array.isArray(q.data.labels)||!Array.isArray(q.steps)||!q.steps.every(t=>typeof t==='string')||
   !Array.isArray(q.hints)||!q.hints.every(t=>typeof t==='string'))return false;
  if(q.policyVersion!==undefined&&![1,2].includes(q.policyVersion))return false;
  const model=explorationModel(mission.id,q.variant,q.policyVersion||1);
  if(q.policyVersion===2&&model.mode!=='journey')return false;
  const labels=model.labels.map(String);
  return q.prompt===model.prompt&&q.answer===String(model.answer)&&Object.keys(model).every(key=>
   key==='labels'?JSON.stringify(q.data.labels.slice().sort())===JSON.stringify(labels.sort()):
   JSON.stringify(q.data[key])===JSON.stringify(model[key]));
 }
 if(q.type==='activity'){
  if(!object(q.data)||!ACTIVITY_FAMILIES.includes(q.family)||!Array.isArray(q.steps)||!q.steps.every(x=>typeof x==='string')||!Array.isArray(q.hints)||!q.hints.every(x=>typeof x==='string')||!Array.isArray(q.choices))return false;
  // Every field needed to initialize/render an activity must retain its structural type.
  const d=q.data,names={ten:['a','b','gap'],line:['a','b','end','min','max'],shop:['target','need'],shape:['mode'],time:['mode','h','m','day','month','year'],place1000:['h','t','u'],regroup1000:['a','b'],groups:['plates','perPlate','total'],wallet:['need','price'],clock15:['h','m']}[q.family];
  if(!names.every(k=>Number.isFinite(d[k])))return false;
  if(q.family==='shop'&&(!Array.isArray(d.packages)||!d.packages.every(Number.isFinite)))return false;
  if(q.family==='wallet'&&(!Array.isArray(d.bills)||!d.bills.every(n=>integer(n,1))))return false;
  if(q.family==='regroup1000'&&![d.A,d.B].every(x=>object(x)&&['h','t','u'].every(k=>integer(x[k],0,9))))return false;
  if(q.family==='shape'&&d.mode===2&&(!Array.isArray(d.lengths)||d.lengths.length!==3||!d.lengths.every(Number.isFinite)))return false;
  return true;
 }
 if(q.type==='spot-error')return validSpotError(q);
 if(q.type==='match')return Array.isArray(q.pairs)&&q.pairs.length===3&&q.pairs.every(p=>object(p)&&typeof p.label==='string'&&typeof p.answer==='string')&&new Set(q.pairs.map(p=>p.id)).size===3&&Array.isArray(q.right)&&q.right.length===3&&q.right.every(x=>typeof x==='string');
 return ['choice','input'].includes(q.type)&&Array.isArray(q.choices)&&q.choices.every(x=>typeof x==='string');
}
function interactionOK(s,q){
 if(s.interaction==null)return true;
 if(q?.type!=='activity'||!object(s.interaction))return false;
 const x=s.interaction,template=initialInteraction(q);
 for(const [key,value] of Object.entries(template)){
  if(Array.isArray(value)){if(!Array.isArray(x[key])||!x[key].every(Number.isFinite))return false}
  else if(value===null){if(x[key]!==null&&!integer(x[key]))return false}
  else if(typeof x[key]!==typeof value||typeof value==='number'&&!Number.isFinite(x[key]))return false;
 }
 if(q.family==='exploration')return validExplorationInteraction(q,x);
 if(q.family==='wallet'&&!(new Set(x.picked).size===x.picked.length&&x.picked.every(i=>integer(i,0,q.data.bills.length-1))))return false;
 if(q.family==='shop'&&!(new Set(x.selected).size===x.selected.length&&x.selected.every(i=>integer(i,0,q.data.packages.length-1))))return false;
 if(['time','clock15'].includes(q.family)&&(!integer(x.hour,1,12)||!integer(x.minute,0,59)))return false;
 return true;
}
export function validSession(s,state){
 if(s===null)return true;
 try{
  if(!object(s)||!integer(s.lesson,1,lessons.length)||!['review','intro','practice','test','result'].includes(s.phase)||!Array.isArray(s.questions)||!s.questions.every(questionOK)||!integer(s.index)||!integer(s.score)||!Array.isArray(s.matched))return false;
  for(const key of ['answered','wrong','usedHint','isRepair','needsRepair','halfway','dailyJourney','fromIsland','featuredCorrect'])if(s[key]!==undefined&&typeof s[key]!=='boolean')return false;
  if(s.phase==='intro'){if(s.questions.length||s.index||s.score||s.game)return false}
  else if(s.phase==='result'){
   if(s.questions.length||s.index)return false;
   const total=s.game?s.total:5;if(!integer(total,1,100)||s.score>total)return false;
   if(s.questId&&!state.quests[s.questId])return false;
   if(s.islandMission&&!s.semesterLesson&&!(state.island.missions[s.islandMission]||state.island.exploration?.[s.islandMission]))return false;
   if(!s.game&&!state.results[s.lesson])return false;
  }else if(s.index>=s.questions.length||s.score>s.index+Number(!!s.answered))return false;
  if(s.questId&&(!parseStage(s.questId)||s.game!==parseStage(s.questId).world||s.islandMission||s.curriculum))return false;
  if(s.islandMission&&(s.game!=='island'||s.islandRulesVersion!==ISLAND_RULES||!islandUnlocked(state.island,s.islandMission)))return false;
  if(s.featuredCorrect&&!explorationMission(s.islandMission))return false;
  if(s.islandShowcase!==undefined&&(s.phase!=='result'||explorationMission(s.islandMission)?.region!==s.islandShowcase||!['cloud-bridge','wind-station','floating-market'].includes(s.islandShowcase)))return false;
  if(s.semesterLesson!==undefined&&(!integer(s.semesterLesson,1,36)||s.lesson!==s.semesterLesson||!state.island.semester||s.islandMission!=='m'+String(Math.ceil(s.lesson/3)).padStart(2,'0')||typeof s.practiceOnly!=='boolean'))return false;
  if(s.semesterLesson&&s.phase!=='result'){
    if(s.phase!=='practice'||s.questions.length!==3)return false;
    const bank=semesterBank(s.lesson);
    if(!s.questions.every((q,index)=>bank[index].some(base=>base.semesterKey===q.semesterKey && base.prompt===q.prompt && base.answer===q.answer) && q.choices.includes(q.answer)))return false;
  }
  if(s.questions.some(q=>q.family==='exploration'&&q.islandMission!==s.islandMission))return false;
  if(explorationMission(s.islandMission)&&s.questions.some(q=>q.family!=='exploration'))return false;
  if(s.dailyJourney&&(!s.curriculum||s.curriculum.skill!==null))return false;
  if(s.fromIsland&&!s.curriculum)return false;
  if(s.curriculum&&(s.game!=='curriculum'||![1,2,3].includes(s.curriculum.level)||(s.curriculum.skill!==null&&!topicBySkill.has(s.curriculum.skill))))return false;
  if(s.game&&!['curriculum','island','detective','bunny','match',...ACTIVITY_FAMILIES].includes(s.game))return false;
  const q=s.questions[s.index];
  if(q?.type==='match'&&!s.matched.every(id=>q.pairs.some(p=>p.id===id)))return false;
  if(q?.type==='spot-error'&&(!['find-bug','pick-fix'].includes(s.spotPhase||'find-bug')||s.spotFoundStep!=null&&!integer(s.spotFoundStep,0,q.bunnySteps.length-1)))return false;
  return interactionOK(s,q);
 }catch{return false}
}
