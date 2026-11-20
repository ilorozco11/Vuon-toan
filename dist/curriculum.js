import {recordFirstAttempt} from './learning-history.js';
import {lessons,makeQuestion} from './content.js';
const mixed=new Set(['review1','mix20','review20','addmix','mix100','geometry','time','finalcalc','finalmeasure','final']);
export const topics=lessons.filter((l,i)=>!mixed.has(l.skill)&&lessons.findIndex(x=>x.skill===l.skill)===i);
export const coreTopics=topics.filter(l=>!l.extension);
export const topicBySkill=new Map(topics.map(t=>[t.skill,t]));
export const emptyLearning=()=>({skills:{}});
const dateOK=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d+'T12:00:00Z').toISOString().slice(0,10)===d;
const object=x=>x&&typeof x==='object'&&!Array.isArray(x);
export function validLearning(data){
 return !!object(data)&&!!object(data.skills)&&Object.entries(data.skills).every(([key,r])=>topicBySkill.has(key)&&object(r)&&Number.isSafeInteger(r.attempts)&&r.attempts>=1&&Number.isSafeInteger(r.correct)&&r.correct>=0&&r.correct<=r.attempts&&Array.isArray(r.samples)&&r.samples.length>0&&r.samples.length<=10&&r.samples.length<=r.attempts&&r.samples.every(s=>object(s)&&typeof s.key==='string'&&s.key.length<=3000&&typeof s.ok==='boolean'&&dateOK(s.day))&&new Set(r.samples.map(s=>s.day+'|'+s.key)).size===r.samples.length);
}
export function skillStatus(data,skill){
 const r=data.skills[skill];if(!r)return 'new';
 const samples=r.samples,correct=samples.filter(s=>s.ok).length,days=new Set(samples.filter(s=>s.ok).map(s=>s.day));
 return samples.length>=8&&correct>=Math.ceil(samples.length*.8)&&days.size>=2?'secure':'learning';
}
export function learningStats(data){return {total:coreTopics.length,seen:coreTopics.filter(t=>data.skills[t.skill]).length,secure:coreTopics.filter(t=>skillStatus(data,t.skill)==='secure').length}}
export function recordLearning(data,session,q,correct,day,history){
 if(session.learningRecorded||session.isRepair)return false;
 session.learningRecorded=true;
 if(!topicBySkill.has(q.skill)||!dateOK(day)||q.type==='match')return false;
 if(history&&!recordFirstAttempt(history,session,q,correct,day))return false;
 const key=JSON.stringify([q.prompt,q.answer,q.type,q.data||q.model||null]).slice(0,3000);
 const r=data.skills[q.skill]||{attempts:0,correct:0,samples:[]};
 // The same question on the same day cannot inflate evidence; a first wrong answer stays wrong.
 if(r.samples.some(s=>s.key===key&&s.day===day))return false;
 const ok=!!correct&&!session.wrong&&!session.usedHint;
 r.attempts++;r.correct+=Number(ok);r.samples.push({key,day,ok});r.samples=r.samples.slice(-10);data.skills[q.skill]=r;
 return true;
}
export function recommendedTopics(data,day){
 const practiced=coreTopics.filter(t=>data.skills[t.skill]);
 const weak=practiced.filter(t=>skillStatus(data,t.skill)!=='secure').sort((a,b)=>{
  const x=data.skills[a.skill],y=data.skills[b.skill];return x.samples.filter(s=>s.ok).length/x.samples.length-y.samples.filter(s=>s.ok).length/y.samples.length||x.samples.at(-1).day.localeCompare(y.samples.at(-1).day);
 });
 const due=practiced.filter(t=>skillStatus(data,t.skill)==='secure'&&Date.parse(day)-Date.parse(data.skills[t.skill].samples.at(-1).day)>=3*86400000).sort((a,b)=>data.skills[a.skill].samples.at(-1).day.localeCompare(data.skills[b.skill].samples.at(-1).day));
 const next=coreTopics.find(t=>!data.skills[t.skill]);
 // Revisit a small number of skills per trip, adding at most one unseen topic.
 return [...new Map([...weak.slice(0,2),...due.slice(0,1),...(next?[next]:[]),...practiced].map(t=>[t.skill,t])).values()].slice(0,3);
}
export function curriculumQuestions(data,skill,level=1,day,history={}){
 const selected=skill?[topicBySkill.get(skill)]:recommendedTopics(data,day);
 if(!selected.length||selected.some(t=>!t))throw Error('Unknown learning topic');
 const out=[];
 for(let i=0;i<6;i++){
  const t=selected[i%selected.length],base=data.skills[t.skill]?.attempts||0;
  let q,fallback;
  for(let n=0;n<150;n++){
   const candidate=makeQuestion(t.skill,base+Math.floor(i/selected.length)+n,Math.max(level,t.minLevel));
   const key=JSON.stringify([candidate.prompt,candidate.answer,candidate.visual]);
   if(out.some(x=>JSON.stringify([x.prompt,x.answer,x.visual])===key))continue;
   fallback=candidate;
   if(!(history[t.skill]||[]).some(x=>x.includes(JSON.stringify(candidate.prompt)))){q=candidate;break}
  }
  if(!q)q=fallback;if(!q)throw Error('Insufficient questions for '+t.skill);
  out.push(q);
 }
 return out;
}
