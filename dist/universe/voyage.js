import { journeys, openVoyage, runAt, currentKey } from './voyage-store.js';
import { rehearsal } from './term2/recall.js';
import { describeRun, transition } from './mission.js';
import { createTrainAudio } from '../wind-audio.js';
import { cleanMathSpeech, stopSpeech } from '../speech.js';

// Explicit local voice or visible text only. Never fall back to a remote voice.
function readLocally(text,finish,context) {
  try {
    const synth = globalThis.speechSynthesis;
    const voice = synth?.getVoices().find(v => v.localService === true && /^vi(-|$)/i.test(v.lang));
    if (!voice) return false;
    const line = new SpeechSynthesisUtterance(cleanMathSpeech(text,{context}));
    line.voice = voice;
    line.lang = voice.lang;
    line.onend = line.onerror = finish;
    synth.speak(line);
    return true;
  } catch { return false; }
}

const views = {
  'wind-station':'station-view', 'turtle-bay':'bay-view', 'cloud-bridge':'bridge-view',
};
import { atlasView, destinations } from './atlas.js';
import { townSnapshot, townSummary } from './learning-town.js';
import { openStudio, validStudio } from './term2/studio.js';
import { familyOptions } from './term2/family-options.js';
import { journey, parade } from './term2/trips.js';
import { fieldMenu, nameOf as names } from './term1/menu.js';
import { routeInfo, missions, routeKey } from './fields.js';
const tasks = { 'turtle-bay':'Đưa Rùa qua vịnh', 'wind-station':'Chuyển hàng', 'cloud-bridge':'Ghép ván' };
const retries = new Map();
async function load(place) {
  const name = place==='studio' || routeInfo(place)?'term1/view':views[place];
  if (!name) throw Error('Unknown landing');
  const n = retries.get(name) ?? 0;
  try {
    // Browsers cache a failed module job. Retry per module, not per lesson.
    const url = './'+name+'.js'+(n ? '?retry='+n : '');
    return (await import(url)).adapter;
  } catch (err) {
    // Reusing a failed specifier traps the learner even after reconnect.
    // Concurrent misses share one module key. Only a deliberate action
    // retries; no background traffic or self-repeating network requests.
    retries.set(name, Math.max(n+1,retries.get(name) ?? 0));
    throw err;
  }
}
const make = (tag, attrs, label='') => {
  const el = document.createElement(tag);
  for (const [k,v] of Object.entries(attrs)) el.setAttribute(k,v);
  el.textContent = label;
  return el;
};
const control = (name, label, aria=label) => make('button', {
  'type':'button','data-voyage':name,'aria-label':aria,
},label);

