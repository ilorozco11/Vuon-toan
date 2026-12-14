import {explorationEngine} from './exploration-engine.js';
import {choiceQuestion,minimumLevel,QUESTION_POLICY} from './question-policy.js';
import {makeQuestion,lessons} from './content.js';
import {basicActivity} from './activity-engine.js';
import {questQuestion,parseStage,repairTimeQuestCalendar} from './quests.js';
import {MISSIONS,missionQuestion} from './island.js';
import {makeSpotErrorQuestion,BUNNY_CONTENT_VERSION} from './bunny-tutor.js';
import {questionFingerprint} from './learning-history.js';

function variantForRepair(old,index){
 // All faces share the same prompt. Saved v15 questions have only the textual
 // answer, so use it to recover the original whole/half-hour objective.
 if(old.skill==='clock'&&old.type==='choice'){
  if(old.model?.op==='clock'||/^\d+ giờ( 30 phút)?$/.test(old.answer))return old.model?.m===30||old.answer.includes('30 phút')?1:0;
  if(old.answer==='60')return 9;
  if(old.answer==='1')return 4;
 }
 if(old.family==='time'&&old.skill==='clock')return old.data.m===30?1:0;
 return old.variant??index;
}
function drawRepair(old,index,attempt){
 if(old.quest)return questQuestion(old.quest.world,old.quest.level,old.quest.variant+index,old.quest.interactive);
 if(old.family==='exploration')return explorationEngine(old).repair(old,index);
 if(old.islandMission)return missionQuestion(old.islandMission,index);
 if(old.type==='activity'){
  const preserve=['time','clock15','regroup1000','groups'].includes(old.family);
  return basicActivity(old.family,preserve?variantForRepair(old,index):index,old.skill,old.minLevel||1);
 }
 if(old.type==='spot-error')return makeSpotErrorQuestion(old.misconception,index);
 const variant=variantForRepair(old,index);
 // Fixed verbal facts can exhaust their template. For those, transfer the same
 // concept to a nearby representation instead of repeating the exact question.
 return makeQuestion(old.skill,attempt<16||old.skill==='clock'?variant:index,old.level||1);
}
export function replacementQuestion(old,index=0,questions=[]){
 const prior=new Set(questions.map(questionFingerprint)),original=questionFingerprint(old);
 let fresh;
 for(let attempt=0;attempt<40;attempt++){
  const q=drawRepair(old,index+attempt,attempt);
  const key=questionFingerprint(q);
  if(key===original||q.prompt===old.prompt&&q.answer===old.answer&&q.visual===old.visual)continue;
  if(!prior.has(key))return q;
  fresh??=q;
 }
 return fresh||drawRepair(old,index,0);
}
export function upgradeSession(s){
 if(!s||!Array.isArray(s.questions))return false;
 let changed=false;
 const level=s.questId?parseStage(s.questId).level:s.islandMission?(MISSIONS.find(m=>m.id===s.islandMission)?.region??1)+1:s.curriculum?.level||lessons[s.lesson-1]?.minLevel||1;
 s.questions=s.questions.map((old,i)=>{
  // Canonical exploration versions have their own save contract; never restamp as general choices.
  if(old.family==='exploration')return old;
  if(old.type==='spot-error'&&old.contentVersion!==BUNNY_CONTENT_VERSION&&i>=s.index&&!(i===s.index&&s.answered)&&s.phase!=='result'){
   changed=true;
   if(i===s.index)Object.assign(s,{interaction:null,matched:[],attempts:0,hintLevel:0,usedHint:false,wrong:false,needsRepair:false,retryMessage:'',demoStep:0,spotPhase:'find-bug',spotFoundStep:null,learningRecorded:false});
   return makeSpotErrorQuestion(old.misconception,i);
  }
  if(old.type==='activity'&&old.family==='time'&&[4,5].includes(old.data?.mode)&&s.questId&&parseStage(s.questId)?.world==='time'&&level===3&&i>=s.index&&!(i===s.index&&s.answered)&&s.phase!=='result'){
   const repaired=repairTimeQuestCalendar(old);if(repaired!==old){changed=true;old=repaired;if(i===s.index)Object.assign(s,{interaction:null,matched:[],retryMessage:'',demoStep:0})}
  }
  if(old.type==='activity'&&old.family==='time'&&old.data?.mode>=3&&i>=s.index&&!(i===s.index&&s.answered)&&s.phase!=='result'){
   const corrected=`Chọn ngày ${old.answer} tháng ${old.data.month} năm ${old.data.year}.`;
   if(old.steps?.[2]!==corrected){const steps=[...old.steps];steps[2]=corrected;changed=true;old={...old,steps,explanation:steps.join(' ')}}
  }
  if(old.policyVersion===QUESTION_POLICY)return old;
  changed=true;let q=old;
  // Completed answers remain intact; only pending challenges can be simplified.
  if(i>=s.index&&!(i===s.index&&s.answered)&&s.phase!=='result'&&minimumLevel(old)>level){
   const context={...old,skill:old.skill||lessons[s.lesson-1].skill};
   if(s.questId&&!context.quest)context.quest={...parseStage(s.questId),variant:i,interactive:old.type==='activity'};
   if(s.islandMission)context.islandMission=s.islandMission;
   q=replacementQuestion(context,i);
   if(i===s.index)Object.assign(s,{interaction:null,matched:[],attempts:0,hintLevel:0,usedHint:false,needsRepair:false,isRepair:false,retryMessage:'',demoStep:0});
  }
  return choiceQuestion(q,level);
 });
 return changed;
}
