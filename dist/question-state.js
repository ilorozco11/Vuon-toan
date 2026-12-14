import {nextPlaceValueStep} from './math-hints.js';

// A pure transition: explanation text, evidence, rewards and persistence are effects of the caller.
export function submitQuestion(session,correct){
 if(session.answered||session.phase==='result')return {session,accepted:false,retry:false,independent:false};
 const next={...session},independent=!!correct&&!next.wrong&&!next.usedHint&&!next.isRepair;
 if(!correct){
  next.wrong=true;next.attempts=(next.attempts||0)+1;
  if(next.engine===2&&!next.legacy&&next.phase!=='test'){
   next.usedHint=true;
   const step=nextPlaceValueStep(next.questions?.[next.index],next.hintLevel);
   if(!step)next.hintLevel=next.attempts;
   if(next.attempts===1){
    if(step)next.hintLevel=step.level;
    return {session:next,accepted:true,retry:true,independent:false,hintExhausted:step?.exhausted===true};
   }
   next.needsRepair=!next.isRepair;
  }
 }
 if(independent)next.score++;
 next.answered=true;next.retryMessage='';
 return {session:next,accepted:true,retry:false,independent};
}
