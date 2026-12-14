import test from 'node:test';
import assert from 'node:assert/strict';
import {lessons,questionSet,makeQuestion} from '../dist/content.js';
import {practiceSet,activityQuestion,initialInteraction,isActivityCorrect,updateInteraction} from '../dist/activities.js';
import {questionFingerprint,weeklyEvidence,shiftDay,emptyLearningHistory} from '../dist/learning-history.js';
import {emptyLearning,recordLearning,skillStatus,curriculumQuestions,recommendedTopics} from '../dist/curriculum.js';
import {semesterBank,semesterQuestions,usableSemesterItem} from '../dist/semester.js';
import {replacementQuestion} from '../dist/learning-session.js';
import {regroupHintFor} from '../dist/math-hints.js';
import {fresh,validState,normalizeImport} from '../dist/state.js';
import {recordMission} from '../dist/island.js';
import {begin,confirmRun} from '../dist/archipelago-state.js';
import {parentWeeklyReport} from '../dist/parent-report.js';

function seeded(t){
 let seed=20261214;
 t.mock.method(Math,'random',()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296));
}
const sorted=values=>values.map(Number).sort((a,b)=>a-b);

test('8,400 scored forms: no duplicate item, including the same item with shuffled choices',t=>{
 seeded(t);
 for(const lesson of lessons)for(let i=0;i<100;i++){
  const form=questionSet(lesson,5);
  assert.equal(new Set(form.map(questionFingerprint)).size,5,'lesson '+lesson.id);
  if([29,31,32,35].includes(lesson.id)){
   const minutes=form.filter(q=>q.model?.op==='clock').map(q=>q.model.m);
   assert.ok(minutes.includes(0)&&minutes.includes(30),'lesson '+lesson.id);
  }
 }
 for(let attempt=0;attempt<12;attempt++){
  const pair=[attempt,attempt+1].flatMap(round=>questionSet(lessons[35],5,false,round));
  assert.deepEqual(new Set(pair.map(q=>q.skill)),new Set(['number','add2','sub2','shapes','kg','clock','calendar']));
 }
});

test('terms, arithmetic and comparison: all choices are plausible givens or a specific misconception',t=>{
 seeded(t);
 const check=q=>assert.deepEqual(sorted(q.choices),sorted(q.prompt.match(/\d+/g)),q.prompt);
 for(let i=0;i<100;i++){
  for(const skill of ['terms','multterms','divterms'])check(makeQuestion(skill,i));
  semesterQuestions(3,[]).forEach(check);
  for(const skill of ['add1','add2','sub1','sub2']){
   const q=makeQuestion(skill,i),wrong=String(Number(q.answer)+(skill.startsWith('sub')?10:-10));
   assert.ok(q.choices.includes(wrong));
   assert.match(regroupHintFor(q,wrong),skill.startsWith('sub')?/giảm hàng chục/:/nhớ thêm 1 chục/);
  }
 }
 const comparisons=semesterBank(1)[2].filter(q=>q.prompt.includes('lớn nhất'));
 assert.ok(comparisons.length>0);comparisons.forEach(check);
 assert.ok(semesterBank(3).flat().some(q=>!usableSemesterItem(q)),'old ambiguous terms remain restorable');
});

test('clock repairs keep the same operation, change the face and leave later questions fresh',t=>{
 seeded(t);
 for(let i=0;i<100;i++){
  const trip=practiceSet(lessons[28]);
  for(const [index,q] of trip.entries()){
   const next=replacementQuestion(q,index+1,trip);
   if(q.model?.op==='clock'){
    assert.equal(next.model.op,'clock');
    assert.equal(next.model.m,q.model.m);
    assert.notEqual(next.model.h,q.model.h);
    assert.ok(!trip.some(other=>other.answer===next.answer));
    const legacy={...q};delete legacy.variant;delete legacy.model;
    assert.equal(replacementQuestion(legacy,index).model.m,q.model.m);
   }
   if(q.type==='activity'){
    assert.equal(next.family,'time');
    assert.equal(next.data.m,q.data.m);
    assert.notEqual(next.data.h,q.data.h);
   }
  }
  for(const q of [activityQuestion('time',0,'clock'),activityQuestion('clock15',0,'clockquarter')]){
   q.data.h=1;q.data.m=0;q.answer='1:0';
   assert.equal(isActivityCorrect(q,initialInteraction(q)),false);
  }
 }
});

