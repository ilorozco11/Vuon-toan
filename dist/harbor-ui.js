import {HARBOR_MISSIONS,HARBOR_PLACES,HARBOR_MODELS,harborTask,harborModelId} from './harbor-catalog.js';
import {harborProgress} from './harbor-state.js';
import {harborHint,moveHarborPiece} from './harbor-math.js';
import {harborManipulator,harborAnswerArt} from './harbor-manipulatives.js';
import {escapeXML as esc,objectArt} from './island-scene.js';

const action=(id,label,cls='btn',extra='')=>`<button type="button" data-harbor="${id}" class="${cls}" ${extra}>${label}</button>`;

export function harborCompassLabel(harbor) {
  const item=harborTask(harbor.activeRun,harbor.cargoLots);
  if (item) return 'Tiếp tục · '+item.title;
  if (!harborProgress(harbor)) return 'Xây bến đầu tiên';
  const next=HARBOR_MISSIONS[harborProgress(harbor)];
  return next?'Tiếp tục · '+next.title:'Mở Sổ việc';
}

function map(harbor,view,day) {
  const progress=harborProgress(harbor);
  const finished=progress===36;
  const places=HARBOR_PLACES.map((place,i)=>{
    const done=Math.max(0,Math.min(6,progress-i*6));
    const open=progress>=i*6;
    const title=open?place.name:place.name+' · Chưa mở';
    return `<li style="--harbor-place:${place.color}" class="${done===6?'built':open?'open':'locked'}">
      ${action('place',`<svg viewBox="-58 -85 116 118" aria-hidden="true">${objectArt(harborModelId(place),i)}</svg>
        <b>${esc(place.name)}</b><small>${done===6?'Đã xây xong':open?`${done}/6 việc`:'Chưa mở'}</small>`,'harbor-place',
        `data-value="${i}" aria-label="${esc(title)}" aria-pressed="${view.place===i}" ${open?'':'disabled'}`)}
    </li>`;
  }).join('');
  const place=HARBOR_PLACES[view.place];
  const detail=place?`<section class="harbor-place-detail"><h2>${place.name}</h2><p>${place.story}</p>
    ${HARBOR_MISSIONS.slice(view.place*6,view.place*6+6).filter(item=>Object.hasOwn(harbor.builtLayouts,item.id)).map(item=>{
      const task=harborTask({kind:'story',id:item.id},harbor.cargoLots);
      return `<details><summary>${task.title}</summary>${harborAnswerArt(task.spec,harbor.builtLayouts[item.id])}</details>`;
    }).join('')}</section>`:'';
  const dailyPlace=HARBOR_PLACES[Math.floor(Date.parse(day)/86400000)%HARBOR_PLACES.length];
  return `<header class="harbor-intro"><div><h1 tabindex="-1">Làng Cảng Hải Âu</h1>
    <p>${finished?'Sáu bến đã mở hội. Bé có thể ghé làng làm thêm việc bất cứ lúc nào.':`${progress}/36 việc đã xong · Cùng xây sáu bến bên vịnh.`}</p></div>
    ${action('next',finished&&!harbor.activeRun?'Nhận việc mới →':harborCompassLabel(harbor))}</header>
    <ol class="harbor-map" aria-label="Bản đồ sáu bến">${places}</ol>${detail}
    ${finished?`<aside class="harbor-letter"><h2>Sổ việc của làng</h2>
      <p>${harbor.completedTrips} việc trong Sổ đã xong.</p>
      <b>🕊 Thư Hải Âu</b><p>Hôm nay bé thử ghé ${dailyPlace.name} nhé!</p></aside>`:''}`;
}

