import {escapeXML as esc} from './island-scene.js';
import {renderJourney} from './journey-challenges.js';
import {explorationChoiceOrder, explorationCorrect, icons, numbers, total} from './exploration-engine.js';
export * from './exploration-engine.js';

export function renderExplorationActivity(q, state, disabled, button, clock) {
  const d = q.data;
  if(d.mode==='journey')return renderJourney(q,state,disabled,button);
  const title = (text, action, index, active = false, locked = false) =>
    button(text, action, index, active, disabled || locked);
  const glyphs = {'hình vuông':'■', 'hình chữ nhật':'▰', 'hình tam giác':'▲', 'hình tròn':'●',
    'khối lập phương':'🧊', 'khối trụ':'🛢️', 'khối cầu':'🔵'};
  const scene = d.scene.map(row => {
    const shape = Object.keys(glyphs).find(label => row.endsWith(label));
    return `<div class="exp-clue">${shape ? `<span aria-hidden="true">${glyphs[shape]} </span>` : ''}${esc(row)}</div>`;
  }).join('');
  const choices = explorationChoiceOrder(q).map(i => {
    const label=d.labels[i];
    return title(`${d.token ? d.token + ' ' : glyphs[label] ? glyphs[label] + ' ' : ''}${esc(label)}`,
      'choose', i, state.selected.includes(i), d.mode === 'order' && state.selected.includes(i));
  }).join('');
  let body = `<div class="exp-answers">${choices}</div>`;
  if (d.mode === 'order') body += `<p>🚂 ${state.selected.map(i => esc(d.labels[i])).join(' → ') || 'Đường ray đang trống'}</p>`;
  if (d.mode === 'sum') body += `<p aria-live="polite">Đã chọn <strong>${total(d,state).toLocaleString('vi-VN')} ${esc(d.unit)}</strong></p>`;
  if (d.mode === 'calendar') {
    const offset = (new Date(Date.UTC(d.year, d.month - 1, 1)).getUTCDay() + 6) % 7;
    body = `<div class="exp-calendar">${['T2','T3','T4','T5','T6','T7','CN'].map(day => `<b>${day}</b>`).join('')}${'<i></i>'.repeat(offset)}${choices}</div>`;
  }
  if (d.mode === 'clock') body = `<div class="activity-clock">${clock(state.hour,state.minute)}</div>
    <div class="exp-answers" aria-label="Giờ">${numbers(12,1).map(n => title(n,'hour',n,state.hour === n)).join('')}</div>
    <div class="exp-answers" aria-label="Phút">${[0,15,30,45].map(n => title(n + ' phút','minute',n,state.minute === n)).join('')}</div>`;
  if (d.mode === 'load') {
    const ready = d.labels.length > 1 && explorationCorrect(q,state);
    body = `<div class="exp-bins ${ready ? 'exp-bins-ready' : ''}">${d.labels.map((label,i) => title(
      `${esc(label)}<small>${(d.initial || 0) + (state.counts[i] || 0)} ${esc(d.unit)}</small><span aria-hidden="true">${icons(d.token,(d.initial || 0) + (state.counts[i] || 0))}</span>`,
      'bin', i, state.bin === i)).join('')}</div>
      ${ready && q.islandMission === 'turtle-bay-4' ? '<p role="status">Hai chiếc bè đã rời bến!</p>' : ''}
      ${q.islandMission==='firefly-forest-2'?`<div class="exp-answers" role="group" aria-label="Treo đèn theo bó"><p>Còn ${d.count-state.selected.length} đèn. Chọn cành rồi thêm đèn lẻ hoặc một bó.</p>${[1,2,5].map(n=>title('Treo '+n+' đèn', 'bundle', n, false,d.count-state.selected.length<n)).join('')}</div>`:''}
      <div class="exp-answers exp-tokens">${numbers(d.count).map(i => title(
        `<span aria-hidden="true">${d.token}</span><span class="exp-sr">Món ${i + 1}</span>`,
        'choose', i, state.selected.includes(i), state.selected.includes(i))).join('')}</div>`;
  }
  return `<div class="activity-board exploration-activity">${scene}${body}
    <div class="lesson-actions">${title('Làm lại','reset',0)}<button type="button" class="btn" id="activity-check" ${disabled ? 'disabled' : ''}>Kiểm tra</button></div></div>`;
}