test('two-column manipulatives require carrying or borrowing at the stated operand width',t=>{
 seeded(t);
 for(const id of [19,20,22,23])for(let i=0;i<100;i++){
  const items=practiceSet(lessons[id-1]).filter(q=>q.type==='activity');
  assert.equal(items.length,2);
  for(const q of items){
   const {a,b,subtract}=q.data,x=initialInteraction(q);
   assert.equal(q.family,'regroup1000');
   assert.equal(a>=10&&a<100,true);assert.equal(b>=10,id===20||id===23);
   assert.equal(subtract,id===22||id===23);
   assert.ok(subtract?a%10<b%10:a%10+b%10>=10);
   const result=String(subtract?a-b:a+b);
   updateInteraction(q,x,'value',result);
   assert.equal(isActivityCorrect(q,x),false,'the final value without the exchange is insufficient');
   updateInteraction(q,x,subtract?'borrow-tens':'carry-ones','');
   if(subtract)updateInteraction(q,x,'remove-subtrahend','');
   assert.equal(isActivityCorrect(q,x),true);
  }
 }
});

test('fixed guided clock task preserves rewards and gallery but cannot become weekly or cumulative mastery, including old data',()=>{
 const s=fresh(),start='2026-12-01';
 s.learningHistory=emptyLearningHistory(start);
 recordMission(s.island,'m01',3,s.island.rulesVersion);
 begin(s.archipelago,0);Object.assign(s.archipelago.active.d,{seq:[3,0,1,2],pick:2,number:8});assert.ok(confirmRun(s,start));
 for(let day=0;day<8;day++){
  begin(s.archipelago,1);Object.assign(s.archipelago.active.d,{hour:8,seen:[6,7,8]});
  assert.ok(confirmRun(s,shiftDay(start,day)));
 }
 assert.equal(s.archipelago.solutions[1].length,1);assert.ok(validState(s));
 const today=shiftDay(start,7),report=weeklyEvidence(s.learningHistory,today);
 assert.equal(report.strong,null);assert.equal(report.review,null);
 assert.equal(report.guided,7);assert.equal(report.rows[0].independent,0);
 assert.equal(skillStatus(s.learning,'clock'),'learning');
 assert.match(parentWeeklyReport(s.learningHistory,s.learning,today),/không tính là tự giải/);
 const copy=normalizeImport(JSON.parse(JSON.stringify(s)));
 assert.deepEqual(copy.archipelago.solutions,s.archipelago.solutions);
 // Simulate old raw evidence written before guided tasks were recognized.
 for(const sample of copy.learning.skills.clock.samples){delete sample.support;sample.ok=true}
 copy.learning.skills.clock.correct=8;
 for(const entries of Object.values(copy.learningHistory.days))for(const e of Object.values(entries))if(e.skill==='clock'){
  Object.assign(e,{independent:true,ok:true,assisted:false});
 }
 assert.ok(validState(copy));assert.equal(weeklyEvidence(copy.learningHistory,today).strong,null);
 assert.equal(skillStatus(copy.learning,'clock'),'learning');
});

test('distinct, unaided whole and half-hour readings can earn both conclusions; repeats alone cannot',()=>{
 const data=emptyLearning(),history=emptyLearningHistory('2026-12-01');
 const clock=(h,m)=>({skill:'clock',type:'choice',prompt:'Đồng hồ đang chỉ mấy giờ?',answer:h+' giờ'+(m?' 30 phút':''),model:{op:'clock',h,m}});
 for(let h=1;h<=8;h++)recordLearning(data,{},clock(h,0),true,h<=4?'2026-12-01':'2026-12-02',history);
 assert.equal(skillStatus(data,'clock'),'learning');
 assert.equal(weeklyEvidence(history,'2026-12-02').strong,null);
 recordLearning(data,{},clock(4,30),true,'2026-12-02',history);
 assert.equal(skillStatus(data,'clock'),'secure');
 assert.equal(weeklyEvidence(history,'2026-12-02').strong.skill,'clock');
 const repeat=emptyLearning(),h=emptyLearningHistory('2026-12-01');
 for(let i=0;i<10;i++)recordLearning(repeat,{},clock(5,i%2?30:0),true,shiftDay(h.startedOn,i),h);
 assert.equal(skillStatus(repeat,'clock'),'learning');
 assert.equal(weeklyEvidence(h,'2026-12-10').strong,null);
});

test('later adaptive trip asks a new example of the missed subskill, never credits the immediate repair',t=>{
 seeded(t);
 const l=emptyLearning(),old=makeQuestion('clock',1);
 recordLearning(l,{},makeQuestion('number'),false,'2026-11-30');
 recordLearning(l,{},old,false,'2026-12-01');
 recordLearning(l,{isRepair:true},replacementQuestion(old),true,'2026-12-01');
 assert.equal(l.skills.clock.attempts,1);
 for(const day of ['2026-12-02','2026-12-03','2026-12-04']){
  const plan=recommendedTopics(l,day);assert.ok(plan.some(t=>t.skill==='clock'));
  const trip=curriculumQuestions(l,null,1,day),retry=trip.find(q=>q.skill==='clock');
  assert.equal(retry.model.m,30);assert.notEqual(retry.answer,old.answer);
 }
});
