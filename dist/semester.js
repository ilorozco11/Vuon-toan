import {islandMission, missionForLesson} from './island-catalog.js';
import {lessons} from './content.js';
import {choiceQuestion} from './question-policy.js';

// Each review revisits three objectives already introduced in the textbook.
const review = {
  6:['number','terms','nocarry'],10:['add20','difference','story20'],
  14:['sub20','moreless','add20'],17:['kg','litre','kg'],18:['litre','kg','moreless'],
  21:['add1','add2','story100'],24:['sub1','sub2','add2'],
  28:['lines','shapes','draw'],31:['clock','calendar','clock'],32:['calendar','clock','calendar'],
  33:['add20','sub2','add2'],34:['lines','shapes','draw'],35:['kg','litre','clock'],
  36:['sub2','shapes','calendar']
};
export function objectives(id) {
  return review[id] || Array(3).fill(lessons[id-1].skill);
}
const arithmetic = (prompt,a,op,b,unit='') => {
  const value=op==='+'?a+b:a-b;
  return [prompt,value,`${a} ${op} ${b} = ${value}${unit}.`];
};
function model(skill,form,n) {
  const a=11+n%78, b=2+n%8, small=1+Math.floor(n/8)%7;
  if(skill==='measure-unit'){
    const capacity=n%2===0;
    const prompt=capacity?`Chai đựng ${b} đơn vị nước. Bé chọn đơn vị nào để ghi dung tích?`:`Túi gạo nặng ${b} đơn vị. Bé chọn đơn vị nào để ghi khối lượng?`;
    return [prompt,capacity?'l':'kg',capacity?'Đo dung tích bằng lít.':'Đo khối lượng bằng ki-lô-gam.', ['kg','l','cm']];
  }
  if(skill==='number' && form===2 && n%2) {
    return [`Trong ba số ${a-3}, ${a+1} và ${a}, số nào lớn nhất?`,a+1,'So sánh hàng chục trước, rồi đến hàng đơn vị.',[a-3,a+1,a]];
  }
  if(skill==='lines' && n%2===0) {
    const count=3+n%7;
    if(form===0)return [`Có ${count} nét cong và 2 đoạn thẳng. Có tất cả mấy nét?`,count+2,`${count} + 2 = ${count+2}.`];
    if(form===1)return [`Có ${count} điểm trên đường thẳng d và 1 điểm ở ngoài. Mấy điểm cùng nằm trên d?`,count,'Chỉ đếm những điểm trên đường thẳng d.'];
    return [`Bé đánh dấu ${count} đoạn thẳng rời nhau. Có bao nhiêu đầu mút?`,2*count,`Mỗi đoạn có hai đầu mút: ${count} + ${count} = ${2*count}.`];
  }
  if(skill==='shapes' && form===0 && n%2===0){
    const segments=2+n%7;
    return [`Một đường gấp khúc đi qua ${segments+1} điểm lần lượt, mỗi điểm đúng một lần. Có mấy đoạn?`,segments,'Đếm các khoảng nối hai điểm liên tiếp.'];
  }
  if(skill==='draw' && form===2 && n%2===0){
    const sheets=1+n%9;
    return [`Cắt mỗi hình vuông theo một đường chéo. Từ ${sheets} hình vuông được mấy tam giác?`,sheets*2,`Mỗi hình vuông cho hai tam giác: ${sheets} + ${sheets} = ${sheets*2}.`];
  }
  if(skill==='calendar' && form===2) {
    const month=n%12+1, year=2025+Math.floor(n/12)%5;
    const last=new Date(Date.UTC(year,month,0)).getUTCDate();
    if(n%3===0)return [`Tháng ${month} năm ${year} có bao nhiêu ngày?`,last,`Lịch tháng ${month} kết thúc ở ngày ${last}.`];
    const date=n%22+1,weekday=new Date(Date.UTC(year,month-1,date)).getUTCDay();
    const label=['Chủ nhật','thứ Hai','thứ Ba','thứ Tư','thứ Năm','thứ Sáu','thứ Bảy'][weekday];
    const next=new Date(Date.UTC(year,month-1,date+7));
    const showYear=month===2 && date+7>=29;
    return [`Ngày ${date} tháng ${month}${showYear?' năm '+year:''} là ${label}. Cùng thứ đó tuần sau là ngày mấy?`,
      next.getUTCDate(),`Đếm thêm 7 ngày trên lịch được ngày ${next.getUTCDate()} tháng ${next.getUTCMonth()+1}.`];
  }
  if(skill==='clock' && form===0 && n%2===0){
    const hour=1+Math.floor(n/2)%12;
    return [`Kim phút chỉ 6, kim giờ nằm giữa ${hour} và ${hour%12+1}. Đồng hồ chỉ mấy giờ rưỡi?`,hour,'Kim phút chỉ 6 là 30 phút. Đọc giờ theo số kim giờ vừa đi qua.'];
  }
  if(skill==='number') {
    const tens=Math.floor(a/10), ones=a%10;
    return [[`${tens} chục và ${ones} đơn vị tạo thành số nào?`,a,`${tens} × 10 + ${ones} = ${a}.`],
      [`Số ${a} có chữ số hàng chục là mấy?`,tens,`Chữ số bên trái của ${a} là ${tens}.`],
      [`Số ${a} có chữ số hàng đơn vị là mấy?`,ones,`Chữ số bên phải của ${a} là ${ones}.`]][form];
  }
  if(skill==='line') return [
    arithmetic(`Số liền trước ${a} là số nào?`,a,'-',1),
    arithmetic(`Số liền sau ${a} là số nào?`,a,'+',1),
    arithmetic(`Tia số ghi ${a}, □, ${a+2}. Điền số còn thiếu.`,a,'+',1)][form];
  if(skill==='terms') return [[`Trong ${a} + ${b} = ${a+b}, số hạng thứ hai là số nào?`,b,'Số hạng thứ hai đứng sau dấu cộng.',[a,b,a+b]],
    [`Trong ${a} − ${b} = ${a-b}, số bị trừ là số nào?`,a,'Số bị trừ đứng trước dấu trừ.',[a,b,a-b]],
    [`Trong ${a} − ${b} = ${a-b}, hiệu là số nào?`,a-b,'Hiệu là kết quả của phép trừ.',[a,b,a-b]]][form];
  if(['kg','litre'].includes(skill)) {
    const unit=skill==='kg'?'kg':'l', item=skill==='kg'?'gạo':'nước';
    return [arithmetic(`Có ${a} ${unit} ${item}, thêm ${b} ${unit}. Nay có bao nhiêu ${unit}?`,a,'+',b,unit),
      arithmetic(`Có ${a} ${unit} ${item}, dùng ${b} ${unit}. Còn mấy ${unit}?`,a,'-',b,unit),
      arithmetic(`Cần ${a} ${unit} ${item}, đã có ${a-b} ${unit}. Cần thêm mấy ${unit}?`,a,'-',a-b,unit)][form];
  }
  if(skill==='clock') {
    const hour=Math.floor(n/2)%12+1, interval=1+Math.floor(n/12)%5, start=n%10+6;
    return [[`Kim phút chỉ 12, kim giờ chỉ ${hour}. Đồng hồ chỉ mấy giờ?`,hour,'Kim phút chỉ 12 là giờ đúng.'],
      arithmetic(`Bắt đầu lúc ${start} giờ, chơi ${interval} giờ. Kết thúc lúc mấy giờ?`,start,'+',interval),
      arithmetic(`Từ ${start} giờ đến ${start+interval} giờ là bao nhiêu giờ?`,start+interval,'-',start)][form];
  }
  if(skill==='calendar') {
    const day=n%24+2, month=n%12+1;
    return [arithmetic(`Hôm nay là ngày ${day} tháng ${month}. Ngày mai là ngày mấy?`,day,'+',1),
      arithmetic(`Hôm nay là ngày ${day} tháng ${month}. Hôm qua là ngày mấy?`,day,'-',1),
      arithmetic(`Từ ngày ${day} tháng ${month} đến ngày ${day+3} cùng tháng là mấy ngày?`,day+3,'-',day)][form];
  }
  if(skill==='lines') {
    const count=3+n%20;
    return [[`Trên đường thẳng có ${count} điểm đánh dấu theo thứ tự. Nối từng cặp liền nhau được mấy đoạn nhỏ?`,count-1,'Số đoạn nhỏ ít hơn số điểm một đơn vị.'],
      [`Một nét thẳng chia thành ${count} đoạn nối tiếp. Có mấy điểm gồm hai đầu và các chỗ chia?`,count+1,'Số điểm nhiều hơn số đoạn một đơn vị.'],
      [`Có ${count} điểm thẳng hàng. Bỏ hai điểm ở hai đầu, còn mấy điểm ở giữa?`,count-2,'Lấy số điểm trừ 2.']][form];
  }
  if(skill==='shapes') return [
    arithmetic(`Đường gấp khúc có hai đoạn dài ${b} cm và ${small} cm. Đường dài mấy cm?`,b,'+',small,' cm'),
    arithmetic(`Đường gấp khúc dài ${a} cm, đoạn đầu dài ${b} cm. Đoạn còn lại dài mấy cm?`,a,'-',b,' cm'),
    [`Một hàng có ${2+n%15} hình tứ giác rời nhau. Bé đếm tất cả được mấy cạnh?`,4*(2+n%15), 'Mỗi hình tứ giác có 4 cạnh. Cộng 4 cho mỗi hình.']][form];
  if(skill==='draw') return [
    arithmetic(`Trên thước, đoạn thẳng từ vạch ${small} cm đến vạch ${small+b} cm dài mấy cm?`,small+b,'-',small,' cm'),
    arithmetic(`Vẽ từ vạch ${small} cm một đoạn dài ${b} cm sang phải. Dừng ở vạch số mấy?`,small,'+',b),
    arithmetic(`Băng giấy dài ${a} cm. Cắt đi ${b} cm, phần còn lại dài mấy cm?`,a,'-',b,' cm')][form];
  let x=a,y=b, op='+';
  if(['add20','sub20','story20','moreless'].includes(skill)) {
    // Enumerate the 36 unordered-position pairs crossing ten, both terms below ten.
    const pairs=[];
    for(let i=2;i<=9;i++)for(let j=11-i;j<=9;j++)pairs.push([i,j]);
    [x,y]=pairs[n%pairs.length];
    if(skill==='sub20'){x+=y;op='-';}
    if(skill==='story20'&&form===1){x+=y;op='-';}
  } else if(['add1','add2','sub1','sub2','story100'].includes(skill)) {
    const tens=1+n%5, ones=6+Math.floor(n/5)%4;
    x=tens*10+ones; y=10-ones+1+Math.floor(n/20)%3;
    if(['add2','sub2','story100'].includes(skill))y+=10;
    if(skill.startsWith('sub')){x+=y;op='-';}
  } else if(skill==='nocarry'){x=10*(1+n%7)+n%5;y=1+n%4;op=form===1?'-':'+';if(op==='-')x+=y;}
  else if(skill==='difference'){op='-';}
  const value=op==='+'?x+y:x-y, sign=op==='+'?'+':'−';
  if(['moreless','difference','story20'].includes(skill)){
    const prompts=skill==='difference'?[
      `Rổ đỏ có ${x} quả, rổ xanh có ${y} quả. Rổ đỏ nhiều hơn mấy quả?`,
      `Tháp đỏ cao ${x} khối và cao hơn tháp xanh ${y} khối. Tháp xanh cao mấy khối?`,
      `Rổ nhỏ có ${y} quả. Rổ lớn nhiều hơn ${x-y} quả. Rổ lớn có mấy quả?`]:
      skill==='moreless'?[
        `An có ${x} bút, Bình nhiều hơn An ${y} bút. Bình có mấy bút?`,
        `Bình có ${value} bút, An ít hơn Bình ${y} bút. An có mấy bút?`,
        `An có ${x} bút, Bình có ${value} bút. Bình nhiều hơn An mấy bút?`]:
      [`Có ${x} con cá, thêm ${y} con. Có tất cả mấy con?`,`Có ${x} con cá, ${y} con bơi đi. Còn mấy con?`,`Có ${x} con cá, sau khi thêm thì có ${value} con. Đã thêm mấy con?`];
    if(skill==='difference'&&form===2)return arithmetic(prompts[form],y,'+',x-y);
    if(skill==='moreless'&&form===1)return arithmetic(prompts[form],value,'-',y);
    if(skill!=='difference'&&form===2)return arithmetic(prompts[form],value,'-',x);
    return arithmetic(prompts[form],x,op,y);
  }
  return [arithmetic(`${x} ${sign} ${y} bằng bao nhiêu?`,x,op,y),
    [`${x} ${sign} □ = ${value}. Điền số còn thiếu.`,y,`${x} ${sign} ${y} = ${value}.`],
    arithmetic(op==='+'?`Hai khay có ${x} và ${y} khối. Cả hai có mấy khối?`:`Có ${x} khối, lấy đi ${y} khối. Còn lại mấy khối?`,x,op,y)][form];
}
// The generator has fixed wording. Collapse equivalent comparison stories and
// irrelevant contexts (month, container, character) before looking in history.
function semanticKey(prompt,answer) {
  const numbers=prompt.match(/\d+/g)||[];
  let identity=prompt;
  // Keep the same history key for a calendar prompt saved before the year was shown.
  if(prompt.includes('Cùng thứ đó tuần sau'))identity=prompt.replace(/ năm \d{4} là /,' là ');
  if(/đơn vị nào để ghi/.test(prompt))identity='unit:'+answer;
  if(/Hôm nay là ngày/.test(prompt))identity=(prompt.includes('Ngày mai')?'tomorrow:':'yesterday:')+numbers[0];
  // Two 32-bit words keep lifetime history small enough for encrypted backups.
  let first=2166136261,second=5381;
  for(const char of identity){
    first=Math.imul(first^char.charCodeAt(0),16777619);
    second=Math.imul(second,33)^char.charCodeAt(0);
  }
  return (first>>>0).toString(36)+'-'+(second>>>0).toString(36);
}
const cache = new Map();
export function semesterBank(id) {
  if (!cache.has(id)) {
    cache.set(id,objectives(id).map((skill,form)=>{
      const unique=new Map();
      for(let n=0;n<180;n++){
        const objective=(id===17||id===18)&&form===0&&n%5===0?'measure-unit':skill;
        const [prompt,value,explanation,choices]=model(objective,form,n);
        const key=semanticKey(prompt,value);
        if(!unique.has(key))unique.set(key,{prompt,answer:String(value),explanation,choices,skill:skill==='story100'?'add2':skill,semesterKey:key,type:'choice'});
      }
      return [...unique.values()];
    }));
  }
  return cache.get(id);
}
// Keep the full bank for restoring saved sessions. Do not draw an equation with
// two identical terms in a new three-button identification exercise.
export function usableSemesterItem(q) {
 return q.skill!=='terms'||new Set(q.choices).size===3;
}
export function semesterQuestions(id,seen,allowReview=false) {
  const history=new Set(seen), chosen=new Set(), result=[];
  for(const pool of semesterBank(id)){
    const available=pool.filter(q=>usableSemesterItem(q)&&!chosen.has(q.semesterKey));
    const fresh=available.filter(q=>!history.has(q.semesterKey));
    const candidates=fresh.length?fresh:allowReview?available:[];
    if(!candidates.length)return null;
    const q=candidates[Math.floor(Math.random()*candidates.length)];
    chosen.add(q.semesterKey);
    result.push(choiceQuestion(q,1));
  }
  return result;
}

