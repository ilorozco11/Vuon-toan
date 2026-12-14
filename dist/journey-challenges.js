import {escapeXML as esc} from './island-scene.js';
import {journeyOrder, journeyReady, journeySlots as keys, cash, enough} from './journey-engine.js';
export * from './journey-engine.js';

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
