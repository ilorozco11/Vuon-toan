import {choiceQuestion,minimumLevel,QUESTION_POLICY} from './question-policy.js';
import {makeQuestion,lessons} from './content.js';
import {basicActivity} from './activities.js';
import {questQuestion,parseStage,repairTimeQuestCalendar} from './quests.js';
import {MISSIONS,missionQuestion} from './island.js';
import {makeSpotErrorQuestion,BUNNY_CONTENT_VERSION} from './bunny-tutor.js';
export function replacementQuestion(old,index=0){
 if(old.quest)return questQuestion(old.quest.world,old.quest.level,old.quest.variant+index,old.quest.interactive);
 if(old.islandMission)return missionQuestion(old.islandMission,old.family==='exploration'?old.variant+index:index);
 if(old.type==='activity')return basicActivity(old.family,index,old.skill);
 if(old.type==='spot-error')return makeSpotErrorQuestion(old.misconception,index);
 return makeQuestion(old.skill,index,old.level||1);
}
export function upgradeSession(s){
 if(!s||!Array.isArray(s.questions))return false;
 let changed=false;
 const level=s.questId?parseStage(s.questId).level:s.islandMission?(MISSIONS.find(m=>m.id===s.islandMission)?.region??1)+1:s.curriculum?.level||lessons[s.lesson-1]?.minLevel||1;
 s.questions=s.questions.map((old,i)=>{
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
