import {choiceQuestion} from './question-policy.js';
import {rand,shuffle,clockSvg} from './content.js';
import {daysInMonth} from './grade2-questions.js';
import {activityQuestion,activitySkills,fingerprint,remember} from './activity-engine.js';
export const levels=[{id:1,name:'Khởi đầu',icon:'🌱',detail:'Nhận biết và tính trực tiếp · chạm chọn'},{id:2,name:'Khám phá',icon:'🌼',detail:'Vận dụng một bước · chạm chọn'},{id:3,name:'Chinh phục',icon:'🏆',detail:'Suy luận nhiều bước · vẫn chạm chọn'}];
export const worlds=[
{id:'ten',icon:'🥕',name:'Thung lũng cà rốt',subtitle:'Làm đầy chục, tách và gộp số',badge:'Bậc thầy khay chục',color:'peach',goals:['Cộng qua 10 với số nhỏ','Tách số và tìm phần còn lại','Tìm thành phần còn thiếu trong phạm vi 20']},
{id:'line',icon:'🐾',name:'Đường mòn dấu chân',subtitle:'Nhảy qua những bí mật của con số',badge:'Nhà thám hiểm tia số',color:'sage',goals:['Tiến, lùi trong phạm vi 20','Cộng, trừ một bước đến 50','Cộng, trừ và suy luận đến 100']},
{id:'shop',icon:'🧺',name:'Chợ nhỏ của Sóc',subtitle:'Chọn hàng, cân gạo, đong nước',badge:'Chủ tiệm thông thái',color:'sand',goals:['Chọn đúng lượng trong phạm vi 10','Tính phần thêm hoặc bớt trong phạm vi 20','Kết hợp số đo cùng đơn vị trong phạm vi 60']},
{id:'shape',icon:'🔷',name:'Xưởng hình kỳ diệu',subtitle:'Đếm cạnh, đo đoạn, xoay mảnh ghép',badge:'Kiến trúc sư tí hon',color:'lavender',goals:['Nhận biết cạnh, đỉnh và đoạn thẳng','Ghép hình, cộng độ dài các đoạn','Đo từ vạch khác 0, tìm độ dài còn thiếu']},
{id:'time',icon:'🕰️',name:'Đảo thời gian',subtitle:'Cùng Thỏ hẹn giờ và xem lịch',badge:'Người giữ thời gian',color:'sky',goals:['Giờ đúng và ngày trên lịch','Giờ rưỡi, ngày trước và sau','Suy luận thời điểm sau 30 hoặc 60 phút']},
{id:'detective',icon:'🔎',name:'Thám tử con số',subtitle:'Tìm lỗi sai, giải mã ô trống',badge:'Siêu thám tử toán học',color:'rose',goals:['Tính trực tiếp trong phạm vi 20','Cộng, trừ một bước trong phạm vi 50','Câu đố nhiều bước trong phạm vi 100']}
];
export const roundNames=['Bước chân đầu tiên','Tìm kho báu nhỏ','Vượt chiếc cầu xanh','Vượt cổng cấp độ'];
export const stageKey=(world,level,round)=>`${world}:${level}:${round}`;
export function parseStage(key){if(typeof key!=='string')return null;const [world,l,r,...rest]=key.split(':');const level=Number(l),round=Number(r);return !rest.length&&worlds.some(w=>w.id===world)&&[1,2,3].includes(level)&&[1,2,3,4].includes(round)&&key===stageKey(world,level,round)?{key,world,level,round}:null}
export function previousStage(key){const s=parseStage(key);return !s||s.level===1&&s.round===1?null:stageKey(s.world,s.round===1?s.level-1:s.level,s.round===1?4:s.round-1)}
export function nextStage(key){const s=parseStage(key);return !s||s.level===3&&s.round===4?null:stageKey(s.world,s.round===4?s.level+1:s.level,s.round===4?1:s.round+1)}
export function unlocked(records,key){const s=parseStage(key);if(!s)return false;let prior=previousStage(key);while(prior){if((records[prior]?.best??-1)<4)return false;prior=previousStage(prior)}return true}
export function rating(score){return score===6?3:score>=4?2:1}
export function questStats(records,world=null){const items=Object.entries(records).filter(([key])=>parseStage(key)&&(!world||parseStage(key).world===world));return {cleared:items.filter(([,r])=>r.best>=4).length,stars:items.reduce((n,[,r])=>n+rating(r.best),0),perfect:items.filter(([,r])=>r.best===6).length}}
export function suggestedStage(records,world){for(let level=1;level<=3;level++)for(let round=1;round<=4;round++){const key=stageKey(world,level,round);if((records[key]?.best??-1)<4&&unlocked(records,key))return key}return stageKey(world,3,4)}
export function validQuestRecords(records){return records&&typeof records==='object'&&!Array.isArray(records)&&Object.entries(records).every(([key,r])=>parseStage(key)&&r&&Number.isInteger(r.best)&&r.best>=0&&r.best<=6&&Number.isInteger(r.last)&&r.last>=0&&r.last<=r.best&&Number.isInteger(r.attempts)&&r.attempts>0)}
export function finishQuest(state,session,day){if(session.questRecorded)return 0;const key=session.questId;if(!unlocked(state.quests,key))throw Error('Locked quest');if(!Number.isInteger(session.score)||session.score<0||session.score>6)throw Error('Invalid quest score');const old=state.quests[key],best=Math.max(old?.best??0,session.score);const gained=rating(best)-(old?rating(old.best):0);state.quests[key]={best,last:session.score,attempts:(old?.attempts||0)+1};session.questRecorded=true;if(!state.days.includes(day))state.days.push(day);return gained}
const choose=a=>a[rand(0,a.length-1)];
function options(answer){const all=new Set([answer]);for(const delta of shuffle([-10,-5,-3,-2,-1,1,2,3,5,10])){if(answer+delta>=0)all.add(answer+delta);if(all.size===4)break}return shuffle([...all]).map(String)}
function numberQuestion(prompt,answer,explanation,skill,hint,model,variant){return {type:'choice',prompt,answer:String(answer),choices:options(answer),explanation,skill,hints:[hint],visual:'',model}}
export const WORD_VARIANTS={
 ten:[[0,5],[0,2,5],[0,1,2,3,4,5]],
 line:[[0,1],[0,1],[0,1,2,3,4,5]],
 shop:[[0,1,4],[0,1,2,3,4],[0,1,2,3,4,5]],
 shape:[[0,2,4,5],[0,1,3,4,5],[0,1,2,3,4,5]],
 time:[[0,1],[0,1,2,3,5],[0,1,2,3,4,5]],
 detective:[[0,5],[0,5],[0,1,2,3,4,5]]
};
function wordVariant(world,level,v){const pool=WORD_VARIANTS[world][level-1];return pool[v%pool.length]}
export function wordQuest(world,level,variant){const v=((variant%12)+12)%12,kind=wordVariant(world,level,v),limit=[0,20,50,100][level];let a,b,c,answer,prompt,explanation,hint='Tìm điều đề bài hỏi, rồi thử vẽ hoặc tách số để tính.',model,skill=activitySkills[world]||'number';
if(world==='ten'){
 a=rand(level===1?8:5,9);b=rand(11-a,level===1?Math.max(11-a,4):9);c=10-a;
 if(kind===0){answer=a+b;prompt=`Thỏ hái ${a} củ, Sóc hái ${b} củ. Hai bạn hái tất cả bao nhiêu củ?`;model={op:'add',a,b}}
 if(kind===1){answer=b;prompt=`${a} + □ = ${a+b}. Trong ô vuông là số nào?`;model={op:'missingAdd',a,total:a+b}}
 if(kind===2){answer=c;prompt=`Muốn tính nhanh ${a} + ${b}, bé chuyển mấy đơn vị từ ${b} sang ${a} để đủ 10?`;model={op:'subtract',a:10,b:a}}
 if(kind===3){answer=b-c;prompt=`Tách ${b} thành ${c} và □ để cộng với ${a}. Ô vuông là mấy?`;model={op:'subtract',a:b,b:c}}
 if(kind===4){answer=a;prompt=`□ + ${b} = ${a+b}. Tìm số còn thiếu.`;model={op:'missingAdd',a:b,total:a+b}}
 if(kind===5){answer=a+b;prompt=`Sóc viết ${a} + ${b} = ${a+b+1}. Bé sửa kết quả thành số nào?`;model={op:'add',a,b}}
 explanation=`${a} cần thêm ${c} để đủ 10. Tách ${b} = ${c} + ${b-c}, nên ${a} + ${b} = ${a+b}. Đáp án ô cần tìm: ${answer}.`;hint=`Thử làm đầy một chục từ ${a} trước.`;
}else if(world==='line'){
 a=rand(level===1?5:level===2?15:35,level===1?12:level===2?30:65);b=rand(2,level===1?5:level===2?12:25);c=choose(level===1?[1,2]:[2,5,10]);
 if(kind===0){answer=a+b;prompt=`Từ số ${a}, Thỏ tiến thêm ${b}. Thỏ đến số nào?`;model={op:'add',a,b}}
 if(kind===1){answer=a-b;prompt=`Từ số ${a}, Thỏ lùi ${b} bước. Thỏ ở số nào?`;model={op:'subtract',a,b}}
 if(kind===2){answer=b;prompt=`${a} + □ = ${a+b}. Thỏ đã tiến mấy bước?`;model={op:'missingAdd',a,total:a+b}}
 if(kind===3){a=rand(0,limit-3*c);answer=a+3*c;prompt=`Dãy số tăng đều: ${a}, ${a+c}, ${a+2*c}, □. Số tiếp theo là mấy?`;model={op:'sequence',a,step:c,count:3}}
 if(kind===4){answer=a;prompt=`□ − ${b} = ${a-b}. Điểm xuất phát là số nào?`;model={op:'add',a:a-b,b}}
 if(kind===5){answer=a+b-1;prompt=`Thỏ đứng ở ${a}, tiến ${b} bước rồi lùi 1 bước. Thỏ ở số nào?`;model={op:'addSubtract',a,b,c:1}}
 explanation=`${equation(model)}. Số cần tìm là ${answer}.`;hint='Sang phải là thêm, sang trái là bớt. Có thể nhảy theo chục trước.';
}else if(world==='shop'){
 const unit=v%2?'l':'kg',object=unit==='kg'?'gạo':'nước';a=rand(2,level===1?5:level===2?10:20);b=rand(1,level===1?4:level===2?8:15);c=rand(1,Math.min(a,5));
 if(kind===0){answer=a+b;prompt=`Hai ${unit==='kg'?'túi':'bình'} có ${a} ${unit} và ${b} ${unit} ${object}. Tổng cộng bao nhiêu ${unit}?`;model={op:'add',a,b}}
 if(kind===1){answer=a;prompt=`Có ${a+b} ${unit} ${object}, dùng ${b} ${unit}. Còn bao nhiêu ${unit}?`;model={op:'subtract',a:a+b,b}}
 if(kind===2){answer=b;prompt=`Cần ${a+b} ${unit} ${object}, đã có ${a} ${unit}. Cần thêm mấy ${unit}?`;model={op:'subtract',a:a+b,b:a}}
 if(kind===3){answer=Math.abs(a-b);prompt=`Gói A có ${Math.max(a,b)} ${unit}, gói B có ${Math.min(a,b)} ${unit}. Gói A nhiều hơn mấy ${unit}?`;model={op:'subtract',a:Math.max(a,b),b:Math.min(a,b)}}
 if(kind===4){answer=level===3?a+b-c:a+b;prompt=level===3?`Sóc có ${a} ${unit} ${object}, nhận thêm ${b} ${unit}, dùng ${c} ${unit}. Còn bao nhiêu ${unit}?`:`Sóc có ${a} ${unit}, nhận thêm ${b} ${unit}. Bây giờ có mấy ${unit}?`;model=level===3?{op:'addSubtract',a,b,c}:{op:'add',a,b}}
 if(kind===5){answer=a;prompt=`Một ${unit==='kg'?'túi':'bình'} nhỏ và một ${unit==='kg'?'túi':'bình'} ${b} ${unit} có tổng ${a+b} ${unit}. ${unit==='kg'?'Túi':'Bình'} nhỏ có mấy ${unit}?`;model={op:'subtract',a:a+b,b}}
 explanation=`Các số đo đều có đơn vị ${unit}. ${equation(model)}. Đáp số: ${answer} ${unit}.`;hint='Đọc kỹ: đang thêm vào, lấy bớt hay tìm phần còn thiếu?';skill=unit==='kg'?'kg':'litre';
}else if(world==='shape'){
 a=rand(2,level===1?4:level===2?8:15);b=rand(1,level===1?4:level===2?8:15);c=rand(1,5);
 if(kind===0){answer=a+b;prompt=`Đường gấp khúc có hai đoạn dài ${a} cm và ${b} cm. Tổng độ dài là mấy cm?`;model={op:'add',a,b}}
 if(kind===1){answer=b;prompt=`Đường gấp khúc dài ${a+b} cm. Đoạn đầu dài ${a} cm. Đoạn còn lại dài mấy cm?`;model={op:'subtract',a:a+b,b:a}}
 if(kind===2){const start=level<3?0:c;answer=a;prompt=`Hai đầu đoạn thẳng ở vạch ${start} cm và ${start+a} cm. Đoạn dài mấy cm?`;model={op:'subtract',a:start+a,b:start}}
 if(kind===3){answer=Math.abs(a-b);prompt=`Đoạn đỏ dài ${Math.max(a,b)} cm, đoạn xanh dài ${Math.min(a,b)} cm. Đoạn đỏ dài hơn mấy cm?`;model={op:'subtract',a:Math.max(a,b),b:Math.min(a,b)}}
 if(kind===4){answer=a+b+(level===3?c:0);prompt=level===3?`Ba đoạn liên tiếp dài ${a}, ${b}, ${c} cm. Đường gấp khúc dài mấy cm?`:`Nối đoạn ${a} cm với đoạn ${b} cm. Tổng độ dài là mấy cm?`;model=level===3?{op:'sum3',a,b,c}:{op:'add',a,b}}
 if(kind===5){answer=a;prompt=`Sợi dây dài ${a+b} cm, cắt đi ${b} cm để làm cạnh hình. Dây còn lại dài mấy cm?`;model={op:'subtract',a:a+b,b}}
 explanation=`${equation(model)}. Kết quả: ${answer} cm.`;hint=kind===2?'Lấy vạch cuối trừ vạch đầu; không chỉ đọc số ở vạch cuối.':'Đánh dấu các đoạn đã biết và tìm phần đề bài hỏi.';skill='geometry';
}else if(world==='time'){
 a=rand(2,10);b=rand(1,2);const day=rand(3,25),week=['thứ Hai','thứ Ba','thứ Tư','thứ Năm','thứ Sáu','thứ Bảy','Chủ nhật'];
 if(level<3&&kind<2){const minute=level===2&&kind===1?30:0;return choiceQuestion({type:'choice',prompt:`Đồng hồ chỉ ${minute?'mấy giờ rưỡi':'mấy giờ đúng'}?`,answer:String(a),choices:shuffle(Array.from({length:12},(_,i)=>String(i+1))),visual:clockSvg(a,minute),skill:'clock',explanation:`Kim giờ chỉ ${a}${minute?' và một nửa quãng tới giờ tiếp theo':''}; kim phút chỉ ${minute?6:12}. Chọn số giờ ${a}.`,hints:['Nhìn kim ngắn để đọc số giờ.'],model:{op:'add',a,b:0},minLevel:level},level)}
 if(kind===0){answer=a+b;prompt=`Thỏ bắt đầu chơi lúc ${a} giờ, chơi ${b} giờ. Thỏ kết thúc lúc mấy giờ?`;model={op:'add',a,b}}
 if(kind===1){answer=b;prompt=`Bé học từ ${a} giờ đến ${a+b} giờ cùng buổi. Bé học mấy giờ?`;model={op:'subtract',a:a+b,b:a}}
 if(kind===2){answer=day+(level===3?2:1);prompt=`Hôm nay ngày ${day} tháng 10. ${level===3?'Hai ngày nữa':'Ngày mai'} là ngày mấy tháng 10?`;model={op:'add',a:day,b:level===3?2:1}}
 if(kind===3){answer=day-(level===3?2:1);prompt=`Hôm nay ngày ${day} tháng 10. ${level===3?'Hai ngày trước':'Hôm qua'} là ngày mấy?`;model={op:'subtract',a:day,b:level===3?2:1}}
 if(kind===4){answer=a+1;prompt=level===1?`Sau ${a} giờ đúng 1 giờ là mấy giờ?`:`Bây giờ ${a} giờ 30 phút. Sau 30 phút nữa là mấy giờ đúng?`;model={op:'add',a,b:1}}
 if(kind===5){const idx=rand(0,6),delta=level===3?2:1;answer=week[(idx+delta)%7];prompt=`Hôm nay ${week[idx]}. ${delta===2?'Hai ngày nữa':'Ngày mai'} là thứ mấy?`;explanation=`Theo thứ tự các ngày: ${week[idx]} → ${week[(idx+1)%7]}${delta===2?' → '+answer:''}.`;return choiceQuestion({type:'choice',prompt,answer,choices:shuffle([answer,...shuffle(week.filter(x=>x!==answer)).slice(0,3)]),explanation,skill:'calendar',hints:['Đi lần lượt từng ngày trong tuần; sau Chủ nhật là thứ Hai.'],visual:'',model:{op:'weekday',index:idx,delta},minLevel:level},level)}
 explanation=`${equation(model)}. ${kind===4&&level>1?'30 phút + 30 phút = 60 phút, tức thêm 1 giờ.':''} Số cần chọn là ${answer}.`;hint=kind===2||kind===3?'Đếm từng ngày, ngày sau tăng 1 và ngày trước giảm 1.':'Giờ đúng là 00 phút, giờ rưỡi là 30 phút. Một giờ có 60 phút.';skill=kind===2||kind===3?'calendar':'clock';
}else{
 a=rand(level===1?5:level===2?15:35,level===1?12:level===2?30:65);b=rand(1,Math.min(a,level===1?6:level===2?12:25));c=rand(1,5);
 if(kind===0){answer=a+b;prompt=`Thỏ tính ${a} + ${b} = ${a+b+choose([-1,1,2])}. Bé sửa kết quả thành số nào?`;model={op:'add',a,b}}
 if(kind===1){answer=b;prompt=`Mật mã: ${a} + □ = ${a+b}. Chọn số trong ô vuông.`;model={op:'missingAdd',a,total:a+b}}
 if(kind===2){answer=a;prompt=`Ô bí mật − ${b} = ${a-b}. Ô bí mật là mấy?`;model={op:'add',a:a-b,b}}
 if(kind===3){const step=level===1?1:level===2?2:5;answer=a+step*3;prompt=`Tìm quy luật: ${a}, ${a+step}, ${a+2*step}, □.`;model={op:'sequence',a,step,count:3}}
 if(kind===4){answer=a+b-c;prompt=`Trong hộp có ${a} viên bi, thêm ${b} viên rồi lấy ra ${c} viên. Còn mấy viên?`;model={op:'addSubtract',a,b,c}}
 if(kind===5){answer=b;prompt=`Có ${a+b} quả, lấy đi ${a} quả. Còn lại mấy quả?`;model={op:'subtract',a:a+b,b:a}}
 explanation=`${equation(model)}. Đáp án cần tìm là ${answer}.`;hint=kind===0?'Tự tính lại phép tính, đừng vội tin kết quả Thỏ đã viết.':kind===3?'So sánh hai số liền nhau để tìm mỗi bước tăng bao nhiêu.':'Có thể dùng phép tính ngược để tìm số bị che.';skill=level===1?'review20':'finalcalc';
}
return choiceQuestion({...numberQuestion(prompt,answer,explanation,skill,hint,model,v),minLevel:level},level);
}
export function equation(m){if(m.op==='add')return `${m.a} + ${m.b} = ${m.a+m.b}`;if(m.op==='subtract')return `${m.a} − ${m.b} = ${m.a-m.b}`;if(m.op==='missingAdd')return `${m.total} − ${m.a} = ${m.total-m.a}`;if(m.op==='sequence')return `Mỗi bước thêm ${m.step}; ${m.a+(m.count-1)*m.step} + ${m.step} = ${m.a+m.count*m.step}`;if(m.op==='sum3')return `${m.a} + ${m.b} + ${m.c} = ${m.a+m.b+m.c}`;return `${m.a} + ${m.b} − ${m.c} = ${m.a+m.b-m.c}`}
// Keep both the clue and its two-day answer inside the displayed month.
export function repairTimeQuestCalendar(q){
 const d=q.data,day=Math.max(3,Math.min(daysInMonth(d.year,d.month)-2,d.day)),delta=d.mode===4?2:-2,answer=String(day+delta);
 const prompt=`Hôm nay ngày ${day} tháng ${d.month} năm ${d.year}. Chạm ngày ${delta>0?'sau':'trước'} đó 2 ngày.`;
 const steps=[`Tìm ngày ${day}.`,`Đi ${delta>0?'tới':'lùi'} hai ngày.`,`Chọn ngày ${answer} tháng ${d.month} năm ${d.year}.`],explanation=steps.join(' ');
 if(day===d.day&&q.answer===answer&&q.prompt===prompt&&q.explanation===explanation&&JSON.stringify(q.steps)===JSON.stringify(steps))return q;
 const repaired={...q,data:{...d,day},answer,prompt,steps,explanation,hints:[q.hints?.[0]||'Đếm từng ngày trên lịch.',steps[0]]};
 repaired.choices=[answer,...(q.choices||[]).filter(x=>String(x)!==answer)].slice(0,4);repaired.fingerprint=fingerprint(repaired);return repaired;
}
function leveledActivity(world,level,variant){let v=variant%6;if(world==='ten')v=level===1?[0,4][v%2]:level===3?[2,3,5][v%3]:[0,1,4][v%3];if(world==='shape')v=level===1?[0,1,3,5][v%4]:level===3?[2,4,5][v%3]:[0,1,3,4,5][v%5];if(world==='time')v=level===1?[0,3][v%2]:level===2?[1,3,4,5][v%4]:[2,4,5][v%3];let q;
 for(let n=0;n<300;n++){q=activityQuestion(world,v);if(world!=='ten'||level!==1||q.data.a>=8&&q.data.b<=4)break}
 const d=q.data;
 if(world==='line'){
 const a=rand(level===1?5:level===2?15:40,level===1?12:level===2?35:70),b=rand(1,level===1?4:level===2?9:20),sub=v%2===1,end=a+(sub?-b:b);Object.assign(d,{a,b,end,subtract:sub,min:Math.max(0,Math.min(a,end)-2),max:Math.min(100,Math.max(a,end)+2)});q.answer=String(end);q.prompt=level===3?`Tìm điểm cuối: ${a} ${sub?'−':'+'} ${b}. Chọn bước nhảy phù hợp cho Thỏ.`:`Thỏ đứng ở ${a}. Hãy ${sub?'lùi':'tiến'} ${b} bước rồi kiểm tra.`;q.steps=[`Bắt đầu tại ${a}.`,`Chọn ${sub?'lùi':'tiến'}; ghép các bước nhảy để được ${b}.`,`${a} ${sub?'−':'+'} ${b} = ${end}.`];q.skill=level===1?'line':level===2?'review1':'finalcalc';
 }
 if(world==='shop'){
 const packs=level===3?shuffle([2,3,5,7,10,12]):shuffle([1,2,3,4,5,6]);const need=level===1?rand(2,6):packs[0]+packs[1],start=rand(1,level===3?12:5),mode=level===1?v%2:level===2?2+v%2:4+v%2;Object.assign(d,{packages:packs,start,extra:need,target:mode<2?need:start+need,remove:mode>=4,mode,need});q.answer=String(need);q.prompt=mode<2?`Chọn đủ ${need} ${d.unit} cho đơn hàng của Sóc.`:mode<4?`Có ${start} ${d.unit}, cần đủ ${start+need} ${d.unit}. Chọn phần cần thêm.`:`Có ${start+need} ${d.unit}. Chọn phần lấy ra để còn ${start} ${d.unit}.`;q.steps=[`Các nhãn đều dùng ${d.unit}.`,mode<2?`Cần tổng ${need} ${d.unit}.`:`Tìm phần chênh lệch: ${start+need} − ${start} = ${need}.`,`Chọn các gói có tổng ${need} ${d.unit}; có thể có nhiều cách đúng.`];
 }
 if(world==='shape'&&level===3){if(d.mode===2){d.lengths=[rand(6,12),rand(6,12),rand(6,12)];q.answer=String(d.lengths.reduce((a,b)=>a+b));q.steps=['Quan sát đủ ba đoạn.',`Cộng ${d.lengths.join(' + ')}.`,`Độ dài là ${q.answer} cm.`]}if(d.mode===5){d.start=rand(1,4);d.length=rand(2,6);q.prompt=`Đầu đoạn ở vạch ${d.start} cm. Chọn hai vạch để vẽ đoạn dài ${d.length} cm.`;q.answer=String(d.length);q.steps=[`Chọn đầu tại ${d.start}.`,`Tính vạch cuối: ${d.start} + ${d.length} = ${d.start+d.length}.`,`Chọn vạch ${d.start+d.length}; độ dài vẫn là ${d.length} cm.`]}}
 if(world==='time'&&level===3){if(d.mode<3){const h=rand(1,10),m=choose([0,30]),delta=choose([30,60]),total=h*60+m+delta;Object.assign(d,{h:Math.floor(total/60),m:total%60,startHour:h,startMinute:m});q.answer=`${d.h}:${d.m}`;q.prompt=`Bây giờ ${h} giờ ${m?'30':'00'} phút. Chỉnh đồng hồ đến lúc ${delta} phút nữa.`;q.steps=[`Bắt đầu từ ${h} giờ ${m} phút.`,`Thêm ${delta} phút. Mỗi 60 phút tăng 1 giờ.`,`Đồng hồ mới chỉ ${d.h} giờ ${d.m} phút.`]}else{q=repairTimeQuestCalendar(q)}}
 q.explanation=q.steps.join(' ');q.hints=[q.hints[0],q.steps[0]];q.minLevel=level;const ready=choiceQuestion(q,level);ready.fingerprint=fingerprint(ready);return ready;
}
export function questQuestion(world,level,variant,interactive=true){if(!worlds.some(w=>w.id===world)||![1,2,3].includes(level))throw Error('Unknown challenge');const q=interactive&&world!=='detective'?leveledActivity(world,level,variant):wordQuest(world,level,variant);q.quest={world,level,variant,interactive};q.templateId=`quest-${world}-${interactive?'touch':'puzzle'}-${variant%6}`;return q}
export function stageQuestions(key,history={}){const stage=parseStage(key);if(!stage)throw Error('Invalid stage');const out=[];for(let i=0;i<6;i++){let candidate,best,rank=-Infinity;for(let n=0;n<150;n++){const variant=((stage.round-1)*3+i+Math.floor(n/20))%12;const q=questQuestion(stage.world,stage.level,variant,i===2||i===5);const id=fingerprint(q);if(out.some(x=>fingerprint(x)===id))continue;const recent=history[q.skill]||[],score=recent.includes(id)?recent.length-recent.indexOf(id):100;if(score>rank){best=q;rank=score}if(score===100){candidate=q;break}}candidate=candidate||best;if(!candidate)throw Error('No distinct question');out.push(candidate);remember(history,candidate)}return out}
