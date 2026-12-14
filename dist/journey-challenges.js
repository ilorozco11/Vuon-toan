// Declarative steps for featured island missions; no UI, storage or reward mutation in grading.
import {escapeXML as esc} from './island-scene.js';

const cash=n=>new Intl.NumberFormat('vi-VN').format(n);
const array=(n)=>Array.from({length:n},(_,i)=>i);
const one=(prompt,options,correct)=>({prompt,type:'one',options,correct,min:1,max:1});
const sum=(prompt,options,target,unit,min,max)=>({prompt,type:'sum',options,target,unit,min,max});
const order=(prompt,options,correct)=>({prompt,type:'order',options,correct,min:options.length,max:options.length});
const serial=(list)=>list.slice().sort((a,b)=>a-b).join(',');
const keys=['left','right','line'];

function blueprint(kind,title,prompt,stages,explanation,hints,{distinct=false,scene=[]}={}){
  return {mode:'journey',kind,title,prompt,stages,explanation,hints,distinct,scene,labels:[],
    answer:`${kind}:${stages.map(s=>s.target??s.correct).join('|')}:${scene.join('|')}`};
}

export function featuredJourneyModel(id,v){
  const n=v%8+2,k=Math.floor(v/8)+1;
  if(id==='cloud-bridge-3'){
    const a=n,b=n+1+(k%2),target=a+b+8+k,bank=[a,target-a,b,target-b,1];
    return blueprint('bridge','Cầu Mây','Sửa cùng một khe cầu bằng hai cách khác nhau.',[
      sum('Cách 1: chọn đúng hai tấm ván.',bank,target,'cm',2,2),
      sum('Cách 2: dùng một cặp ván khác.',bank,target,'cm',2,2)
    ],`${a} + ${target-a} và ${b} + ${target-b} đều bằng ${target} cm.`,[
      'Chọn một tấm rồi nhẩm xem còn thiếu bao nhiêu xăng-ti-mét.',
      'Hai cách phải có cặp độ dài khác nhau. Chỉ đổi chỗ hai tấm không phải một cách mới.'
    ],{distinct:true,scene:[`Khe cầu dài ${target} cm`]});
  }
  if(id==='cloud-bridge-4'){
    const a=n+2,b=k+3,c=n+k+4,target=a+b+c;
    return blueprint('gap','Cầu Mây','Cầu có ba nhịp. Một nhịp cần thay.',[
      one('Hai nhịp đã biết dài tất cả bao nhiêu mét?',[a+b+1,a+b,a+b-1],1),
      one('Nhịp còn thiếu dài bao nhiêu mét?',[c,c+2,c-1],0)
    ],`${a} + ${b} = ${a+b} m đã biết. Cả cầu dài ${target} m, nên nhịp thiếu dài ${target} − ${a+b} = ${c} m.`,[
      'Cộng hai nhịp đã biết trước.',
      'Lấy cả chiều dài trừ tổng của hai nhịp đã biết.'
    ],{scene:[`Cả cầu: ${target} m`,`Hai nhịp đã biết: ${a} m và ${b} m`]});
  }
  if(id==='wind-station-1'){
    const digit=(v%3);
    const start=100+n*20+k;
    const lower=digit===0?start+100:digit===1?100+(n%5+1)*10+k:100+n*10;
    const step=digit===0?100:digit===1?10:1;
    const sorted=[lower,lower+step,lower+step*2];
    const wrong=v%2?[sorted[1],sorted[0],sorted[2]]:[sorted[0],sorted[2],sorted[1]];
    const i=wrong.findIndex((x,j)=>j<2&&x>wrong[j+1]);
    const reason=['Nhìn hàng trăm trước','Trùng hàng trăm, so hàng chục','Trùng hàng trăm và hàng chục, so hàng đơn vị'][digit];
    return blueprint('train','Ga Gió','Đoàn tàu bị xếp nhầm. Tìm lỗi, giải thích rồi xếp lại.',[
      one('Cặp toa nào đang ngược thứ tự?',[wrong[0]+' đứng trước '+wrong[1],wrong[1]+' đứng trước '+wrong[2]],i),
      one('Với cặp đó, hàng nào giúp bé quyết định?',[
        'Hàng trăm khác nhau: so hàng trăm.',
        'Hàng trăm bằng nhau, hàng chục khác nhau: so hàng chục.',
        'Hàng trăm và hàng chục bằng nhau: so hàng đơn vị.'
      ],digit),
      order('Chạm các toa theo thứ tự từ bé đến lớn.',wrong,sorted.map(x=>wrong.indexOf(x)))
    ],`Cặp ${wrong[i]} rồi ${wrong[i+1]} bị ngược. ${reason}. Thứ tự đúng: ${sorted.join(' → ')}.`,[
      'Đọc từng cặp từ trái sang phải, tìm nơi số trước lớn hơn số sau.',
      'So từng hàng từ trái sang phải và dừng ở hàng đầu tiên khác nhau.'
    ],{scene:[`Toa hiện tại: ${wrong.join(' → ')}`]});
  }
  const bank=[1000,1000,1000,1000,2000,2000,2000,5000,5000,10000];
  if(id==='floating-market-3'){
    const price=(4+(v%5))*1000;
    return blueprint('buyer','Chợ Nổi','Vai người mua: tìm hai cách trả vừa đủ tiền.',[
      sum('Lần 1: chọn các tờ tiền trả đúng giá.',bank,price,'đồng',1,6),
      sum('Lần 2: đổi cách phối mệnh giá.',bank,price,'đồng',1,6)
    ],`Cả hai tổng phải bằng ${cash(price)} đồng. Đổi tờ này bằng các tờ nhỏ hơn cùng tổng sẽ tạo cách trả khác.`,[
      'Cộng giá trị tiền đã chọn rồi so với giá của giỏ.',
      'Nếu số tờ của từng mệnh giá vẫn như cũ, đó vẫn là cách cũ.'
    ],{distinct:true,scene:[`Giỏ quả giá ${cash(price)} đồng`]});
  }
  if(id==='floating-market-4'){
    const price=n*1000,paid=k%2?10000:20000,change=paid-price;
    return blueprint('seller','Chợ Nổi','Vai người bán: tính rồi tự chọn các tờ trả khách.',[
      one('Giỏ này cần thối lại bao nhiêu đồng?', [cash(change)+' đ',cash(change+1000)+' đ',cash(change+2000)+' đ'],0),
      sum('Chọn các tờ trong ngăn kéo để thối vừa đủ.',bank,change,'đồng',1,8)
    ],`Khách đưa ${cash(paid)} đồng, trừ giá ${cash(price)} đồng còn ${cash(change)} đồng. Cộng các tờ thối lại để kiểm tra.`,[
      'Lấy tiền khách đưa trừ giá của giỏ.',
      'Cộng các tờ định thối. Tiền trả lại cộng giá giỏ phải bằng tiền khách đưa.'
    ],{scene:[`Tiền khách đưa: ${cash(paid)} đồng`,`Giá giỏ: ${cash(price)} đồng`]});
  }
  return null;
}

