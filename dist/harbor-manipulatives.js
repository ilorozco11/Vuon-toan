import {escapeXML as esc} from './island-scene.js';
import {checkHarborAnswer, shapeName} from './harbor-math.js';

const button = (action,value,label,attrs='') =>
  `<button class="harbor-control" type="button" data-harbor="${action}" data-value="${esc(value)}" ${attrs}>${label}</button>`;
const svg = (body,label,height=120,attrs='') => `<svg class="harbor-diagram" viewBox="0 0 480 ${height}" role="img" aria-label="${esc(label)}" ${attrs}>${body}</svg>`;
const text = (x,y,value,options='') => `<text x="${x}" y="${y}" ${options}>${esc(value)}</text>`;
const marks = n => Array.from({length:n},(_,i)=>i);

function strip(spec,answer) {
  const tick = i => 26+i*428/(spec.count-1);
  const ruler=spec.kind==='ruler';
  const axis=ruler
    ? '<rect x="16" y="18" width="448" height="57" rx="8" fill="#ffe3a2"/>'
    : '<path d="M16 48H462l-9-7m9 7-9 7" fill="none" stroke="currentColor" stroke-width="2"/>';
  const diagram=marks(spec.count).map(i=>{
    const value=spec.start+i*spec.step, x=tick(i), picked=answer===value;
    return `${picked?`<circle cx="${x}" cy="48" r="13" fill="#a9e7da"/>`:''}<path d="M${x} 38v16" stroke="currentColor" stroke-width="2"/>${text(x,68,value,'text-anchor="middle" font-size="15"')}`;
  }).join('');
  return svg(axis+diagram,(ruler?'Thước đo':'Tia số')+(answer===null?'':', đang chọn '+answer),85,'data-scale')+
    `<div class="harbor-options">${marks(spec.count).map(i=>{
      const value=spec.start+i*spec.step;
      return button('answer',value,value+(spec.unit?' '+esc(spec.unit):''),`aria-pressed="${value===answer}"`);
    }).join('')}</div>`;
}

function clock({answer:[hour,minute],target}) {
  const ticks=marks(12).map(i=>{
    const angle=i*Math.PI/6;
    return text(240+65*Math.sin(angle),94-65*Math.cos(angle),i||12,
      'text-anchor="middle" dominant-baseline="central" font-size="15"');
  }).join('');
  const hand=(length,angle,color,width)=>
    `<path d="M240 94v-${length}" transform="rotate(${angle} 240 94)" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>`;
  return svg(`<circle cx="240" cy="94" r="85" fill="#fff4d6" stroke="#947052" stroke-width="3"/>${ticks}
    ${hand(44,hour*30+minute/2,'#243e57',target===0?8:5)}${hand(59,minute*6,'#217960',target===1?7:4)}<circle cx="240" cy="94" r="5" fill="#243e57"/>`,
    `Kim giờ ở gần số ${hour}, kim phút chỉ ${minute} phút`,190,'data-clock')+
    `<div class="harbor-options">${button('hour',-1,'− giờ','aria-label="Lùi một giờ"')}
      ${button('hour',1,'+ giờ','aria-label="Tiến một giờ"')}
      ${button('minute',-1,'− phút','aria-label="Lùi năm phút"')}
      ${button('minute',1,'+ phút','aria-label="Tiến năm phút"')}</div>
    <div class="harbor-options" role="group" aria-label="Kim để kéo">
      ${button('hand',0,'Kéo kim giờ',`aria-pressed="${target===0}"`)}
      ${button('hand',1,'Kéo kim phút',`aria-pressed="${target===1}"`)}
    </div>`;
}

