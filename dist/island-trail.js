import { home, landmarks, createIslandView, regionalRewards } from './island-world.js';
import { project, clampPan, svgTransform } from './island-camera.js';
import { createSceneCache } from './island-geometry.js';
import { MISSIONS } from './island.js';
import { firstBlockProgress } from './semester.js';
import { nextExplorationMission } from './island-exploration.js';

const icons = {
  back: 'M13 5 6 12l7 7M6 12h14',
  compass: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM16 8l-2.5 5.5L8 16l2.5-5.5Z',
  menu: 'M4 6h16M4 12h16M4 18h16',
  bag: 'M5 20V10a7 7 0 0 1 14 0v10a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1ZM8 21v-7h8v7M9 9h6',
  map: 'm3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3Zm6-3v15m6-12v15',
  home: 'm3 11 9-8 9 8M5 10v11h5v-7h4v7h5V10',
  cube: 'm3 7 9-5 9 5v10l-9 5-9-5ZM3 7l9 5 9-5m-9 5v10',
  view: 'M3 9V4h5m8 0h5v5m0 6v5h-5M8 20H3v-5M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  book: 'M12 6Q7 2 2 5v14q5-3 10 1 5-4 10-1V5q-5-3-10 1Zm0 0v14',
};
export const trailIcon = (id) =>
  `<svg class="trail-icon" width="22" height="22" aria-hidden="true" viewBox="0 0 24 24"><path d="${icons[id]}" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
export function createTrail(onLoss, island, specialCompleted = []) {
  const flags = new URLSearchParams(globalThis.location?.search).getAll('pilot');
  const pilot = flags.length === 1 && flags[0] === 'ga-gio';
  const universe = flags.length === 1 && flags[0] === 'vu-tru';
  const destinations3D = new Map([
    ['clock',{id:'wind-station',title:'Ga Tàu Gió',task:'Chuyển 8 thùng lên toa.'}],
    ['bridge',{id:'cloud-bridge',title:'Cầu Mây',task:'Ghép ván vừa khít hai bờ.'}],
    ['turtle-bay',{id:'turtle-bay',title:'Vịnh Rùa',task:'Giúp Rùa đi bè.'}],
  ]);
  const stops = universe ? landmarks.filter(m => destinations3D.has(m.id)) : landmarks;
  const route = m => universe && destinations3D.get(m?.id);
  const label = m => route(m)?.title ?? (pilot && m.id === 'clock' ? 'Ga Tàu Gió' : m.label);
  const completed = new Set(specialCompleted.filter((id) => regionalRewards.has(id)));
  // A legacy clock badge is not evidence of completing the pilot shipment.
  const earned = point => !universe && !(pilot && point.id === 'clock') && completed.has(point.region);
  const badge = (point) =>
    earned(point)
      ? '<small data-special-badge="' + point.region + '" aria-label="Đã hoàn thành"> ✓</small>'
      : '';
  function unavailable() {
    view = null;
    onLoss();
  }
  let view = createIslandView(unavailable, { inkline: universe });
  const sceneFor = createSceneCache(completed, { inkline: universe });
  let camera, town, mountedWorld, mountedDone;
  const refresh = () => view?.refresh(camera);
  let revision = 0,
    walking = !!view,
    place = null,
    stage = null,
    actor = null;
  const mesh = () => !!view;
  const roam = () => mesh() && walking;
  const stop = () => {
    view?.stop();
    stage = null;
    mountedWorld = null;
  };
  const mark = (id) => landmarks.find((m) => m.id === id);
  const goal = (point) => nextExplorationMission(island, point.region || point.id);
  let missionStatus = () => undefined;
  const finished = point => missionStatus(route(point)?.id) === 'complete';
  function showTown() {
    const readout=stage?.parentElement.querySelector('.trail-town-note');
    if (!readout) return;
    const entry=town?.[route(place)?.id ?? 'home'];
    readout.hidden=!entry;
    if (!entry) {
      for (const key of ['townPhase','townPlace','townLessons']) delete readout.dataset[key];
      return;
    }
    Object.assign(readout.dataset,{townPhase:entry.phase,townPlace:entry.placeId,townLessons:entry.completedLessons});
    const label={ready:'Sẵn sàng',scaffold:'Đang xây',lit:'Đã thắp sáng'}[entry.phase];
    readout.textContent = label+' · '+entry.completedLessons+'/'+entry.totalLessons+' bài đã làm';
  }
  function updateTrail(status,nextTown) {
    missionStatus = status;
    const changed=town!==nextTown;
    town=nextTown;
    if (!stage || !universe) return;
    if (changed && mountedWorld)
      view?.setScene?.(sceneFor(mountedWorld,walking,revision,mountedDone,town));
    showTown();
    const container = stage.parentElement;
    const button = container.querySelector('[data-act=voyage-go]');
    if (!button) return;
    const next = ['bridge','turtle-bay','clock'].map(mark).find(point => !finished(point));
    button.textContent = !next ? 'Xem lại →' : next.id === 'bridge' ? 'Sửa cầu →' : 'Tới '+label(next)+' →';
    button.dataset.placeId = next ? route(next).id : 'map';
    const message = container.querySelector('.trail-message');
    const target = container.querySelector('.trail-action');
    if (place) {
      target.textContent = finished(place) ? 'Xem lại →' : 'Bắt đầu →';
      message.textContent = action(place);
    } else {
      container.querySelector('.trail-default').hidden = false;
      container.querySelector('.trail-title').textContent = 'Đảo Hạt Mầm';
      message.textContent = next ? (next.id === 'bridge' ? 'Thiếu ván rồi! Giúp tàu qua cầu nhé.' : action(next))
        : 'Cả ba việc đã xong! Cùng Thỏ đi chơi nhé.';
      for (const pin of container.querySelectorAll('[data-landmark]')) pin.setAttribute('aria-pressed','false');
    }
  }
  const action = (point) => universe && finished(point) ? 'Đã xong! Con xem lại nhé.' : route(point)?.task ?? (pilot && point.id === 'clock'
    ? 'Ghé toa hàng của Thỏ nhé!'
    : goal(point)?.title || point.task);
  function mode(walk) {
    walking = walk;
    place = null;
    stop();
  }
  function retry() {
    view = createIslandView(unavailable, { inkline: universe });
    if (view && !actor) walking = true;
  }
  function mount(node, world, ui, done, reduced, reward) {
    if (!mesh() || !node) return;
    actor = ui.rabbit ??= { ...home };
    stage = node;
    mountedWorld=world;
    mountedDone=done;
    stage.dataset.rabbit = [actor.x, actor.y].join(',');
    camera = world.camera;
    view.attach(stage, {
      scene: sceneFor(world, walking, revision, done, town),
      camera,
      position: actor,
      onPosition: (position) => Object.assign(actor, position),
      walk: walking,
      reduced,
      reward,
    });
    if (universe) showTown();
    if (!reduced && reward && !regionalRewards.has(reward)) {
      const p = project(actor.x, actor.y, actor.z - 1, world.camera.rotation);
      const stars = Array.from(
        { length: 8 },
        (_, i) =>
          `<path transform="rotate(${i * 45}) translate(0 -43)" d="M0-7 2-2 6 0 2 2 0 7 -2 2 -6 0 -2-2Z"/>`
      ).join('');
      const group = stage.querySelector('[data-camera-world]');
      group.insertAdjacentHTML(
        'beforeend',
        `<g data-celebration="" pointer-events="none" transform="translate(${p.x} ${p.y - 22})"><g class="trail-celebration" fill="#ffef85"><circle r="33" fill="none" stroke="#fff9bf" stroke-width="3"/>${stars}</g></g>`
      );
    }
  }
  function centre(world, x, y, z) {
    const c = world.camera,
      p = project(x, y, z - 1, c.rotation);
    c.panX = clampPan((480 - p.x) * c.zoom);
    c.panY = clampPan(90 + (310 - p.y) * c.zoom);
  }
  function walk(world, point, destination) {
    if (!roam() || !stage) return;
    const region = destination || stops.find((m) => m.x === point.x && m.y === point.y);
    const message = stage.parentElement.querySelector('.trail-message');
    const title = stage.parentElement.querySelector('.trail-title');
    const target = stage.parentElement.querySelector('.trail-action');
    const primary = stage.parentElement.querySelector('.trail-default');
    const say = (text) => {
      if (message) message.textContent = text;
    };
    const update = () => {
      stage.dataset.rabbit = [actor.x, actor.y].join(',');
      place = region;
      if (universe) showTown();
      target.hidden = !region;
      primary.hidden = !!region;
      if (region) {
        target.textContent = universe && finished(region) ? 'Xem lại →' : 'Bắt đầu →';
        title.textContent = label(region);
      } else title.textContent = 'Đường mòn của Thỏ';
      say(region ? action(region) : 'Chạm vào tên một nơi để ghé thăm.');
      const p = project(actor.x, actor.y, actor.z - 1, world.camera.rotation);
      const c = world.camera,
        svg = stage.querySelector('svg');
      const rect = svg.getBoundingClientRect(),
        m = svg.getScreenCTM();
      const x = (480 + (p.x - 480) * c.zoom + c.panX) * m.a + m.e - rect.x;
      const y = (310 + (p.y - 310) * c.zoom + c.panY) * m.d + m.f - rect.y;
      if (x < 80 || x > rect.width - 80 || y < 155 || y > rect.height - 190)
        centre(world, actor.x, actor.y, actor.z);
      sync(world);
      refresh();
    };
    place = null;
    if (universe) showTown();
    target.hidden = true;
    primary.hidden = true;
    title.textContent = 'Trên đường đi';
    say(region ? 'Cùng Thỏ đến ' + label(region) + '…' : 'Thỏ đang đi…');
    stage.querySelector('[data-celebration]')?.remove();
    for (const el of stage.parentElement.querySelectorAll('[data-landmark]'))
      el.setAttribute('aria-pressed', String(el.dataset.landmark === region?.id));
    if (!view.go(point, !!region, update)) {
      title.textContent = 'Thỏ chưa tới được';
      say('Dốc cao quá. Chọn ô khác nhé!');
      primary.hidden = false;
    }
  }
  function sync(world) {
    const c = world.camera;
    stage?.querySelector('[data-camera-world]')?.setAttribute('transform', svgTransform(c));
  }
  function step(world, key) {
    if (!roam() || !stage) return;
    const dirs = [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ];
    const index = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'].indexOf(key);
    const [dx, dy] = dirs[(index - world.camera.rotation + 4) % 4];
    walk(world, { x: actor.x + dx, y: actor.y + dy }, null);
  }
  function reset(world) {
    if (actor) Object.assign(actor, home);
    place = null;
    Object.assign(world.camera, { zoom: 1, rotation: 0, panX: 0, panY: 0 });
  }
  function controls(primary, done, reward) {
    if (!roam()) return '';
    const prize = regionalRewards.get(reward);
    const progress = island.semester?.best && firstBlockProgress(island);
    if (universe) primary = '<button data-act="voyage-go">Sửa cầu →</button>';
    if (pilot && !place) primary = '<button data-act="wind-go">Tới ga →</button>';
    const heading = place
      ? label(place)
      : universe ? 'Đảo Hạt Mầm' : pilot ? 'Ga Tàu Gió' : prize
        ? prize.title
        : reward
          ? 'Thỏ đã về đảo!'
          : done
            ? 'Chuyến đi tiếp theo'
            : progress || 'Cùng Thỏ khám phá';
    const tip = place
      ? action(place)
      : universe ? 'Thiếu ván rồi! Giúp tàu qua cầu nhé.' : pilot ? 'Thỏ cần chở thêm 8 thùng.' : prize
        ? prize.message
        : reward
          ? 'Hoàn thành thử thách!'
          : progress ? 'Mỗi bài tự đúng ít nhất 2/3 câu.' : 'Chạm tên một nơi để ghé thăm.';
    return `<div class="trail-pins" aria-label="Địa điểm trên đảo">${stops
      .map(
        (m) =>
          `<button type="button" data-act="trail-mark" data-landmark="${m.id}" aria-label="Đi tới ${label(m)}${earned(m) ? ', đã hoàn thành' : ''}" aria-pressed="${place?.id === m.id}"><span>${label(m)}${badge(m)}</span></button>`
      )
      .join('')}</div>
    <div class="trail-prompt ${!done ? 'island-first-mission' : ''}">
      <div class="trail-progress" aria-label="${done} trên ${MISSIONS.length} nhiệm vụ">${trailIcon('book')}<small>${done}/${MISSIONS.length}</small></div>
      <div class="trail-journal" role="status"><b class="trail-title">${heading}</b><span class="trail-message">${tip}</span>${universe ? '<small class="trail-town-note" hidden></small>' : ''}</div>
      <div class="trail-default" ${place ? 'hidden' : ''}>${primary}</div>
      <button class="trail-action" data-act="trail-interact" ${place ? '' : 'hidden'}>Bắt đầu →</button>
    </div>`;
  }
  function destinations() {
    return `<div class="creative-modal-backdrop"><section class="creative-modal trail-stops" role="dialog" aria-modal="true" aria-label="Điểm đến">
      <div><h2>Thỏ đi đâu nhỉ?</h2><button data-act="trail-close" aria-label="Đóng danh sách">×</button></div>
      <div class="trail-list">${landmarks.map((site, i) => `<button data-act="trail-stop" data-stop="${site.id}"><i>${i + 1}</i><span><b>${label(site)}${badge(site)}</b><small>${action(site)}</small></span></button>`).join('')}</div>
      </section></div>`;
  }
  return {
    mesh,
    roam,
    mode,
    retry,
    stop,
    walk,
    reset,
    step,
    controls,
    mount,
    destinations,
    refresh,
    mark,
    goal,
    pilot,
    universe,
    routeId: () => route(place)?.id,
    pauseWalk: () => view?.pauseWalk(),
    updateTrail,
    setReduced: value => view?.setReduced(value),
    setCargo: snapshot => view?.setCargo(snapshot),
    destination: () => place?.id,
    dirty: () => revision++,
    dispose: () => view?.dispose(),
  };
}