// One pre-fix template used day 29 even when the following Thursday fell in March.
export function repairSemesterCalendar(session) {
  if(!Number.isInteger(session?.semesterLesson)||session.semesterLesson<1||
     !missionForLesson(session.semesterLesson)||!Array.isArray(session.questions))return session;
  let repaired=false;
  const questions=session.questions.map((q,form)=>{
    if(q?.prompt!=='Ngày 22 tháng 2 là thứ Năm. Cùng thứ đó tuần sau là ngày mấy?'||q.answer!=='29')return q;
    const fixed=semesterBank(session.semesterLesson)[form]?.find(entry=>entry.semesterKey===q.semesterKey);
    if(!fixed)return q;
    repaired=true;
    return choiceQuestion(fixed,1);
  });
  return repaired?{...session,questions}:session;
}
export function nextSemesterLesson(island,mission) {
  const ids=islandMission(mission).lessons;
  return ids.find(id=>(island.semester?.best?.[id]??0)<2)??ids[0];
}

export function ensureSemester(state) {
  if (!state.island.semester) {
    const seen=new Set();
    const histories=[...Object.values(state.recent||{}),
      ...Object.values(state.learningHistory?.days||{}).map(day=>Object.keys(day))];
    for(const entries of histories){
      for(const raw of entries){
        try {
          const [, ,prompt,answer]=JSON.parse(raw);
          if(typeof prompt!=='string')continue;
          seen.add(semanticKey(prompt,answer));
          const prefixEnd=prompt.indexOf('. ');
          if(prefixEnd>=0)seen.add(semanticKey(prompt.slice(prefixEnd+2),answer));
        } catch { /* Older saves may contain opaque question identifiers. */ }
      }
    }
    state.island.semester={best:{},seen:[...seen]};
  }
  return state.island.semester;
}
export function markDisplayed(session,progress) {
  const key=session.questions[session.index]?.semesterKey;
  if(key&&!progress.seen.includes(key))progress.seen.push(key);
}
export function validSemester(s) {
  return s===undefined || !!s && typeof s.best==='object' && s.best!==null && !Array.isArray(s.best) &&
    Object.entries(s.best).every(([id,score])=>String(Number(id))===id && Number.isInteger(+id) && missionForLesson(+id) && Number.isInteger(score) && score>=0 && score<=3) &&
    Array.isArray(s.seen) && s.seen.every(k=>typeof k==='string' && k.length<3000) && new Set(s.seen).size===s.seen.length;
}

