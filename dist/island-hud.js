import { names, slots } from './island-editor.js';
import { firstBlockProgress, nextSemesterLesson } from './semester.js';
import { lessons } from './content.js';
import { explorationMarkup } from './exploration-ui.js';
import { explorationRegion } from './island-exploration.js';
import {
  HEIGHT,
  MATERIALS,
  COLORS,
  COLOR_NAMES,
  TOYS,
  DECOR,
  IDEAS,
  isToy,
  missionPassed,
  rewardMission,
  rewardName,
  rewardsForMission,
  emptyWorld,
  cellKey,
  dailyIdeas,
} from './creative.js';
import { MISSIONS, REGIONS, islandUnlocked, missionForLesson, SEMESTER_COUNT } from './island.js';
import { trailIcon } from './island-trail.js';
import { sceneSVG, objectArt, escapeXML as esc } from './island-scene.js';

function materialGroup(id) {
  if (['lava', 'tnt', 'obsidian', 'glowstone', 'coal', 'iron', 'water'].includes(id)) return 'Đặc biệt';
  if (['wood', 'oak', 'birch', 'brick', 'glass', 'sandstone', 'cobble'].includes(id)) return 'Xây dựng';
  return 'Tự nhiên';
}
const toolLabels = [
  ['select', '↖', 'Chọn'],
  ['place', '▧', 'Xây'],
  ['paint', '◉', 'Sơn'],
  ['erase', '⌫', 'Gỡ'],
  ['copy', '▣', 'Chép'],
  ['link', '⌁', 'Nối'],
  ['hand', '✋', 'Kéo'],
];
const button = (label, action, attrs = '', cls = '') =>
  `<button type="button" class="${cls}" data-act="${action}" ${attrs}>${label}</button>`;
export function inspectorPlacement(a, box, width, height) {
  const maxLeft = width - box.width - 8,
    maxTop = Math.max(70, height - box.height - 150);
  let left = a.right + 12 <= maxLeft ? a.right + 12 : a.left - box.width - 12;
  let top = Math.max(70, Math.min(maxTop, a.top));
  // WebKit hit-tests the compatibility click after pointerup. Keep newly
  // mounted command buttons off the selected face when neither side fits.
  if (left < 8) {
    const above = a.top - box.height - 16,
      below = a.bottom + 16;
    if (above >= 70 || below <= maxTop) {
      left = (a.left + a.right - box.width) / 2;
      top = above >= 70 ? Math.min(above, maxTop) : Math.max(70, below);
    }
  }
  return {
    left: Math.max(8, Math.min(maxLeft, left)) + 'px',
    top: top + 'px',
    right: 'auto',
    bottom: 'auto',
  };
}

export function positionInspector(inspector, anchor) {
  const rect = inspectorPlacement(
    anchor.getBoundingClientRect(),
    inspector.getBoundingClientRect(),
    window.innerWidth,
    window.innerHeight
  );
  Object.assign(inspector.style, rect);
}