export const initialJourney=()=>({step:0,left:[],right:[],line:[]});
const rows=(d,x)=>keys.slice(0,d.stages.length).map(key=>x[key]);
const enough=(s,p)=>p.length>=s.min&&p.length<=s.max;

export function validJourney(d,x){
  return Number.isInteger(x.step)&&x.step>=0&&x.step<d.stages.length&&keys.every((key,i)=>{
    const p=x[key],s=d.stages[i];
    if(!Array.isArray(p))return false;
    if(!s)return p.length===0;
    return p.length<=s.max&&new Set(p).size===p.length&&p.every(k=>Number.isInteger(k)&&k>=0&&k<s.options.length);
  });
}
export function journeyReady(d,x){
  return validJourney(d,x)&&x.step===d.stages.length-1&&rows(d,x).every((p,i)=>enough(d.stages[i],p));
}
function stageCorrect(s,p){
  return enough(s,p)&&(s.type==='sum'?p.reduce((a,i)=>a+s.options[i],0)===s.target:
    s.type==='order'?JSON.stringify(p)===JSON.stringify(s.correct):p[0]===s.correct);
}
export function journeyCorrect(d,x){
  if(!journeyReady(d,x))return false;
  const picks=rows(d,x);
  return picks.every((p,i)=>stageCorrect(d.stages[i],p))&&(!d.distinct||
    serial(picks[0].map(i=>d.stages[0].options[i]))!==serial(picks[1].map(i=>d.stages[1].options[i])));
}
export function updateJourney(d,x,act,value){
  if(!validJourney(d,x))return x;
  const s=d.stages[x.step],p=x[keys[x.step]],i=Number(value);
  if(act==='reset')Object.assign(x,initialJourney());
  if(act==='journey-back'&&x.step>0)x.step--;
  if(act==='journey-next'&&x.step<d.stages.length-1&&enough(s,p))x.step++;
  if(act==='journey-choose'&&Number.isInteger(i)&&i>=0&&i<s.options.length){
    if(s.type==='one')x[keys[x.step]]=[i];
    else if(p.includes(i))p.splice(p.indexOf(i),1);
    else if(p.length<s.max)p.push(i);
  }
  return x;
}

