import {choiceQuestion} from './question-policy.js';

const CASES=[
 {id:'FORGOT_CARRY',skill:'add2',make:n=>{const a=36+n%4*10,b=27;return {a,b,answer:a+b,wrong:a+b-10,steps:[`${a%10} cộng ${b%10} bằng 13, viết 3, nhớ 1.`,`${Math.floor(a/10)} cộng ${Math.floor(b/10)} bằng ${Math.floor(a/10)+Math.floor(b/10)}, viết ${Math.floor(a/10)+Math.floor(b/10)}.`,`Đáp số: ${a+b-10}.`],bug:1}}},
 {id:'REVERSE_UNIT_SUB',skill:'sub2',make:n=>{const a=52+n%4*10,b=28;return {a,b,answer:a-b,wrong:36+n%4*10,steps:['2 không trừ được 8 nên lấy 8 trừ 2 bằng 6.','5 trừ 2 bằng 3.',`Đáp số: ${36+n%4*10}.`],bug:0}}},
 {id:'SWAPPED_HANDS',skill:'clockquarter',make:n=>{const h=2+n%6;return {a:h,b:30,answer:`${h}:30`,wrong:`6:${h*5}`,steps:['Kim dài chỉ số giờ.','Kim ngắn chỉ số 6.',`Đồng hồ chỉ ${6}:${String(h*5).padStart(2,'0')}.`],bug:0}}},
 {id:'RULER_FROM_ONE',skill:'measurechoice',make:n=>{const end=7+n%3,start=2;return {a:start,b:end,answer:end-start,wrong:end,steps:[`Đầu đoạn ở vạch ${start}.`,`Đầu kia ở vạch ${end}.`,`Đoạn dài ${end} cm.`],bug:1}}},
 {id:'ADD_FOR_MULT',skill:'multmeaning',make:n=>{const a=2,b=3+n%3;return {a,b,answer:a*b,wrong:a+b,steps:[`${a} được lấy ${b} lần.`,`${a} + ${b} = ${a+b}.`,`Có tất cả ${a+b} vật.`],bug:1}}},
 {id:'MORE_LESS_TRAP',skill:'moreless',make:n=>{const a=8+n%4,b=3;return {a,b,answer:a+b,wrong:a-b,steps:[`Lan có ${a} bông hoa.`,`Lan nhiều hơn Nga ${b} bông nên tính ${a} − ${b}.`,`Nga có ${a-b} bông hoa.`],bug:1}}}
];

export function makeSpotErrorQuestion(misconception,index=0){
  const spec=CASES.find(x=>x.id===misconception)||CASES[index%CASES.length],m=spec.make(index),numeric=Number(m.answer),answers=Number.isFinite(numeric)?[String(m.answer),String(m.wrong),String(numeric+1),String(Math.max(0,numeric-1))]:[String(m.answer),String(m.wrong),`${m.a}:00`,`${m.a}:15`];
  const q={type:'spot-error',skill:spec.skill,misconception:spec.id,prompt:'Bước đầu tiên nào làm Thỏ tính sai?',problemText:`${m.a} và ${m.b}`,visual:'',bunnySteps:m.steps,bugStepIndex:m.bug,wrongAnswer:String(m.wrong),answer:String(m.answer),choices:[...new Set(answers)].slice(0,4),explanation:'Mình sửa từ bước sai đầu tiên rồi tính lại đáp số.',hints:['Kiểm tra từng bước từ trên xuống.','Đối chiếu phép tính với dữ kiện ban đầu.'],level:2,policyVersion:1,model:{op:'spot-error',misconception:spec.id,a:m.a,b:m.b,bugStepIndex:m.bug}};
  return choiceQuestion(q,2);
}

export const spotErrorSet=(count=6,offset=0)=>Array.from({length:count},(_,i)=>makeSpotErrorQuestion(CASES[(i+offset)%CASES.length].id,i+offset));

export function validSpotError(q){return !!q&&q.type==='spot-error'&&CASES.some(x=>x.id===q.misconception)&&typeof q.problemText==='string'&&Array.isArray(q.bunnySteps)&&q.bunnySteps.length===3&&[0,1].includes(q.bugStepIndex)&&typeof q.answer==='string'&&typeof q.wrongAnswer==='string'&&Array.isArray(q.choices)&&q.choices.includes(q.answer)&&q.choices.includes(q.wrongAnswer)&&new Set(q.choices).size===q.choices.length&&q.model?.misconception===q.misconception}