function calendar(spec,draft) {
  const base=new Date(spec.start+'T12:00:00Z');
  const year=base.getUTCFullYear(), month=base.getUTCMonth()+draft.month;
  const first=new Date(Date.UTC(year,month,1));
  const offset=(first.getUTCDay()+6)%7;
  const length=new Date(Date.UTC(year,month+1,0)).getUTCDate();
  const prefix=first.toISOString().slice(0,8);
  const title=`Tháng ${first.getUTCMonth()+1}/${first.getUTCFullYear()}`;
  return `<div class="harbor-calendar"><div class="harbor-calendar-head">
    ${button('month',-1,'←','aria-label="Tháng trước" '+(draft.month<=-1?'disabled':''))}
    <b aria-live="polite"><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
      <rect x="2" y="5" width="20" height="17" rx="3" fill="#e8ce9c" stroke="currentColor"/>
      <path d="M2 10h20M8 2v6m8-6v6" fill="none" stroke="currentColor" stroke-width="2"/>
      </svg> ${title}</b>
    ${button('month',1,'→','aria-label="Tháng sau" '+(draft.month>=2?'disabled':''))}
    </div><div class="harbor-calendar-grid" role="group" aria-label="${title}">
    ${['T2','T3','T4','T5','T6','T7','CN'].map(day=>`<small>${day}</small>`).join('')}
    ${marks(offset).map(()=>'<span aria-hidden="true"></span>').join('')}
    ${marks(length).map(i=>{
      const value=prefix+String(i+1).padStart(2,'0');
      const tile=`<svg viewBox="0 0 34 34" aria-hidden="true"><rect x="2" y="2" width="30" height="29" rx="6" fill="none" stroke="currentColor" opacity=".25"/>
        ${text(17,23,i+1,'text-anchor="middle" font-size="16"')}</svg>`;
      return button('answer',value,tile,`aria-label="Ngày ${i+1}/${first.getUTCMonth()+1}" aria-pressed="${draft.answer===value}" ${value===spec.start?'data-start':''}`);
    }).join('')}</div></div>`;
}

function chart(spec,answer) {
  const body=spec.counts.map((count,i)=>{
    const y=26+i*32;
    return text(14,y+13,spec.labels[i],'font-size="17"')+
      marks(count).map(j=>`<rect x="${146+j*26}" y="${y-3}" width="22" height="22" rx="5" fill="${spec.labels[i]===answer?'#267760':'#79b8a8'}"/>`).join('');
  }).join('');
  return svg(body,spec.labels.map((label,i)=>label+' có '+spec.counts[i]+' ô').join(', '),120)+
    '<p class="harbor-unit">Mỗi ô tương ứng với 1.</p>';
}

function tally(count) {
  const body=marks(count).map(i=>{
    const x=105+Math.floor(i/5)*89+i%5*13;
    return i%5===4
      ? `<path d="M${x-55} 61l49-26"/>`
      : `<path d="M${x} 32v37"/>`;
  }).join('');
  return svg(`<g fill="none" stroke="#243e57" stroke-width="4" stroke-linecap="round">${body}</g>`,
    [Math.floor(count/5),count%5].map((n,i)=>i?`${n} vạch lẻ`:`${n} nhóm 5 vạch`).join(', '),95);
}

function choiceArt(art) {
  if (!art) return '';
  if (art.type==='tally') return tally(art.count);
  if (art.type==='count') {
    return svg(marks(art.count).map(i=>text(20+(i%8)*59,42+Math.floor(i/8)*44,art.icon,'font-size="29"')).join(''),
      `${art.count} ${art.icon}`,art.count>8?103:66)+(art.caption?`<p class="harbor-unit">${esc(art.caption)}</p>`:'');
  }
  return svg(art.values.map((count,i)=>text(123+i*230,30,art.labels[i],'text-anchor="middle"')+
    marks(count).map(j=>`<rect x="${51+i*230+j*38}" y="46" width="28" height="${i===0?50:22}" rx="4" fill="${i===0?'#82b875':'#eed187'}"/>`).join('')).join(''),
    art.values.map((count,i)=>count+' '+art.labels[i]).join(', '),108);
}

export function harborPieceLabel(spec,id) {
  const value=spec.values[id];
  if (spec.theme==='shape') return shapeName[value];
  return value===1&&spec.unit&&spec.all?spec.unit+' '+(id+1):value+(spec.unit?' '+spec.unit:'');
}

const shapeArt={
  circle:'<circle cx="0" cy="0" r="12"/>', square:'<rect x="-10" y="-10" width="20" height="20"/>',
  triangle:'<path d="M-14 9 0-13 14 9Z"/>', rectangle:'<rect x="-16" y="-8" width="32" height="16"/>'
};

