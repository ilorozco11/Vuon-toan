import test from 'node:test';import assert from 'node:assert/strict';import {parseHTML} from 'linkedom';
import {parentWeeklyReport} from '../dist/parent-report.js';import {emptyLearningHistory,weeklyEvidence} from '../dist/learning-history.js';import {emptyLearning,recordLearning} from '../dist/curriculum.js';
function add(h,l,skill,n,day,ok){recordLearning(l,{phase:'practice',engine:2},{skill,prompt:`Bài ${n}`,type:'choice',answer:'2',choices:['2','3']},ok,day,h)}
test('parent sees an honest partial-week empty state and one actionable existing drill',()=>{
 const {document}=parseHTML(parentWeeklyReport(emptyLearningHistory('2026-11-20'),emptyLearning(),'2026-11-20'));
 assert.match(document.textContent||document.querySelector('section').textContent,/Chưa đủ dữ liệu/);assert.match(document.querySelector('section').textContent,/một phần tuần/);assert.equal(document.querySelectorAll('[data-weekly-drill]').length,1);assert.ok(document.querySelector('details'));
});
test('report selects one strength and lowest proportion weakness, then most evidence',()=>{
 const h=emptyLearningHistory('2026-11-01'),l=emptyLearning();
 for(const [skill,count,correct] of [['mult2',5,4],['div2',6,2],['add20',6,1],['sub20',12,2]])for(let n=0;n<count;n++)add(h,l,skill,n,n%2?'2026-11-20':'2026-11-19',n<correct);
 const r=weeklyEvidence(h,'2026-11-20');assert.equal(r.strong.skill,'mult2');assert.equal(r.review.skill,'sub20');assert.equal(r.review.independent,12);
 const {document}=parseHTML(parentWeeklyReport(h,l,'2026-11-20'));assert.equal(document.querySelector('[data-weekly-drill]').dataset.weeklyDrill,'sub20');assert.equal(document.querySelectorAll('[data-weekly-drill]').length,1);assert.match(document.querySelector('section').textContent,/2\/12 câu tự đúng/);
});
