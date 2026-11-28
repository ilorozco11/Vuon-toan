import test from 'node:test';
import assert from 'node:assert/strict';
import {semesterBank,semesterQuestions,markDisplayed,ensureSemester,repairSemesterCalendar} from '../dist/semester.js';
import {fresh,normalizeImport} from '../dist/state.js';
import {emptyWorld,editWorld,history,rememberEdit,undoEdit,redoEdit,MATERIALS,groundLevel} from '../dist/creative.js';

// Independently read the givens in the child-facing problem, not the generator's solution.
function solve(q) {
  const p=q.prompt,[a,b,c]=p.match(/\d+/g)?.map(Number)||[];
  if(p.includes('đơn vị nào để ghi'))return p.includes('dung tích')?'l':'kg';
  if(p.includes('tạo thành số'))return a*10+b;
  if(p.includes('chữ số hàng chục'))return Math.floor(a/10);
  if(p.includes('chữ số hàng đơn vị'))return a%10;
  if(p.includes('số nào lớn nhất'))return Math.max(a,b,c);
  if(p.includes('liền trước'))return a-1;
  if(p.includes('liền sau')||p.startsWith('Tia số'))return a+1;
  if(p.includes('số hạng thứ hai'))return b;
  if(p.includes('số bị trừ'))return a;
  if(p.includes('hiệu là'))return a-b;
  if(p.startsWith('Kim phút'))return b;
  if(p.startsWith('Hôm nay'))return p.includes('mai')?a+1:a-1;
  if(p.includes('bao nhiêu ngày'))return new Date(Date.UTC(b,a,0)).getUTCDate();
  if(p.includes('tuần sau')){
    const length=b===2?(c&&c%4===0?29:28):[4,6,9,11].includes(b)?30:31;
    return (a+6)%length+1;
  }
  if(p.includes('giờ đến'))return b-a;
  if(p.includes('Kết thúc lúc'))return a+b;
  if(p.startsWith('Một hàng'))return a*4;
  if(p.includes('hình vuông theo'))return a*2;
  if(p.includes('nét cong và'))return a+b;
  if(p.includes('ngoài. Mấy điểm'))return a;
  if(p.includes('đầu mút'))return a*2;
  if(p.includes('mấy đoạn nhỏ')||p.includes('một lần. Có mấy đoạn'))return a-1;
  if(p.includes('mấy điểm gồm'))return a+1;
  if(p.includes('điểm ở giữa'))return a-2;
  if(p.startsWith('Trên thước'))return b-a;
  if(p.includes('□ ='))return p.includes('−')?a-b:b-a;
  if(p.startsWith('Rổ nhỏ')||p.startsWith('Hai khay')||p.includes(' + ')||p.includes('Hai đoạn')||
     p.includes('hai đoạn dài')||p.startsWith('Vẽ từ')||p.includes('thêm')&&!p.includes('Đã thêm')&&!p.startsWith('Cần')||
     p.includes('Bình nhiều hơn An')&&!p.includes('mấy bút?')||p.includes('Bình nhiều hơn An')&&p.includes('Bình có mấy bút?'))return a+b;
  if(p.includes('Đã thêm')||p.includes('Bình nhiều hơn An mấy bút'))return b-a;
  return a-b;
}
test('36 textbook milestones each have three forms and at least 30 independent problems with correct answers',()=>{
  const corpus=new Set();
  for(let id=1;id<=36;id++){
    const bank=semesterBank(id),local=new Set();
    assert.equal(bank.length,3);
    for(const form of bank){
      assert.ok(form.length>=10);
      for(const q of form){
        assert.equal(q.answer,String(solve(q)),q.prompt);
        local.add(q.semesterKey);corpus.add(q.semesterKey);
      }
    }
    assert.ok(local.size>=30);
  }
  assert.ok(corpus.size>=1080);
});
test('reserve only displayed problems, persist them on restore, and stop when a form is exhausted',()=>{
  const state=fresh(),progress=ensureSemester(state),questions=semesterQuestions(1,[]);
  const session={lesson:1,semesterLesson:1,practiceOnly:false,game:'island',islandMission:'m01',islandRulesVersion:2,questions,score:0,index:0,matched:[],phase:'practice'};
  state.session=session;markDisplayed(session,progress);markDisplayed(session,progress);
  const copy=normalizeImport(JSON.parse(JSON.stringify(state)));
  assert.deepEqual(copy.session,session);
  assert.deepEqual(copy.island.semester.seen,[questions[0].semesterKey]);
  assert.ok(semesterQuestions(1,progress.seen).every(q=>!progress.seen.includes(q.semesterKey)));
  const exhausted=semesterBank(1)[0].map(q=>q.semesterKey);
  assert.equal(semesterQuestions(1,exhausted),null);
  const review=semesterQuestions(1,exhausted,true);
  assert.ok(exhausted.includes(review[0].semesterKey));
  assert.ok(review.slice(1).every(q=>!exhausted.includes(q.semesterKey)));
});
test('terrain, one-cell TNT blast, falling stack, and lava contact replay atomically',()=>{
  const w=emptyWorld(),h=history(),access={materials:MATERIALS.map(m=>m[0]),decor:['tree'],toys:[]};
  const edit=(type,x,y,z,fields={})=>rememberEdit(h,editWorld(w,{type,position:{x,y,z},color:0,...fields},access));
  const block=(material,x,y,z)=>edit('block',x,y,z,{material});
  assert.equal(MATERIALS.length,24);assert.equal(groundLevel(19,18),3);
  assert.throws(()=>block('grass',19,18,2));block('grass',23,23,9);
  block('tnt',0,0,0);block('wood',1,0,0);block('gravel',1,0,1);block('sand',1,0,2);
  block('tnt',0,1,0);block('brick',0,2,0);edit('object',0,0,1,{kind:'tree'});
  const before=structuredClone(w);edit('detonate',0,0,0);
  assert.equal(w.voxels['1,0,0'].material,'gravel');assert.equal(w.voxels['1,0,1'].material,'sand');
  assert.equal(w.voxels['0,1,0'],undefined);assert.ok(w.voxels['0,2,0']);assert.equal(w.objects.length,1);
  const after=structuredClone(w);undoEdit(w,h,access);assert.deepEqual(w,before);redoEdit(w,h,access);assert.deepEqual(w,after);
  for(const [first,second] of [['water','lava'],['lava','water']]){
    const x=first==='water'?5:9;
    block(first,x,1,0);block(second,x+1,2,0);assert.equal(w.voxels[[x,1,0]].material,first);
    block(second,x+1,1,0);assert.equal(w.voxels[[first==='water'?x+1:x,1,0]].material,'obsidian');
    undoEdit(w,h,access);assert.equal(w.voxels[[x,1,0]].material,first);
  }
});

test('the Thursday after February 22, 2029 falls on March 1, including resumed questions',()=>{
  const fixed=semesterBank(30)[2].find(q=>q.prompt.includes('22 tháng 2 năm 2029'));
  assert.equal(fixed.answer,'1');
  assert.match(fixed.explanation,/ngày 1 tháng 3/);
  const questions=semesterQuestions(30,[]);
  questions[2]={...fixed,prompt:fixed.prompt.replace(' năm 2029',''),answer:'29',choices:['28','29','30']};
  const original={semesterLesson:30,index:2,questions};
  const repaired=repairSemesterCalendar(original);
  assert.equal(repaired.index,2);
  assert.equal(repaired.questions[2].answer,'1');
  assert.ok(repaired.questions[2].choices.includes('1'));
  assert.equal(original.questions[2].answer,'29');
});