// Render from numerical givens so the diagram and the stored question agree after reload.
export function semesterDiagram(q) {
  if (!q?.semesterKey) return '';
  const n=q.prompt.match(/\d+/g)?.map(Number)||[];
  if(q.prompt.startsWith('Kim phút chỉ')){
    const half=n[0]===6, hour=n[1];
    const hand=(angle,length,width)=>`<path d="M60 60v-${length}" transform="rotate(${angle} 60 60)" stroke="#314961" stroke-width="${width}" stroke-linecap="round"/>`;
    const labels=Array.from({length:12},(_,i)=>{
      const angle=(i+1)*Math.PI/6;
      return `<text x="${60+43*Math.sin(angle)}" y="${64-43*Math.cos(angle)}" text-anchor="middle" font-size="12">${i+1}</text>`;
    }).join('');
    return `<svg width="120" height="120" viewBox="0 0 120 120" role="img" aria-label="Mặt đồng hồ"><circle cx="60" cy="60" r="55" fill="#fff6d8" stroke="#635e55"/>${labels}${hand(hour*30+(half?15:0),26,5)}${hand(half?180:0,37,3)}</svg>`;
  }
  if(q.prompt.startsWith('Trên thước')){
    const ticks=Array.from({length:n[1]+2},(_,i)=>`<path d="M${12+i*16} 30v8" stroke="currentColor"/><text x="${12+i*16}" y="52" font-size="11" text-anchor="middle">${i}</text>`).join('');
    return `<svg width="100%" height="65" viewBox="0 0 ${42+16*n[1]} 60" role="img" aria-label="Đoạn thẳng trên thước chia xăng-ti-mét"><rect x="2" y="30" width="${32+16*n[1]}" height="26" fill="#f4d89d"/>${ticks}<path d="M${12+n[0]*16} 23h${(n[1]-n[0])*16}" stroke="#346b50" stroke-width="5"/></svg>`;
  }
  return '';
}

// Mission 1 groups several lessons. Passing one lesson does not earn a block yet.
export function firstBlockProgress(island) {
  const ids = islandMission('m01').lessons;
  const left = ids.filter(id => (island.semester?.best?.[id] ?? 0) < 2).length;
  return left && !island.starterUnlocked && !island.missions?.m01?.completed
    ? `Còn ${left} bài để mở Cỏ` : '';
}
