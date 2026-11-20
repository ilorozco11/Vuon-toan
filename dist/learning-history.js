// Calendar-day evidence is separate from the ten-sample mastery window.
export const localDay=(date=new Date())=>`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
export const validDay=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d+'T12:00:00Z').toISOString().slice(0,10)===d;
export function shiftDay(day,offset){const date=new Date(day+'T12:00:00Z');date.setUTCDate(date.getUTCDate()+offset);return date.toISOString().slice(0,10)}
export const emptyLearningHistory=(day=localDay())=>({startedOn:day,days:{}});
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
function canonical(value){if(Array.isArray(value))return value.map(canonical);if(object(value))return Object.fromEntries(Object.keys(value).filter(k=>k!=='choices').sort().map(k=>[k,canonical(value[k])]));return value}
export function questionFingerprint(q){return JSON.stringify(canonical([q.skill,q.type,q.problemText||q.prompt,q.answer,q.data||q.model||null]))}
export function validLearningHistory(h,knownSkill=()=>true){
 if(!object(h)||!validDay(h.startedOn)||!object(h.days))return false;
 const dates=Object.keys(h.days).sort();if(!dates.every(validDay)||dates.length>14||dates.length&&dates[0]<shiftDay(dates.at(-1),-13))return false;
 return dates.every(day=>validDay(day)&&day>=h.startedOn&&object(h.days[day])&&Object.entries(h.days[day]).every(([key,e])=>{
  if(!object(e)||!knownSkill(e.skill)||!['independent','ok','assisted','corrected'].every(k=>typeof e[k]==='boolean')||e.ok&&(!e.independent||e.assisted||e.corrected)||e.corrected&&!e.assisted)return false;
  try{const identity=JSON.parse(key);return Array.isArray(identity)&&identity.length===5&&identity[0]===e.skill&&typeof identity[2]==='string'&&typeof identity[3]==='string'}catch{return false}
 }));
}
export function pruneLearningHistory(h,day=localDay()){
 // A clock rollback must not erase newer evidence or create an unbounded window.
 const latest=[day,...Object.keys(h.days)].sort().at(-1),cutoff=shiftDay(latest,-13);
 for(const d of Object.keys(h.days))if(d<cutoff)delete h.days[d];
 return cutoff;
}
export function recordFirstAttempt(h,s,q,correct,day){
 if(!validDay(day)||day<h.startedOn)return false;
 const cutoff=pruneLearningHistory(h,day);if(day<cutoff)return false;
 const key=questionFingerprint(q),entries=h.days[day]||{};
 if(Object.hasOwn(entries,key))return false;
 const independent=!s.usedHint&&!s.wrong;
 entries[key]={skill:q.skill,independent,ok:!!correct&&independent,assisted:!independent||(!correct&&s.engine===2&&!s.legacy&&s.phase!=='test'),corrected:false};
 h.days[day]=entries;s.learningDay=day;s.learningKey=key;return true;
}
export function recordCorrection(h,s,q,correct){
 if(!correct||!s.wrong||s.isRepair||s.learningKey!==questionFingerprint(q))return;
 const e=h.days[s.learningDay]?.[s.learningKey];if(e&&!e.ok){e.assisted=true;e.corrected=true}
}
export function weeklyEvidence(h,today=localDay()){
 const from=shiftDay(today,-6),skills={};let items=0,assisted=0;
 for(const [day,entries] of Object.entries(h.days))if(day>=from&&day<=today)for(const e of Object.values(entries)){
  const r=skills[e.skill]??={skill:e.skill,independent:0,correct:0,assisted:0,corrected:0,days:new Set()};
  items++;assisted+=Number(e.assisted);r.assisted+=Number(e.assisted);r.corrected+=Number(e.corrected);
  if(e.independent){r.independent++;r.correct+=Number(e.ok);r.days.add(day)}
 }
 const rows=Object.values(skills).map(r=>({...r,days:r.days.size,rate:r.independent?r.correct/r.independent:0}));
 const eligible=rows.filter(r=>r.independent>=5&&r.days>=2);
 const strong=eligible.filter(r=>r.rate>=.8).sort((a,b)=>b.rate-a.rate||b.independent-a.independent||a.skill.localeCompare(b.skill))[0]||null;
 const review=eligible.filter(r=>r.rate<.6).sort((a,b)=>a.rate-b.rate||b.independent-a.independent||a.skill.localeCompare(b.skill))[0]||null;
 return {from,to:today,startedOn:h.startedOn,coverageFrom:h.startedOn>from?h.startedOn:from,items,assisted,rows,strong,review,eligible:eligible.length};
}
