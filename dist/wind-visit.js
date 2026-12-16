import { cargo, openCargo } from './wind-cargo.js';
import { platform, stationLayout } from './wind-platform.js';
import { createTrainAudio } from './wind-audio.js';

function say(c, action, assisted) {
  if (c.phase === 'complete')
    return '5 bó là 50. Thêm 5 là 55. 47 + 8 = 55! ' + (assisted ? 'Đã dùng gợi ý.' : 'Tàu đi rồi!');
  if (action === 'bundle') return '10 thùng thành 1 bó. Số thùng vẫn vậy!';
  if (c.phase === 'ready') return 'Xếp gọn rồi. Kéo còi cho tàu đi nhé!';
  if (action === 'tooFew') return 'Chưa đủ 10 thùng lẻ. Con đếm lại nhé!';
  if (action === 'early') return c.dock ? 'Trên bến vẫn còn hàng!' : 'Còn nhiều thùng lẻ. Con thử bó lại nhé!';
  if (action === 'hint') {
    if (c.bundled) return 'Mình đã có 5 bó. Con xếp nốt hàng ở bến nhé.';
    return c.loose < 10 ? 'Có ' + c.loose + ' thùng lẻ. Cần thêm mấy thùng để đủ 10?'
      : 'Con gộp 10 thùng lẻ thành 1 bó được rồi!';
  }
  if (!c.moved) return 'Toa có 47 thùng. Chạm 8 thùng ở bến để xếp thêm nhé!';
  if (!c.dock) return 'Bến hết hàng rồi. Con bó gọn thùng lẻ nhé!';
  return c.loose >= 10 ? 'Con có thể bó 10 trước hoặc xếp tiếp.' : 'Xếp nốt hàng ở bến lên tàu nhé!';
}