function routeArt(spec,draft) {
  const max=Math.max(...spec.totals,...spec.values);
  const lanes=draft.answer.map((ids,i)=>{
    const y=i*65+35, scale=345/max;
    let distance=0;
    const pieces=ids.map(id=>{
      const x=40+distance*scale;
      const value=spec.values[id];
      distance+=value;
      return `<rect x="${x}" y="${y}" width="${value*scale}" height="23" rx="3" fill="${spec.theme==='pipe'?'#8ac3aa':'#d8a465'}" stroke="#395f52"/>
        ${text(x+value*scale/2,y+16,value+' m','text-anchor="middle" font-size="13"')}`;
    }).join('');
    const end=40+Math.min(distance,spec.totals[i])*scale;
    return text(40,y-6,spec.labels[i],'font-size="15"')+
      `<rect x="40" y="${y}" width="${spec.totals[i]*scale}" height="23" rx="4" fill="#f7f0d7" stroke="#64786d" stroke-dasharray="4 4"/>`+
      `<svg width="454" height="${y+27}" overflow="hidden">${pieces}</svg>`+
      (draft.valve?`<path d="M26 ${y+20}H${end}" class="harbor-water" stroke="#217da9" stroke-width="5" stroke-linecap="round" fill="none"/>`:'');
  }).join('');
  return svg(lanes,spec.labels.map((label,i)=>`${label}: ${draft.answer[i].map(id=>spec.values[id]+' m').join(', ')||'chưa có đoạn'}`).join('; '),spec.labels.length*65);
}

function shapePreview(spec,answer) {
  const selected=answer[0].map(id=>spec.values[id]);
  const values=['rectangle','triangle','square','circle'].filter(shape=>selected.includes(shape));
  const positions={triangle:[240,28],rectangle:[240,72],square:[240,87],circle:[300,75]};
  return svg(values.map(shape=>{
    const [x,y]=positions[shape],scale=shape==='square'?1:2.6;
    return `<g transform="translate(${x} ${y}) scale(${scale})" fill="${shape==='triangle'?'#e89a76':'#ecc16d'}" stroke="#725940">${shapeArt[shape]}</g>`;
  }).join(''),values.length?values.map(shape=>shapeName[shape]).join(', '):'Gian hội đang trống',111);
}

function binDiagram(spec,draft,receipt=false) {
  if (['pipe','plank'].includes(spec.theme)) return routeArt(spec,draft);
  if (spec.theme==='shape') return shapePreview(spec,draft.answer);
  if (spec.theme==='chart') return chart({labels:spec.labels,counts:draft.answer.map(ids=>ids.length)});
  const groups=draft.answer.map((ids,i)=>{
    const values=ids.map(id=>spec.values[id]);
    const number=spec.unit&&spec.all&&spec.theme!=='chart'&&values.every(value=>value===1);
    const displayed=number?(values.length+' '+spec.unit):values.map(value=>value+(spec.unit?' '+spec.unit:'')).join(' · ');
    return `<li><b>${esc(spec.labels[i])}</b><span>${esc(displayed||'Trống')}</span>
      ${receipt&&['thiếp','đèn'].includes(spec.unit)?`<span aria-hidden="true">${spec.unit==='thiếp'?'🚩':'🏮'}</span>`:''}</li>`;
  });
  return `<ul class="harbor-arrangement" aria-label="Cách sắp xếp">${groups.join('')}</ul>`;
}

function cargoArt(label,count) {
  const boat=/^Bè|^Thuyền|^Toa/u.test(label);
  const basket=/^Giỏ|^Túi/u.test(label);
  if (!boat&&!basket) return '';
  const body=boat?'<path d="M8 38 23 55H103L121 38Z" fill="#b58051"/><path d="M12 62q16 7 32 0t32 0t32 0" fill="none" stroke="#519eb5"/>':
    '<path d="M15 35 25 57h78l10-22Z" fill="#d6aa70"/><path d="M36 34Q64-11 92 34" fill="none" stroke="#8c6f4e"/>';
  const load=marks(count).map(i=>`<circle cx="${25+i%9*9}" cy="${32-Math.floor(i/9)*10}" r="4.5" fill="#efab57"/>`).join('');
  return `<svg viewBox="0 0 128 69" class="harbor-cargo" aria-hidden="true"><g stroke="#72533b" stroke-width="2">${body}</g>${load}</svg>`;
}

