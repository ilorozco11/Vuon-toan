import test from 'node:test';
import assert from 'node:assert/strict';
import {lessons,makeQuestion,questionSet} from '../dist/content.js';
import {extraLessons} from '../dist/grade2-catalog.js';
import {readNumber} from '../dist/grade2-questions.js';
import {practiceSet,fingerprint} from '../dist/activities.js';
import {replacementQuestion} from '../dist/learning-session.js';
import {topics,coreTopics,emptyLearning,validLearning,recordLearning,skillStatus,learningStats,recommendedTopics,curriculumQuestions} from '../dist/curriculum.js';
import {fresh,migrate,normalizeImport,validState,finishTest} from '../dist/state.js';
const seeded=t=>{let n=627364;t.mock.method(Math,'random',()=>{n=(1664525*n+1013904223)>>>0;return n/2**32})};
const sum=a=>a.reduce((n,x)=>n+x,0);
function checkModel(q){
 const m=q.model;if(!m)return;
 let answer;
 switch(m.op){
 case 'add':answer=m.a+m.b;break;case 'sub':answer=m.a-m.b;break;
 case 'mul':answer=m.a*m.b;break;case 'div':assert.notEqual(m.b,0);assert.equal(m.a%m.b,0);answer=m.a/m.b;break;
 case 'sum':answer=sum(m.values);break;case 'min':answer=Math.min(...m.values);break;case 'max':answer=Math.max(...m.values);break;
 case 'compare':answer=m.a<m.b?'<':m.a>m.b?'>':'=';break;
 case 'place':answer=m.h*100+m.t*10+m.u;break;
 case 'digit':answer=Math.floor(m.n/m.place)%10;break;
 case 'chain':answer=m.variant===0?m.a+m.b+m.c:m.variant===1?m.a+m.b-m.c:m.a-m.b+m.c;break;
 case 'term':answer=m.values[m.position];break;
 case 'order':answer=[...m.values].sort((a,b)=>a-b).join(' < ');break;
 case 'clock':answer=`${m.h} giờ${m.m?' '+m.m+' phút':''}`;break;
 case 'monthdays':answer=new Date(Date.UTC(m.year,m.month,0)).getUTCDate();break;
 case 'weekday':answer=['Chủ nhật','thứ Hai','thứ Ba','thứ Tư','thứ Năm','thứ Sáu','thứ Bảy'][new Date(Date.UTC(m.year,m.month-1,m.day)).getUTCDay()];break;
 case 'solid':answer=['Khối cầu','Khối trụ','Khối lập phương','Khối hộp chữ nhật'][m.kind];break;
 case 'sides':answer=[3,4,4,5][m.kind];break;
 case 'count':answer=m.variant===0?m.x:m.variant===1?m.y:m.x+m.y;break;
 case 'value':answer=m.value;break;
 case 'chance':answer=m.target==='vàng'?'Không thể':m.blue===0?'Chắc chắn':'Có thể';break;
 case 'pattern':answer=m.start+m.step*(m.decrease?3-m.pos:m.pos);break;
 case 'read':answer=q.variant===1?readNumber(m.n):m.n;break;
 default:throw Error('Unverified model '+m.op);
 }
 assert.equal(q.answer,String(answer),q.prompt);
}
function countRegroups(a,b,subtract){const digits=n=>String(n).padStart(4,'0').split('').reverse().map(Number);const x=digits(a),y=digits(b);let changes=0;for(let i=0;i<3;i++){if(subtract&&x[i]<y[i]){x[i]+=10;x[i+1]--;changes++}if(!subtract&&x[i]+y[i]>=10){x[i+1]++;changes++}}return changes}
test('84 lessons cover 57 core skills plus explicitly separate extension topics',()=>{
 assert.equal(lessons.length,84);assert.equal(extraLessons.length,48);assert.equal(coreTopics.length,57);assert.equal(topics.filter(t=>t.extension).length,12);
 for(const skill of ['read1000','place1000','compare1000','order1000','next1000','round1000','estimate','add1000','sub1000','chaincalc','multmeaning','multterms','mult2','mult5','divmeaning','divterms','div2','div5','storymult','storydiv','lengthunits','lengthcalc','measurechoice','clockquarter','calendarfull','money','solids','tally','pictograph','chance','realpractice'])assert.ok(coreTopics.some(t=>t.skill===skill),skill);
 for(const skill of ['mult34','div34','millimetre','perimeter','missingadd','missingsub','missingfactor','missingdividend'])assert.ok(topics.find(t=>t.skill===skill).extension);
 assert.deepEqual(lessons.slice(0,36).map(l=>l.id),Array.from({length:36},(_,i)=>i+1));
});
test('12,960 generated questions have unique choices, correct quantities and age-bounded arithmetic',t=>{
 seeded(t);
 for(const l of extraLessons)for(const level of [1,2,3])for(let i=0;i<90;i++){
  const q=makeQuestion(l.skill,i,level);assert.equal(q.type,'choice');assert.equal(q.level,Math.max(level,l.minLevel));assert.ok(q.minLevel<=q.level);
  assert.ok(q.prompt&&q.explanation&&q.hints?.length);assert.ok(q.choices.includes(q.answer),l.skill);assert.equal(new Set(q.choices).size,q.choices.length);assert.ok(q.choices.length>=2&&q.choices.length<=(q.level===1?3:4));checkModel(q);
  if(q.level<3)assert.doesNotMatch(q.prompt,/□|quy luật/);
  if(['add1000','sub1000'].includes(q.skill)){const m=q.model;assert.ok(Number(q.answer)>=0&&Number(q.answer)<=1000);assert.equal(countRegroups(m.a,m.b,m.op==='sub'),m.regroup);assert.ok(m.regroup<=1)}
  if(['mult2','mult5','div2','div5'].includes(q.skill)&&q.level<3){const m=q.model,n=Number(q.skill.at(-1));assert.equal(m.op==='mul'?m.a:m.b,n)}
  if(q.skill==='estimate'&&q.variant===0)assert.equal((q.visual.match(/★/g)||[]).length,Number(q.answer),'the pictured estimate has one defensible nearest answer');
  if(q.skill==='place1000'&&q.variant===2){const correct=q.choices.filter(c=>sum(c.split(' + ').map(Number))===Number(q.prompt.match(/\d+/)[0]));assert.deepEqual(correct,[q.answer])}
 }
 assert.equal(readNumber(105),'một trăm linh năm');assert.equal(readNumber(215),'hai trăm mười lăm');assert.equal(readNumber(321),'ba trăm hai mươi mốt');assert.equal(readNumber(1000),'một nghìn');
});
test('new practice and quiz sets vary within a trip and repairs preserve level and topic',t=>{
 seeded(t);
 for(const l of lessons.slice(36)){
  const history={};for(let i=0;i<6;i++){const qs=practiceSet(l,8,history);assert.equal(qs.length,8);assert.equal(new Set(qs.map(fingerprint)).size,8,l.skill);assert.ok(qs.every(q=>['choice','activity'].includes(q.type)&&q.skill===l.skill));assert.ok(Object.values(history).every(h=>h.length<=20))}
  const qs=questionSet(l,5);assert.equal(new Set(qs.map(q=>q.templateId)).size,3);
  for(const level of [1,2,3]){const q=makeQuestion(l.skill,2,level),repair=replacementQuestion(q,7);assert.equal(repair.skill,l.skill);assert.equal(repair.level,q.level)}
 }
 for(const tpc of topics){const qs=curriculumQuestions(emptyLearning(),tpc.skill,1,'2026-11-16');assert.equal(qs.length,6);assert.equal(new Set(qs.map(q=>JSON.stringify([q.prompt,q.answer,q.visual]))).size,6,tpc.skill)}
});
test('progress counts independent first attempts, excludes retries/hints/repairs and needs later recall',()=>{
 const data=emptyLearning(),q=i=>({...makeQuestion('mult2'),prompt:`2 × ${i+1} = ?`,answer:String(2*(i+1)),model:{op:'mul',a:2,b:i+1}});
 const wrong={};recordLearning(data,wrong,q(0),false,'2026-11-16');recordLearning(data,wrong,q(0),true,'2026-11-16');assert.equal(data.skills.mult2.attempts,1);assert.equal(data.skills.mult2.correct,0);
 recordLearning(data,{},q(0),true,'2026-11-16');assert.equal(data.skills.mult2.attempts,1);
 recordLearning(data,{isRepair:true},q(1),true,'2026-11-16');assert.equal(data.skills.mult2.attempts,1);
 recordLearning(data,{usedHint:true},q(1),true,'2026-11-16');assert.equal(data.skills.mult2.correct,0);
 for(let i=2;i<10;i++)recordLearning(data,{},q(i),true,'2026-11-16');assert.equal(skillStatus(data,'mult2'),'learning');
 recordLearning(data,{},q(1),true,'2026-11-17');assert.equal(skillStatus(data,'mult2'),'secure');assert.equal(data.skills.mult2.samples.length,10);
 for(let i=0;i<4;i++)recordLearning(data,{},q(i),false,'2026-11-18');assert.equal(skillStatus(data,'mult2'),'learning');assert.ok(validLearning(data));
 assert.equal(learningStats(data).seen,1);assert.equal(learningStats(data).secure,0);
});
test('adaptive trips revisit weak skills, include one new skill, and never require extension work',()=>{
 const data=emptyLearning();recordLearning(data,{},makeQuestion('mult2'),false,'2026-11-16');recordLearning(data,{},makeQuestion('div5'),false,'2026-11-16');
 const next=recommendedTopics(data,'2026-11-17');assert.ok(next.some(t=>t.skill==='mult2'));assert.ok(next.some(t=>t.skill==='div5'));assert.ok(next.filter(t=>!data.skills[t.skill]).length<=1);assert.ok(next.every(t=>!t.extension));
 const qs=curriculumQuestions(data,null,1,'2026-11-17');assert.equal(qs.length,6);assert.ok(qs.every(q=>next.some(t=>t.skill===q.skill)));
});
test('v7 migration preserves islands, wallet, scores and active sessions without inventing mastery',()=>{
 const old={...fresh(),version:7,results:{36:{best:5,last:5,attempts:2}},rewards:['test:36'],session:{lesson:36,phase:'test',questions:questionSet(lessons[35],5),index:2,score:2}};delete old.learning;
 const copy=structuredClone(old),up=migrate(old);assert.equal(up.version,11);assert.deepEqual(old,copy);assert.deepEqual(up.learning,emptyLearning());assert.deepEqual(up.session,old.session);assert.deepEqual(up.results,old.results);assert.deepEqual(up.island,old.island);assert.deepEqual(up.workshop,old.workshop);assert.ok(validState(up));
 finishTest(up,84,5);recordLearning(up.learning,{},makeQuestion('mult2'),true,'2026-11-16');const restored=normalizeImport(JSON.parse(JSON.stringify(up)));assert.deepEqual(restored.learning,up.learning);assert.equal(restored.results[84].best,5);assert.equal(restored.session,null);assert.deepEqual(migrate(up),up);
 for(const change of [{skills:{bad:{}}},{skills:{mult2:{attempts:1,correct:2,samples:[]}}},{skills:{mult2:{attempts:1,correct:1,samples:[{key:'a',ok:true,day:'2026-02-31'}]}}}])assert.throws(()=>normalizeImport({...up,learning:change}));
});