export function visitStation(root, worldId, draw, canWrite, leave) {
  const journal = openCargo(worldId, canWrite);
  const audio = createTrainAudio();
  const surface = document.createElement('section');
  surface.setAttribute('aria-label', 'Ga Tàu Gió · Xếp hàng lên tàu');
  surface.setAttribute('role', 'dialog');
  surface.setAttribute('aria-modal', 'true');
  surface.setAttribute('data-wind-stage', '');
  surface.innerHTML = `
    <div class="wind-head">
      <div class="wind-line">
        <button data-wind="leave">← Rời ga</button>
        <strong>Ga Tàu Gió</strong>
        <button data-wind="sound" aria-label="Âm thanh" aria-pressed="false">Âm</button>
        <button data-wind="music" aria-label="Nhạc nền" aria-pressed="false">Nhạc</button>
      </div>
      <div class="wind-story" role="status" aria-atomic="true">
        <b data-wind-count></b>
        <span data-wind-note></span>
      </div>
    </div>
    <div class="wind-yard" role="group" aria-label="Thùng hàng ở bến"></div>
    <div class="wind-dock">
      <button data-wind="undo" aria-label="Lùi một bước">↶ Lùi</button>
      <button data-wind="load">Xếp 1</button>
      <button data-wind="bundle">Bó 10</button>
      <button data-wind="depart">Kéo còi</button>
      <button data-wind="hint">Gợi ý</button>
    </div>`;
  const find = selector => surface.querySelector(selector);
  const action = name => find('[data-wind="' + name + '"]');
  const yard = find('.wind-yard');
  const notes = find('[data-wind-note]');
  const crates = Array.from({ length: 8 }, (_, i) => {
    const button = document.createElement('button');
    button.dataset.crate = i;
    button.setAttribute('aria-label', 'Xếp thùng số ' + (i + 1) + ' lên toa');
    yard.append(button);
    return button;
  });
  const hidden = [...root.children].filter(el => !el.inert);
  for (const el of hidden) el.inert = true;
  root.setAttribute('data-wind-active', '');
  root.append(surface);
  let disposed = false;
  function paint(event) {
    if (disposed) return;
    const layout = stationLayout(surface.clientWidth, surface.clientHeight,
      find('.wind-head').offsetHeight, find('.wind-dock').offsetHeight);
    const shot = platform(journal.state, layout, event);
    draw(shot);
    for (const { id, x, y } of shot.buttons) {
      const size = Math.floor(Math.min(shot.unit*2.02, Math.max(48,shot.unit*1.85)));
      Object.assign(crates[id].style, { left:x+'px', top:y+'px', width:size+'px', height:size+'px' });
    }
  }

  function update(event, warning) {
    const state = journal.state;
    const c = cargo(state);
    const closed = state.complete || !!journal.error;
    Object.assign(surface.dataset, {phase:c.phase, moved:c.moved, loose:c.loose,
      bundled:c.bundled, assisted:state.assisted});
    find('[data-wind-count]').textContent =
      'Toa: ' + c.tens + ' bó và ' + c.loose + ' lẻ  ·  Bến: ' + c.dock;
    notes.textContent = warning || journal.error || say(c,event,state.assisted);
    notes.classList.toggle('wind-error', !!(warning || journal.error));
    const primary = closed ? 'leave' : c.phase === 'ready' ? 'depart' : c.loose >= 10 ? 'bundle' : 'load';
    for (const b of surface.querySelectorAll('[data-wind]')) b.classList.toggle('wind-primary', b.dataset.wind === primary);
    action('undo').disabled = closed || !state.steps.length;
    action('load').disabled = closed || !c.dock;
    action('bundle').disabled = closed || c.bundled;
    action('depart').disabled = action('hint').disabled = closed;
    for (const [i,b] of crates.entries()) b.hidden = closed || state.steps.includes(i);
    paint(event);
    // Keep keyboard focus after its crate vanishes or a control becomes unavailable.
    if (event === 'open' || !surface.contains(document.activeElement) ||
        document.activeElement.disabled || document.activeElement.hidden) action(primary).focus();
  }

  // The island shares a page with other navigation, outside root. Keep the
  // focus loop in the close-up even after a crate disappears or a button locks.
  surface.addEventListener('keydown', e => {
    if (e.key !== 'Tab' || e.ctrlKey || e.metaKey || e.altKey) return;
    const controls = [...surface.querySelectorAll('button:not([disabled]):not([hidden])')];
    const i = controls.indexOf(document.activeElement);
    if (!controls.length) return;
    e.preventDefault();
    controls[(i + (e.shiftKey ? -1 : 1) + controls.length) % controls.length].focus();
  });
  surface.addEventListener('click', e => {
    const button = e.target.closest('button');
    if (!button || button.disabled || button.hidden || disposed) return;
    const name = button.dataset.wind;
    if (name === 'leave') { leave(); return; }
    if (name === 'sound' || name === 'music') {
      if (name === 'sound') audio.toggle();
      else audio.toggleMusic();
      action('sound').setAttribute('aria-pressed', String(audio.enabled));
      action('music').setAttribute('aria-pressed', String(audio.musicEnabled));
      return;
    }
    const c = cargo(journal.state);
    if (name === 'bundle' && c.loose < 10 || name === 'depart' && c.phase !== 'ready') {
      notes.textContent = say(c, name === 'bundle' ? 'tooFew' : 'early');
      return;
    }
    const event = name === 'load' ? crates.findIndex(b => !b.hidden) : name ?? Number(button.dataset.crate);
    const warning = journal.commit(event);
    if (warning) {
      notes.textContent = warning;
      notes.classList.add('wind-error');
      return;
    }
    audio.play(typeof event === 'number' ? 'load' : event);
    update(event);
  });
  const observer = new ResizeObserver(() => paint());
  for (const el of [surface, find('.wind-head'), find('.wind-dock')]) observer.observe(el);
  update('open');
  return {
    dispose() {
      disposed = true;
      observer.disconnect();
      audio.dispose();
      surface.remove();
      root.removeAttribute('data-wind-active');
      for (const el of hidden) el.inert = false;
      draw(null);
      root.querySelector('[data-act=trail-interact]')?.focus();
    },
  };
}