function bins(spec,draft) {
  const used=new Set(draft.answer.flat());
  const piece=(id)=>button('piece',id,
    `${spec.theme==='money'?'<svg viewBox="0 0 28 19" width="26" height="18" aria-hidden="true"><rect x="1" y="1" width="26" height="17" rx="3" fill="#efd885" stroke="#8b794e"/><path d="M3 5h5m12 9h5" stroke="#8b794e"/><circle cx="14" cy="9.5" r="4" fill="#dcb855"/></svg>':''}
      ${spec.theme==='shape'?`<svg viewBox="-20 -16 40 32" aria-hidden="true" width="36" height="30" fill="#efbb72" stroke="#705236">${shapeArt[spec.values[id]]}</svg>`:''}${esc(harborPieceLabel(spec,id))}`,
    `aria-pressed="${draft.selected===id}" draggable="false"`);
  const target=(index,label)=>button('target',index,esc(label),`aria-pressed="${draft.target===index}" data-drop="${index}"`);
  const rows=draft.answer.map((ids,i)=>`<div class="harbor-bin" data-drop="${i}">
    ${target(i,spec.labels[i])}${cargoArt(spec.labels[i],ids.length)}<div>${ids.map(piece).join('')}</div></div>`).join('');
  const valve=spec.theme==='pipe'?button('valve',0,draft.valve?'Đóng van':'Thử mở van',`aria-pressed="${draft.valve}"`):'';
  let water='';
  if (draft.valve) {
    water=checkHarborAnswer(spec,draft.answer)?'Nước đã tới cả hai luống.':draft.answer.map((ids,i)=>{
      const length=ids.reduce((sum,id)=>sum+spec.values[id],0);
      return `${spec.labels[i]}: ${length<spec.totals[i]?`nước dừng ở ${length} m`:length>spec.totals[i]?'ống dài quá luống':'nước đã tới'}.`;
    }).join(' ');
  }
  return `${['pipe','plank','shape','chart'].includes(spec.theme)?binDiagram(spec,draft):''}
    <div class="harbor-bins ${spec.theme==='money'?'harbor-money':''}" role="group" aria-label="Chỗ đặt">
    ${rows}<div class="harbor-bin harbor-bank" data-drop="-1">
    ${target(-1,'Khay vật liệu')}<div>${marks(spec.values.length).filter(id=>!used.has(id)).map(piece).join('')}</div>
    </div></div>${valve}<p class="harbor-water-status" role="status">${water}</p>`;
}

export function harborManipulator(spec,draft) {
  const {answer}=draft;
  switch (spec.kind) {
    case 'bins': return bins(spec,draft);
    case 'clock': return clock(draft);
    case 'calendar': return calendar(spec,draft);
    case 'line':
    case 'ruler': return strip(spec,answer);
    case 'choice':
    case 'chart': {
      const art=spec.kind==='chart'?chart(spec,answer):choiceArt(spec.art);
      return art+`<div class="harbor-options">${spec.labels.map((label,i)=>
        button('option',i,esc(label),`aria-pressed="${label===answer}"`)).join('')}</div>`;
    }
    case 'amount': return `<label class="harbor-amount">Kết quả <input type="text" inputmode="numeric" maxlength="4"
      data-harbor="amount" value="${esc(answer??'')}" autocomplete="off"> ${esc(spec.unit)}</label>`;
  }
}

export function harborAnswerArt(spec,answer) {
  if (spec.kind==='bins') return binDiagram(spec,{answer,valve:spec.theme==='pipe'},true);
  if (spec.kind==='clock') return `<p>${answer[0]} giờ ${answer[1]} phút</p>`;
  if (spec.kind==='calendar') return `<p>Ngày ${Number(answer.slice(8))}/${Number(answer.slice(5,7))}</p>`;
  return `<p>${esc(answer)}${spec.unit?' '+esc(spec.unit):''}</p>`;
}