function receiptMarkup(harbor,receipt) {
  const item=harborTask(receipt,harbor.cargoLots);
  const progress=harborProgress(harbor);
  const chapterDone=receipt.kind==='story'&&progress%6===0;
  const model=chapterDone?HARBOR_MODELS[item.place]:null;
  const queued=model&&harbor.rewardQueue.includes(model[0]);
  const fair=chapterDone&&progress===36;
  const next=harbor.activeRun?'Sang '+HARBOR_PLACES[harborTask(harbor.activeRun,harbor.cargoLots).place].name:
    progress===36?(fair?'Mở Sổ việc':'Nhận việc mới'):'Việc tiếp theo';
  return `<div class="harbor-work harbor-receipt">
    <p class="harbor-step">3 / 3 · Đã lưu</p>
    <h1 tabindex="-1">${fair?'Chuông khai hội đã vang!':esc(item.title)+' · Xong!'}</h1>
    <p>${esc(item.result)}</p>
    ${fair?`<ul class="harbor-finale" aria-label="Sáu bến đã mở hội">${HARBOR_PLACES.map(place=>`<li>${place.icon} ${place.name}</li>`).join('')}</ul>`:''}
    ${harborAnswerArt(item.spec,receipt.answer)}
    ${model?`<div class="harbor-prize"><svg viewBox="-57 -86 114 115" aria-hidden="true">${objectArt(model[0],item.place)}</svg>
      <p><b>${model[1]}</b> ${queued?'đang chờ bé trong Kho đồ.':'đã được đặt trên Đảo riêng.'}</p>
      ${action('reward',queued?'Mở Kho đồ':'Xem trên Đảo riêng','text-btn',`data-value="${model[0]}"`)}</div>`:''}
    ${action(fair?'map':'next',esc(next)+' →')}
  </div>`;
}

function work(harbor,view) {
  const run=harbor.activeRun;
  const item=harborTask(run,harbor.cargoLots);
  const draft=view.pending?.action.draft||run.draft;
  const place=HARBOR_PLACES[item.place];
  const brief=run.phase==='brief';
  const progress=run.kind==='trip'?`Sổ việc${run.id==='garden-delivery'?` · Chặng ${run.index+1}/3`:''}`:`Việc ${harborProgress(harbor)%6+1}/6`;
  return `<section class="harbor-work" style="--harbor-place:${place.color}">
    <header><p class="harbor-kicker"><span aria-hidden="true">${place.icon}</span> ${esc(place.name)} · ${progress}</p>
      <p class="harbor-step">${brief?'1 / 3 · Nhận việc':'2 / 3 · Thực hiện'}</p><h1 tabindex="-1">${esc(item.title)}</h1></header>
    ${brief?`<p>${esc(item.brief)}</p><p>${esc(item.prompt)}</p>${action('begin','Bắt tay vào việc →')}`:
      `<p>${esc(item.brief)}</p><p class="harbor-prompt">${esc(item.prompt)}</p>
      <div class="harbor-controls">${harborManipulator(item.spec,draft)}</div>
      ${action('check','Xong, kiểm tra')}
      ${action('help',view.help?'Đóng hướng dẫn':'Hướng dẫn','text-btn',`aria-expanded="${view.help}"`)}
      ${view.help?`<p class="harbor-help">${esc(harborHint(item.spec))}${item.spec.kind==='bins'?' Bé có thể kéo món đồ, hoặc dùng Tab rồi Enter để chọn và đặt.':''}</p>`:''}
      <p class="harbor-feedback" role="status">${view.feedback?'Chưa khớp với yêu cầu. Bé kiểm tra rồi thử lại nhé.':''}</p>`}
  </section>`;
}

