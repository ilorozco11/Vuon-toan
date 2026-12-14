// Calendar-day evidence is separate from the ten-sample mastery window.
export const localDay=(date=new Date())=>`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
export const validDay=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d+'T12:00:00Z').toISOString().slice(0,10)===d;
export function shiftDay(day,offset){const date=new Date(day+'T12:00:00Z');date.setUTCDate(date.getUTCDate()+offset);return date.toISOString().slice(0,10)}
export const emptyLearningHistory=(day=localDay())=>({startedOn:day,days:{}});
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
function canonical(value){if(Array.isArray(value))return value.map(canonical);if(object(value))return Object.fromEntries(Object.keys(value).filter(k=>k!=='choices').sort().map(k=>[k,canonical(value[k])]));return value}
export function questionFingerprint(q){return JSON.stringify(canonical([q.skill,q.type,q.problemText||q.prompt,q.answer,q.data||q.model||null]))}
// The game score and a learning claim are intentionally separate. Recognize old
// question data at read time too, so restoring a v15 save cannot inflate mastery.
export function guidedItem({type,skill,data}){
 if(type==='archipelago')return data?.kind==='clock'&&Number.isInteger(data.tide);
 if(type!=='activity'||!object(data))return false;
 if(data.small)return true; // a worked exchange on the two-column tray
 if('end' in data&&'min' in data&&'max' in data)return skill!=='line';
 if(skill==='calendar'&&data.mode===3)return true; // asked to tap an explicit day
 return false;
}
export function savedItem(key,skill){
 try{
  const values=JSON.parse(key);
  if(Array.isArray(values)&&values.length===5){
   const [name,type,prompt,answer,data]=values;
   return {skill:name,type,prompt,answer,data};
  }
  if(Array.isArray(values)&&values.length===4){
   const [prompt,answer,type,data]=values;
   return {skill,type,prompt,answer,data};
  }
 }catch{/* Very old keys can be opaque. They contain no subskill metadata. */}
 return {skill,prompt:key};
}
function clockFace(q){
 if(q.skill!=='clock')return null;
 if(q.data?.op==='clock')return q.data;
 const face=/^(\d{1,2}) giờ( 30 phút)?$/.exec(q.answer);
 if(face&&q.prompt?.includes('Đồng hồ'))return {h:Number(face[1]),m:face[2]?30:0};
 if(q.prompt?.startsWith('Kim phút chỉ'))return {h:Number(q.answer),m:q.prompt.startsWith('Kim phút chỉ 6,')?30:0};
 return null;
}
// Ignore changes in choices, order, and random fields irrelevant to the task
// (e.g. a hidden date on a clock setter) when checking diversity across days.
export function itemEvidence(key,skill){
 const q=savedItem(key,skill),face=clockFace(q);
 let identity=key;
 if(face)identity='read:'+face.h+':'+face.m;
 else if(q.type==='activity'&&skill==='clock'&&q.data?.mode<3)identity='set:'+q.answer;
 return {identity,guided:guidedItem(q),minute:face?.m};
}
export function evidenceCoverage(skill,items){
 const distinct=new Set(items.map(i=>i.identity)).size;
 const whole=items.some(i=>i.ok&&i.minute===0),half=items.some(i=>i.ok&&i.minute===30);
 return {distinct,whole,half,covered:distinct>=5&&(skill!=='clock'||whole&&half)};
}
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
 const independent=!s.usedHint&&!s.wrong&&!guidedItem(q);
 entries[key]={skill:q.skill,independent,ok:!!correct&&independent,assisted:!independent||(!correct&&s.engine===2&&!s.legacy&&s.phase!=='test'),corrected:false};
 h.days[day]=entries;s.learningDay=day;s.learningKey=key;return true;
}
export function recordCorrection(h,s,q,correct){
 if(!correct||!s.wrong||s.isRepair||s.learningKey!==questionFingerprint(q))return;
 const e=h.days[s.learningDay]?.[s.learningKey];if(e&&!e.ok){e.assisted=true;e.corrected=true}
}
export function weeklyEvidence(h,today=localDay()){
 const from=shiftDay(today,-6),skills={};let items=0,assisted=0,guided=0;
 for(const [day,entries] of Object.entries(h.days))if(day>=from&&day<=today)for(const [key,e] of Object.entries(entries)){
  const r=skills[e.skill]??={skill:e.skill,independent:0,correct:0,assisted:0,corrected:0,guided:0,days:new Set(),items:[]};
  const item=itemEvidence(key,e.skill),helped=e.assisted||item.guided;
  items++;assisted+=Number(helped);guided+=Number(item.guided);
  r.assisted+=Number(helped);r.guided+=Number(item.guided);r.corrected+=Number(e.corrected);
  if(e.independent&&!item.guided){
   r.independent++;r.correct+=Number(e.ok);r.days.add(day);r.items.push({...item,ok:e.ok});
  }
 }
 const rows=Object.values(skills).map(({items,...r})=>({...r,...evidenceCoverage(r.skill,items),days:r.days.size,rate:r.independent?r.correct/r.independent:0}));
 const eligible=rows.filter(r=>r.distinct>=5&&r.days>=2);
 const strong=eligible.filter(r=>r.covered&&r.rate>=.8).sort((a,b)=>b.rate-a.rate||b.independent-a.independent||a.skill.localeCompare(b.skill))[0]||null;
 const review=eligible.filter(r=>r.rate<.6).sort((a,b)=>a.rate-b.rate||b.independent-a.independent||a.skill.localeCompare(b.skill))[0]||null;
 return {from,to:today,startedOn:h.startedOn,coverageFrom:h.startedOn>from?h.startedOn:from,items,assisted,guided,rows,strong,review,eligible:eligible.length};
}
