import { runAt } from '../voyage-store.js';
import { describeRun } from '../mission.js';
import { routeInfo } from '../fields.js';

const task=(n,k,mode='solo')=>'g2.kntt.b'+n+'.field.'+k+':'+mode;
export const trips=[
  {id:'C01',title:'Ngày hội Hạt Mầm',stops:[
    ['cloud-bridge','Bắc cầu tám ô'],['wind-station','Chở hàng đến hội'],
    ['u2.C01.lamps:solo','Treo hai mươi đèn'],[task(73,'clock'),'Hẹn giờ tàu ghé'],
    [task(65,'pictograph'),'Đọc bảng ở hội'],
  ]},
  {id:'C02',title:'Tàu dưới trời sao',stops:[
    ['u2.C02.holds:solo','Chia hàng hai khoang'],[task(73,'calendar'),'Chọn ngày khởi hành'],
    [task(57,'lengthcalc'),'Đo tuyến đường'],[task(74,'pictograph'),'So đường qua đồi'],
  ]},
  {id:'B75',title:'Ngày mở vườn',stops:[
    [task(75,'multmeaning','guide'),'Xếp 20 hạt vào hai luống'],['u2.garden.calendar:solo','Chọn ngày mở vườn'],
    [task(75,'pictograph','guide'),'Vẽ bảng hai loại hạt'],
  ]},
];
// Existing station completions count by reference, never as new evidence.
export function journey(state,id) {
  const t=trips.find(t=>t.id===id);
  if(!t) return null;
  const stops=t.stops.map(([key,label])=>{
    const r=runAt(state,key),done=r?.status==='complete';
    const note=!r?'Chưa đến':!done?'Đang làm':'Đã xong';
    const help=r?.maxHint?' · có gợi ý':routeInfo(key)?.v.level===0?' · có mẫu':'';
    return {key,label,done,note:note+help};
  });
  const total=stops.filter(s=>s.done).length;
  const ready=id==='C01'?stops[0].done && stops[1].done:total===stops.length;
  const project=stops.find(s=>s.done && (s.key.includes('multmeaning') || s.key.includes('lamps') || s.key.includes('holds')));
  const layout=project?describeRun(runAt(state,project.key)).position:null;
  return {...t,stops,total,ready,layout,complete:total===stops.length};
}

// A replayable diorama, not another attempt: pause on any frame and use
// the same object controls as on the island. No clock, unlock or reward.
export function parade(t,step) {
  const next=step<2, garden=t.id==='B75', ship=t.id==='C02';
  const move={id:'advance',label:next?'Đi tiếp →':'Xem lại',title:next?'Qua bến tiếp theo':'Xem lại từ đầu',next:true};
  const text=garden?['Hạt đã vào luống.','Mầm vươn lên.','Vườn mở cửa rồi!'][step]:
    ['Rời bến.',ship?'Ra khơi.':'Qua cầu.','Tới nơi rồi!'][step];
  const draw=d=>{
    const sky=ship?'#454b88':'#bfe8f4';
    d.slab(0,-1.15,11.5,4.38,sky,-.05);
    for(const side of [-1,1]) {
      d.slab(side*4.45,-1.15,2.6,4.25,'#80b679',0);
      d.model('tree',side*4.7,-2,.77,.06);
      d.model('flag',side*4.56,.35,.72,.1);
    }
    if(garden) {
      for(const [i,beds] of [t.layout.a,t.layout.b].entries()) {
        const y=-1.9+i*1.68;
        d.label(i?'B':'A',-3.14,y);
        for(const [k,count] of beds.entries()) {
          const x=(k-(beds.length-1)/2)*1.81;
          d.slab(x,y,1.69,1.54,'#874325',.04);
          for(let j=0;j<count;j++) d.model(step===2?'flower':'tree',x+((j%3)-1)*.48,
            y-.25+Math.floor(j/3)*.62,.12+step*.13,.09);
        }
      }
    } else {
      const x=(step-1)*3.75;
      if(ship) {
        d.slab(x,-1.01,2.7,.91,'#884428',.2);
        d.slab(x,-1.01,2.31,.77,'#ffe699',.27);
        d.model('flag',x,-1,.82,.33);
      } else {
        for(let i=0;i<8;i++) d.slab((i-3.5)*.82,-1,.77,1.33,'#ac7337',.05);
        d.model('train',x,-.89,1.25,.11);
        if(t.layout) for(const [i,n] of t.layout.rows.entries()) {
          const cx=(i-(t.layout.rows.length-1)/2)*.72;
          for(let j=0;j<n;j++) d.slab(cx,.1+j*.18,.26,.13,'#ec8a16',.11);
        }
      }
    }
    d.label(text,0,-2.94);
  };
  return {d:{section:'Vườn hạt',boardId:'show'},mode:{name:'Xem lại'},
    prompt:t.title,scene:{draw,text,moves:[move]},actions:[{type:'move',targetId:'advance'}],
    text,dock:[{id:'return-trip',label:'Về chuyến',title:'Mở la bàn chuyến này'}]};
}
