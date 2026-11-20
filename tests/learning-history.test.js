import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyLearningHistory,validLearningHistory,questionFingerprint,weeklyEvidence,recordCorrection,shiftDay,localDay} from '../dist/learning-history.js';
import {emptyLearning,recordLearning} from '../dist/curriculum.js';
import {fresh,migrate,normalizeImport,validState} from '../dist/state.js';
import {deriveSyncKeys,encryptState,decryptState} from '../dist/sync.js';
const question=(n=1)=>({skill:'mult2',type:'choice',prompt:`2 × ${n} = ?`,answer:String(n*2),choices:[String(n*2),'99'],model:{b:n,a:2}});
const session=()=>({engine:2,phase:'practice',wrong:false,usedHint:false});
const add=(h,l,n,day,ok=true,s=session())=>{recordLearning(l,s,question(n),ok,day,h);return s};
test('daily identity survives sample eviction, JSON reload, object order and reordered choices',()=>{
 let h=emptyLearningHistory('2026-11-01'),l=emptyLearning();
 for(let n=1;n<=14;n++)add(h,l,n,'2026-11-01');
 h=JSON.parse(JSON.stringify(h));l=JSON.parse(JSON.stringify(l));
 const q={...question(1),choices:['99','2'],model:{a:2,b:1}};
 assert.equal(questionFingerprint(q),questionFingerprint(question(1)));
 assert.equal(recordLearning(l,session(),q,true,'2026-11-01',h),false);
 assert.equal(l.skills.mult2.attempts,14);assert.equal(Object.keys(h.days['2026-11-01']).length,14);
 add(h,l,1,'2026-11-02');assert.equal(l.skills.mult2.attempts,15);assert.ok(validLearningHistory(h));
});
test('wrong first answers remain wrong after correction; hinted, repair and unmapped work cannot become independent evidence',()=>{
 const h=emptyLearningHistory('2026-11-01'),l=emptyLearning(),s=add(h,l,1,'2026-11-01',false);
 s.wrong=true;s.usedHint=true;recordCorrection(h,s,question(1),true);
 add(h,l,2,'2026-11-01',true,{...session(),usedHint:true});
 add(h,l,3,'2026-11-01',true,{...session(),isRepair:true});
 recordLearning(l,session(),{...question(4),skill:'mix100'},true,'2026-11-01',h);
 const row=weeklyEvidence(h,'2026-11-01').rows[0];assert.deepEqual([row.independent,row.correct,row.assisted,row.corrected],[1,0,2,1]);
 assert.ok(validLearningHistory(h));assert.equal(l.skills.mult2.attempts,2);
});
test('calendar pruning includes today and thirteen prior days; rollback never deletes newer records',()=>{
 const h=emptyLearningHistory('2026-10-28'),l=emptyLearning();
 for(let i=0;i<20;i++)add(h,l,1,shiftDay('2026-10-28',i));
 assert.equal(Object.keys(h.days).length,14);assert.equal(Object.keys(h.days).sort()[0],'2026-11-03');
 const before=JSON.stringify(h);add(h,l,2,'2026-10-30');assert.equal(JSON.stringify(h),before);
 assert.equal(shiftDay('2028-03-01',-1),'2028-02-29');assert.equal(localDay(new Date(2026,0,1,0,2)),'2026-01-01');assert.ok(validLearningHistory(h));
});
test('schema 11 migration starts empty today, preserves achievements and never mutates its source',()=>{
 const old={...fresh(),version:11,rewards:['test:1'],results:{1:{best:5,last:5,attempts:1}}};delete old.learningHistory;
 const before=structuredClone(old),next=migrate(old);assert.equal(next.version,12);assert.deepEqual(next.learningHistory,emptyLearningHistory());assert.deepEqual(next.results,old.results);assert.deepEqual(old,before);assert.ok(validState(next));
 assert.equal(validLearningHistory({startedOn:'2026-02-30',days:{}}),false);assert.equal(validLearningHistory({startedOn:'2026-01-01',days:{bogus:{}}}),false);
 const invalid={...fresh(),learningHistory:{startedOn:'2026-11-01',days:{'2026-11-01':{bad:{}}}}};assert.equal(validState(invalid),false);assert.throws(()=>normalizeImport(invalid));
});
test('local backup and encrypted cloud backup preserve evidence exactly and reject invalid history',async()=>{
 const state=fresh();state.learningHistory=emptyLearningHistory('2026-11-01');add(state.learningHistory,state.learning,1,'2026-11-01');
 const copy=normalizeImport(JSON.parse(JSON.stringify(state)));assert.deepEqual(copy.learningHistory,state.learningHistory);
 const keys=await deriveSyncKeys('ABCDEFGHIJKLMNOPQRSTUVWXY2');const restored=await decryptState(await encryptState(state,keys.encKey),keys.encKey,normalizeImport);
 assert.deepEqual(restored.learningHistory,state.learningHistory);assert.ok(validState(restored));
});
test('weekly conclusions require five unaided attempts across two days and obey exact thresholds',()=>{
 const h=emptyLearningHistory('2026-11-01'),l=emptyLearning();
 for(let n=1;n<=5;n++)add(h,l,n,'2026-11-14',n!==5);
 assert.equal(weeklyEvidence(h,'2026-11-20').strong,null);
 add(h,l,6,'2026-11-20');const report=weeklyEvidence(h,'2026-11-20');assert.equal(report.strong.skill,'mult2');assert.equal(report.strong.correct,5);assert.equal(report.strong.independent,6);
 assert.equal(weeklyEvidence(h,'2026-11-21').strong,null); // oldest day falls out
 const low=emptyLearningHistory('2026-11-01'),lowL=emptyLearning();for(let n=1;n<=5;n++)add(low,lowL,n,n<4?'2026-11-19':'2026-11-20',n<=3);
 assert.equal(weeklyEvidence(low,'2026-11-20').review,null);add(low,lowL,6,'2026-11-20',false);assert.equal(weeklyEvidence(low,'2026-11-20').review.correct,3);
});