function draftActions() {
  return `<div class="storage-warning island-draft" role="status"><strong>Đảo chưa lưu</strong>
    ${button('Thử lưu lại', 'retry-save')}${button('Tải bản nháp', 'backup')}</div>`;
}
export function offlineMarkup(saved) {
  return `<section class="trail-offline" role="alert">${trailIcon('cube')}<h2>Chưa mở được đảo 3D</h2>
    <p>Đồ họa WebGL đang tạm ngưng hoặc chưa được bật. Bé thử lại hoặc về Hôm nay để tiếp tục học nhé.</p>
    ${saved ? '' : draftActions()}
    ${button('Thử lại', 'trail-retry')}${button('Về Hôm nay', 'exit')}</section>`;
}
function dock({ ui, hasMesh, walking, hasReward }) {
  const item = (id, label, act) => button(trailIcon(id) + '<span>' + label + '</span>', act);
  if (walking)
    return (
      item('map', 'Điểm đến', 'trail-map') +
      item('cube', 'Xây đảo', 'trail-build') +
      item('bag', 'Kho đồ', 'hud-inventory') +
      item('home', 'Về nhà', 'trail-home')
    );
  const slotsHTML = slots(ui)
    .map(([id, label, c], slot) =>
      button(
        `<i class="mini-cube" style="--cube:${c}"></i><span>${label}${hasReward(id) ? '' : ' 🔒'}</span><kbd>${slot + 1}</kbd>`,
        hasReward(id) ? 'material' : 'preview',
        `data-material="${id}" data-kind="${id}" aria-keyshortcuts="${slot + 1}" aria-label="${label}${hasReward(id) ? '' : ' · chưa mở'}" aria-pressed="${!ui.kind && ui.material === id}"`,
        !ui.kind && ui.material === id ? 'active' : ''
      )
    )
    .join('');
  const held = ui.kind
    ? button(
        '✦ ' + esc(names[ui.kind]),
        'hud-inventory',
        `aria-label="Đang cầm ${esc(names[ui.kind])}. Mở kho"`,
        'held-item'
      )
    : '';
  return (
    (hasMesh ? item('map', 'Đi dạo', 'trail-walk') : '') +
    slotsHTML +
    held +
    item('bag', 'Kho đồ', 'hud-inventory')
  );
}
function journal({ walking, pending, canResume, island, hasReward, controls, done, celebration }) {
  if (!walking) return '';

  const quest = pending || MISSIONS.find((m) => !missionPassed(island, m.id))?.id || 'm01';
  const primary = canResume
    ? button('Tiếp tục →', 'trail-daily')
    : pending || !hasReward('grass')
      ? button(
          pending ? 'Tiếp tục →' : `Ôn bài ${nextSemesterLesson(island, quest)} →`,
          'mission',
          `data-mission="${quest}"`
        )
      : button('Học 6 câu →', 'trail-daily');
  return controls(primary, done, celebration);
}
function navigation(view) {
  const {
    ui,
    island,
    world,
    direct,
    guideStep,
    walking,
    hudPanel,
    unlocked,
    canLearn,
    canOpenParent,
    run,
    sound,
    confirmPlacement,
  } = view;
  return `${direct ? `<div class="island-hud-top">${button(trailIcon('back'), 'exit', 'aria-label="Về Hôm nay"', 'hud-exit')}${button(esc(world.name) + ' ▾', 'hud-world')}${button(trailIcon('compass') + 'La bàn', 'hud-missions')}${button(trailIcon('menu'), 'hud-menu', 'aria-label="Menu"')}</div>${ui.tab === 'build' && guideStep && !hudPanel && !walking ? `<section class="island-guide" aria-label="Hướng dẫn xây đầu tiên"><b>${guideStep === 'choose' ? 'Chọn cỏ để bắt đầu' : guideStep === 'build' ? 'Chạm một ô đất để đặt khối' : 'Thử nút Hoàn tác ↶'}</b>${guideStep === 'choose' ? button('Chọn cỏ', 'guide-grass', '', 'btn') : ''}${button('Bỏ qua', 'guide-skip', '', 'text-btn')}</section>` : ''}${ui.tab === 'build' ? `<div class="island-hotbar" role="group" aria-label="Thanh đồ nhanh">${dock(view)}</div>` : ''}` : ''}${direct && ui.tab !== 'build' ? `<div class="island-panel-scene">${sceneSVG(world, { running: true })}</div><div class="island-panel-close">${button('← Về bàn xây', 'tab', 'data-tab="build"')}</div>` : ''}<div class="creative-heading"><div><div class="eyebrow">Xưởng ý tưởng của bé · Thử, sửa, rồi bất ngờ!</div><h1>Đảo phát minh <span>kỳ quặc.</span></h1><p>Xây một điều chưa từng có. Cho những món đồ chơi kể chuyện cùng nhau.</p></div><div class="creative-unlimited"><b>🧩</b><span>Mở khối bằng toán</span></div></div><div class="creative-world-tabs" role="group" aria-label="Chọn thế giới">${island.worlds.map((w, i) => button(`<span>${['🏝️', '☁️', '🛠️'][i]}</span><div><b>${esc(w.name)}</b><small>${Object.keys(w.voxels).length} khối · ${w.objects.length} đồ vật</small></div>`, 'world', `data-world="${w.id}" aria-pressed="${w.id === world.id}"`, w.id === world.id ? 'active' : '')).join('')}</div><div class="creative-tabs" role="group" aria-label="Góc khám phá">${[
    ['build', '▧ Bàn xây'],
    ['workshop', '⚙ Xưởng máy'],
    ['ideas', `✦ ${IDEAS.length} ý tưởng`],
    ['missions', `🎁 Học & mở khối · ${unlocked.length}/${TOYS.length}`],
  ]
    .map(([id, label]) =>
      button(label, 'tab', `data-tab="${id}" aria-pressed="${ui.tab === id}"`, ui.tab === id ? 'active' : '')
    )
    .join(
      ''
    )}${direct && ui.tab === 'build' ? `${canLearn ? button('6 câu hôm nay', 'trail-daily') : ''}${canOpenParent ? button('Góc phụ huynh', 'trail-parent') : ''}${button('📷 Chụp công trình', 'photo')}${button('↓ Lưu bản sao', 'backup')}${button('Xóa thế giới này', 'clear', '', 'creative-danger')}` : ''}${ui.tab === 'build' ? button(run ? '■ Dừng xem thử' : '▶ Xem thử', 'run', `${!run && !world.objects.some((o) => isToy(o.kind)) ? 'disabled' : ''}`) : ''}${button('❔ Hướng dẫn', 'hud-help')}${button(sound ? '♫ Tắt âm thanh' : '♪ Bật âm thanh', 'hud-sound', `aria-pressed="${sound}"`)}${button(confirmPlacement ? '✓ Chọn rồi đặt' : 'Chạm để xây', 'hud-confirm', `aria-pressed="${confirmPlacement}"`)}${button('✕ Đóng', 'hud-menu')}</div>`;
}
function workbench(view) {
  const { ui, island, world, walking, hasReward, direct, cameraOpen, run, scene, edits, notice, saved } =
    view;
  const actionText =
    ui.mode === 'erase'
      ? 'Xóa ở đây'
      : ui.mode === 'paint'
        ? 'Sơn màu này'
        : ui.kind
          ? ui.kind === 'portal'
            ? ui.portalFirst
              ? 'Đặt cửa thứ hai'
              : 'Đặt cửa thứ nhất'
            : 'Đặt ' + names[ui.kind]
          : 'Đặt khối';
  return `${!walking && !hasReward('grass') ? `<div class="panel island-first-mission"><h2>${firstBlockProgress(island) || 'Mở khối đầu tiên'}</h2><p>Đúng 2/3 câu mỗi bài 1–3 để mở bộ cỏ, cây và hoa.</p>${button(`Ôn bài ${nextSemesterLesson(island, 'm01')} →`, 'mission', 'data-mission="m01"', 'btn')}</div>` : ''}<div class="creative-layout"><section class="creative-workbench"><div class="creative-stage-frame"><div class="creative-stage-label"><span class="live-dot"></span> ${run ? 'Sân khấu của bé' : `Bàn xây · Tầng ${ui.layer + 1}/${HEIGHT}`}</div><div class="creative-camera">${direct ? button(trailIcon('view'), 'hud-camera', `aria-label="Góc nhìn" aria-expanded="${cameraOpen}"`, 'camera-toggle') : ''}${button('−', 'zoom-out', 'aria-label="Thu nhỏ"')}<span id="camera-percent">${Math.round(world.camera.zoom * 100)}%</span>${button('+', 'zoom-in', 'aria-label="Phóng to"')}${button('↻', 'camera-rotate', 'aria-label="Xoay góc nhìn 90 độ"')}${button('⌂', 'camera-home', 'aria-label="Về góc nhìn ban đầu"')}</div><div id="creative-stage" tabindex="0" aria-label="${walking ? 'Đảo 3D. Chạm đất hoặc dùng mũi tên để đi. Chạm tên để tới địa điểm.' : 'Bàn xây. Phím mũi tên chọn ô, Enter đặt vật.'}">${sceneSVG(world, scene)}</div>${!run ? journal(view) : ''}<div class="creative-stage-hint ${run || ui.portalFirst || ui.mode === 'link' ? 'important' : ''}">${run ? `${run.finished ? '✨' : '▶'} ${esc(run.message)}` : ui.portalFirst ? '🌀 Đã chọn cửa vào. Chọn một ô khác cho cửa ra.' : ui.mode === 'link' ? `⌁ ${ui.linkFrom ? 'Chạm đồ chơi tiếp theo để nối.' : 'Chạm đồ chơi bắt đầu, rồi chạm món tiếp theo.'}` : '💡 Chạm để xây · Kéo để nhìn quanh'}</div></div>
 <div class="creative-tools" role="group" aria-label="Công cụ xây">${toolLabels.map(([id, icon, label]) => button(`<span>${icon}</span>${label}`, 'tool', `data-tool="${id}" aria-pressed="${ui.mode === id}" ${run ? 'disabled' : ''}`, ui.mode === id ? 'active' : '')).join('')}</div><div class="creative-layer-row"><span>Tầng xây</span><div>${direct ? button('Tự động', 'layer-auto', `aria-pressed="${!ui.manualLayer}"`, !ui.manualLayer ? 'active' : '') : ''}${Array.from(
   { length: HEIGHT },
   (_, n) => n
 )
   .map((n) =>
     button(
       n + 1,
       'layer',
       `data-layer="${n}" aria-label="Tầng ${n + 1}" aria-pressed="${ui.layer === n}" ${run ? 'disabled' : ''}`,
       ui.layer === n ? 'active' : ''
     )
   )
   .join('')}</div></div>
 <div class="creative-action-row">${run ? button('✎ Về bàn xây', 'stop', '', 'btn secondary') : button(actionText, 'place', `${!ui.point || !['place', 'paint', 'erase'].includes(ui.mode) ? 'disabled' : ''}`, 'btn')}<div>${button('↶', 'undo', `aria-label="Hoàn tác" ${!edits.past.length || run ? 'disabled' : ''}`)}${button('↷', 'redo', `aria-label="Làm lại" ${!edits.future.length || run ? 'disabled' : ''}`)}</div>${button(run ? '▶ Chạy lại' : '▶ Chạy thử', 'run', `${!world.objects.some((o) => isToy(o.kind)) ? 'disabled' : ''}`, 'btn creative-play')}</div><p class="creative-status" role="status">${esc(notice)}${ui.point ? ` <span>Ô ${ui.point.x + 1}, ${ui.point.y + 1} · tầng ${ui.point.z + 1}</span>` : ''}</p>${saved ? '' : draftActions()}
 <div class="creative-bottom-actions">${button('📷 Chụp công trình', 'photo')}${button('↓ Lưu bản sao', 'backup')}${button('Xóa thế giới này', 'clear', '', 'creative-danger')}</div></section>`;
}
function palette({ ui, world, run, direct, island, unlocked, hasReward, harbor, obj, next }) {
  return `<aside class="creative-palette">${
    direct
      ? `<section class="creative-advanced" aria-label="Công cụ bổ sung"><b>Công cụ bổ sung</b><div>${toolLabels
          .filter(([id]) => ['paint', 'copy', 'link'].includes(id))
          .map(([id, icon, label]) =>
            button(
              `${icon} ${label}`,
              'tool',
              `data-tool="${id}" aria-pressed="${ui.mode === id}" ${run ? 'disabled' : ''}`,
              ui.mode === id ? 'active' : ''
            )
          )
          .join(
            ''
          )}</div><b>Tầng xây</b><div>${button('Tự động', 'layer-auto', `aria-pressed="${!ui.manualLayer}"`, !ui.manualLayer ? 'active' : '')}${Array.from(
          { length: HEIGHT },
          (_, n) => n
        )
          .map((n) =>
            button(
              n + 1,
              'layer',
              `data-layer="${n}" aria-label="Tầng ${n + 1}" aria-pressed="${!!ui.manualLayer && ui.layer === n}"`,
              ui.manualLayer && ui.layer === n ? 'active' : ''
            )
          )
          .join('')}</div></section>`
      : ''
  }<div class="creative-palette-tabs">${[
    ['blocks', 'Khối'],
    ['toys', 'Đồ chơi'],
    ['decor', 'Trang trí'],
  ]
    .map(([id, label]) =>
      button(
        label,
        'palette',
        `data-palette="${id}" aria-pressed="${ui.palette === id}" ${run ? 'disabled' : ''}`,
        ui.palette === id ? 'active' : ''
      )
    )
    .join(
      ''
    )}</div><h2>${ui.palette === 'blocks' ? 'Bắt đầu từ một khối.' : ui.palette === 'toys' ? 'Một chút phép màu.' : 'Thêm nét riêng nhé.'}</h2><p class="muted">${ui.palette === 'toys' ? 'Mở bằng toán · dùng mãi mãi' : 'Chọn món bé thích rồi chạm một ô trên đảo.'}</p>
 <div class="creative-items ${ui.palette === 'toys' ? 'toy-items' : ''}">${
   ui.palette === 'blocks'
     ? ['Tự nhiên', 'Xây dựng', 'Đặc biệt']
         .map(
           (group) =>
             `<h3 class="material-group">${group}</h3>` +
             MATERIALS.filter(([id]) => materialGroup(id) === group)
               .map(([id, label, c]) =>
                 button(
                   `<i class="mini-cube" style="--cube:${c}"></i><b>${label}</b><small>${hasReward(id) ? (harbor?.rewardQueue.includes(id) ? 'Đang chờ đặt' : 'Đã mở · dùng thoải mái') : `🔒 Nhiệm vụ ${Number(rewardMission(id).slice(1))}`}</small>`,
                   hasReward(id) ? 'material' : 'preview',
                   `data-kind="${id}" data-material="${id}" ${run ? 'disabled' : ''} aria-pressed="${hasReward(id) && !ui.kind && ui.material === id}"`,
                   hasReward(id) && !ui.kind && ui.material === id ? 'active' : ''
                 )
               )
               .join('')
         )
         .join('')
     : ui.palette === 'toys'
       ? TOYS.map(
           (t) =>
             `<div class="toy-card ${unlocked.includes(t.id) ? '' : 'locked'} ${ui.kind === t.id ? 'active' : ''}">${button(`<svg viewBox="-55 -95 110 120" aria-hidden="true">${objectArt(t.id, TOYS.indexOf(t) % 8)}</svg><b>${t.name}</b><small>${unlocked.includes(t.id) ? 'Đã mở · đặt thoải mái' : `🔒 Nhiệm vụ ${Number(t.mission.slice(1))}`}</small>`, unlocked.includes(t.id) ? 'object' : 'preview', `data-kind="${t.id}" ${run ? 'disabled' : ''}`)}${button('Xem thử ↗', 'preview', `data-kind="${t.id}"`, 'toy-preview')}</div>`
         ).join('')
       : DECOR.filter(([id]) => !id.startsWith('harbor-') || hasReward(id))
           .map(([id, label, icon]) =>
             button(
               `<span>${icon}</span><b>${label}</b><small>${hasReward(id) ? (harbor?.rewardQueue.includes(id) ? 'Đang chờ đặt' : 'Đã mở · dùng thoải mái') : `🔒 ${explorationRegion(id.slice(5))?.name || 'Nhiệm vụ ' + Number(rewardMission(id).slice(1))}`}</small>`,
               hasReward(id) ? 'object' : 'preview',
               `data-kind="${id}" ${run ? 'disabled' : ''} aria-pressed="${ui.kind === id}"`,
               ui.kind === id ? 'active' : ''
             )
           )
           .join('')
 }</div>
 <div class="creative-colors"><h3>Màu của bé</h3>${!missionPassed(island, 'm01') ? '<p>Mở sau nhiệm vụ 1.</p>' : ''}<div>${COLORS.map((c, i) => button(ui.color === i ? '✓' : '', 'color', `data-color="${i}" style="--swatch:${c}" aria-label="${COLOR_NAMES[i]}" aria-pressed="${ui.color === i}" ${run || !missionPassed(island, 'm01') ? 'disabled' : ''}`, ui.color === i ? 'active' : '')).join('')}</div></div>
 ${
   obj
     ? `<section class="creative-inspector"><div class="eyebrow">Đang chọn</div><h3>${names[obj.kind]}</h3>${button('↻ Xoay đồ vật', 'object-rotate', run ? 'disabled' : '')}${
         isToy(obj.kind)
           ? `<div class="setting-options">${TOYS.find((t) => t.id === obj.kind)
               .settings.map((s, i) =>
                 button(
                   s,
                   'setting',
                   `data-setting="${i}" aria-pressed="${obj.setting === i}" ${run ? 'disabled' : ''}`,
                   obj.setting === i ? 'active' : ''
                 )
               )
               .join(
                 ''
               )}</div><p class="muted">${world.links[obj.id] ? 'Đã nối tới ' + names[world.objects.find((o) => o.id === world.links[obj.id])?.kind] : obj.kind === 'portal' ? 'Hai cổng đã ghép cặp. Nối tiếp từ cửa ra.' : 'Chọn Nối để kết hợp món này với món khác.'}</p>${world.links[obj.id] ? button('Tháo đường nối', 'unlink', run ? 'disabled' : '') : ''}`
           : ''
       }</section>`
     : ''
 }
 <div class="creative-learning-nudge"><span>🎁</span><b>${unlocked.length}/${TOYS.length} bộ đồ chơi</b><p>${next ? 'Ba câu toán nhỏ, thêm một bước tới phép màu mới.' : 'Bé đã mở đủ sáu bộ. Nối chúng thành câu chuyện riêng nhé!'}</p>${button(next ? 'Xem nhiệm vụ →' : 'Xem bộ sưu tập →', 'tab', 'data-tab="missions"')}</div></aside>`;
}
function overlays(view) {
  const { hudPanel, world, ui, obj, destinations, preview } = view;
  return `${hudPanel === 'routes' ? destinations() : ''}${hudPanel === 'inspect' ? `<section class="island-inspector" aria-label="Chỉnh vật đang chọn"><b>${esc(obj ? names[obj.kind] : 'Khối')}</b>${ui.point && world.voxels[cellKey(ui.point.x, ui.point.y, ui.point.z)]?.material === 'tnt' ? button('Kích nổ', 'detonate') : ''}${button('🎨 Màu', 'inspect-color')}${button('▣ Chép', 'inspect-copy')}${obj ? button('↻ Xoay', 'object-rotate') : ''}${obj && isToy(obj.kind) ? button('⚙ Thiết lập / Nối', 'hud-inventory') : ''}${button('⌫ Gỡ', 'inspect-remove')}${button('✕', 'inspect-close', 'aria-label="Đóng chỉnh vật"')}</section>` : ''}${hudPanel === 'help' ? `<div class="creative-modal-backdrop"><section class="creative-modal" role="dialog" aria-modal="true" aria-label="Hướng dẫn xây"><h2>Cùng xây đảo nhé!</h2><p>Chọn vật liệu trong thanh đồ. Chạm vào đất hoặc mặt khối để xây. Kéo để nhìn quanh, chụm hai ngón để phóng to hoặc thu nhỏ.</p><p>Chọn Gỡ để tháo, dùng ↶ để hoàn tác. Kho đồ có thêm đồ trang trí và đồ chơi. Mở Menu để xem lại hướng dẫn.</p>${button('Mình hiểu rồi', 'hud-close-help', '', 'btn close-help')}${button('Bỏ qua', 'hud-close-help', '', 'btn secondary')}</section></div>` : ''}${preview ? previewMarkup(view) : ''}`;
}
function ideasMarkup({ ui, day }) {
  const daily = dailyIdeas(day);
  const ids = new Set(daily.map((i) => i.id));
  const list = [...daily, ...IDEAS.filter((i) => !ids.has(i.id))];
  return `<section class="creative-ideas"><div class="creative-section-heading"><span>✦</span><div><h2>Một ý tưởng nhỏ. Một thế giới rất riêng.</h2><p>Không có bài mẫu phải giống. Bé có thể làm khác, làm lạ và làm lại!</p></div></div>${ui.idea !== null ? `<div class="active-idea">Đang tưởng tượng: <b>${IDEAS[ui.idea].title}</b> ${button('Về bàn xây →', 'tab', 'data-tab="build"', 'btn secondary')}</div>` : ''}<div class="creative-idea-grid">${list.map((i) => `<article class="creative-idea-card ${ids.has(i.id) ? 'daily' : ''}"><small>${ids.has(i.id) ? '☀ Gợi ý hôm nay' : esc(i.group)}</small><span>${TOYS.find((t) => t.id === i.toys[0]).icon} ${TOYS.find((t) => t.id === i.toys[1]).icon}</span><h3>${i.title}</h3><p>Thử kết hợp ${i.toys.map((id) => TOYS.find((t) => t.id === id).name.toLowerCase()).join(' và ')}. Mở khối bằng các nhiệm vụ toán, rồi dựng cảnh theo ý bé nhé.</p><b>Bé muốn làm khác thế nào?</b>${button('Mình thử ý tưởng này →', 'idea', `data-idea="${i.id}"`)}</article>`).join('')}</div></section>`;
}
function missionsMarkup({ ui, island, unlocked, pending, day, done }) {
  const nextLesson = lessons.slice(0, 36).find((l) => (island.semester?.best[l.id] || 0) < 2);
  const nextMission = pending || (nextLesson && missionForLesson(nextLesson.id).id);
  return `<section class="creative-mission-page"><div class="creative-section-heading"><span>🎁</span><div><h2>Ôn học kỳ I · ${Object.values(island.semester?.best || {}).filter((n) => n >= 2).length}/${SEMESTER_COUNT} bài đạt</h2><p>${done}/${MISSIONS.length} nhiệm vụ · ${unlocked.length}/${TOYS.length} bộ đồ chơi · ${island.dailyBonus === day ? '🌻 Bé đã học hôm nay' : 'Tự đúng 2/3 câu để mở phần thưởng nhé.'}</p></div></div>${ui.rewardTarget ? `<div class="panel"><h3>Mở ${esc(rewardName(ui.rewardTarget))}</h3><p>Phần thưởng ở nhiệm vụ ${Number(rewardMission(ui.rewardTarget).slice(1))}. Mình hoàn thành lần lượt nhé.</p>${button('Làm nhiệm vụ tiếp theo →', 'mission', `data-mission="${MISSIONS.find((m) => !missionPassed(island, m.id) && islandUnlocked(island, m.id))?.id || 'm01'}"`, 'btn')}</div>` : ''}${nextMission ? button(pending ? 'Tiếp tục lượt đang làm →' : `Ôn bài ${nextLesson.id} →`, 'semester-lesson', `data-mission="${nextMission}"`, 'btn') : ''}<details><summary>Xem 36 bài ôn</summary>${lessons
    .slice(0, 36)
    .map((l) => {
      const m = missionForLesson(l.id);
      return button(
        `${(island.semester?.best[l.id] || 0) >= 2 ? '✓ ' : ''}Bài ${l.id} · ${esc(l.title)}`,
        'semester-lesson',
        `data-lesson="${l.id}" data-mission="${m.id}" ${islandUnlocked(island, m.id) ? '' : 'disabled'}`
      );
    })
    .join(
      ''
    )}</details><div class="creative-unlock-track">${TOYS.map((t) => button(`<span>${unlocked.includes(t.id) ? t.icon : '🔒'}</span><b>${t.name}</b><small>Nhiệm vụ ${Number(t.mission.slice(1))} · ${unlocked.includes(t.id) ? 'Đã mở' : 'Xem thử'}</small>`, 'preview', `data-kind="${t.id}"`)).join('')}</div><div class="creative-mission-regions">${REGIONS.map(
    (r, i) =>
      `<section><h3>${r.icon} ${r.name}</h3><p>${r.description}</p>${MISSIONS.filter((m) => m.region === i)
        .map((m) => {
          const record = island.missions[m.id],
            complete = missionPassed(island, m.id),
            open = islandUnlocked(island, m.id),
            toy = TOYS.find((t) => t.mission === m.id);
          return button(
            `<span>${complete ? '✓' : open ? m.icon : '🔒'}</span><div><b>${m.title}</b><small>${complete ? `${record.best}/3 tự làm đúng` : open ? 'Tự đúng 2/3 câu để mở' : 'Hoàn thành nhiệm vụ trước'} · Mở ${rewardsForMission(m.id).map(rewardName).join(', ')}</small></div>`,
            'mission',
            `data-mission="${m.id}" ${open ? '' : 'disabled'}`,
            'creative-mission ' + (complete ? 'complete' : '')
          );
        })
        .join('')}</section>`
  ).join('')}</div></section>`;
}
function previewMarkup({ preview, unlocked, reducedMotion }) {
  const region = explorationRegion(preview.slice(5));
  if (region)
    return `<div class="creative-modal-backdrop"><section class="creative-modal" role="dialog" aria-modal="true" aria-label="${esc(region.reward)}">
  ${button('×', 'close-preview', 'aria-label="Đóng xem thử"', 'close-preview')}
  <h2>${esc(region.reward)}</h2><div class="reward-emoji" aria-hidden="true">${region.icon}</div>
  <p>Hoàn thành bốn thử thách ở ${region.name} để mang quà về đảo.</p>
  ${button('Mở hải đồ →', 'exp-region', `data-region="${region.id}"`, 'btn')}
 </section></div>`;
  const t = TOYS.find((t) => t.id === preview);
  if (!t) {
    const material = MATERIALS.find((m) => m[0] === preview),
      decor = DECOR.find((d) => d[0] === preview);
    return `<div class="creative-modal-backdrop"><section class="creative-modal" role="dialog" aria-modal="true" aria-label="Xem ${esc(rewardName(preview))}">${button('×', 'close-preview', 'aria-label="Đóng xem thử"', 'close-preview')}<div class="eyebrow">Khám phá phần thưởng</div><h2>${esc(rewardName(preview))}</h2>${material ? `<i class="mini-cube reward-cube" style="--cube:${material[2]}" aria-hidden="true"></i>` : `<div class="reward-emoji" aria-hidden="true">${decor?.[2] || '🎁'}</div>`}<p>Đạt cả ba bài, mỗi bài tự đúng ít nhất 2/3 câu, ở nhiệm vụ ${Number(rewardMission(preview).slice(1))} để mở. Sau đó bé được dùng thoải mái!</p>${button('Xem nhiệm vụ để mở →', 'preview-next', `data-kind="${preview}"`, 'btn')}</section></div>`;
  }
  const demo = emptyWorld();
  demo.objects = [
    { id: 'o1', kind: t.id, x: 7, y: 8, z: 0, color: TOYS.indexOf(t), setting: 1, rotation: 0 },
  ];
  if (t.id === 'portal') {
    demo.objects[0].partnerId = 'o2';
    demo.objects.push({ ...demo.objects[0], id: 'o2', partnerId: 'o1', x: 10, y: 6 });
  }
  demo.camera.zoom = 1.65;
  return `<div class="creative-modal-backdrop"><section class="creative-modal" role="dialog" aria-modal="true" aria-label="Xem thử ${t.name}">${button('×', 'close-preview', 'aria-label="Đóng xem thử"', 'close-preview')}<div class="eyebrow">Một chút phép màu</div><h2>${t.icon} ${t.name}</h2><div class="toy-demo">${sceneSVG(demo, { running: true, reduced: reducedMotion, active: { id: 'o1', partnerId: t.id === 'portal' ? 'o2' : null } })}</div><p>${t.description}</p><p class="muted">${unlocked.includes(t.id) ? 'Bộ này đã mở. Bé có thể đặt vào cả ba thế giới.' : `Hoàn thành nhiệm vụ ${Number(t.mission.slice(1))} để dùng bộ này mãi mãi.`}</p>${button(unlocked.includes(t.id) ? 'Mang vào bàn xây →' : 'Xem nhiệm vụ để mở →', 'preview-next', `data-kind="${t.id}"`, 'btn')}</section></div>`;
}

// Each panel reads only its display model. No persistence, event handling or
// camera updates happen during markup composition.
function panel(view) {
  switch (view.ui.tab) {
    case 'build':
      return workbench(view) + '\n ' + palette(view) + '</div>';
    case 'workshop':
      return '<div id="workshop-root"></div>';
    case 'ideas':
      return ideasMarkup(view);
    case 'explore':
      return explorationMarkup(view.island, view.exploration);
    default:
      return missionsMarkup(view);
  }
}

export function hudMarkup(view) {
  return [navigation(view), panel(view), overlays(view)].join('\n ');
}