// Own the foreground and input only. The renderer, stage, camera and original
// island DOM stay alive across all journeys, including the compass and back.
export function mountVoyage(root, slot, draw, canWrite, enter, updateTrail, setReduced=()=>{}) {
  const journal = openVoyage(slot,canWrite);
  const surface = make('section',{'data-voyage-place':'home', role:'dialog','aria-modal':'true'});
  surface.hidden = true;
  surface.innerHTML = `
    <div class="voyage-head">
      <div class="voyage-tools">
        <button data-voyage="home" aria-label="Rời việc, về đảo nhà">← Rời việc</button>
        <strong></strong>
        <button data-voyage="map" aria-label="La bàn">La bàn</button>
        <button data-voyage="read" aria-label="Nghe lại">Nghe</button>
      </div>
      <div class="voyage-status" role="status" aria-atomic="true"><b></b> <span></span>
        <small class="voyage-voice-note" hidden>Máy chưa có giọng Việt ngoại tuyến.</small>
      </div>
      <small class="voyage-town-note" hidden></small>
    </div>
    <div class="voyage-board"></div>
    <i class="voyage-em" aria-hidden="true"></i>
    <div class="voyage-dock"></div>
    <div class="voyage-shade" hidden>
      <div class="voyage-compass" role="group" aria-label="La bàn">
        <header><b>La bàn</b><button data-voyage="close">Đóng</button></header>
        <div class="voyage-routes"></div>
        <div class="voyage-music">
          <button data-voyage="sound" aria-pressed="false">Âm thanh</button>
          <button data-voyage="music" aria-pressed="false">Nhạc</button>
        </div>
        <span role="status"></span>
        <button data-voyage="retry" hidden>Thử lại</button>
        <button data-voyage="keep" hidden>Về đảo, giữ mốc cũ</button>
      </div>
    </div>`;
  root.append(surface);
  const find = s => surface.querySelector(s);
  const action = name => find('[data-voyage="'+name+'"]');
  const head = find('.voyage-head'), dock = find('.voyage-dock'), board = find('.voyage-board');
  const shade = find('.voyage-shade'), status = find('.voyage-status span');
  const voiceNote=find('.voyage-voice-note'), townNote=find('.voyage-town-note');
  const message = find('.voyage-compass span'), routes = find('.voyage-routes');
  const studio=openStudio(slot,canWrite);
  const motionQuery=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const applyMotion=local=>setReduced(local || !!motionQuery?.matches);
  const options=familyOptions(slot,surface,canWrite,undefined,applyMotion);
  const syncMotion=()=>setReduced(options.reduced);
  motionQuery?.addEventListener?.('change',syncMotion);
  let tripId,slide=0,practice=null;
  const menu=fieldMenu(routes,message,journal,make,go,compass,{
    cancel,options:()=>options,workshop:()=>({studio,valid:validStudio}),
    ride:(trip,key)=>{tripId=trip;return go(key);},
  });
  function tripFor(key) {
    return journey(journal.state,tripId)?.stops.some(s=>s.key===key)?tripId:routeInfo(key)?.d.trip;
  }
  const em=find('.voyage-em');
  const bounds = () => ({
    large:em.offsetWidth>21,
    width:surface.clientWidth, height:surface.clientHeight,
    top:head.offsetHeight, bottom:dock.offsetHeight,
  });
  let audio = createTrainAudio(), lastCheck;
  // Pause the two local channels while speaking. A stale onend from an
  // earlier prompt must not unmute a new prompt or the rest reminder.
  let speaking=null;
  function hush() {
    voiceNote.hidden=true;
    const resume=!!speaking;
    speaking=null;
    stopSpeech();
    if(resume) audio.pause(false);
  }
  function narrate(text) {
    hush();
    const finish=()=>{
      if(speaking!==finish) return;
      speaking=null;
      audio.pause(false);
    };
    speaking=finish;
    audio.pause(true);
    if(readLocally(text,finish,view?.d?.kind==='clock'?'time':'auto')) return true;
    finish();
    return false;
  }
  function visibility() { if(document.hidden && speaking) hush(); }
  document.addEventListener('visibilitychange',visibility);
  let townState, town;
  function currentTown() {
    if (journal.state!==townState) {
      townState=journal.state;
      const next=townSnapshot(townState);
      // Returning home after moving/resetting a route can replace the journal
      // object without changing progress. Keep the 3D scene cache warm.
      if (!town || Object.keys(next).some(id=>next[id].completedLessons!==town[id].completedLessons))
        town=next;
    }
    return town;
  }
  const hub = () => updateTrail(id => runAt(journal.state,id)?.status,journal.error?null:currentTown());
  function showTown(entry) {
    townNote.hidden=!entry || !!journal.error;
    if (townNote.hidden) {
      for (const key of ['townPhase','townPlace','townLessons']) delete townNote.dataset[key];
      townNote.textContent='';
      return;
    }
    Object.assign(townNote.dataset,{townPhase:entry.phase,townPlace:entry.placeId,townLessons:entry.completedLessons});
    townNote.textContent=townSummary(entry);
  }
  hub();
  let disposed = false, hidden = [], sender, revision = 0, pending = null, failed = null;
  let adapter, view, frame, cursor, beforeMap, place = 'home';
  const active = () => !surface.hidden && !disposed;
  const home = () => place === 'home';
  const fail = text => { status.textContent = text; status.classList.add('voyage-error'); };
  function take() {
    if (active()) return;
    sender = document.activeElement;
    enter();
    hidden = [...root.children].filter(el => el !== surface && !el.inert);
    for (const el of hidden) el.inert = true;
    surface.hidden = false;
    root.setAttribute('data-voyage-active','');
  }
  function cancel() {
    revision++;
    pending?.abort();
    pending = null;
    failed = null;
    action('keep').hidden = true;
    action('retry').hidden = true;
  }
  function release() {
    cancel();
    if (!active()) return;
    hush();
    audio.dispose();
    if (surface.isConnected) audio = createTrainAudio();
    draw(null);
    place = surface.dataset.voyagePlace = 'home';
    surface.hidden = true;
    shade.hidden = true;
    root.removeAttribute('data-voyage-active');
    for (const el of hidden) el.inert = false;
    hidden = [];
    board.replaceChildren();
    dock.replaceChildren();
    view = frame = adapter = lastCheck = practice = null;
    hub();
    const target = sender?.isConnected && sender.offsetWidth && sender !== document.body ?
      sender : root.querySelector('[data-act=trail-map]');
    target?.focus({preventScroll:true});
  }
  function setCompass(open) {
    shade.hidden = !open;
    for (const el of [head,board,dock]) el.inert = open;
  }
  function closeMap() {
    cancel();
    if (home()) return release();
    setCompass(false);
    (beforeMap?.isConnected ? beforeMap : action('map')).focus();
  }
  function compass() {
    if (disposed) return;
    cancel();
    take();
    hush();
    if (shade.hidden) beforeMap = document.activeElement;
    setCompass(true);
    message.textContent = journal.error || 'Chọn một điểm đến. Việc đang làm sẽ được giữ lại.';
    action('retry').hidden = true;
    action('sound').setAttribute('aria-pressed',String(audio.enabled));
    action('music').setAttribute('aria-pressed',String(audio.musicEnabled));
    routes.replaceChildren();
    for (const {placeId:id,name} of journeys) {
      const run = runAt(journal.state,id);
      const note = id === place ? 'Đang ở đây' : run?.status === 'complete' ?
        'Đã xong' : run?.seq ? 'Làm tiếp' : tasks[id];
      const button = make('button',{'data-route-to':id}, name);
      button.append(make('small',{},note));
      button.disabled = !!journal.error;
      routes.append(button);
    }
    menu.home();
    routes.append(make('button',{'data-route-to':'home'},'Về đảo nhà'));
    (routes.querySelector('button:not(:disabled)') || action('close')).focus();
  }

  function position(node, part) {
    Object.assign(node.style, {left:part.x+'px',top:part.y+'px'});
  }
  function paint(shot = frame?.draw(bounds())) {
    if (!active() || home() || !shot) return;
    draw(options.reduced ? {...shot,motion:null}:shot);
    board.style.setProperty('--field-unit',shot.unit+'px');
    // Diagram annotations share the coordinate system of a clock face,
    // calendar or tile. Keep them inside that model. The corresponding
    // description in the scrollable readout and the controls reflow in full.
    const normal=Math.min(17,Math.max(14,surface.clientWidth*.038));
    const ratio=em.offsetWidth/normal;
    board.style.setProperty('--diagram-scale',String(Math.min(1,1.03/ratio)));
    const current = document.activeElement?.dataset.objectId;
    board.replaceChildren();
    for (const part of shot.labels) {
      const label = make('span',{'class':part.kind, 'aria-hidden':'true'},part.text);
      position(label,part);
      board.append(label);
    }
    for (const part of shot.buttons) {
      const id = frame.at === undefined ? part.id : part.id+':'+frame.at;
      const el = make('button',{'data-object-id':part.id,'aria-label':part.title},part.label);
      el.disabled = !view.actions.some(a => a.targetId === id);
      if(view.d && !destinations.has(place)) el.setAttribute('aria-pressed',String(!!view.scene.moves.find(m=>m.id===id)?.selected));
      position(el,part);
      Object.assign(el.style,{width:part.w+'px',height:part.h+'px'});
      board.append(el);
      if (current === part.id && shade.hidden && !el.disabled) el.focus({preventScroll:true});
    }
  }
  // Free work and celebration replays share the existing WebGL renderer
  // and controls. Neither of them calls the learning journal's act().
  function renderExtra(previous) {
    const show=place.startsWith('show:');
    const atlas=destinations.has(place);
    const section=atlas?'Khám phá':show?'Chuyến lớn':'Xưởng';
    view=atlas?atlasView(place,journal.state,slide,options.lesson,currentTown()):show?parade(journey(journal.state,place.slice(5)),slide):studio.view();
    frame=adapter(view,false);
    Object.assign(surface.dataset,{voyagePlace:place,phase:'playing',field:section});
    delete surface.dataset.seq;
    delete surface.dataset.hint;
    surface.setAttribute('aria-label',view.prompt);
    find('.voyage-tools strong').textContent=section;
    find('.voyage-status b').textContent=frame.count;
    status.classList.remove('voyage-error');
    status.textContent=frame.note;
    showTown(view.town);
    status.parentElement.scrollTop=0;
    board.setAttribute('aria-label',view.text);
    board.setAttribute('role','group');
    dock.replaceChildren();
    for(const entry of view.dock) {
      const el=control('extra-'+entry.id,entry.label,entry.title||entry.label);
      el.dataset.extra=entry.id;
      el.disabled=!!entry.disabled;
      if(entry.primary) el.className='voyage-primary';
      dock.append(el);
    }
    paint();
    const old=previous && action('extra-'+previous);
    const first=dock.querySelector('.voyage-primary:not(:disabled)') ?? board.querySelector('button:not(:disabled)') ??
      dock.querySelector('button:not(:disabled)') ?? action('map');
    if(!previous || !surface.contains(document.activeElement) || document.activeElement.disabled)
      (old && !old.disabled?old:first).focus({preventScroll:true});
  }
  function extra(id) {
    if(destinations.has(place)) {
      if(id==='places') {compass();return menu.places();}
      if(id==='begin') return go(view.launch);
      if(view.scene.moves.some(m=>m.id===id)) return go(id);
      if(id!=='try') return;
      slide=(slide+1)%4;
    } else if(place.startsWith('show:')) {
      if(id==='return-trip') {
        compass();
        return menu.trip(place.slice(5));
      }
      if(id!=='advance') return;
      slide=(slide+1)%3;
    } else {
      const err=studio.act(id);
      if(err) return fail(err);
    }
    hush();
    audio.play('load');
    renderExtra(id);
  }
  function render(event, previous) {
    const run = practice?.run ?? runAt(journal.state, place);
    const done = run.status === 'complete';
    view = describeRun(run);
    const restored = !event && !done && run.steps.findLast(s => s.type !== 'hint')?.type === 'check';
    frame = adapter(view,done,restored ? {type:'check'} : event,cursor);
    const note = event?.type === 'hint' ? view.hint : frame.note;
    Object.assign(surface.dataset,{voyagePlace:place, phase:run.status, seq:run.seq, hint:run.maxHint});
    if(view.d) surface.dataset.field=view.d.lessonRef;
    else delete surface.dataset.field;
    surface.setAttribute('aria-label',names(place)+' · '+(view.mode?.name??tasks[place]));
    find('.voyage-tools strong').textContent = view.d ? view.d.lessonRef+' · '+view.mode.name : names(place);
    find('.voyage-status b').textContent = (practice?
      (practice.old?'Ôn đề cũ':'Ôn thêm')+' · Không lưu. ':'')+frame.count;
    status.classList.remove('voyage-error');
    status.textContent = note;
    // Only a committed curriculum completion gets the city readout.
    showTown(done && !practice && view.d ? currentTown()[view.d.placeId]:null);
    status.parentElement.scrollTop = 0;
    board.setAttribute('aria-label',view.text);
    board.setAttribute('role','group');
    dock.replaceChildren();
    if (done && practice) {
      const again=control('again','Ôn tiếp');
      again.className='voyage-primary';
      dock.append(again,control('map-review','Chọn việc'));
    } else if (done && tripFor(place)) {
      const back=control('field-menu','Chặng tiếp theo');
      back.className='voyage-primary';
      dock.append(back);
    } else if (done && view.d) {
      const next=missions.find(d=>d.questId===view.d.questId &&
        (d.lesson!==36 || d.section===view.d.section) &&
        runAt(journal.state,routeKey(d,view.mode))?.status!=='complete');
      const button=next ? make('button',{'data-route-to':routeKey(next,view.mode)},'Tiếp: '+next.label) :
        control('field-menu','Chọn việc');
      button.className='voyage-primary';
      dock.append(button);
      if(next) dock.append(control('field-menu','Chọn việc'));
    } else if (done) {
      const next = journeys.find(j => runAt(journal.state,j.placeId)?.status !== 'complete');
      const button = next ? make('button',{'data-route-to':next.placeId},'Đến '+next.name+' →')
        : make('button',{'data-route-to':'home'},'Về đảo nhà');
      button.className = 'voyage-primary';
      dock.append(button);
    } else {
      if(view.d && run.seq>=190) dock.append(control(practice?'again':'restart','Đổi đề'));
      const controls = [['undo','↶ Lùi','Lùi một bước'],...frame.controls,['hint','Gợi ý']];
      for (const [id,text,aria] of controls) {
        const el = control(id, text, aria);
        if (id === 'left' || id === 'right') {
          el.disabled = !view.actions.some(a => a.type === 'move') ||
            (id === 'left' ? frame.at === 0 : frame.at >= view.span-1);
        } else el.disabled = !view.actions.some(a => a.type === id);
        if (id === view.primary) el.className = 'voyage-primary';
        dock.append(el);
      }
    }
    paint();
    const focus = previous && action(previous);
    const first = dock.querySelector('.voyage-primary:not(:disabled)') ?? board.querySelector('button:not(:disabled)');
    if (!surface.contains(document.activeElement) || !previous || document.activeElement.disabled)
      (focus && !focus.disabled ? focus : first ?? action('home')).focus({preventScroll:true});
  }
  const observer = new ResizeObserver(entries => {
    const panel = status.parentElement;
    panel.tabIndex = panel.scrollHeight > panel.clientHeight ? 0 : -1;
    if(entries.some(e=>!panel.contains(e.target))) paint();
  });
  for (const node of [surface,em,head,dock,status,voiceNote,townNote,find('.voyage-status b')]) observer.observe(node);

  async function go(id,replace) {
    // A retry must preserve the exact replacement the child confirmed,
    // including a restart at the current destination.
    function warn(text) {
      failed = {id,replace};
      action('keep').hidden = id !== 'home';
      message.textContent = text;
      action('retry').hidden = false;
      action('retry').focus();
    }
    if (disposed || !surface.isConnected) return;
    if (id === place && !replace) return closeMap();
    if (shade.hidden || !active()) compass();
    cancel();
    action('retry').hidden = true;
    if (id === 'home') {
      if((place==='studio' || destinations.has(place)) && currentKey(journal.state)==='home') return release();
      const error = journal.save(journal.prepare(id));
      if (error) return warn(error);
      return release();
    }
    const atlas=destinations.has(id),workshop=id==='studio',show=id.startsWith('show:') && journey(journal.state,id.slice(5));
    if(show && !show.ready) return menu.trip(show.id);
    if(workshop && studio.error) return warn(studio.error);
    const replay=id.startsWith('practice:');
    if(!atlas && !workshop && !show && !replay && !replace && !runAt(journal.state,id) &&
        journal.state.runs.filter(r=>r.status==='active').length>=3) return menu.replace(id);
    const request = pending = new AbortController(), generation = revision;
    const stale = () => request.signal.aborted || generation !== revision || disposed || !surface.isConnected;
    message.textContent = 'Đang đến '+names(id)+'…';
    let next, candidate;
    try {
      next = await load(atlas || workshop || show || replay ? 'studio' : id);
      if (stale()) return;
      if(atlas || workshop || show) {
        const v=atlas?atlasView(id,journal.state,0,options.lesson,currentTown()):show?parade(show,0):studio.view();
        const shot=next(v,false).draw({width:surface.clientWidth,height:surface.clientHeight,top:0,bottom:0});
        if (!shot.vertices?.length || !shot.vertices.every(Number.isFinite)) throw Error();
        pending=null;
        practice=null;
        slide=0;
        place=id;
        adapter=next;
        setCompass(false);
        return renderExtra();
      }
      candidate = replay?rehearsal(journal.state,id,place===id && practice?practice.run.seed+1:0):journal.prepare(id,replace);
      if (!candidate) return warn(journal.error);
      const run = replay?candidate.run:runAt(candidate.next);
      const model = next(describeRun(run),run.status === 'complete');
      // Check the real view, not just the module download, before committing.
      const shot = model.draw({width:surface.clientWidth,height:surface.clientHeight,top:0,bottom:0});
      if (!shot.vertices?.length || !shot.vertices.every(Number.isFinite) || !model.note) throw Error();
    } catch {
      if (!stale()) warn('Chưa mở được '+names(id)+'. Thử lại hoặc về đảo nhà nhé.');
      return;
    }
    if (stale()) return;
    const error = replay?null:journal.save(candidate);
    if (error) return warn(error);
    pending = null;
    practice=replay?candidate:null;
    place = id;
    cursor = undefined;
    adapter = next;
    setCompass(false);
    render();
  }
  function execute(type, targetId) {
    const run = practice?.run ?? runAt(journal.state,place);
    const event = type === 'move' ? {type,targetId} : {type};
    const op={runId:run.runId,expectedSeq:run.seq,...event};
    if(practice) {
      const result=transition(run,op);
      if(!result.ok) return fail('Chọn lại vật đang có nhé.');
      practice.run=result.run;
    } else {
      const error=journal.act(op);
      if(error) return fail(error);
    }
    hush();
    cursor = undefined;
    audio.play(type === 'move' ? 'load' : type === 'check' ? ((practice?.run??runAt(journal.state)).status === 'complete' ? 'depart' : 'wait') : type);
    render(event,type);
  }
  function click(e) {
    const el = e.target.closest('button');
    if (!active() || !el || !surface.contains(el) || el.disabled || el.hidden) return;
    e.stopPropagation();
    if (el.dataset.routeTo || ['field-menu','again','map-review'].includes(el.dataset.voyage)) {
      // The next destination replaces the whistle/check at the same coordinates.
      // A child's second tap belongs to the check, not to the next trip.
      if (lastCheck && dock.contains(el) && e.detail && e.timeStamp-lastCheck.timeStamp < 400 &&
          Math.hypot(e.clientX-lastCheck.clientX,e.clientY-lastCheck.clientY) < 24) return;
      if(el.dataset.routeTo) return go(el.dataset.routeTo);
    }
    const id = el.dataset.voyage;
    if (id === 'keep' && failed?.id === 'home') return release();
    if (id === 'retry' && failed) return go(failed.id,failed.replace);
    if (id === 'close') return closeMap();
    if (id === 'sound' || id === 'music') {
      const enabled = id === 'sound' ? audio.toggle() : audio.toggleMusic();
      el.setAttribute('aria-pressed',String(enabled));
      return;
    }
    if (!shade.hidden || home()) return;
    if (id === 'home') return go('home');
    if(id==='again' && practice) return go(place,true);
    if(id==='map-review') {compass();return menu.review();}
    if(id==='field-menu') {
      compass();
      const target=tripFor(place);
      return target?menu.trip(target):menu.returnTo(place);
    }
    if(id==='restart') { compass();return menu.replace(place,true); }
    if (id === 'map') return compass();
    if (id === 'read') {
      const text = find('.voyage-status b').textContent.trim()+' '+status.textContent;
      voiceNote.hidden=narrate(text);
      return;
    }
    if(destinations.has(place) || place==='studio' || place.startsWith('show:')) return extra(el.dataset.objectId??el.dataset.extra);
    if (id === 'left' || id === 'right') {
      cursor = frame.at + (id === 'left' ? -1 : 1);
      return render(null,id);
    }
    const obj = el.dataset.objectId;
    if (obj) return execute('move',frame.at === undefined ? obj : obj+':'+frame.at);
    if (id === 'check') lastCheck = {timeStamp:e.timeStamp,clientX:e.clientX,clientY:e.clientY};
    const first = view.actions.find(a => a.type === id);
    if (first) execute(first.type,first.targetId);
  }
  surface.addEventListener('click',click);
  function key(e) {
    if (e.repeat && ['Enter',' '].includes(e.key)) e.preventDefault();
    if (e.key === 'Escape') {
      e.preventDefault();
      if (!shade.hidden) closeMap();
      else go('home');
    }
    if (e.key !== 'Tab' || e.ctrlKey || e.altKey || e.metaKey) return;
    const panel = shade.hidden ? surface : shade;
    const buttons = [...panel.querySelectorAll('button:not(:disabled),[tabindex="0"]')].filter(el => el.offsetWidth);
    const at = buttons.indexOf(document.activeElement);
    e.preventDefault();
    buttons[(at+(e.shiftKey ? -1 : 1)+buttons.length)%buttons.length]?.focus();
  }
  // The legacy banner is behind the full-screen island. Use a native modal
  // here so the same 15-minute reminder works with touch, keyboard and voice.
  const reminder = document.getElementById('rest-reminder');
  function rest(event) {
    if (disposed || !root.isConnected || !reminder || !globalThis.HTMLDialogElement) return;
    event.preventDefault();
    if (reminder.querySelector('dialog[open]')) return;
    const dialog = make('dialog',{'class':'voyage-rest','aria-labelledby':'rest-title'});
    const later = make('button',{id:'rest-later','type':'button'},'Để lát nữa');
    const leave = make('button',{id:'rest-save','type':'button'},'Lưu và nghỉ một chút');
    const note = make('p',{id:'rest-title'},'Mình đã đi chơi một lúc rồi. Duỗi tay và cho mắt nghỉ nhé!');
    dialog.append(note,leave,later);
    reminder.replaceChildren(dialog);
    reminder.hidden = false;
    hush();
    audio.pause(true);
    later.onclick = () => dialog.close();
    leave.onclick = () => {
      if (!event.detail.leave()) note.textContent = 'Chưa lưu được công trình. Con thử lại nhé.';
    };
    dialog.onclose = () => {
      reminder.hidden = true;
      dialog.remove();
      if (!disposed) audio.pause(false);
    };
    dialog.showModal();
  }
  reminder?.addEventListener('voyage-rest',rest);
  function dispose() {
    reminder?.removeEventListener('voyage-rest',rest);
    reminder?.querySelector('.voyage-rest[open]')?.close();
    cancel();
    observer.disconnect();
    document.removeEventListener('visibilitychange',visibility);
    surface.removeEventListener('click',click);
    release();
    studio.dispose();
    motionQuery?.removeEventListener?.('change',syncMotion);
    options.dispose();
    disposed = true;
    audio.dispose();
    surface.remove();
  }
  if (!journal.error && currentKey(journal.state) !== 'home') go(currentKey(journal.state));
  return {active, compass, go, key, dispose};
}
