import { friendOptions } from './adventure/companion.js';
import { hudMarkup, positionInspector, offlineMarkup } from './island-hud.js';
import { names, defaults, slots, targetAt, selectTarget, planPlacement } from './island-editor.js';
import { bindIslandInput } from './island-input.js';
import { clampPan, clampZoom, svgTransform } from './island-camera.js';
import { harborCompassLabel } from './harbor-ui.js';
import { explorationRegion, allLights } from './island-exploration.js';
import { mountWorkshop } from './workshop-ui.js';
import {
  SIZE,
  HEIGHT,
  groundLevel,
  IDEAS,
  isToy,
  unlockedToys,
  buildAccess,
  missionPassed,
  objectAt,
  cellKey,
  editWorld,
  history,
  historyMatchesWorld,
  rememberEdit,
  undoEdit,
  redoEdit,
  traceRun,
} from './creative.js';
import { MISSIONS, islandUnlocked } from './island.js';
import { regionalRewards } from './island-world.js';
import { createTrail } from './island-trail.js';
import { sceneSVG, ghostSVG } from './island-scene.js';
const sessions = new WeakMap();
export function mountIsland(root, island, api) {
  let editEffect = null;
  let workshopDispose = null;
  let wind = null;
  let expedition = null, opening = null, generation = 0, entryRetry = 0;
  let journey = null;
  function closeAdventure(){
    journey?.dispose();
    journey = null;
  }
  async function openAdventure(entry) {
    if(!api.commitAdventure || !mesh() || journey) return;
    if(api.isDraftPending?.()&&!persist()) {
      api.toast('Hãy lưu công trình rồi mở hành trình nhé.');
      return;
    }
    if(ui.tab !== 'build'||hudPanel||preview) {
      ui.tab = 'build';
      hudPanel = preview = null;
      render();
    }
    const active = generation;
    try {
      const {mountAdventure} = await import('./adventure/journey.js');
      if(disposed || active!==generation || journey || !root.isConnected) return;
      input.cancel();
      trail.pauseWalk();
      journey = mountAdventure(root, {
        entry, worldId:world.id, profile:api.getProfile, commit:api.commitAdventure,
        day:api.day, sound:api.isSoundEnabled, draw:trail.setCargo,
        exit(toCompass=false) {
          closeAdventure();
          if(toCompass) ui.tab='explore';
          render();
          root.querySelector(toCompass?'[data-act=adventure]':'[data-act=adventure-egg]')?.focus();
        },
      });
    } catch (error) {
      console.error(error);
      if(active===generation) api.toast('Chưa tải được hành trình. Thử mở lại nhé.');
    }
  }
  function closeVoyage() {
    generation++;
    expedition?.dispose();
    expedition = opening = null;
  }
  async function openVoyage(destination) {
    if (!trail?.universe || !roaming()) return;
    if (api.isDraftPending?.() && !persist()) {
      api.toast('Chưa lưu được công trình. Con thử lưu lại nhé.');
      return;
    }
    const current = generation;
    try {
      if (!expedition) {
        const specifier = './universe/voyage.js' + (entryRetry ? '?retry=' + entryRetry : '');
        opening ??= import(specifier).then(({mountVoyage}) => {
          if (current !== generation || disposed || !roaming() || !root.isConnected) return;
          expedition = mountVoyage(root, world.id, trail.setCargo, api.canWritePilot, () => {
            input.cancel();
            trail.pauseWalk();
          }, trail.updateTrail, trail.setReduced);
        }).catch(error => {
          if (current === generation) {
            opening = null;
            entryRetry++;
          }
          throw error;
        });
        await opening;
      }
      if (current !== generation || !expedition || !destination) return;
      if (destination === 'map') expedition.compass();
      else expedition.go(destination);
    } catch {
      if (current === generation) api.toast('Chưa mở được la bàn. Tải lại trang để thử lại nhé.');
    }
  }
  function closeWind() {
    wind?.dispose();
    wind = null;
  }
  async function enterWind() {
    const stage = root.querySelector('#creative-stage');
    try {
      const { visitStation } = await import('./wind-visit.js');
      if (disposed || wind || !stage?.isConnected || !roaming() || trail.destination() !== 'clock') return;
      input.cancel();
      wind = visitStation(root, world.id, trail.setCargo, api.canWritePilot, closeWind);
    } catch {
      api.toast('Chưa mở được chuyến hàng, con thử lại nhé.');
    }
  }
  let session = sessions.get(island);
  if (!session) {
    session = { histories: {}, worldUI: {} };
    sessions.set(island, session);
  }
  let world = island.worlds.find((w) => w.id === island.activeWorldId),
    disposed = false,
    timer = null,
    audioContext = null,
    frame = null;
  let regionId = api.explorationRegion || null,
    voyage = false;
  let hudPanel = null,
    confirmPlacement = false,
    cameraOpen = false;
  let ui = session.worldUI[world.id] || (session.worldUI[world.id] = defaults()),
    run = null,
    preview = null,
    notice = buildAccess(island, api.getHarbor?.()).materials.length
      ? 'Chọn vật liệu, rồi chạm để xây. Kéo để nhìn quanh.'
      : 'Ôn bài 1–3, mỗi bài tự đúng ít nhất 2/3 câu để mở Cỏ.',
    saved = api.isDraftPending ? !api.isDraftPending() : (session.saved ?? true);
  let celebration = api.questReward;
  const returning = regionalRewards.has(celebration);
  const completed = new Set(api.specialCompleted || []);
  if (returning) completed.add(celebration);
  const trail = api.creativeDirect
    ? createTrail(
        () => {
          if (!disposed) {
            stop();
            input.cancel();
            render();
          }
        },
        island,
        [...completed]
      )
    : null;
  if (!returning && (api.openBuild || api.focusReward || api.focusToy)) trail?.mode(false);
  const mesh = () => !!trail?.mesh();
  const roaming = () => mesh() && trail.roam();
  // Both trail walking and building use the 3D scene. An explicit return to
  // the trail must not restore the panel from which the lesson was launched.
  if (api.openBuild || api.openWalk) ui.tab = 'build';
  if (api.openExploration) ui.tab = 'explore';
  if (buildAccess(island, api.getHarbor?.()).decor.includes(api.focusReward)) {
    Object.assign(ui, {
      tab: 'build',
      kind: api.focusReward,
      palette: 'decor',
      color: 0,
      mode: 'place',
      rotation: 0,
      setting: 0,
      point: null,
      portalFirst: null,
    });
    notice = 'Chọn một chỗ để đặt món quà của bé.';
    if (api.focusReward.startsWith('harbor-')) {
      const model = api.focusPlaced && world.objects.find((object) => object.kind === api.focusReward);
      hudPanel = model ? 'inspect' : 'inventory';
      if (model) {
        Object.assign(ui, {
          mode: 'select',
          selectedId: model.id,
          point: { x: model.x, y: model.y, z: model.z },
        });
        notice = 'Đây là mô hình bé đã mang về từ làng.';
      }
    }
  }
  if (api.openWorkshop) ui.tab = 'workshop';
  if (api.focusReward && buildAccess(island).materials.includes(api.focusReward)) {
    Object.assign(ui, {
      kind: null,
      material: api.focusReward,
      painted: false,
      palette: 'blocks',
      mode: 'place',
      point: null,
    });
    notice = 'Khối mới đã mở. Chọn ô trống để bắt đầu xây nhé!';
    if (api.creativeDirect && !session.helpDone) {
      hudPanel = 'help';
      session.guideStep = 'choose';
    }
  }
  if (api.focusToy && unlockedToys(island).includes(api.focusToy)) {
    Object.assign(ui, {
      kind: api.focusToy,
      palette: 'toys',
      mode: 'place',
      setting: 0,
      rotation: 0,
      portalFirst: null,
      point: null,
    });
    notice = 'Đồ chơi mới đã sẵn sàng. Chọn một ô trống để đặt nhé!';
  }
  if (returning) ui.tab = 'build';
  const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ||
    !!root.querySelector('[data-voyage-place][data-motion=reduced]');
  // Reconcile once on remount, before any edit. Keep unrelated islands' undo stacks.
  for (const item of island.worlds) {
    const edits = session.histories[item.id];
    if (edits && !historyMatchesWorld(item, edits)) delete session.histories[item.id];
  }
  const h = () => session.histories[world.id] || (session.histories[world.id] = history());
  const currentObject = () => world.objects.find((o) => o.id === ui.selectedId);
  const allowed = () => unlockedToys(island);
  const access = () => buildAccess(island, api.getHarbor?.());
  const hasReward = (id) => Object.values(access()).some((ids) => ids.includes(id));
  function persist() {
    saved = api.save() !== false;
    session.saved = saved;
    return saved;
  }
  function stop() {
    clearTimeout(timer);
    timer = null;
    run = null;
    if (audioContext) {
      audioContext.close().catch(() => {});
      audioContext = null;
    }
  }
  function commit(action) {
    try {
      const queuedReward = action.type === 'object' && api.getHarbor?.().rewardQueue.includes(action.kind);
      const target = queuedReward ? structuredClone(world) : world;
      const edit = editWorld(target, action, access());
      if (queuedReward && (!edit || !api.commitHarborReward(world, target, action.kind)))
        throw Error('Chưa lưu được mô hình. Bé thử đặt lại nhé.');
      if (queuedReward) Object.assign(world, target);
      if (rememberEdit(h(), edit)) {
        if (['block', 'object', 'erase'].includes(action.type)) buildSound(action.type);
        trail?.dirty();
        const savedEdit = queuedReward || persist();
        if (savedEdit && action.type === 'block' && session.guideStep) session.guideStep = 'undo';
        if (savedEdit && !reduced())
          editEffect = {
            spark: ['object', 'block'].includes(action.type) ? action.position : null,
            falls: edit.falls,
            blast: action.type === 'detonate' ? action.position : null,
          };
        notice = savedEdit
          ? 'Đã lưu công trình. Bé thử thêm điều gì nữa?'
          : 'Chưa lưu được công trình. Bé có thể xuất tiến độ ngay.';
      }
      ui.selectedId = objectAt(world, ui.point || {})?.id || null;
      render();
      editEffect = null;
    } catch (e) {
      notice = e.message;
      api.toast(e.message);
      render();
    }
  }
  function mutateCamera(fn) {
    fn(world.camera);
    world.camera.zoom = clampZoom(world.camera.zoom);
    world.camera.panX = clampPan(world.camera.panX);
    world.camera.panY = clampPan(world.camera.panY);
    if (persist() && !mesh()) renderScene();
    else render();
  }
  function sceneOptions() {
    return {
      mesh: !!api.creativeDirect,
      effect: editEffect,
      layer: ui.layer,
      hitLayer: ui.manualLayer ? ui.layer : 0,
      showAll: !!api.creativeDirect,
      selection: currentObject(),
      ghost:
        ui.point && !roaming() && !editEffect?.spark
          ? {
              ...ui.point,
              kind: ui.mode === 'place' ? ui.kind : null,
              color: ui.color,
              invalid:
                ui.mode === 'place' &&
                (ui.point.x < 0 ||
                  ui.point.x >= SIZE ||
                  ui.point.y < 0 ||
                  ui.point.y >= SIZE ||
                  ui.point.z < groundLevel(ui.point.x, ui.point.y) ||
                  ui.point.z >= HEIGHT ||
                  !!(world.voxels[cellKey(ui.point.x, ui.point.y, ui.point.z)] || objectAt(world, ui.point))),
            }
          : null,
      pendingPortal: ui.portalFirst,
      active: run?.steps[run.index],
      running: !!run,
      reduced: reduced(),
    };
  }
  function scheduleScene() {
    if (!window.requestAnimationFrame) {
      renderScene();
      return;
    }
    if (frame !== null) return;
    frame = window.requestAnimationFrame(() => {
      frame = null;
      if (!disposed) renderScene();
    });
  }
  function renderScene() {
    const stage = root.querySelector('#creative-stage');
    if (mesh() && stage) {
      const map = stage.querySelector('[data-camera-world]');
      map?.querySelector('[data-ghost]')?.remove();
      if (map && !roaming())
        map.insertAdjacentHTML('beforeend', ghostSVG(sceneOptions().ghost, world.camera.rotation));
      trail.refresh();
    } else if (stage) stage.innerHTML = sceneSVG(world, sceneOptions());
    root
      .querySelector('#camera-percent')
      ?.replaceChildren(document.createTextNode(Math.round(world.camera.zoom * 100) + '%'));
  }
  function renderCamera() {
    if (mesh()) trail.refresh();
    const c = world.camera,
      group = root.querySelector('#creative-stage [data-camera-world]');
    group?.setAttribute('transform', svgTransform(c));
    root
      .querySelector('#camera-percent')
      ?.replaceChildren(document.createTextNode(Math.round(c.zoom * 100) + '%'));
  }
  function scheduleCamera() {
    if (!window.requestAnimationFrame) {
      renderCamera();
      return;
    }
    if (frame !== null) return;
    frame = window.requestAnimationFrame(() => {
      frame = null;
      if (!disposed) renderCamera();
    });
  }
  function render() {
    if (disposed) return;
    closeAdventure();
    closeWind();
    closeVoyage();
    trail?.stop();
    const focused = root.contains(document.activeElement) ? document.activeElement : null,
      focusAct = focused?.dataset?.act,
      focusAttrs = focused
        ? ['world', 'tab', 'material', 'kind', 'palette', 'tool', 'color', 'layer', 'region', 'mission']
            .filter((k) => focused.dataset[k] !== undefined)
            .map((k) => `[data-${k}="${focused.dataset[k]}"]`)
            .join('')
        : '',
      focusStage = focused?.id === 'creative-stage';
    workshopDispose?.();
    workshopDispose = null;
    // A parent can retry from outside the island. The mount's old cached
    // flag cannot tell whether that independent retry succeeded.
    if (api.isDraftPending) saved = !api.isDraftPending();
    const unlocked = allowed(),
      done = Object.values(island.missions).filter((r) => r.completed).length,
      next = MISSIONS.find((m) => !island.missions[m.id]?.completed && islandUnlocked(island, m.id)),
      obj = currentObject();
    if (api.creativeDirect && typeof window.requestAnimationFrame === 'function' && !mesh()) {
      root.classList.add('island-game');
      root.dataset.view = 'unavailable';
      root.dataset.walk = 'false';
      root.dataset.panel = '';
      root.innerHTML = offlineMarkup(saved);
      return;
    }

    const walking = roaming();
    if (api.getProfile && !trail?.universe && !trail?.pilot) {
      trail?.setFriend(friendOptions(api.getProfile()));
    }
    const pending = walking || ['explore', 'missions'].includes(ui.tab) ? api.pendingMission?.() : null;
    const day = ['explore', 'missions', 'ideas'].includes(ui.tab) ? api.day() : null;
    const harbor = api.getHarbor?.();
    root.innerHTML = hudMarkup({
      ui,
      world,
      island,
      hudPanel,
      confirmPlacement,
      run,
      notice,
      saved,
      cameraOpen,
      preview,
      obj,
      unlocked,
      next,
      done,
      celebration,
      hasReward,
      walking,
      pending,
      day,
      harbor,
      direct: !!api.creativeDirect,
      canLearn: !!api.startLearning,
      canOpenParent: !!api.openParent,
      canResume: walking && api.canResumeLearning?.(),
      sound: api.isSoundEnabled(),
      guideStep: saved ? session.guideStep : null,
      hasMesh: mesh(),
      scene: ui.tab === 'build' ? sceneOptions() : null,
      edits: ui.tab === 'build' ? h() : null,
      reducedMotion: reduced(),
      controls: trail?.controls,
      destinations: trail?.destinations,
      exploration:
        ui.tab === 'explore'
          ? {
              regionId,
              pending,
              day,
              voyage,
              arch: api.getArchipelago?.(),
              adventure: !!api.commitAdventure && mesh() && !trail.universe && !trail.pilot,
              harborLabel: api.openHarbor && harborCompassLabel(harbor),
            }
          : null,
    });
    if (api.creativeDirect) {
      root.classList.add('island-game');
      root.dataset.view = '3d';
      root.dataset.walk = String(roaming());
      if (mesh() && ui.tab === 'build') {
        trail.mount(root.querySelector('#creative-stage'), world, ui, done, reduced(), celebration);
        celebration = null;
        if (trail.universe && roaming() && !hudPanel && !preview) {
          root.dataset.voyage = '';
          const map = root.querySelector('[data-act=trail-map] span');
          if (map) map.textContent = 'La bàn';
          openVoyage();
        }
      }
      root.dataset.panel = hudPanel || '';
      root.dataset.confirm = String(confirmPlacement);
      root.dataset.camera = String(cameraOpen);
    }
    if (api.creativeDirect && hudPanel === 'inspect' && ui.point) {
      const inspector = root.querySelector('.island-inspector'),
        anchor = ui.selectedId
          ? root.querySelector(`[data-object="${ui.selectedId}"]`)
          : root.querySelector(`[data-block="${ui.point.x},${ui.point.y},${ui.point.z}"][data-face="top"]`);
      if (
        inspector?.getBoundingClientRect &&
        anchor?.getBoundingClientRect &&
        Number.isFinite(window.innerWidth)
      )
        positionInspector(inspector, anchor);
    }
    if (focused) {
      const target = focusStage
        ? root.querySelector('#creative-stage')
        : focusAct
          ? [...root.querySelectorAll(`[data-act="${focusAct}"]${focusAttrs}`)].find(
              (el) => el.getClientRects?.().length
            )
          : null;
      (target?.getClientRects?.().length ? target : root.querySelector('#creative-stage'))?.focus();
    }
    if (ui.tab === 'workshop')
      workshopDispose = mountWorkshop(root.querySelector('#workshop-root'), island, world, {
        ...api,
        placeToy: (kind) => {
          ui.tab = 'build';
          ui.palette = 'toys';
          ui.kind = kind;
          ui.mode = 'place';
          ui.point = null;
          notice = 'Chọn một ô trống để đặt máy, rồi trở lại Xưởng máy nhé.';
          render();
        },
        changeWorld: (id) => {
          island.activeWorldId = id;
          world = island.worlds.find((w) => w.id === id);
          ui = session.worldUI[id] || (session.worldUI[id] = defaults());
          ui.tab = 'workshop';
          persist();
          render();
        },
      });
  }
  function pick(point, id = null, renderNow = true) {
    if (run) return;
    const result = selectTarget(world, ui, point, id);
    Object.assign(ui, result.ui);
    if (result.action) {
      commit(result.action);
      return;
    }
    notice = result.notice;
    if (renderNow) render();
  }
  function place() {
    if (run) return;
    const plan = planPlacement(world, ui, hasReward);
    if (!plan) return;
    if (!plan.action) {
      if (plan.notice) notice = plan.notice;
      if (plan.preview) preview = plan.preview;
      if (plan.patch) Object.assign(ui, plan.patch);
      render();
      return;
    }
    const before = world.objects.length;
    commit(plan.action);
    if (ui.kind === 'portal' && world.objects.length > before) {
      ui.portalFirst = null;
      render();
    }
  }
  function buildSound(type) {
    if (!api.isSoundEnabled()) return;
    try {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return;
      audioContext = audioContext || new C();
      audioContext.resume();
      const osc = audioContext.createOscillator(),
        gain = audioContext.createGain(),
        now = audioContext.currentTime;
      osc.frequency.value = type === 'erase' ? 220 : 440;
      gain.gain.setValueAtTime(0.025, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.connect(gain);
      gain.connect(audioContext.destination);
      osc.start();
      osc.stop(now + 0.08);
    } catch {}
  }
  function note(o) {
    if (!api.isSoundEnabled() || !o || o.kind !== 'mushroom') return;
    try {
      const C = window.AudioContext || window.webkitAudioContext;
      audioContext = audioContext || new C();
      audioContext.resume();
      const osc = audioContext.createOscillator(),
        gain = audioContext.createGain();
      osc.frequency.value = [261.63, 293.66, 329.63, 392, 440][o.setting];
      gain.gain.setValueAtTime(0.08, audioContext.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.45);
      osc.connect(gain);
      gain.connect(audioContext.destination);
      osc.start();
      osc.stop(audioContext.currentTime + 0.45);
    } catch {}
  }
  function play() {
    stop();
    const start = isToy(currentObject()?.kind) ? ui.selectedId : world.objects.find((o) => isToy(o.kind))?.id;
    const journey = traceRun(world, start);
    if (!journey.steps.length) {
      notice = 'Đặt một đồ chơi đã mở để chạy thử nhé.';
      render();
      return;
    }
    ui.portalFirst = null;
    run = { ...journey, index: 0, finished: false, message: '' };
    function advance() {
      if (!run || disposed) return;
      if (run.index >= run.steps.length) {
        run.finished = true;
        run.message =
          run.reason === 'cycle'
            ? 'Chuyến đi đã về đầu! Bé có thể chạy lại.'
            : 'Xong chuyến phiêu lưu! Bé muốn thay đổi điều gì?';
        render();
        return;
      }
      const step = run.steps[run.index],
        o = world.objects.find((o) => o.id === step.id);
      run.message = `${run.index + 1}/${run.steps.length} · ${names[step.kind]} đang hoạt động`;
      note(o);
      render();
      timer = setTimeout(
        () => {
          if (run) {
            run.index++;
            advance();
          }
        },
        reduced() ? 550 : 1000
      );
    }
    advance();
  }
  async function photo() {
    const fileWorld = world.id;
    try {
      const svg = sceneSVG(
          { ...world, camera: { zoom: 0.85, rotation: world.camera.rotation, panX: 0, panY: 0 } },
          { exporting: true, running: true, reduced: true }
        ).replace('<svg ', '<svg width="1920" height="1240" '),
        url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
      const image = new Image();
      try {
        await new Promise((resolve, reject) => {
          image.onload = resolve;
          image.onerror = reject;
          image.src = url;
        });
        const canvas = document.createElement('canvas');
        canvas.width = 1920;
        canvas.height = 1240;
        canvas.getContext('2d').drawImage(image, 0, 0, 1920, 1240);
        const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
        if (!blob) throw Error();
        const download = URL.createObjectURL(blob),
          a = document.createElement('a');
        a.href = download;
        a.download = `dao-phat-minh-${fileWorld}.png`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(download), 30000);
        api.toast('Đã tạo ảnh công trình của bé.');
      } finally {
        URL.revokeObjectURL(url);
      }
    } catch {
      api.toast('Chưa tạo được ảnh. Bé thử lại hoặc lưu bản sao tiến độ nhé.');
    }
  }
  function onClick(e) {
    if (journey || wind || expedition?.active()) return;
    const b = e.target.closest('[data-act]');
    if (!b || !root.contains(b) || b.disabled) return;
    const act = b.dataset.act;
    if(!run && ['adventure-egg','adventure'].includes(act)) return openAdventure(act);
    if (
      (act === 'material' && !hasReward(b.dataset.material)) ||
      (act === 'object' && !hasReward(b.dataset.kind))
    ) {
      preview = b.dataset.material || b.dataset.kind;
      render();
      return;
    }
    if (act === 'color' && !missionPassed(island, 'm01')) return;
    if (
      run &&
      ![
        'stop',
        'run',
        'photo',
        'backup',
        'retry-save',
        'preview',
        'close-preview',
        'world',
        'tab',
        'zoom-in',
        'zoom-out',
        'camera-rotate',
        'camera-home',
        'exit',
        'hud-menu',
        'hud-camera',
        'hud-help',
        'hud-close-help',
        'hud-sound',
        'hud-missions',
      ].includes(act)
    )
      return;
    if (trail?.universe && roaming()) {
      if (act === 'trail-map') return openVoyage('map');
      if (act === 'voyage-go') return openVoyage(b.dataset.placeId || 'cloud-bridge');
      if (act === 'trail-interact' && trail.routeId()) return openVoyage(trail.routeId());
    }
    if (act === 'wind-go' && trail?.pilot) {
      const target = trail.mark('clock');
      trail.walk(world, target, target);
      return;
    }
    if (act.startsWith('trail-') && trail) {
      if (act === 'trail-retry') {
        trail.retry();
        render();
        return;
      }
      if (act === 'trail-daily') {
        api.startLearning?.();
        return;
      }
      if (act === 'trail-parent') {
        api.openParent?.();
        return;
      }
      if (act === 'trail-map' || act === 'trail-close') {
        hudPanel = act === 'trail-map' ? 'routes' : null;
        render();
        root.querySelector(hudPanel ? '[data-act=trail-close]' : '[data-act=trail-map]')?.focus();
        return;
      }
      if (act === 'trail-stop') {
        const target = trail.mark(b.dataset.stop);
        hudPanel = null;
        render();
        root.querySelector('#creative-stage')?.focus();
        if (target) trail.walk(world, target, target);
        return;
      }
      if (act === 'trail-mark') {
        const mark = trail.mark(b.dataset.landmark);
        if (mark) trail.walk(world, mark, mark);
        return;
      }
      if (act === 'trail-interact') {
        const here = trail.destination();
        if (trail.pilot && here === 'clock') {
          enterWind();
          return;
        }
        if (here === 'house') {
          const quest =
            api.pendingMission?.() || MISSIONS.find((m) => !missionPassed(island, m.id))?.id || 'm01';
          api.startMission(quest);
          return;
        }
        const point = trail.mark(here);
        if (!point) return;
        const mission = trail.goal(point);
        if (mission) api.startMission(mission.id);
        else if (point.skill) (api.startTrailSkill || api.startPractice || api.startLearning)?.(point.skill);
        return;
      } else if (act === 'trail-home') {
        trail.reset(world);
        persist();
      } else {
        trail.mode(act === 'trail-walk');
        ui.point = null;
        ui.portalFirst = null;
        ui.linkFrom = null;
        ui.selectedId = null;
        if (!roaming()) {
          ui.mode = 'place';
          notice = 'Chọn một ô để xây nhé.';
        }
      }
      hudPanel = null;
      render();
      root.querySelector('#creative-stage')?.focus();
      return;
    }
    if (
      [
        'material',
        'object',
        'tool',
        'guide-grass',
        'idea',
        'preview-next',
        'undo',
        'redo',
        'run',
        'layer',
        'layer-auto',
      ].includes(act) ||
      (act === 'tab' && b.dataset.tab === 'build')
    )
      trail?.mode(false);
    if (act === 'archipelago' && missionPassed(island, 'm01')) {
      api.openArchipelago?.();
      return;
    }
    if (act === 'harbor' && missionPassed(island, 'm01')) {
      api.openHarbor?.();
      return;
    }
    if (act === 'retry-save') {
      notice = persist()
        ? 'Đã lưu công trình trên máy.'
        : 'Chưa lưu được. Tải bản nháp trước khi đóng trang nhé.';
      render();
      return;
    }
    if (act === 'exit') {
      api.exit?.();
      return;
    }
    if (act === 'guide-skip') {
      session.guideStep = null;
      render();
      return;
    }
    if (act === 'detonate') {
      hudPanel = null;
      commit({ type: 'detonate', position: ui.point });
      return;
    }
    if (act === 'guide-grass') {
      ui.kind = null;
      ui.material = 'grass';
      ui.painted = false;
      ui.color = 0;
      ui.mode = 'place';
      session.guideStep = 'build';
      notice = 'Chạm một ô đất để đặt khối cỏ.';
      render();
      return;
    }
    if (act === 'hud-camera') {
      cameraOpen = !cameraOpen;
      render();
      root.querySelector('[data-act="hud-camera"]')?.focus();
      return;
    }
    if (act === 'hud-world' || act === 'hud-menu' || act === 'hud-inventory') {
      const panel = act.slice(4);
      hudPanel = hudPanel === panel ? null : panel;
      render();
      if (hudPanel)
        root
          .querySelector(
            { world: '.creative-world-tabs', menu: '.creative-tabs', inventory: '.creative-palette' }[panel] +
              ' button'
          )
          ?.focus();
      else root.querySelector(`[data-act="hud-${panel}"]`)?.focus();
      return;
    }
    if (act === 'hud-help') {
      hudPanel = 'help';
      render();
      root.querySelector('.close-help')?.focus();
      return;
    }
    if (act === 'hud-close-help') {
      session.helpDone = true;
      hudPanel = null;
      render();
      root.querySelector('#creative-stage')?.focus();
      return;
    }
    if (act === 'hud-sound') {
      api.toggleSound?.();
      notice = api.isSoundEnabled() ? 'Đã bật âm thanh.' : 'Đã tắt âm thanh.';
      render();
      return;
    }
    if (act === 'hud-confirm') {
      confirmPlacement = !confirmPlacement;
      notice = confirmPlacement ? 'Chạm chọn ô, rồi bấm Đặt.' : 'Chạm để xây trực tiếp.';
      render();
      return;
    }
    if (act === 'inspect-close') {
      hudPanel = null;
      render();
      root.querySelector('#creative-stage')?.focus();
      return;
    }
    if (act === 'inspect-color') {
      hudPanel = 'inventory';
      ui.mode = 'paint';
      notice = 'Chọn màu, rồi chạm lại vật để sơn.';
      render();
      return;
    }
    if (act === 'inspect-copy') {
      hudPanel = null;
      ui.mode = 'copy';
      pick(ui.point, ui.selectedId);
      return;
    }
    if (act === 'inspect-remove') {
      hudPanel = null;
      ui.mode = 'erase';
      place();
      return;
    }
    if (['hud-missions', 'exp-region', 'exp-map'].includes(act)) {
      stop();
      hudPanel = null;
      preview = null;
      ui.tab = 'explore';
      regionId = act === 'exp-region' ? b.dataset.region : null;
      render();
      root.querySelector('.expedition h2')?.focus();
      return;
    }
    if (act === 'exp-beacon') {
      if (!allLights(island)) return;
      if (!island.beacon) {
        island.beacon = true;
        if (!persist()) {
          delete island.beacon;
          api.toast('Chưa lưu được hải đăng. Bé thử lại nhé.');
          return;
        }
      }
      voyage = true;
      render();
      root.querySelector('[data-act="exp-beacon"]')?.focus();
      return;
    }
    if (act === 'world') {
      trail?.mode(roaming());
      hudPanel = null;
      stop();
      island.activeWorldId = b.dataset.world;
      world = island.worlds.find((w) => w.id === island.activeWorldId);
      ui = session.worldUI[world.id] || (session.worldUI[world.id] = defaults());
      preview = null;
      notice = 'Thế giới này có câu chuyện gì nhỉ?';
      persist();
    } else if (act === 'tab') {
      hudPanel = null;
      stop();
      ui.tab = b.dataset.tab;
      ui.portalFirst = null;
    } else if (act === 'palette') {
      ui.palette = b.dataset.palette;
      ui.portalFirst = null;
    } else if (act === 'material') {
      hudPanel = null;
      if (b.dataset.material === 'grass' && session.guideStep === 'choose') session.guideStep = 'build';
      ui.material = b.dataset.material;
      ui.painted = false;
      ui.kind = null;
      ui.mode = 'place';
      ui.portalFirst = null;
      ui.color = { grass: 0, soil: 5, stone: 7, wood: 1, brick: 5, water: 3 }[ui.material] ?? 0;
    } else if (act === 'object') {
      hudPanel = null;
      ui.kind = b.dataset.kind;
      ui.rotation = 0;
      ui.setting = 0;
      ui.mode = 'place';
      ui.portalFirst = null;
      notice = `Chọn ô trống cho ${names[ui.kind]}.`;
    } else if (act === 'color') {
      ui.color = Number(b.dataset.color);
      ui.painted = true;
      if (api.creativeDirect && ui.mode === 'paint' && ui.point) {
        hudPanel = null;
        place();
        return;
      }
    } else if (act === 'tool') {
      hudPanel = null;
      ui.mode = b.dataset.tool;
      ui.linkFrom = null;
      ui.portalFirst = null;
      notice =
        ui.mode === 'copy'
          ? 'Chạm vật muốn sao chép, rồi chọn nơi đặt mới.'
          : ui.mode === 'hand'
            ? 'Kéo bàn xây để nhìn quanh. Chọn Đặt khi muốn xây tiếp.'
            : 'Chọn ô hoặc đồ chơi để bắt đầu.';
    } else if (act === 'layer-auto') {
      ui.manualLayer = false;
      ui.layer = 0;
      ui.point = null;
      ui.selectedId = null;
      notice = 'Đang nhắm theo mặt khối và mặt đất.';
    } else if (act === 'layer') {
      ui.manualLayer = true;
      ui.layer = Number(b.dataset.layer);
      if (ui.point) ui.point.z = ui.layer;
      ui.selectedId = null;
    } else if (act === 'place') {
      place();
      return;
    } else if (act === 'undo' || act === 'redo') {
      ui.portalFirst = null;
      ui.linkFrom = null;
      ui.selectedId = null;
      try {
        if ((act === 'undo' ? undoEdit : redoEdit)(world, h(), access())) {
          trail?.dirty();
          if (act === 'undo' && session.guideStep === 'undo') session.guideStep = null;
          notice = persist()
            ? act === 'undo'
              ? 'Đã quay lại một bước.'
              : 'Đã làm lại một bước.'
            : 'Chưa lưu được công trình. Bé có thể xuất tiến độ ngay.';
        }
      } catch (e) {
        notice = e.message;
        api.toast(e.message);
      }
    } else if (act === 'object-rotate') {
      if (currentObject())
        commit({ type: 'configure', id: ui.selectedId, rotation: (currentObject().rotation + 1) % 4 });
      return;
    } else if (act === 'setting') {
      commit({ type: 'configure', id: ui.selectedId, setting: Number(b.dataset.setting) });
      return;
    } else if (act === 'unlink') {
      commit({ type: 'unlink', id: ui.selectedId });
      return;
    } else if (act === 'run') {
      hudPanel = null;
      if (run) {
        stop();
        notice = 'Đã dừng xem thử.';
        render();
      } else play();
      return;
    } else if (act === 'stop') {
      stop();
      notice = 'Công trình vẫn nguyên vẹn. Mình thử ý tưởng khác nhé.';
    } else if (act.startsWith('zoom-')) {
      mutateCamera((c) => (c.zoom += act === 'zoom-in' ? 0.2 : -0.2));
      return;
    } else if (act === 'camera-rotate') {
      mutateCamera((c) => (c.rotation = (c.rotation + 1) % 4));
      return;
    } else if (act === 'camera-home') {
      mutateCamera((c) => Object.assign(c, { zoom: 1, rotation: 0, panX: 0, panY: 0 }));
      return;
    } else if (act === 'idea') {
      ui.idea = Number(b.dataset.idea);
      ui.tab = 'build';
      notice = IDEAS[ui.idea].title + ' — Bé muốn làm khác thế nào?';
    } else if (act === 'preview') {
      stop();
      hudPanel = null;
      preview = b.dataset.kind;
    } else if (act === 'close-preview') {
      preview = null;
      hudPanel = 'inventory';
    } else if (act === 'preview-next') {
      preview = null;
      if (allowed().includes(b.dataset.kind)) {
        ui.tab = 'build';
        ui.palette = 'toys';
        ui.kind = b.dataset.kind;
        ui.setting = 0;
        ui.rotation = 0;
        ui.mode = 'place';
        ui.portalFirst = null;
      } else {
        ui.rewardTarget = b.dataset.kind;
        ui.tab = 'missions';
      }
    } else if (act === 'mission' || act === 'semester-lesson') {
      stop();
      api.startMission(b.dataset.mission, Number(b.dataset.lesson) || undefined);
      return;
    } else if (act === 'backup') {
      api.exportBackup();
      return;
    } else if (act === 'photo') {
      photo();
      return;
    } else if (act === 'clear') {
      api.confirm(
        'Xóa thế giới này?',
        `Các khối, đồ vật và đường nối trong “${world.name}” sẽ được dọn hết. Hai thế giới còn lại và thành tích học vẫn được giữ.`,
        () => {
          ui.point = null;
          ui.selectedId = null;
          ui.portalFirst = null;
          commit({ type: 'clear' });
        }
      );
      return;
    }
    render();
    if (act === 'preview') root.querySelector('.close-preview')?.focus();
  }
  function directPick(target) {
    const obj = target.closest('[data-object]');
    if (obj) {
      const o = world.objects.find((o) => o.id === obj.dataset.object);
      if (o) {
        pick({ x: o.x, y: o.y, z: o.z }, o.id, !(ui.mode === 'erase' && !confirmPlacement));
        if (ui.mode === 'select') {
          hudPanel = 'inspect';
          render();
        } else if (!confirmPlacement && ui.mode === 'erase') place();
      }
      return;
    }
    const p = targetAt(target, ui, world.camera.rotation);
    if (!p) return;
    if (p.x < 0 || p.x >= SIZE || p.y < 0 || p.y >= SIZE || p.z < 0 || p.z >= HEIGHT) {
      notice = 'Vị trí này ở ngoài đảo hoặc vượt tầng 10.';
      render();
      return;
    }
    const direct = !confirmPlacement && (ui.mode === 'place' || ui.mode === 'erase');
    pick(p, null, !direct);
    if (ui.mode === 'select') {
      hudPanel = 'inspect';
      render();
    } else if (direct) place();
  }

  function finishCamera(action) {
    if (action === 'zoom') {
      persist();
      render();
      return;
    }
    if (frame !== null) {
      window.cancelAnimationFrame(frame);
      frame = null;
      renderCamera();
    }
    if (!persist()) render();
  }
  function tap(target) {
    if (journey || run || expedition?.active()) return;
    if (roaming()) {
      const obj = world.objects.find((o) => o.id === target.closest('[data-object]')?.dataset.object);
      const block = target.closest('[data-block]')?.dataset.block.split(',').map(Number);
      const p = obj || (block ? { x: block[0], y: block[1] } : targetAt(target, ui, world.camera.rotation));
      if (p) trail.walk(world, p);
      return;
    }
    if (ui.mode === 'hand') return;
    if (api.creativeDirect) {
      directPick(target);
      return;
    }
    const object = target.closest('[data-object]'),
      cell = target.closest('[data-cell]');
    if (object) {
      const o = world.objects.find((o) => o.id === object.dataset.object);
      if (o) pick({ x: o.x, y: o.y, z: o.z }, o.id);
    } else if (cell) {
      const [x, y] = cell.dataset.cell.split(',').map(Number);
      pick({ x, y, z: ui.layer });
    }
  }

  const input = bindIslandInput(root, {
    read: () => ({
      ui,
      camera: world.camera,
      preview,
      canPlace: api.creativeDirect && !roaming() && ui.mode === 'place',
    }),
    renderScene,
    scheduleScene,
    scheduleCamera,
    finishCamera,
    tap,
  });
  function onKey(e) {
    if (journey) return;
    if (expedition?.active()) return expedition.key(e);
    if (wind) {
      if (e.key === 'Escape') closeWind();
      return;
    }
    if (e.key === 'Escape' && hudPanel) {
      const previous = hudPanel;
      hudPanel = null;
      render();
      root
        .querySelector(
          previous === 'routes'
            ? '[data-act=trail-map]'
            : `[data-act="hud-${previous === 'help' ? 'menu' : previous}"]`
        )
        ?.focus();
      return;
    }
    if (e.key === 'Escape' && preview) {
      preview = null;
      hudPanel = 'inventory';
      render();
      root.querySelector('[data-act="hud-inventory"]')?.focus();
      return;
    }
    if ((preview || hudPanel === 'help' || hudPanel === 'routes') && e.key === 'Tab') {
      const buttons = [...root.querySelectorAll('.creative-modal button')],
        first = buttons[0],
        last = buttons.at(-1);
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
      return;
    }
    if (run) return;
    if (
      ui.tab === 'build' &&
      !preview &&
      !hudPanel &&
      !e.target.closest('input,textarea,select,[contenteditable="true"]') &&
      /^[1-6]$/.test(e.key)
    ) {
      const material = slots(ui)[Number(e.key) - 1][0];
      trail?.mode(false);
      if (hasReward(material)) {
        ui.material = material;
        ui.painted = false;
        ui.kind = null;
        ui.mode = 'place';
        ui.color = { grass: 0, soil: 5, stone: 7, wood: 1, brick: 5, water: 3 }[material] ?? 0;
        notice = 'Đang chọn: ' + names[material];
        render();
        root.querySelector('#creative-stage')?.focus();
      } else {
        preview = material;
        render();
        root.querySelector('.close-preview')?.focus();
      }
      return;
    }
    if (roaming() && !hudPanel && !preview && ui.tab === 'build') {
      const key = { w: 'ArrowUp', s: 'ArrowDown', a: 'ArrowLeft', d: 'ArrowRight' }[e.key] || e.key;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(key)) {
        e.preventDefault();
        trail.step(world, key);
      } else if (e.key === 'Enter' && e.target.closest('#creative-stage') && trail.destination()) {
        e.preventDefault();
        root.querySelector('.trail-action')?.click();
      }
      return;
    }
    if (!e.target.closest('#creative-stage')) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      place();
    } else if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
      e.preventDefault();
      const p = ui.point || { x: 7, y: 7, z: ui.layer };
      const x = Math.max(
        0,
        Math.min(SIZE - 1, p.x + (e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0))
      );
      const y = Math.max(
        0,
        Math.min(SIZE - 1, p.y + (e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0))
      );
      pick({ x, y, z: ui.manualLayer ? ui.layer : groundLevel(x, y) });
      root.querySelector('#creative-stage')?.focus();
    }
  }
  function onResize() {
    if (mesh()) trail.refresh();
    if (hudPanel === 'inspect') render();
  }
  function onHidden() {
    if (!document.hidden && mesh()) trail.refresh();
    if (document.hidden) input.cancel();
    if (document.hidden && run) {
      stop();
      notice = saved
        ? 'Đã dừng chạy thử. Công trình đã được lưu.'
        : 'Đã dừng chạy thử. Công trình chưa được lưu.';
      render();
    }
  }
  root.addEventListener('click', onClick);

  root.addEventListener('keydown', onKey);

  window.addEventListener('resize', onResize);
  document.addEventListener('visibilitychange', onHidden);
  render();
  if (hudPanel === 'help') root.querySelector('.close-help')?.focus();
  return () => {
    disposed = true;
    closeAdventure();
    closeWind();
    closeVoyage();
    input.dispose();
    trail?.dispose();
    workshopDispose?.();
    stop();
    if (frame !== null) window.cancelAnimationFrame(frame);
    root.removeEventListener('click', onClick);

    root.removeEventListener('keydown', onKey);

    window.removeEventListener('resize', onResize);
    document.removeEventListener('visibilitychange', onHidden);
  };
}