export function journeyOrder(q,stage){
  const s=q.data.stages[stage],indices=array(s.options.length);
  let seed=2166136261;
  for(const ch of `${q.islandMission}:${q.variant}:${stage}`)seed=Math.imul(seed^ch.charCodeAt(0),16777619)>>>0;
  for(let i=indices.length-1;i>0;i--){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const j=Math.floor(seed/4294967296*(i+1));
    [indices[i],indices[j]]=[indices[j],indices[i]];
  }
  return indices;
}
const shows=(s,n)=>s.type==='sum'?`${cash(n)} ${s.unit}`:String(n);
export function renderJourney(q,x,disabled,button){
  const d=q.data,s=d.stages[x.step],p=x[keys[x.step]];
  const b=(text,action,value,active=false,extra=false)=>button(esc(text),action,value,active,disabled||extra);
  const prior=d.stages.slice(0,x.step).map((stage,i)=>`<li>Bước ${i+1}: ${x[keys[i]].map(j=>esc(shows(stage,stage.options[j]))).join(' · ')||'chưa chọn'}</li>`).join('');
  return `<section class="activity-board exploration-activity journey-board theme-${esc(d.kind)}" aria-label="${esc(d.title)}">
    <p class="journey-phase">Bước ${x.step+1}/${d.stages.length}</p>
    <div class="journey-clues">${d.scene.map(c=>`<p>${esc(c)}</p>`).join('')}</div>
    <h3>${esc(s.prompt)}</h3>${prior?`<ol class="journey-prior">${prior}</ol>`:''}
    <div class="exp-answers journey-options">${journeyOrder(q,x.step).map(i=>b(shows(s,s.options[i]),'journey-choose',i,p.includes(i),s.type!=='one'&&p.length===s.max&&!p.includes(i))).join('')}</div>
    <p class="journey-selected" aria-live="polite">${s.type==='order'?esc(p.map(i=>s.options[i]).join(' → '))||'Chưa xếp toa':s.type==='sum'?`Đã chọn: ${cash(p.reduce((t,i)=>t+s.options[i],0))} ${esc(s.unit)}`:p.length?'Đã chọn một đáp án':'Chưa chọn'}</p>
    <div class="lesson-actions">${x.step?b('Sửa bước trước','journey-back',0):''}${b('Làm lại','reset',0)}${x.step<d.stages.length-1?b('Tiếp bước →','journey-next',0,false,!enough(s,p)):''}
    <button type="button" class="btn" id="activity-check" ${disabled||!journeyReady(d,x)?'disabled':''} ${x.step<d.stages.length-1?'hidden':''}>Kiểm tra</button></div></section>`;
}
export function demonstrateJourney(d,step){
  const x=initialJourney(),count=Math.min(d.stages.length,step);
  x.step=Math.max(0,count-1);
  for(let i=0;i<count;i++){
    const s=d.stages[i];
    if(s.type!=='sum'){x[keys[i]]=s.type==='one'?[s.correct]:s.correct.slice();continue;}
    for(let mask=1;mask<1<<s.options.length;mask++){
      const p=array(s.options.length).filter(j=>mask&(1<<j));
      if(stageCorrect(s,p)&&(!d.distinct||!i||serial(p.map(j=>s.options[j]))!==serial(x.left.map(j=>d.stages[0].options[j])))){x[keys[i]]=p;break;}
    }
  }
  return x;
}