// Keep the latest draft in this view even if the writer cannot save it.
export function mountHarbor(root,api,view) {
  let drag=null, suppressClick=false;
  function refresh(focus=null) {
    const focused=root.contains(document.activeElement)?document.activeElement:null;
    const previousAction=focused?.dataset.harbor, previousValue=focused?.dataset.value;
    const cursor=focused?.selectionStart;
    const harbor=api.getHarbor();
    const pending=view.pending;
    const onMap=view.map||(!harbor.activeRun&&!harbor.receipt);
    root.innerHTML=`<section class="harbor">
      <nav aria-label="Điều hướng Làng Cảng Hải Âu" class="harbor-nav">
        ${action('compass','← La bàn','text-btn')}
        ${onMap?'':action('map','Bản đồ làng','text-btn')}
        ${action('lighthouse','Hải đăng Sáu Sắc','text-btn')}
      </nav>
      ${onMap?map(harbor,view,api.day()):harbor.receipt?receiptMarkup(harbor,harbor.receipt):work(harbor,view)}
      ${pending?`<div class="harbor-save-error" role="status"><p>${pending.reason==='stale_tab'
        ?'Tiến độ trên thiết bị đã thay đổi. Việc đang làm vẫn ở đây. Thử lưu lại khi bản đang mở khớp với bản trên thiết bị.'
        :'Chưa lưu được. Việc đang làm vẫn ở đây.'}</p>${action('retry','Thử lưu lại')}</div>`:''}
    </section>`;
    if (pending) {
      root.querySelectorAll('.harbor-intro button,.harbor-work button,.harbor-work input').forEach(control=>control.disabled=true);
      root.querySelector('[data-harbor="retry"]')?.focus();
      return;
    }
    const match=focus
      ? (focus==='heading'?root.querySelector('h1'):root.querySelector(`[data-harbor="${focus}"]`))
      : [...root.querySelectorAll('[data-harbor]')].find(el=>el.dataset.harbor===previousAction&&el.dataset.value===previousValue);
    if (match&&!match.disabled) {
      match.focus({preventScroll:!focus});
      if (previousAction==='amount'&&match.dataset.harbor==='amount'&&cursor!==null) match.setSelectionRange?.(cursor,cursor);
    }
  }

  function commit(command,after) {
    const result=api.commit(command);
    if (!result.ok) {
      view.pending={action:command,after,reason:result.reason};
      refresh();
      return;
    }
    view.pending=null;
    const harbor=api.getHarbor();
    view.feedback=after==='checked'&&harbor.activeRun?.phase==='work';
    if (after==='help') view.help=true;
    if (['started','begun'].includes(after)) {
      view.map=false;
      view.help=false;
    }
    const focus=after==='started'||after==='begun'||after==='checked'&&!view.feedback?'heading':
      after==='help'?'help':null;
    refresh(focus);
  }

  function saveDraft(draft,after) {
    commit({type:'draft',draft},after);
  }

  function move(piece,target) {
    const draft=api.getHarbor().activeRun.draft;
    saveDraft({...draft,answer:moveHarborPiece(draft.answer,piece,target),selected:null,target,valve:false});
  }

  function next() {
    const harbor=api.getHarbor();
    if (harbor.activeRun) {
      view.map=false;
      if (harbor.receipt) commit({type:'acknowledge'},'started');
      else refresh('heading');
    } else commit({type:'start'},'started');
  }

  function onClick(event) {
    const control=event.target.closest('[data-harbor]');
    if (!control||control.disabled||suppressClick) return;
    const type=control.dataset.harbor, value=control.dataset.value;
    if (type==='compass'||type==='lighthouse') {api.exit();return}
    if (type==='reward') {api.reward(value);return}
    if (type==='map') {view.map=true;refresh('heading');return}
    if (type==='place') {view.place=Number(value);refresh();return}
    if (type==='retry') {commit(view.pending.action,view.pending.after);return}
    if (view.pending) return;
    if (type==='next') {next();return}
    if (type==='begin') {commit({type:'begin'},'begun');return}
    if (type==='check') {commit({type:'check'},'checked');return}
    const harbor=api.getHarbor(),run=harbor.activeRun;
    if (!run?.draft) return;
    const draft={...run.draft}, spec=harborTask(run,harbor.cargoLots).spec;
    switch (type) {
      case 'piece': draft.selected=draft.selected===Number(value)?null:Number(value);break;
      case 'target':
        if (draft.selected!==null) {move(draft.selected,Number(value));return}
        draft.target=Number(value);
        break;
      case 'valve': draft.valve=!draft.valve;break;
      case 'month': draft.month+=Number(value);break;
      case 'answer': draft.answer=spec.kind==='calendar'?value:Number(value);break;
      case 'option': draft.answer=spec.labels[Number(value)];break;
      case 'hand': draft.target=Number(value);break;
      case 'hour': draft.answer=[(draft.answer[0]-1+Number(value)+12)%12+1,draft.answer[1]];break;
      case 'minute': draft.answer=[draft.answer[0],(draft.answer[1]+Number(value)*5+60)%60];break;
      case 'help':
        if (view.help||draft.helped) {view.help=!view.help;refresh('help');return}
        saveDraft({...draft,helped:true},'help');return;
      default: return;
    }
    saveDraft(draft);
  }

  function onInput(event) {
    if (event.target.dataset.harbor!=='amount'||view.pending) return;
    const answer=event.target.value.replace(/[^0-9]/g,'').slice(0,4);
    const draft=api.getHarbor().activeRun.draft;
    if (draft.answer!==answer) saveDraft({...draft,answer});
    else event.target.value=answer;
  }

  function onPointerDown(event) {
    suppressClick=false;
    const piece=event.target.closest('[data-harbor="piece"]');
    const diagram=event.target.closest('[data-scale],[data-clock]');
    if (event.button!==0||view.pending||(!piece&&!diagram)) return;
    drag={id:event.pointerId,piece:piece?Number(piece.dataset.value):null,diagram,x:event.clientX,y:event.clientY};
    (piece||diagram).setPointerCapture?.(event.pointerId);
  }

  function onPointerUp(event) {
    if (drag?.id!==event.pointerId) return;
    const pointer=drag;
    drag=null;
    if (pointer.diagram) {
      const {activeRun:run,cargoLots}=api.getHarbor();
      const {spec}=harborTask(run,cargoLots);
      const point=pointer.diagram.createSVGPoint();
      point.x=event.clientX;
      point.y=event.clientY;
      const {x,y}=point.matrixTransform(pointer.diagram.getScreenCTM().inverse());
      const draft={...run.draft};
      if (spec.kind==='clock') {
        if (Math.hypot(x-240,y-94)<12) return;
        const tick=(Math.round(Math.atan2(x-240,94-y)*6/Math.PI)+12)%12;
        draft.answer=draft.target===0?[tick||12,draft.answer[1]]:[draft.answer[0],tick*5];
      } else {
        const i=Math.max(0,Math.min(spec.count-1,Math.round((x-26)*(spec.count-1)/428)));
        draft.answer=spec.start+i*spec.step;
      }
      saveDraft(draft);
      return;
    }
    if (Math.hypot(event.clientX-pointer.x,event.clientY-pointer.y)<9) return;
    const target=document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-drop]');
    if (!target||!root.contains(target)) return;
    event.preventDefault();
    suppressClick=true;
    move(pointer.piece,Number(target.dataset.drop));
    // The pointer-generated click follows this event. Keep keyboard clicks available.
    setTimeout(()=>{suppressClick=false},0);
  }

  const onPointerCancel=()=>{drag=null};
  const listeners={click:onClick,input:onInput,pointerdown:onPointerDown,pointerup:onPointerUp,pointercancel:onPointerCancel};
  for (const [type,handler] of Object.entries(listeners)) root.addEventListener(type,handler);
  const useCompass=view.fromCompass;
  view.fromCompass=false;
  if (useCompass&&!view.pending) {
    const harbor=api.getHarbor();
    if (harborProgress(harbor)===36&&!harbor.activeRun) {
      view.map=true;
      refresh('heading');
    } else next();
  } else refresh('heading');
  return ()=>{for (const [type,handler] of Object.entries(listeners)) root.removeEventListener(type,handler)};
}
