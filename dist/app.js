import {adventureCandidate} from './adventure/state.js';
import {mountArchipelago} from './archipelago-ui.js';
import {validArchipelago} from './archipelago-state.js';
import {choiceQuestion} from './question-policy.js';
import {semesterQuestions,nextSemesterLesson,ensureSemester,markDisplayed,semesterBank,semesterDiagram,usableSemesterItem} from './semester.js';
import {EXPLORATION_MISSIONS, explorationMission, explorationRegion, completedShowcases, recordShowcase} from './island-exploration.js';
import {explorationResultMarkup} from './exploration-ui.js';
import {ProgressStore,IslandDraft} from './progress-store.js';
import {LOCAL_BACKUP_BYTES,readLocalBackup} from './local-backup.js';
import {submitQuestion} from './question-state.js';
import {validSession} from './session-validation.js';
import {acquireWriter} from './storage-writer.js';
const writer=await acquireWriter();
const progressStore=new ProgressStore({writer}),islandDraft=new IslandDraft();
import {parentWeeklyReport} from './parent-report.js';
import {activityHelp} from './activity-help.js';
import {recordCorrection} from './learning-history.js';
import {topics,topicBySkill,recordLearning,curriculumQuestions} from './curriculum.js';
import {curriculumLink,curriculumMarkup,parentLearningSummary,curriculumExplanation} from './curriculum-ui.js';
import {creditAnswer,validWorkshop,ORDERS} from './workshop.js';
import {mountIsland} from './island-builder.js';
import {mountHarbor} from './harbor-ui.js';
import {harborCandidate} from './harbor-state.js';
import {rewardName,unlockedToys,buildAccess,isToy,ISLAND_RULES,missionPassed} from './creative.js';
import {upgradeSession,replacementQuestion} from './learning-session.js';
import {worlds,levels,roundNames,stageKey,parseStage,nextStage,unlocked,rating,questStats,suggestedStage,finishQuest,questQuestion,stageQuestions} from './quests.js';
import {activityNames,activitySkills,ACTIVITY_FAMILIES,familyFor,activityQuestion,initialInteraction,isActivityCorrect,updateInteraction,renderActivity,practiceSet,remember,demonstrate} from './activities.js';
import {lessons,chapters,questionSet,makeQuestion,shuffle,rand} from './content.js';
import {gardenScene} from './art.js';
import {KEY,CURRENT_VERSION,fresh,validState,inspectStoredVersion,normalizeImport,localDate,award,finishTest,stars,mastered,weekDates,migrate} from './state.js';
import {REGIONS,MISSIONS,islandUnlocked,recordMission,markIslandDay,missionQuestions,missionForLesson,nextIslandMission,semesterMissionScore,SEMESTER_COUNT} from './island.js';
import {explorationEngine} from './exploration-engine.js';
import {islandMarkup,islandResultMarkup} from './island-ui.js';
import {bindSpeechButton,stopSpeech} from './speech.js';
import {scratchpadMarkup,mountScratchpad} from './scratchpad.js';
import {makeSpotErrorQuestion,spotErrorSet,validSpotError} from './bunny-tutor.js';
import {nextPlaceValueStep,placeValueHint,regroupHintFor} from './math-hints.js';
import {createFamilyRound,answerFamily,familyCoopMarkup} from './family-coop.js';
import {createPassport,formatPassport,pushVault,pullVault,vaultHistory,decryptState} from './sync.js';
import {passportSvg} from './qr-svg.js';
import {sceneSVG} from './island-scene.js';
import {trailProgressMarkup} from './trail-progress.js';
let trailPulse=false,unsavedStudyTicks=0;
let islandDispose=null,islandReturn=null,navObserver=null;
const newHarborView=()=>({map:false,place:null,help:false,feedback:false,pending:null,fromCompass:false});
let harborView=newHarborView();
function exportSnapshot(){
 return {...state,seconds:state.seconds+5*unsavedStudyTicks,island:islandDraft.snapshot(state.island)};
}
function activeWorld(island){
 return island.worlds.find(world=>world.id===island.activeWorldId);
}
function protectDraft(event){
 if(!islandDraft.dirty)return;
 event.preventDefault();
 event.returnValue=true;
}
function markDraftSaved(){
 if(!islandDraft.dirty)return;
 islandDraft.saved();
 refreshStorageNotice();
}
// A sound toggle or a lesson can be durable while the island is not. Keep the
// draft warning independent of the last operation, even after leaving the HUD.
function refreshStorageNotice(){
 const dirty=islandDraft.dirty;
 if(dirty)window.addEventListener('beforeunload',protectDraft);
 else window.removeEventListener('beforeunload',protectDraft);
 const note=document.querySelector('#storage-note');
 if(!note)return;
 note.hidden=!dirty&&!storageMessage;
 note.textContent=storageMessage;
 if(!dirty){
  const waiting=document.querySelector('#postcard-status[data-waiting]');
  if(waiting){delete waiting.dataset.waiting;waiting.textContent='Đã lưu đảo. Bây giờ có thể tạo mã.'}
  return;
 }
 const world=activeWorld(islandDraft.snapshot(state.island));
 const draft=document.createElement('div');
 draft.id='draft-notice';
 draft.innerHTML=`<strong>${esc(world?.name||'Đảo của bé')} chưa được lưu trên máy.</strong>
  Bản nháp chỉ còn trong thẻ này. Hãy lưu lại hoặc tải bản nháp trước khi đóng hay tải lại trang.
  <div class="lesson-actions"><button class="btn" id="draft-retry">Thử lưu lại</button>
  <button class="btn secondary" id="draft-export">Tải bản nháp</button></div>`;
 note.append(draft);
 draft.querySelector('#draft-retry').onclick=()=>{
  if(persistDraft())toast('Đã lưu công trình trên máy.');
 };
 draft.querySelector('#draft-export').onclick=exportProgress;
}
function persistDraft(){
 if(!islandDraft.dirty)return true;
 const island=structuredClone(islandDraft.snapshot(state.island));
 if(!save({...state,island})){
  toast('Chưa lưu được công trình. Hãy xuất bản nháp trước khi tiếp tục.');
  return false;
 }
 markDraftSaved();
 return true;
}
function exportProgress(){const blob=new Blob([JSON.stringify(exportSnapshot())],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`vuon-toan-${localDate()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);toast(blob.size>LOCAL_BACKUP_BYTES?'Đã tải bản sao đầy đủ. Tệp vượt 2 MB, hiện chưa thể nhập lại trong ứng dụng; hãy giữ tệp và liên hệ hỗ trợ.':'Đã tạo bản sao tiến độ và ba thế giới của bé.')}
function island(){shell(islandMarkup());const returnInfo=islandReturn;islandReturn=null;if(returnInfo?.worldId&&returnInfo.worldId!==state.island.activeWorldId){
 const result=writeStorage({...state,island:{...state.island,activeWorldId:returnInfo.worldId}});
 if(result.ok)state=result.state;
 if(writeLocked)return;
 }
 const editor=islandDraft.open(state.island);
 function saveEditor(){
  const ok=save({...state,island:structuredClone(editor)});
  if(ok)markDraftSaved();
  else{islandDraft.pending();refreshStorageNotice()}
  return ok;
 }
 islandDispose=mountIsland(document.querySelector('#creative-island'),editor,{creativeDirect:true,canWritePilot:()=>writer.owned&&!writeLocked&&!migrationPending,toggleSound:()=>{save({...state,sound:!state.sound});return state.sound},exit:()=>{page='home';render()},openWalk:!!returnInfo?.keepExploring,openBuild:!!returnInfo&&!returnInfo.workshop&&!returnInfo.explore&&!returnInfo.keepExploring,questReward:returnInfo?.questReward,specialCompleted:completedShowcases(state.island),openExploration:!!returnInfo?.explore,explorationRegion:returnInfo?.region,pendingMission:()=>state.session?.phase!=='result'?state.session?.islandMission:null,openWorkshop:!!returnInfo?.workshop,getWorkshop:()=>state.workshop,commitWorkshop,getArchipelago:()=>state.archipelago,openArchipelago,getProfile:()=>state,commitAdventure,getHarbor:()=>state.harbor,openHarbor,commitHarborReward:(world,next,kind)=>commitHarborReward(editor,world,next,kind),startLearning:()=>daily(true),canResumeLearning:()=>!!state.session&&state.session.phase!=='result'&&!state.session.islandMission,startPractice:(skill,level)=>startTrailPractice(skill,level),startTrailSkill:startTrailPractice,openParent:()=>openParentGate(()=>{page='parent';render();window.scrollTo(0,0)}),focusToy:returnInfo?.kind,focusReward:returnInfo?.reward,focusPlaced:!!returnInfo?.worldId,save:saveEditor,isDraftPending:()=>islandDraft.dirty,toast,confirm:confirmAction,startMission:startIslandMission,exportBackup:exportProgress,day:localDate,isSoundEnabled:()=>state.sound})}

function commitAdventure(command){
 if(islandDraft.dirty||migrationPending)return {ok:false,reason:'draft_pending'};
 const candidate=adventureCandidate(state,command,localDate());
 if(!candidate)return {ok:false,reason:'invalid'};
 const result=writeStorage(candidate,{keepView:true});
 if(result.ok)state=result.state;
 return result;
}

function openArchipelago(){
 if(!missionPassed(state.island,'m01')||!persistDraft())return;
 page='archipelago';render();window.scrollTo(0,0);
}
function archipelago(){
 shell('<div id="arch-root"></div>');
 islandDispose=mountArchipelago(document.querySelector('#arch-root'),{
  get:()=>state,day:localDate,exit:()=>exitHarbor({explore:true}),
  commit:next=>{
   if(!validArchipelago(next.archipelago,missionPassed(state.island,'m01')))return false;
   const result=writeStorage(next,{keepView:true});
   if(result.ok)state=result.state;
   return result.ok;
  }
 });
}

function openHarbor(){
 // Harbor can place a model in the world; don't overwrite a pending draft.
 if(!missionPassed(state.island,'m01')||!persistDraft())return;
 harborView.fromCompass=true;page='harbor';render();window.scrollTo(0,0);
}
function exitHarbor(options){
 islandReturn=options;page='island';render();window.scrollTo(0,0);
}
function harbor(){
 shell('<div id="harbor-root"></div>');
 islandDispose=mountHarbor(document.querySelector('#harbor-root'),{
  getHarbor:()=>state.harbor,day:localDate,commit:commitHarbor,
  exit:()=>exitHarbor({explore:true}),reward:kind=>exitHarbor({reward:kind,worldId:state.harbor.receipt?.worldId})
 },harborView);
}
function commitHarbor(command){
 // Harbor rewards may insert a model in the active world. Never commit an
 // older world under a draft, even if a stale callback reached this route.
 if(islandDraft.dirty)return {ok:false,reason:'draft_pending'};
 if(!missionPassed(state.island,'m01'))return {ok:false,reason:'locked'};
 const candidate=harborCandidate(state,command,localDate());
 if(!candidate)return {ok:false,reason:'invalid'};
 candidate.archipelago={...state.archipelago,recent:false};
 const result=writeStorage(candidate,{keepView:true});
 if(result.ok){
  state=result.state;
 }
 return result;
}
function commitHarborReward(editor,world,next,kind){
 const island=structuredClone({...editor,worlds:editor.worlds.map(item=>item===world?next:item)});
 const harbor={...state.harbor,rewardQueue:state.harbor.rewardQueue.filter(id=>id!==kind)};
 if(!save({...state,island,harbor}))return false;
 markDraftSaved();
 return true;
}

function commitWorkshop(next){if(migrationPending||writeLocked||!validWorkshop(next,state.island,state.harbor))return false;const result=writeStorage({...state,workshop:next});if(!result.ok)return false;state=result.state;const badge=document.querySelector('#pin-count');if(badge)badge.textContent=String(next.pins);return true}
function openWorkshop(){islandReturn={workshop:true};page='island';render();window.scrollTo(0,0)}

function curriculum(){
 shell(curriculumMarkup(state.learning,curriculumLevel,localDate(),curriculumScope,curriculumChapter));
 document.querySelectorAll('[data-curriculum-level]').forEach(b=>b.onclick=()=>{curriculumLevel=Number(b.dataset.curriculumLevel);curriculum()});
 document.querySelectorAll('[data-drill]').forEach(b=>b.onclick=()=>startCurriculum(b.dataset.drill,curriculumLevel));
 document.querySelectorAll('[data-curriculum-scope]').forEach(b=>b.onclick=()=>{curriculumScope=b.dataset.curriculumScope;curriculumChapter=-1;curriculum()});
 document.querySelector('#curriculum-chapter').onchange=e=>{curriculumChapter=Number(e.target.value);curriculum()};
 document.querySelector('[data-curriculum-auto]').onclick=()=>startCurriculum(null,curriculumLevel);
}
function startTrailPractice(skill,level){const topic=topicBySkill.get(skill);if(!topic)return false;const chosen=[1,2,3].includes(level)?Math.max(level,topic.minLevel):topic.minLevel;startCurriculum(skill,chosen,false,true);return true}
function startCurriculum(skill=null,level=1,dailyJourney=false,fromIsland=false){
 if(skill&&!topicBySkill.has(skill))return;
 replaceSession(()=>{
  const candidate=structuredClone(state),questions=curriculumQuestions(candidate.learning,skill,level,localDate(),candidate.recent);
  questions.forEach(q=>remember(candidate.recent,q));
  candidate.session=createSession(skill?topicBySkill.get(skill).id:topics.find(t=>t.skill===questions[0].skill).id);
  Object.assign(candidate.session,{phase:'practice',game:'curriculum',curriculum:{skill,level},...(dailyJourney?{dailyJourney:true}:{}),...(fromIsland?{fromIsland:true}:{}),questions});
  openStudy(candidate);
 });
}

function startIslandMission(id,requestedLesson){
 if(migrationPending){render();return}
 if(!islandUnlocked(state.island,id)){toast('Bé hoàn thành nhiệm vụ trước nhé!');return}
 if(state.session?.islandMission===id&&state.session.phase!=='result'&&(!requestedLesson||state.session.semesterLesson===requestedLesson)){if(state.archipelago.recent&&!save({...state,archipelago:{...state.archipelago,recent:false}}))return;page='study';render();return}
 replaceSession(()=>{
  const candidate=structuredClone(state);
  const lesson=explorationMission(id)?null:requestedLesson||nextSemesterLesson(candidate.island,id);
  const progress=lesson?ensureSemester(candidate):null;
  const questions=lesson?semesterQuestions(lesson,progress.seen):missionQuestions(id,candidate.recent);
  const launch=set=>{
    candidate.archipelago.recent=false;
    candidate.session=createSession(lesson||7);
    Object.assign(candidate.session,{phase:'practice',game:'island',islandMission:id,islandRulesVersion:ISLAND_RULES,buildProgress:0,questions:set});
    if(lesson){
      Object.assign(candidate.session,{semesterLesson:lesson,practiceOnly:false});
      markDisplayed(candidate.session,progress);
    }else set.forEach(q=>remember(candidate.recent,q));
    openStudy(candidate);
  };
  if(questions)launch(questions);
  else confirmAction('Tiếp tục ôn bài?','Có dạng đã hết câu mới. Bé sẽ gặp lại một số câu. Tự làm đúng 2/3 câu vẫn được mở khóa.',()=>launch(semesterQuestions(lesson,progress.seen,true)));
 });
}
function islandResult(s,heading){
 if(s.semesterLesson){
  const id=s.semesterLesson, progress=state.island.semester;
  const done=Object.values(progress.best).filter(score=>score>=2).length;
  const next=lessons.slice(0,SEMESTER_COUNT).find(l=>(progress.best[l.id]||0)<2);
  const earned=(s.islandRewards||[]).map(rewardName);
  shell('<div class="study">'+heading+`<section class="panel success"><p>Ôn học kỳ I · ${done}/${SEMESTER_COUNT} bài đạt</p><h1>Bài ${id} · ${esc(lessons[id-1].title)}</h1><p>${s.score}/3 câu tự làm đúng · ${s.practiceOnly?'Ôn lại câu cũ':s.score>=2?'Đã đạt mốc':'Cần tự đúng 2/3 câu để đạt mốc'}</p>${earned.length?`<p>🎁 Bé đã mở: ${earned.map(esc).join(', ')}</p>`:''}${next?`<button class="btn" id="island-replay">Ôn bài ${next.id} →</button>`:'<h2>Đã ôn đủ 36 bài!</h2>'}<button class="btn secondary" id="island-build">Về đảo</button></section></div>`);
  document.querySelector('#island-replay')?.addEventListener('click',()=>startIslandMission(missionForLesson(next.id).id,next.id));
  document.querySelector('#island-build').onclick=()=>{
    if(!save({...state,session:null}))return;
    // Finishing one review is not the same as unlocking the three-lesson project.
    islandReturn=buildAccess(state.island,state.harbor).materials.length
      ? {reward:s.islandRewards?.[0],kind:s.islandRewards?.find(isToy),...(s.islandRewards?.length?{questReward:'island'}:{})}
      : {keepExploring:true};
    page='island';render();
  };
  return;
 }
 const mission=explorationMission(s.islandMission);
 if(mission){
  shell('<div class="study">'+heading+explorationResultMarkup(s,state.island)+'</div>');
  document.querySelector('#island-replay').onclick=()=>startIslandMission(mission.id);
  const back=(reward=null)=>{
   if(!save({...state,session:null}))return;
   islandReturn=reward?{reward}:s.islandShowcase?{keepExploring:true,questReward:s.islandShowcase}:{explore:true,region:mission.region};
   page='island';render();
  };
  document.querySelector('#exp-return').onclick=()=>back();
  const build=document.querySelector('#island-build');
  if(build)build.onclick=()=>back(s.islandRewards[0]);
  return;
 }
 shell('<div class="study">'+heading+islandResultMarkup(s,state.island,REGIONS,MISSIONS)+'</div>');const m=s.islandMission,next=nextIslandMission(m);document.querySelector('#island-replay').onclick=()=>{startIslandMission(m)};const nextButton=document.querySelector('#island-next');if(nextButton)nextButton.onclick=()=>{startIslandMission(next.id)};document.querySelector('#island-build').onclick=()=>{if(!save({...state,session:null}))return;islandReturn={reward:s.islandRewards?.[0]||null,kind:s.islandRewards?.find(isToy)||null};page='island';render()}}
const app=document.querySelector('#app');let state=fresh(),migrationPending=false,originalProgress=null,rawBackupString=null,writeLocked=false,writeLockReason='',storageMessage='',page=globalThis.location&&new URLSearchParams(globalThis.location.search).get('view')!=='camp'?'island':'home',filter=-1,feedback='',selected=null,matchLeft=null,dialogAction=null,selectedWorld=null,selectedLevel=1,curriculumLevel=1,curriculumScope='core',curriculumChapter=-1,parentUnlockedUntil=0,familyRound=null,syncPassport=null,verifiedPassport=null;
function writeStorage(candidate,{keepView=false,replace=false}={}){
 if(migrationPending)return {ok:false,status:'error',reason:'migration_pending'};
 const staged=replace||!unsavedStudyTicks?candidate:{...candidate,seconds:candidate.seconds+unsavedStudyTicks*5};
 const result=progressStore.commit(staged,{locked:writeLocked,reason:writeLockReason,retry:keepView});
 if(result.ok){
  unsavedStudyTicks=0;
  if(replace){islandDraft.discard();verifiedPassport=null}
  writeLocked=false;writeLockReason='';rawBackupString=null;
  storageMessage='';
  refreshStorageNotice();
 }else if(result.status==='conflict'){
  writeLocked=true;writeLockReason=result.reason;
  if(result.reason==='corrupt')rawBackupString=result.raw;
  if(!keepView)render();
 }
 return result;
}
try{const {raw,inspected}=progressStore.open();if(inspected.status==='newer'){writeLocked=true;writeLockReason='newer_version'}else if(inspected.status==='corrupt'){writeLocked=true;writeLockReason='corrupt';rawBackupString=raw;storageMessage='Tiến độ trên thiết bị chưa đọc được. Dữ liệu gốc đang được giữ nguyên để phụ huynh tải xuống.'}else if(inspected.status==='known'){const loaded=inspected.parsed;state=migrate(loaded);const valid=validSession(state.session,state);if(!valid)state.session=null;const upgraded=valid?upgradeSession(state.session):false;if(writer.owned&&loaded.version!==state.version){originalProgress=raw;if(!save())migrationPending=true;else originalProgress=null}else if(writer.owned&&(upgraded||!valid))save()}}catch{writeLocked=true;writeLockReason='read_error';storageMessage='Safari chưa cho phép đọc tiến độ. Ứng dụng chuyển sang chế độ chỉ đọc để bảo vệ dữ liệu.'}
if(!writer.owned){writeLocked=true;writeLockReason=writer.reason}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function save(candidate=state){
 if(migrationPending||writeLocked)return false;
 const result=writeStorage(candidate);
 if(result.ok){state=result.state;return true}
 storageMessage=result.reason==='quota'
  ?'Trình duyệt không lưu được tiến độ. Hãy kiểm tra dung lượng và thử lại.'
  :result.status==='conflict'
   ?'Một thẻ khác đã cập nhật tiến độ. Hãy tải lại trước khi học tiếp để không ghi đè dữ liệu mới.'
   :'Không thể lưu an toàn. Tiến độ đã lưu vẫn được giữ nguyên.';
 refreshStorageNotice();
 return false;
}

// No changes leak from a rejected action into a later save or pagehide.
function changedSession(change){
 const session=structuredClone(state.session);
 change(session);
 const ok=save({...state,session});
 render();
 return ok;
}
function openStudy(candidate){
 if(!save(candidate))return false;
 page='study';feedback='';selected=null;matchLeft=null;
 render();window.scrollTo(0,0);
 return true;
}

function toast(text){const t=document.querySelector('#toast');t.textContent=text;t.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>t.classList.remove('show'),4000)}
function sound(){if(!state.sound)return;try{const C=window.AudioContext||window.webkitAudioContext;const c=new C(),o=c.createOscillator(),g=c.createGain();o.connect(g);g.connect(c.destination);o.frequency.setValueAtTime(660,c.currentTime);o.frequency.setValueAtTime(880,c.currentTime+.12);g.gain.setValueAtTime(.08,c.currentTime);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+.35);o.start();o.stop(c.currentTime+.36);o.onended=()=>c.close()}catch{}}
let speechDisposers=[];
function bindSpeech(text,selector='#speak-prompt',context='auto'){const button=document.querySelector(selector);if(button)speechDisposers.push(bindSpeechButton(button,text,{context}))}
function bindScratchpad(){const canvas=document.querySelector('#scratchpad');if(!canvas)return;const dispose=mountScratchpad(canvas);const clear=document.querySelector('#scratch-clear');if(clear)clear.onclick=()=>{const ctx=canvas.getContext?.('2d');ctx?.clearRect(0,0,canvas.width,canvas.height)};canvas._disposeScratchpad=dispose}
const currentLesson=()=>lessons.find(l=>!(state.results[l.id]?.best>=4))||lessons[0];
function nav(id,label,ico){const short={home:'Hôm nay',map:'Bài học',games:'Trò chơi',island:'Đảo',garden:'Vườn'};return `<button data-nav="${id}" aria-label="${label}" ${page===id?'aria-current="page"':''} class="${page===id?'active':''}"><span class="ico" aria-hidden="true">${ico}</span><span class="nav-label">${short[id]||label}</span></button>`}
function fitNavigation(){navObserver?.disconnect();if(!window.ResizeObserver)return;const bar=document.querySelector('.sidebar');navObserver=new window.ResizeObserver(()=>{if(window.matchMedia('(max-width: 850px)').matches)document.documentElement.style.setProperty('--bottom-nav-height',`${Math.ceil(bar.getBoundingClientRect().height)}px`)});navObserver.observe(bar)}
function shell(body){const storageNote='<div id="storage-note" role="status" class="storage-warning" hidden></div>';const islandStudy=page==='study'&&!!state.session?.islandMission;if(islandStudy){const w=state.island.worlds.find(w=>w.id===state.island.activeWorldId);body=`<div class="island-study-scene" aria-hidden="true">${sceneSVG(w,{running:true})}</div><div class="island-study-panel" role="region" aria-label="Nhiệm vụ đảo">${storageNote}${body}</div>`}stopSpeech();speechDisposers.forEach(dispose=>dispose());speechDisposers=[];if(islandDispose){islandDispose();islandDispose=null}app.innerHTML=`<div class="shell ${islandStudy?'island-study-shell':''}"><aside class="sidebar"><div class="brand"><img src="icon.svg" alt=""><div><strong>Vườn Toán</strong><small>Mỗi ngày một khám phá</small></div></div><nav class="nav" aria-label="Điều hướng chính">${nav('home','Hôm nay','⌂')}${nav('map','Bản đồ bài học','▦')}${nav('games','Sân chơi & cấp độ','✧')}${nav('island','Đảo khối vuông','▦')}${nav('garden','Khu vườn của bé','♧')}</nav><div class="side-note"><b>🌱 Mỗi ngày một chút giỏi hơn</b>Không cần vội, Thỏ Bông luôn ở đây học cùng bé!</div><button class="parent-link" data-nav="parent">⚙ &nbsp; Góc phụ huynh</button></aside><main class="main"><header class="topbar"><div class="crumb"><span class="mobile-brand">🌱 Vườn Toán</span><span class="desktop">Vườn Toán &nbsp; / &nbsp; <b>${{home:'Hôm nay',map:'Bản đồ bài học',games:'Sân chơi toán',island:'Đảo khối vuông',garden:'Khu vườn của bé',parent:'Góc phụ huynh',harbor:'Làng Cảng Hải Âu',study:'Cùng bé khám phá',curriculum:'Toán lớp 2 cả năm'}[page]}</b></span></div><div class="top-actions"><button class="pill pin-badge" data-workshop aria-label="Mở Xưởng máy">🔋 <span id="pin-count">${state.workshop.pins}</span> pin</button><span class="pill">⭐ <span>${stars(state)} ngôi sao</span></span><button class="sound" id="sound" aria-label="${state.sound?'Tắt':'Bật'} âm thanh" aria-pressed="${state.sound}">${state.sound?'♫':'♪'}</button><button class="avatar" data-nav="parent" aria-label="Góc phụ huynh">🐰</button><button class="text-btn" data-nav="parent" aria-label="Mở góc phụ huynh">⚙</button></div></header>${islandStudy?'':storageNote}${page==='study'?`<div class="pin-learning"><span>🔋 Còn ${3-state.workshop.remainder} câu tự đúng để có 1 pin chạy máy</span><button class="text-btn" data-workshop>Đến Xưởng máy →</button></div>`:''}<div id="rest-reminder" class="rest-reminder" hidden></div>${body}<div class="footer-note">Được lớn lên cùng bé, từng phép tính nhỏ. 🌿</div></main></div>`;bindCommon();fitNavigation();refreshStorageNotice()}
function openParentGate(onSuccess){if(Date.now()<parentUnlockedUntil){onSuccess();return}const a=rand(12,19),b=rand(3,6),answer=a*b,choices=shuffle([answer,answer+b,answer-b,answer+a,answer+1,answer-1]);const d=document.createElement('dialog');d.className='parent-gate';d.innerHTML=`<h2>Góc dành cho người lớn</h2><p>Chọn kết quả đúng: <strong>${a} × ${b} = ?</strong></p><div class="options">${choices.map(n=>`<button class="option" data-parent-answer="${n}">${n}</button>`).join('')}</div><button class="text-btn" id="cancel-parent">Quay lại</button><p role="status"></p>`;document.body.append(d);d.showModal?.();const close=()=>{if(d.close)d.close();else d.remove()};d.querySelector('#cancel-parent').onclick=close;d.querySelectorAll('[data-parent-answer]').forEach(button=>button.onclick=()=>{if(Number(button.dataset.parentAnswer)!==answer){d.querySelector('[role="status"]').textContent='Chưa đúng. Người lớn thử lại nhé.';return}parentUnlockedUntil=Date.now()+10*60*1000;close();onSuccess()});d.onclose=()=>d.remove()}
function bindCommon(){document.querySelectorAll('[data-workshop]').forEach(b=>b.onclick=openWorkshop);document.querySelectorAll('[data-nav]').forEach(b=>b.onclick=()=>{const go=()=>{stopSpeech();page=b.dataset.nav;feedback='';render();window.scrollTo(0,0)};if(b.dataset.nav==='parent')openParentGate(go);else go()});document.querySelector('#sound').onclick=()=>{if(save({...state,sound:!state.sound})){render();sound()}};document.querySelectorAll('[data-lesson]').forEach(b=>b.onclick=()=>start(Number(b.dataset.lesson)));document.querySelectorAll('[data-daily]').forEach(b=>b.onclick=daily);document.querySelectorAll('[data-resume]').forEach(b=>b.onclick=()=>{page='study';feedback='';render();window.scrollTo(0,0)})}
function lessonCard(l){const r=state.results[l.id];return `<button class="lesson-card" data-lesson="${l.id}"><span class="lesson-number">${r?.best>=4?'✓':String(l.id).padStart(2,'0')}</span><span class="lesson-text"><small>BÀI ${l.id} · ${r?.best>=4?'ĐẠT THỬ TÀI':r?'CÙNG ÔN LẠI':'10–15 PHÚT'}</small><b>${l.title}</b><small>${r?`Lần tốt nhất: ${r.best}/5 câu`:'Khám phá · Luyện tập · Thử tài'}</small></span><span class="arrow">→</span></button>`}
function week(){const dates=weekDates();return `<div class="week-card"><h3>Mỗi ngày một hạt mầm</h3><p>Một chút chăm chỉ, một vườn niềm vui.</p><div class="days">${dates.map((d,i)=>`<div class="day ${state.days.includes(d)?'done':''}">${['T2','T3','T4','T5','T6','T7','CN'][i]}<span aria-label="${d}: ${state.days.includes(d)?'đã học':'chưa học'}">${state.days.includes(d)?'✓':d===localDate()?'☀':'·'}</span></div>`).join('')}</div><div class="week-note">${state.days.includes(localDate())?'🌻 Hôm nay bé đã chăm vườn rồi!':'🌱 Học một bài hôm nay<br>để gieo hạt mầm đầu tiên nhé!'}</div></div>`}
function home(){const l=currentLesson(),pending=state.session&&state.session.phase!=='result',done=state.lastDaily===localDate(),starter=state.island.starterUnlocked||missionPassed(state.island,'m01');shell(`<section class="welcome"><div><div class="eyebrow">Chào mừng nhà thám hiểm nhỏ</div><h1>Hôm nay, mình học gì nhỉ? <span style="font-size:27px">☀️</span></h1><p>Cùng Thỏ Bông khám phá những điều thú vị trong toán học nhé!</p></div><span class="tag">Lớp 2 · Cả năm</span></section><section class="hero"><div class="hero-copy"><span class="hero-badge">✦ Một chút toán, thật nhiều niềm vui</span><h2>Mỗi bài toán nhỏ,<br>một mầm xanh lớn lên.</h2><p>${pending?'Thỏ Bông đã giữ chỗ cho bé. Mình tiếp tục chuyến khám phá còn dang dở nhé!':done?'Hôm nay xong rồi! Bé có thể nghỉ hoặc ghé đảo xây tiếp.':'Một chuyến đi 6 câu vừa sức, có những điều cần ôn và một điều mới để khám phá.'}</p><button class="btn" ${pending?'data-resume':done&&starter?'data-nav="island"':'data-daily'}>${pending?'Tiếp tục học':done&&starter?'Ghé đảo xây tiếp':done?'Chơi thêm 6 câu':'Khám phá 6 câu hôm nay'} <span>→</span></button>${done&&!pending&&starter?'<button class="text-btn" data-daily>Chơi thêm 6 câu</button>':'<button class="text-btn" data-nav="island">🧭 Vào đảo</button>'}<div class="hero-foot">◷ &nbsp; 6 câu &nbsp; · &nbsp; Bé có thể nghỉ bất cứ lúc nào</div></div>${gardenScene}</section><details class="today-more"><summary>Khám phá thêm: bản đồ, sân chơi và công trình</summary>${curriculumLink(state.learning)}<button class="quest-home-link" data-nav="games"><span>🗺️</span><div><b>72 chặng đang chờ bé phá đảo!</b><small>6 thế giới · 3 cấp độ · Câu hỏi mới mỗi lượt</small></div><strong>Khám phá →</strong></button><button class="island-home-link" data-nav="island"><span>🧱</span><div><b>Đảo phát minh kỳ quặc</b><small>Mở khối bằng toán · ${unlockedToys(state.island).length}/6 bộ đồ chơi · ${Object.values(state.island.missions).concat(Object.values(state.island.exploration||{})).filter(m=>m.completed).length}/${MISSIONS.length+EXPLORATION_MISSIONS.length} nhiệm vụ</small></div><strong>Xây tiếp →</strong></button><button class="workshop-home-link" data-workshop><span>⚙️</span><div><b>Xưởng máy kỳ quặc</b><small>Ghép thẻ lệnh · ${ORDERS.length} đơn đặt máy · ${state.workshop.pins} pin đã nạp</small></div><strong>Vào xưởng →</strong></button><section class="stats"><div class="stat"><div class="stat-icon">⭐</div><div><strong>${stars(state)} <span style="font-size:var(--text-small);font-weight:700">ngôi sao</span></strong><small>Từ những nỗ lực của bé</small></div></div><div class="stat"><div class="stat-icon">📖</div><div><strong>${mastered(state)}<span style="font-size:var(--text-small);color:var(--muted)"> / ${lessons.length}</span></strong><small>Bài đạt thử tài</small></div></div><div class="stat"><div class="stat-icon">🌱</div><div><strong>${state.days.length} <span style="font-size:var(--text-small);font-weight:700">ngày</span></strong><small>Chăm khu vườn toán học</small></div></div></section><div class="dashboard-bottom"><section><div class="section-head"><h2>Chuyến khám phá tiếp theo</h2><button class="text-btn" data-nav="map">Tất cả bài học →</button></div><div class="lesson-list">${lessons.slice(l.id-1,l.id+2).map(lessonCard).join('')}</div></section>${week()}</div></details>`)}
function map(){shell(`${curriculumLink(state.learning)}<div class="eyebrow">${lessons.length} BÀI HỌC · ${chapters.length} CHẶNG KHÁM PHÁ</div><h1>Bản đồ của nhà toán học</h1><p class="muted">Bé có thể chọn bất kỳ bài nào. Mỗi bước nhỏ đều đáng tự hào.</p><div class="filters"><button class="filter ${filter===-1?'active':''}" data-filter="-1">Tất cả</button>${chapters.map((c,i)=>`<button class="filter ${filter===i?'active':''}" data-filter="${i}">${c}</button>`).join('')}</div>${chapters.map((c,i)=>filter===-1||filter===i?`<h2 class="chapter-title">${['🌱','🌼','🧺','🌳','🔷','☀️','🏕️','🧩','🔢','🧮','🤖','📏','📊','🏆'][i]} Chặng ${i+1} · ${c}</h2><div class="map-grid">${lessons.filter(l=>l.chapter===i).map(lessonCard).join('')}</div>`:'').join('')}`);document.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{filter=Number(b.dataset.filter);map()})}
function games(){if(selectedWorld){worldMap();return}const stats=questStats(state.quests);shell(`${curriculumLink(state.learning)}<div class="eyebrow">6 THẾ GIỚI · 3 CẤP ĐỘ · 72 CHẶNG</div><div class="quest-header"><div><h1>Hành trình phá đảo 🌈</h1><p class="muted">Chọn một thế giới yêu thích. Mỗi chặng là 6 nhiệm vụ nhỏ!</p></div><div class="quest-total"><b>${stats.cleared}<span>/72</span></b><small>chặng đã chinh phục</small></div></div><div class="quest-guide"><span>🌱 Khởi đầu</span><i>→</i><span>🌼 Khám phá</span><i>→</i><span>🏆 Chinh phục</span><p>Chạm chọn ở mọi cấp: tính trực tiếp → vận dụng một bước → suy luận. Tự làm đúng 4/6 câu để mở chặng tiếp theo.</p></div><div class="world-grid">${worlds.map(w=>{const p=questStats(state.quests,w.id);return `<button class="world-card ${w.color}" data-world="${w.id}"><div class="world-art"><span>${w.icon}</span><div class="world-spark">✦</div></div><div class="world-copy"><small>${p.cleared===12?'🏅 ĐÃ PHÁ ĐẢO':'12 CHẶNG · 3 CẤP ĐỘ'}</small><h2>${w.name}</h2><p>${w.subtitle}</p><div class="world-progress"><span style="width:${p.cleared/12*100}%"></span></div><div class="world-bottom"><span>${p.cleared}/12 chặng</span><span>⭐ ${p.stars}/36</span><b>Khám phá →</b></div></div></button>`}).join('')}</div><section class="panel quest-free"><div><h2>Muốn luyện tự do một chút?</h2><p class="muted">Chọn trò chơi không cần mở khóa. Bé có thể dùng gợi ý thoải mái.</p></div><div class="filters">${[['ten','🥕 Khay chục'],['line','🐾 Tia số'],['shop','🧺 Cửa hàng'],['shape','🔷 Ghép hình'],['time','🕰️ Đồng hồ'],['place1000','🧱 Ghép số 1.000'],['regroup1000','🔄 Đổi hàng'],['groups','● Nhân chia nhóm'],['wallet','💵 Ví tiền'],['clock15','🕒 Giờ một phần tư'],['match','🧩 Ghép đôi'],['bunny','🐰 Sửa bài giúp Thỏ'],['family','👨‍👩‍👧 Chơi cùng gia đình']].map(([id,label])=>`<button class="filter" data-free="${id}">${label}</button>`).join('')}</div></section>`);document.querySelectorAll('[data-world]').forEach(b=>b.onclick=()=>{selectedWorld=b.dataset.world;selectedLevel=parseStage(suggestedStage(state.quests,selectedWorld)).level;render();window.scrollTo(0,0)});document.querySelectorAll('[data-free]').forEach(b=>b.onclick=()=>idFamilyOrGame(b.dataset.free))}
function idFamilyOrGame(id){if(id==='family'){familyRound=createFamilyRound();page='family';render();return}startGame(id)}
function worldMap(){const w=worlds.find(w=>w.id===selectedWorld);if(!w){selectedWorld=null;games();return}const stats=questStats(state.quests,w.id);shell(`<button class="text-btn" id="all-worlds">← Tất cả thế giới</button><section class="world-banner ${w.color}"><div><div class="eyebrow">${stats.cleared===12?'ĐÃ PHÁ ĐẢO':'HÀNH TRÌNH CỦA BÉ'}</div><h1>${w.name}</h1><p>${w.subtitle}</p><span class="pill">${stats.cleared}/12 chặng &nbsp; · &nbsp; ⭐ ${stats.stars}/36</span></div><span class="world-mascot">${w.icon}</span></section><div class="level-tabs" role="group" aria-label="Chọn cấp độ">${levels.map(l=>`<button class="level-tab ${selectedLevel===l.id?'active':''}" data-level="${l.id}" aria-pressed="${selectedLevel===l.id}"><span>${l.icon}</span><b>Cấp ${l.id} · ${l.name}</b><small>${w.goals[l.id-1]}</small></button>`).join('')}</div><div class="stage-grid">${Array.from({length:4},(_,i)=>{const key=stageKey(w.id,selectedLevel,i+1),r=state.quests[key],open=unlocked(state.quests,key),n=r?rating(r.best):0;return `<button class="stage-card ${i===3?'badge-stage':''} ${open?'':'locked'}" data-stage="${key}" ${open?'':'disabled'}><span class="stage-icon">${open?(i===3?'🏅':r?.best>=4?'🌟':['🌱','🗝️','🌉'][i]):'🔒'}</span><small>CHẶNG ${i+1}${i===3?' · THỬ THÁCH':''}</small><h3>${roundNames[i]}</h3><div class="stage-stars" aria-label="${n} trên 3 sao">${'★'.repeat(n)}<span>${'☆'.repeat(3-n)}</span></div><p>${r?`Tốt nhất: ${r.best}/6 câu tự làm đúng`:'6 nhiệm vụ · 2 lượt ngắn'}</p><b>${!open?'Đạt 4/6 câu ở chặng trước':r?.best>=4?'Chơi lại để nâng sao →':'Bắt đầu khám phá →'}</b></button>`}).join('')}</div><div class="quest-rules"><b>⭐ Hoàn thành · ⭐⭐ Tự làm đúng 4–5 câu · ⭐⭐⭐ Tự làm đúng cả 6</b><p>Gợi ý luôn sẵn sàng. Câu có gợi ý hoặc cần thử lại không tính là tự làm đúng. Chơi lại chỉ cộng thêm sao khi vượt thành tích cũ.</p></div><div class="panel badge-preview"><span>${stats.cleared===12?'🏆':'🎖️'}</span><div><h3>${w.badge}</h3><p>${stats.cleared===12?'Bé đã vượt qua cả 12 chặng của thế giới này!':'Vượt qua 12 chặng để nhận huy hiệu thế giới.'}</p></div></div>`);document.querySelector('#all-worlds').onclick=()=>{selectedWorld=null;render()};document.querySelectorAll('[data-level]').forEach(b=>b.onclick=()=>{selectedLevel=Number(b.dataset.level);render()});document.querySelectorAll('[data-stage]').forEach(b=>b.onclick=()=>startQuest(b.dataset.stage))}
function startQuest(key){
 if(!unlocked(state.quests,key)){toast('Mình hoàn thành chặng trước nhé!');return}
 if(state.session?.questId===key&&state.session.phase!=='result'){page='study';render();return}
 replaceSession(()=>{
  const stage=parseStage(key),recent=structuredClone(state.recent);
  const session={...createSession(7),phase:'practice',game:stage.world,questId:key,questRecorded:false,questions:stageQuestions(key,recent)};
  openStudy({...state,recent,session});
 });
}
function questResult(s,heading){if(!state.quests[s.questId]){if(!save({...state,session:null}))return;page='games';render();return}const stage=parseStage(s.questId),w=worlds.find(w=>w.id===stage.world),record=state.quests[s.questId],n=rating(s.score),nextKey=nextStage(s.questId),canNext=nextKey&&unlocked(state.quests,nextKey),worldDone=questStats(state.quests,w.id).cleared===12;shell(`<div class="study">${heading}<div class="panel success"><div class="big">${s.score>=4?'🏆':'🌱'}</div><div class="eyebrow">${w.name} · CẤP ${stage.level} · CHẶNG ${stage.round}</div><h1>${s.score===6?'Trọn vẹn 3 ngôi sao!':s.score>=4?'Bé đã vượt qua chặng này!':'Bé đã hoàn thành một chuyến khám phá!'}</h1><div class="stage-stars result-stars">${'★'.repeat(n)}<span>${'☆'.repeat(3-n)}</span></div><div class="score">${s.score}<span style="font-size:22px">/6 câu tự làm đúng</span></div><p>${s.score>=4?(worldDone?'Huy hiệu “'+w.badge+'” đã vào bộ sưu tập của bé!':canNext?'Chặng tiếp theo đã mở. Bé muốn tiếp tục hay nghỉ một chút?':'Bé đã hoàn thành cấp độ này!'):'Mình ôn thêm rồi thử lại nhé. Chỉ cần tự làm đúng 4 câu để mở chặng tiếp theo.'}</p><p class="muted">Tốt nhất: ${record.best}/6 · ${s.questStarsGained?`Thêm ${s.questStarsGained} sao vào khu vườn!`:'Các ngôi sao đã nhận vẫn được giữ nguyên.'}${s.islandDayMarked?' 🌻 Bé đã học hôm nay.':''}</p><div class="lesson-actions"><button class="btn secondary" id="quest-replay">Chơi lại với câu hỏi mới</button>${canNext?'<button class="btn" id="quest-next">Chặng tiếp theo →</button>':''}<button class="btn secondary" id="quest-map">Về bản đồ thế giới</button></div></div></div>`);document.querySelector('#quest-replay').onclick=()=>{startQuest(stage.key)};if(canNext)document.querySelector('#quest-next').onclick=()=>{startQuest(nextKey)};document.querySelector('#quest-map').onclick=()=>{if(!save({...state,session:null}))return;selectedWorld=w.id;selectedLevel=stage.level;page='games';render()}}
function garden(){const n=state.days.length,st=stars(state);const gifts=[['🌱','Mầm xanh đầu tiên',n>=1,'Hoàn thành bài học trong 1 ngày'],['🌼','Bông hoa chăm chỉ',n>=3,'Học vào 3 ngày khác nhau'],['🌻','Nắng vàng của bé',n>=7,'Học vào 7 ngày khác nhau'],['🥕','Vườn cà rốt',st>=24,'Sưu tầm 24 ngôi sao'],['🌳','Cây tri thức',mastered(state)>=12,'Nắm vững 12 bài học'],['🏡','Ngôi nhà toán học',mastered(state)>=36,'Đạt 36 bài thử tài']];shell(`<div class="eyebrow">MỖI NỖ LỰC ĐỀU NỞ HOA</div><h1>Khu vườn của bé 🌿</h1><section class="quest-badges">${worlds.map(w=>{const n=questStats(state.quests,w.id).cleared;return `<div class="quest-badge ${n===12?'earned':''}"><span>${w.icon}</span><b>${w.badge}</b><small>${n===12?'🏅 Đã phá đảo':n+'/12 chặng'}</small></div>`}).join('')}</section><p class="muted">${st} ngôi sao và ${n} ngày khám phá. Nghỉ một ngày cũng không mất phần thưởng đâu!</p><div class="garden">${gifts.map(([ico,title,on,desc])=>`<div class="plant ${on?'':'locked'}"><div class="emoji">${ico}</div><h3>${title}</h3><p>${desc}</p><span class="tag">${on?'✓ Bé đã nhận được':'Đang chờ bé khám phá'}</span></div>`).join('')}</div>`)}
function createSession(id,dailyMode=false){return {lesson:id,phase:'intro',index:0,questions:[],score:0,answered:false,wrong:false,matched:[],daily:dailyMode,game:null,engine:2,context:'garden',interaction:null,attempts:0,hintLevel:0,usedHint:false,needsRepair:false,isRepair:false,halfway:false,spotPhase:'find-bug',spotFoundStep:null}}
function confirmAction(title,body,action){dialogAction=action;const d=document.createElement('dialog');d.innerHTML=`<h2>${esc(title)}</h2><p>${esc(body)}</p><div class="lesson-actions"><button class="btn secondary" id="cancel-dialog">Quay lại</button><button class="btn" id="confirm-dialog">Đồng ý</button></div>`;document.body.append(d);d.showModal?.();d.querySelector('#cancel-dialog').onclick=()=>d.close();d.querySelector('#confirm-dialog').onclick=()=>{d.close();return action()};d.onclose=()=>d.remove()}
function replaceSession(action){if(state.session&&state.session.phase!=='result')confirmAction('Bắt đầu hoạt động mới?','Bài đang làm sẽ bắt đầu lại nếu bé quay lại sau. Kết quả và phần thưởng đã nhận vẫn được giữ.',action);else action()}
function start(id){if(state.session?.lesson===id&&!state.session.game){page='study';render();return}replaceSession(()=>openStudy({...state,session:createSession(id)}))}
function daily(fromIsland=false){if(state.session&&state.session.phase!=='result'){page='study';render();return}startCurriculum(null,1,state.lastDaily!==localDate(),fromIsland===true)}
async function startGame(skill){const {makeMatch}=await import('./content.js');replaceSession(()=>{const recent=structuredClone(state.recent);let questions;if(skill==='match'){const candidates=[...new Set(['number','add20','sub20','terms',...Object.keys(state.learning.skills)])].filter(s=>makeMatch(s).type==='match');questions=Array.from({length:8},(_,i)=>makeMatch(candidates[i%candidates.length]))}else if(skill==='bunny')questions=spotErrorSet(6);else questions=practiceSet({skill:activitySkills[skill]||skill,minLevel:skill==='clock15'?3:1},8,recent,activityNames[skill]?skill:null,{freeplay:true});openStudy({...state,recent,session:{...createSession(7),phase:'practice',game:skill,questions}})})}
function transition(phase,candidate=structuredClone(state)){const s=candidate.session;s.phase=phase;s.index=0;s.score=0;s.answered=false;s.pinCredited=false;s.learningRecorded=false;s.learningDay=null;s.learningKey=null;s.wrong=false;s.matched=[];feedback='';selected=null;Object.assign(s,{interaction:null,attempts:0,hintLevel:0,usedHint:false,needsRepair:false,isRepair:false,halfway:false});s.questions=phase==='practice'?practiceSet(lessons[s.lesson-1],8,candidate.recent):phase==='test'?questionSet(lessons[s.lesson-1],5,false,state.results[s.lesson]?.attempts||0):[];if(!save(candidate)){render();return false}render();window.scrollTo(0,0);return true}
function study(){const s=state.session;if(!s){page='home';home();return}const l=lessons[s.lesson-1];const trailProgress=trailProgressMarkup(s,trailPulse);trailPulse=false;const phaseNames={review:'Khởi động',intro:'Khám phá',practice:s.game?'Vui chơi':'Luyện tập',test:'Thử tài',result:'Hoàn thành'};const heading=`<div class="study-head"><button class="back" data-nav="${s.islandMission||s.fromIsland?'island':'home'}" aria-label="${s.islandMission||s.fromIsland?'Tạm dừng và về đảo':'Tạm dừng và về trang chủ'}">←</button><div class="progress" aria-label="Tiến độ hoạt động"><span style="width:${s.questions.length?(s.index/s.questions.length*100):s.phase==='result'?100:10}%"></span></div><small>${s.questions.length?`${Math.min(s.index+1,s.questions.length)}/${s.questions.length}`:'🌱'}</small></div><div class="steps">${['review','intro','practice','test'].filter(x=>s.daily||x!=='review').map(x=>`<span class="${s.phase===x?'on':''}">${phaseNames[x]}</span>`).join('')}</div>${trailProgress}`;
if(s.phase==='intro'){shell(`<div class="study">${heading}<div class="panel"><div class="eyebrow">BÀI ${l.id} · ${chapters[l.chapter]}</div><h1>${l.title}</h1><p>${l.goal}</p><button class="text-btn" id="speak-prompt">🔊 Nghe ví dụ</button><div class="example"><div class="math">${l.example}</div><ol>${l.steps.map(x=>`<li>${x}</li>`).join('')}</ol></div><div class="tip">💡 <b>Thỏ Bông mách bé:</b> ${l.tip}</div><div class="lesson-actions"><button class="btn secondary" data-nav="home">Để lát học tiếp</button><button class="btn" id="practice">Mình hiểu rồi, thử nhé! →</button></div></div></div>`);bindSpeech(`${l.goal}. ${l.example}. ${l.steps.join('. ')}`);document.querySelector('#practice').onclick=()=>transition('practice');return}
if(s.phase==='result'&&s.questId){questResult(s,heading);return}if(s.phase==='result'&&s.islandMission){islandResult(s,heading);return}if(s.phase==='result'){const good=s.score>=4;shell(`<div class="study">${heading}<div class="panel success"><div class="big">${s.game?'🎈':good?'🌻':'🌱'}</div><div class="eyebrow">${s.game?'Chơi vui, học thêm điều mới':'Một nỗ lực thật đáng khen'}</div><h1>${s.game?'Bé đã hoàn thành trò chơi!':good?'Bé làm tốt lắm!':'Mầm xanh đang lớn lên!'}</h1><p>${s.game?'Mỗi lần luyện tập là một lần tự tin hơn.':good?'Bé làm tốt lượt thử tài này. Hôm khác ôn lại để nhớ lâu nhé!':'Mình cùng xem lại ví dụ và thử lần nữa nhé. Không cần vội đâu!'}</p><div class="score">${s.score}<span style="font-size:23px"> / ${s.game?s.total:5} câu tự làm đúng</span></div><p class="muted">${s.game?'Kết quả trò chơi không thay đổi điểm kiểm tra.':s.newReward?'⭐ Bé nhận thêm 5 ngôi sao hoàn thành bài!':'Phần thưởng bài này đã nằm trong vườn của bé rồi.'}</p><div class="lesson-actions"><button class="btn secondary" id="retry">${s.curriculum?'Khám phá 6 câu tiếp theo':s.game?'Chơi thêm lượt nữa':'Ôn lại bài học'}</button>${s.dailyJourney&&state.island.starterUnlocked?'<button class="btn" id="daily-finish-build">🌱 Xây trên đảo</button>':''}<button class="btn ${s.dailyJourney&&state.island.starterUnlocked?'secondary':''}" id="finish">Nghỉ và về ${s.fromIsland?'đảo':'Hôm nay'} →</button></div></div></div>`);document.querySelector('#retry').onclick=()=>{if(s.game){const g=s.game,c=s.curriculum;if(c)startCurriculum(c.skill,c.level,false,s.fromIsland);else startGame(g)}else transition('intro')};const finishBuild=document.querySelector('#daily-finish-build');if(finishBuild)finishBuild.onclick=()=>{islandReturn={reward:'grass',...(s.score>=4?{questReward:'daily'}:{})};page='island';render();window.scrollTo(0,0)};document.querySelector('#finish').onclick=()=>{if(!save({...state,session:null}))return;if(s.fromIsland&&s.score>=4)islandReturn={keepExploring:true,questReward:s.curriculum.skill||'daily'};page=s.fromIsland?'island':'home';render()};return}
if(s.halfway){renderBreak(s,heading);return}const q=s.questions[s.index];if(q?.type==='activity'){renderInteractive(s,q,heading);return}if(q?.type==='spot-error'&&(s.spotPhase||'find-bug')==='find-bug'){renderSpotError(s,q,heading);return}if(!q){transition(s.phase==='review'?'intro':s.phase==='practice'?'test':'result');return}if(s.retryMessage)feedback=s.retryMessage;const answered=s.answered;let answerUI='';if(q.type==='match'){answerUI=`<div class="match-grid"><div class="match-col">${q.pairs.map((p,i)=>`<button class="match-btn ${s.matched.includes(p.id)?'matched':''} ${matchLeft===i?'selected':''}" data-left="${i}" ${s.matched.includes(p.id)||answered?'disabled':''}>${esc(p.label)}</button>`).join('')}</div><div class="match-col">${q.right.map((a,i)=>`<button class="match-btn ${s.matched.some(id=>q.pairs.find(p=>p.id===id).answer===a)?'matched':''}" data-right="${i}" ${s.matched.some(id=>q.pairs.find(p=>p.id===id).answer===a)||answered?'disabled':''}>${esc(a)}</button>`).join('')}</div></div>`}else{answerUI=`<div class="options">${q.choices.map((a,i)=>`<button class="option ${answered&&a===q.answer?'correct':''} ${answered&&selected===a&&a!==q.answer?'wrong':''}" data-answer="${i}" ${answered?'disabled':''}>${esc(a)}</button>`).join('')}</div>`}
shell(`<div class="study">${heading}<div class="panel"><div class="eyebrow">${s.isRepair?'CÙNG THỬ MỘT CÂU TƯƠNG TỰ':s.semesterLesson?`HỌC KỲ I · BÀI ${s.semesterLesson}/${SEMESTER_COUNT} · CÂU ${s.index+1}/3`:s.curriculum?`CHUYẾN KHÁM PHÁ · CÂU ${s.index+1}/${s.questions.length} · MỨC ${q.level}`:s.islandMission?`ĐẢO KHỐI VUÔNG · CÔNG TRÌNH ${MISSIONS.findIndex(m=>m.id===s.islandMission)+1}/${MISSIONS.length} · CÂU ${s.index+1}/3`:s.questId?`CẤP ${parseStage(s.questId).level} · CHẶNG ${parseStage(s.questId).round} · NHIỆM VỤ ${s.index+1}/6`:s.game?'SÂN CHƠI TOÁN':`BÀI ${l.id}`} · ${phaseNames[s.phase]} ${s.phase==='test'?'· 4/5 câu để đạt lượt này':''}</div>${q.type==='spot-error'?`<h2 class="question-title">${esc(q.problemText)}</h2><p>Bé đã tìm ra bước ${q.bugStepIndex+1}: ${esc(q.bunnySteps[q.bugStepIndex])}</p><p>Chọn kết quả đúng sau khi sửa nhé.</p>`:`<h2 class="question-title">${esc(q.prompt)}</h2>`}<button class="text-btn" id="speak-prompt">🔊 Nghe đề</button><p class="muted">👆 Chạm chọn đáp án đúng nhé!</p>${s.islandMission?`<div class="island-quest-build" aria-label="Tiến độ công trình ${s.buildProgress||0} trên 3">${[0,1,2].map(i=>`<span class="${i<(s.buildProgress||0)?'built':''}">🧱</span>`).join('')}</div>`:''}${semesterDiagram(q)}${q.visual?`<div class="visual">${q.visual}</div>`:''}${answerUI}${scratchpadMarkup()}<div aria-live="polite">${answered?`<div class="feedback ${s.wrong?'retry':''}"><b>${s.wrong?'🌱 Mình cùng xem cách làm nhé.':'✨ Chính xác, bé giỏi lắm!'}</b><br>${q.explanation}</div>`:feedback?`<div class="feedback retry">${feedback}</div>`:''}</div><div class="lesson-actions"><button class="text-btn" id="hint" ${answered||s.phase==='test'?'disabled':''}>💡 Cho bé một gợi ý</button>${answered?'<button class="btn" id="next">Tiếp tục →</button>':'<span class="muted" style="font-size:var(--text-small);align-self:center">Cứ thong thả suy nghĩ nhé!</span>'}</div></div></div>`);bindSpeech(q.problemText||q.prompt,'#speak-prompt',q.family==='clock15'||/clock/.test(q.skill)?'time':'auto');bindScratchpad();
document.querySelectorAll('[data-answer]').forEach(b=>b.onclick=()=>answer(q.choices[Number(b.dataset.answer)]));
const hintButton=document.querySelector('#hint');
const step=nextPlaceValueStep(q,s.hintLevel);
if(step?.exhausted)hintButton.disabled=true;
if(!hintButton.disabled)hintButton.onclick=()=>changedSession(session=>{
 session.usedHint=true;
 session.hintLevel=step?.level??((session.hintLevel||0)+1);
 session.retryMessage='🐰 '+hintFor(q,session);
});
if(answered)document.querySelector('#next').onclick=next;
document.querySelectorAll('[data-left]').forEach(b=>b.onclick=()=>{matchLeft=Number(b.dataset.left);render()});
document.querySelectorAll('[data-right]').forEach(b=>b.onclick=()=>{
 if(matchLeft===null){toast('Chọn một thẻ bên trái trước nhé!');return}
 const candidate=structuredClone(state),session=candidate.session;
 if(q.pairs[matchLeft].answer===q.right[Number(b.dataset.right)]){
  session.matched.push(q.pairs[matchLeft].id);
  if(session.matched.length===q.pairs.length){answer('matched',candidate);return}
  if(!save(candidate))return;
  matchLeft=null;feedback='✨ Một đôi bạn đã tìm thấy nhau!';
  sound();render();
 }else if(s.engine===2&&!s.legacy){
  session.questions[session.index].explanation=q.pairs.map(p=>p.label+' → '+p.answer).join('; ');
  answer('__wrong__',candidate);
 }else{
  session.wrong=true;
  candidate.mistakes[q.skill]=(candidate.mistakes[q.skill]||0)+1;
  if(!save(candidate))return;
  feedback='🌱 Chưa khớp rồi. Hãy tính lại thẻ bên trái và chọn bạn khác nhé.';
  render();
 }
});
}
function renderSpotError(s,q,heading){shell(`<div class="study">${heading}<div class="panel bunny-tutor"><div class="eyebrow">SỬA BÀI GIÚP THỎ · CÂU ${s.index+1}/${s.questions.length}</div><h2 class="question-title">${esc(q.problemText)}</h2><p>${esc(q.prompt)}</p><button class="text-btn" id="speak-prompt">🔊 Nghe đề</button><div class="bunny-steps">${q.bunnySteps.map((step,i)=>`<button class="bunny-step" data-bug-step="${i}"><b>Bước ${i+1}</b>${esc(step)}</button>`).join('')}</div>${s.retryMessage?`<div class="feedback retry">${esc(s.retryMessage)}</div>`:''}<button class="text-btn" id="hint">💡 Gợi ý một bước</button></div></div>`);bindSpeech(q.problemText+'. '+q.prompt+'. '+q.bunnySteps.map((step,i)=>'Thỏ viết bước '+(i+1)+': '+step).join('. '));document.querySelectorAll('[data-bug-step]').forEach(button=>button.onclick=()=>{const candidate=structuredClone(state),s=candidate.session;const k=Number(button.dataset.bugStep);if(k===q.bugStepIndex){s.spotPhase='pick-fix';s.spotFoundStep=k;s.retryMessage='';save(candidate);render();return}if(k===2){s.retryMessage='🐰 Đáp số cuối bị sai do một bước tính ở trên. Bé tìm bước sai đầu tiên nhé!';save(candidate);render();return}s.wrong=true;s.usedHint=true;s.attempts=(s.attempts||0)+1;candidate.mistakes[q.skill]=(candidate.mistakes[q.skill]||0)+1;if(s.attempts>=2){s.spotPhase='pick-fix';s.spotFoundStep=q.bugStepIndex;s.needsRepair=!s.isRepair;s.retryMessage=`Dòng bị nhầm là Bước ${q.bugStepIndex+1}. Giờ mình chọn lại kết quả đúng nhé!`}else s.retryMessage='Bước này Thỏ làm đúng rồi. '+q.hints[0];save(candidate);render()});document.querySelector('#hint').onclick=()=>{const candidate=structuredClone(state),s=candidate.session;s.usedHint=true;s.retryMessage=q.hints[Math.min(s.hintLevel||0,q.hints.length-1)];s.hintLevel=(s.hintLevel||0)+1;save(candidate);render()}}
function hintFor(q,session=state.session){if(q.family==='exploration')return explorationEngine(q).hint(q,session?.hintLevel||1);if(q.hints)return q.hints[Math.min(Math.max(0,(session.hintLevel||1)-1),q.hints.length-1)];const placeHint=placeValueHint(q,session?.hintLevel);if(placeHint)return placeHint;const numbers=q.prompt.match(/\d+/g)||[];if(q.prompt.includes('+'))return `Hãy tách ${numbers[1]||'số thứ hai'} để làm đầy chục trước, rồi cộng phần còn lại.`;if(q.prompt.includes('−'))return `Bắt đầu từ ${numbers[0]||'số lớn'}, bớt từng phần rồi kiểm tra bằng phép cộng.`;return `Đọc lại yêu cầu: ${esc(q.prompt)}. Chỉ chọn dữ kiện cần tìm; có thể đếm hoặc vẽ ra giấy.`}
function answer(a,candidate=structuredClone(state)){
 const s=candidate.session;if(s.answered)return;const q=s.questions[s.index];const correct=a===q.answer;
 recordLearning(candidate.learning,s,q,correct,localDate(),candidate.learningHistory);recordCorrection(candidate.learningHistory,s,q,correct);
 const outcome=submitQuestion(s,correct);Object.assign(s,outcome.session);let earnedPin=false;
 if(q.family==='exploration'&&q.data.mode==='journey'&&outcome.independent)s.featuredCorrect=true;
 if(!correct)candidate.mistakes[q.skill]=(candidate.mistakes[q.skill]||0)+1;
 if(outcome.retry){
  s.retryMessage=outcome.hintExhausted?'🌱 Chưa đúng rồi. Bé thử chọn đáp án khác nhé!':
   '🌱 Mình thử lại nhé. '+(regroupHintFor(q,q.type==='activity'?s.interaction?.value:a)||hintFor(q,s));
  save(candidate);render();return;
 }
 if(correct){
  if(q.type==='activity'&&!candidate.seenActivities.includes(q.family))candidate.seenActivities.push(q.family);
  const creditSession={...s,answered:false};earnedPin=creditAnswer(candidate.workshop,creditSession,true,q.type==='spot-error'?2:1);s.pinCredited=creditSession.pinCredited;
  if(s.islandMission)s.buildProgress=Math.min(3,(s.buildProgress||0)+1);
  if(!s.wrong&&!s.usedHint)candidate.mistakes[q.skill]=Math.max(0,(candidate.mistakes[q.skill]||0)-1);
 }
 if(!save(candidate)){render();return}
 selected=a;matchLeft=null;trailPulse=!!(s.fromIsland&&outcome.independent);if(correct)sound();render();
 // A fixed toast would cover the explanation or the next action on small phones.
 if(earnedPin){
  const reward=document.createElement('div');
  reward.textContent='🔋 Bé vừa nạp thêm 1 pin cho Xưởng máy!';
  document.querySelector('.study .feedback')?.append(reward);
 }
}
function clearQuestion(s){Object.assign(s,{answered:false,pinCredited:false,learningRecorded:false,learningDay:null,learningKey:null,showActivityHelp:false,wrong:false,matched:[],interaction:null,attempts:0,hintLevel:0,usedHint:false,needsRepair:false,retryMessage:'',demoStep:0,spotPhase:'find-bug',spotFoundStep:null});matchLeft=null;feedback='';selected=null}
function next(){const candidate=structuredClone(state),s=candidate.session;if(!s.answered)return;if(s.islandMission&&s.islandRulesVersion!==ISLAND_RULES){if(!save({...state,session:null}))return;page='island';render();return}
if(s.needsRepair&&!s.isRepair){
 const old=s.questions[s.index];let replacement;
 if(s.semesterLesson){
  const pool=semesterBank(s.semesterLesson)[s.index].filter(q=>usableSemesterItem(q)&&!candidate.island.semester.seen.includes(q.semesterKey)&&!s.questions.some(other=>other.semesterKey===q.semesterKey));
  const stem=q=>q.prompt.replace(/\d+/g,'#');
  const same=pool.filter(q=>stem(q)===stem(old)),available=same.length?same:pool;
  if(available.length)replacement=choiceQuestion(available[Math.floor(Math.random()*available.length)],1);
 }else replacement=replacementQuestion(old,s.index+1,s.questions);
 if(replacement){
  s.questions[s.index]=replacement;
  if(s.semesterLesson)markDisplayed(s,candidate.island.semester);
  remember(candidate.recent,replacement);clearQuestion(s);s.isRepair=true;
  if(!save(candidate)){render();return}
  render();toast('Thử một câu tương tự để nhớ cách làm nhé!');return;
 }
}
s.index++;clearQuestion(s);s.isRepair=false;if(s.index<s.questions.length){if(s.semesterLesson)markDisplayed(s,candidate.island.semester);if(s.phase==='practice'&&s.engine===2&&!s.legacy&&s.index===((s.questId||s.curriculum)?3:4)){s.halfway=true;if(s.dailyJourney&&s.score>=2)candidate.island.starterUnlocked=true};if(!save(candidate)){render();return}render();window.scrollTo(0,0);return}
if(s.game){if(s.curriculum){const day=localDate();if(!candidate.days.includes(day))candidate.days.push(day);if(s.dailyJourney){candidate.lastDaily=day;candidate.island.starterUnlocked=true}}if(s.questId){s.questStarsGained=finishQuest(candidate,s,localDate());s.islandDayMarked=markIslandDay(candidate.island,localDate())}else if(s.islandMission){let result={passed:false,newRewards:[]};
if(s.semesterLesson){
 const progress=candidate.island.semester, id=s.semesterLesson;
 if(!s.practiceOnly){
  progress.best[id]=Math.max(progress.best[id]||0,s.score);
  const score=semesterMissionScore(progress,id);
  if(score!==null)result=recordMission(candidate.island,s.islandMission,score,s.islandRulesVersion);
 }
}else {
 result=recordMission(candidate.island,s.islandMission,s.score,s.islandRulesVersion);
 const showcase=recordShowcase(candidate.island,s.islandMission,s.featuredCorrect,result.passed);
 if(showcase)s.islandShowcase=showcase;
}s.islandPassed=result.passed;s.islandRewards=result.newRewards;s.islandDayMarked=markIslandDay(candidate.island,localDate());const day=localDate();if(!candidate.days.includes(day))candidate.days.push(day)}s.total=s.questions.length;s.phase='result';s.questions=[];s.index=0;if(!save(candidate)){render();return}render();return}if(s.phase==='review'){transition('intro',candidate);return}if(s.phase==='practice'){const got=award(candidate,'practice:'+s.lesson);if(!transition('test',candidate))return;if(got)toast('⭐ Bé nhận 3 ngôi sao luyện tập! Giờ cùng thử tài nhé.');return}if(s.phase==='test'){s.newReward=finishTest(candidate,s.lesson,s.score);s.islandDayMarked=markIslandDay(candidate.island,localDate());s.phase='result';s.questions=[];s.index=0;if(!save(candidate)){render();return}render();sound()}}
function renderBreak(s,heading){
 if(s.fromIsland){
  const canBuild=!!(s.dailyJourney&&state.island.starterUnlocked);
  shell(`<div class="study">${heading}<div class="panel success"><h1>Nghỉ chân giữa chặng</h1><p>Bé đã làm xong 3 câu. Khi sẵn sàng mình tiếp tục ngay từ đây.</p><div class="lesson-actions"><button id="trail-continue" class="btn">Tiếp tục nhiệm vụ →</button>${canBuild?'<button class="btn secondary" id="daily-build">🌱 Thử đặt khối đầu tiên</button>':'<button class="btn secondary" data-nav="island">Về đảo nghỉ</button>'}</div></div></div>`);
  document.querySelector('#trail-continue').onclick=()=>changedSession(session=>{session.halfway=false});
  const build=document.querySelector('#daily-build');
  if(build)build.onclick=()=>{islandReturn={reward:'grass'};page='island';render();window.scrollTo(0,0)};
  return;
 }
 shell(`<div class="study">${heading}<div class="panel success"><div class="big">🌼</div><div class="eyebrow">Đã xong ${s.questId||s.curriculum?3:4} nhiệm vụ đầu</div><h1>Bé vừa đi được nửa chặng!</h1><p>Duỗi tay, nhìn ra xa một chút nhé.<br>Khi sẵn sàng, bé muốn khám phá ở đâu?</p><div class="context-choices"><button class="context-card" data-context="garden"><span>🌿 🐰 🌷</span><b>Khu vườn của Thỏ</b><small>Tiếp tục chăm những mầm xanh</small></button><button class="context-card" data-context="picnic"><span>🧺 🦊 ☀️</span><b>Dã ngoại cùng Sóc</b><small>Mang toán học ra ngoài trời</small></button></div>${s.dailyJourney&&state.island.starterUnlocked?'<button class="btn" id="daily-build">🌱 Thử đặt khối đầu tiên</button>':''}<button class="btn secondary" data-nav="${s.fromIsland?'island':'home'}">Nghỉ một chút, học tiếp sau</button></div></div>`);const build=document.querySelector('#daily-build');if(build)build.onclick=()=>{islandReturn={reward:'grass'};page='island';render();window.scrollTo(0,0)};document.querySelectorAll('[data-context]').forEach(b=>b.onclick=()=>changedSession(session=>{session.context=b.dataset.context;session.halfway=false}))}
function renderInteractive(s,q,heading){const x=s.interaction||initialInteraction(q),first=!s.answered&&(!state.seenActivities.includes(q.family)||s.showActivityHelp),guide=activityHelp(q);
shell(`<div class="study">${heading}<div class="panel"><div class="eyebrow">${s.isRepair?'CÙNG THỬ MỘT CÂU TƯƠNG TỰ':(q.family==='exploration'?`${explorationRegion(explorationMission(s.islandMission).region).name} · CÂU ${s.index+1}/3`:s.questId?`CẤP ${parseStage(s.questId).level} · CHẶNG ${parseStage(s.questId).round} · NHIỆM VỤ ${s.index+1}/6`:`LƯỢT ${s.index<4?1:2} · NHIỆM VỤ ${s.index%4+1}/4`)}</div><h2 class="question-title">${esc(q.prompt)}</h2><button class="text-btn" id="speak-prompt">🔊 Nghe đề</button><p class="muted">👆 Chạm chọn đáp án đúng nhé!</p>${first?`<aside class="first-touch" id="activity-help"><p>👆 ${guide.text}</p><button class="btn secondary" id="activity-understood">Đã hiểu</button></aside>`:'<button class="text-btn" id="activity-help-again">Cách chơi hoạt động này</button>'}${renderActivity(q,x,s.answered,s.context)}${scratchpadMarkup()}<div aria-live="polite">${s.answered?`<div class="feedback ${s.wrong?'retry':''}"><b>${s.wrong?'🌱 Mình cùng làm từng bước nhé.':'✨ '+q.praise}</b>${s.wrong?`<ol>${q.steps.map((t,i)=>`<li ${s.demoStep===i+1?'style="font-weight:700"':''}>${esc(t)}</li>`).join('')}</ol><button class="btn secondary" id="demo-step">👆 ${s.demoStep>=3?'Xem lại từ đầu':'Làm mẫu bước '+((s.demoStep||0)+1)}</button>`:`<p>${esc(q.explanation)}</p>`}</div>`:s.retryMessage?`<div class="feedback retry">${s.retryMessage}</div>`:''}</div><div class="lesson-actions"><button class="text-btn" id="activity-hint" ${s.answered?'disabled':''}>💡 Gợi ý một bước</button>${s.answered?`<button class="btn" id="next">${s.needsRepair?'Thử câu tương tự':'Tiếp tục'} →</button>`:'<span class="muted">Cứ thong thả khám phá nhé!</span>'}</div></div></div>`);bindSpeech(q.problemText||q.prompt,'#speak-prompt',q.family==='clock15'||/clock/.test(q.skill)?'time':'auto');bindScratchpad();
const understood=document.querySelector('#activity-understood');if(understood)understood.onclick=()=>{const seenActivities=state.seenActivities.includes(q.family)?state.seenActivities:[...state.seenActivities,q.family];save({...state,seenActivities,session:{...s,interaction:x,showActivityHelp:false}});render()};const helpAgain=document.querySelector('#activity-help-again');if(helpAgain)helpAgain.onclick=()=>changedSession(session=>{session.showActivityHelp=true});if(first){const target=[...document.querySelectorAll('.activity-board '+guide.selector)].find(el=>!el.disabled);target?.classList.add('help-target');target?.setAttribute('aria-describedby','activity-help')}
const track=document.querySelector('.number-track'),here=track?.querySelector('.here');if(track&&here)track.scrollLeft=here.offsetLeft-track.offsetLeft-track.clientWidth/2+here.clientWidth/2;const demo=document.querySelector('#demo-step');if(demo)demo.onclick=()=>changedSession(session=>{session.demoStep=(session.demoStep||0)%3+1;session.interaction=demonstrate(q,session.demoStep)});document.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>{if(s.answered)return;const interaction=structuredClone(x),oldPlaced=x.placed?.length;
 updateInteraction(q,interaction,b.dataset.action,b.dataset.value);
 if(b.dataset.action==='place'&&oldPlaced===interaction.placed.length)toast('Chọn đúng mảnh và xoay cho khớp nét mẫu nhé.');
 save({...state,session:{...s,interaction}});
 render();
 if(q.family==='exploration'){
  const moved=/^journey-(next|back)$/.test(b.dataset.action);
  const target=moved?null:document.querySelector(`[data-action="${b.dataset.action}"][data-value="${b.dataset.value}"]:not(:disabled)`);
  (target||document.querySelector('[data-action="choose"]:not(:disabled),[data-action="journey-choose"]:not(:disabled)')||document.querySelector('#activity-check:not(:disabled)'))?.focus();
 }
 });function submit(){if(['ten','place1000','regroup1000','groups'].includes(q.family)&&!x.value||q.family==='shape'&&q.data.mode<3&&!x.value){toast('Bé chạm chọn một đáp án nhé.');return}const candidate=structuredClone(state);candidate.session.interaction=structuredClone(x);answer(isActivityCorrect(q,x)?q.answer:'__wrong__',candidate);
 if(q.family==='exploration'){
  (document.querySelector('#next')||document.querySelector('.exploration-activity [data-action]:not(:disabled)'))?.focus();
 }
 }document.querySelector('#activity-check').onclick=submit;document.querySelector('#activity-hint').onclick=()=>changedSession(s=>{s.interaction=structuredClone(x);s.usedHint=true;s.hintLevel=Math.min((s.hintLevel||0)+1,2);s.retryMessage='🐰 '+esc(hintFor(q,s));});if(s.answered)document.querySelector('#next').onclick=next;
const clock=document.querySelector('[data-clock-drag]');if(clock&&!s.answered){let dragging=false,drag;const point=e=>{const r=clock.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),step=((Math.round((Math.atan2(dx,-dy)*180/Math.PI+360)/30))%12);if(drag.hand==='hour')drag.hour=step||12;else {const choices=q.level>=3?[0,15,30,45]:[0,15,30];drag.minute=choices.reduce((best,m)=>Math.abs(m-step*5)<Math.abs(best-step*5)?m:best,choices[0])}};clock.onpointerdown=e=>{drag=structuredClone(x);dragging=true;clock.setPointerCapture?.(e.pointerId);point(e);e.preventDefault()};clock.onpointermove=e=>{if(dragging)point(e)};clock.onpointerup=e=>{if(!dragging)return;point(e);dragging=false;clock.releasePointerCapture?.(e.pointerId);changedSession(s=>{s.interaction=drag})};clock.onpointercancel=()=>{dragging=false;drag=null}};
}
function parent(){const weak=Object.entries(state.mistakes).filter(([,n])=>n>0).sort((a,b)=>b[1]-a[1]);shell(`<div class="eyebrow">ĐỒNG HÀNH CÙNG CON</div><h1>Góc phụ huynh</h1>${parentWeeklyReport(state.learningHistory,state.learning)}<details class="panel"><summary>Xem tiến độ tích lũy và các thế giới</summary>${parentLearningSummary(state.learning)}<div class="panel"><h2>Ôn Toán học kỳ I</h2><p>${Object.values(state.island.semester?.best||{}).filter(n=>n>=2).length}/${SEMESTER_COUNT} bài đạt mốc tự đúng ít nhất 2/3 câu.</p><details><summary>Kết quả theo bài</summary><ol>${lessons.slice(0,SEMESTER_COUNT).map(l=>{const best=state.island.semester?.best[l.id];return `<li>${esc(l.title)} · ${best===undefined?'Chưa có kết quả':`${best}/3 tự làm đúng`}</li>`}).join('')}</ol></details><h2>Hành trình phá đảo</h2><p>Đã vượt ${questStats(state.quests).cleared}/72 chặng · ${questStats(state.quests).perfect} chặng trọn 3 sao. Đạt 4/6 câu tự làm đúng để mở chặng tiếp theo. Kết quả này tách biệt điểm kiểm tra bài học.</p><div class="quest-parent-worlds">${worlds.map(w=>`<span>${w.icon} ${w.name}: <b>${questStats(state.quests,w.id).cleared}/12</b></span>`).join()}</div></div><div class="panel island-parent-summary"><h2>Đảo khối vuông</h2><p>${Object.values(state.island.missions).filter(m=>m.completed).length}/12 công trình đã hoàn thành · ${unlockedToys(state.island).length}/6 bộ đồ chơi đã mở. Tự đúng ít nhất 2/3 câu mỗi nhiệm vụ để mở khối, trang trí và đồ chơi. Vật liệu đã mở được dùng thoải mái. Đảo và bản dựng nằm trong bản sao tiến độ trên thiết bị.</p></div><div class="stats"><div class="stat"><div class="stat-icon">📖</div><div><strong>${mastered(state)}/${lessons.length}</strong><small>Bài đạt ít nhất 4/5 câu</small></div></div><div class="stat"><div class="stat-icon">◷</div><div><strong>${Math.floor(state.seconds/60)} phút</strong><small>Thời gian hoạt động học</small></div></div><div class="stat"><div class="stat-icon">🌱</div><div><strong>${state.days.length} ngày</strong><small>Ngày học và thử thách</small></div></div></div></details><div class="parent-grid"><details class="panel"><summary>Lịch sử lỗi mọi thời điểm</summary><p>${weak.length?'Đây là số lượt nhầm tích lũy, không phải kết luận của báo cáo 7 ngày.':'Chưa ghi nhận kỹ năng cần ôn. Hãy để con bắt đầu một bài học.'}</p>${weak.slice(0,6).map(([skill,n])=>`<p>🌱 ${lessons.find(l=>l.skill===skill)?.title||({story20:'Bài toán thêm, bớt',sub2:'Trừ có nhớ',add2:'Cộng có nhớ'}[skill])||esc(skill)} <span class="muted">· ${n} lượt cần luyện</span></p>`).join('')}</details><div class="panel"><h2>Giữ lại hành trình của bé</h2>${state.legacyIsland?'<p>Đảo trước đây được lưu riêng làm kỷ niệm, không mở khóa đảo mới.</p><button class="btn secondary" id="export-legacy">↓ Tải bản lưu đảo cũ</button>':''}<p>Tiến độ và đảo lưu trên trình duyệt này, không tự đồng bộ. Xóa dữ liệu Safari có thể làm mất tiến độ. Hãy xuất bản sao lưu định kỳ.</p><div class="lesson-actions"><button class="btn secondary" id="export">↓ Xuất tiến độ</button><button class="btn secondary" id="import">↑ Nhập bản sao</button><input type="file" id="import-file" accept="application/json,.json" hidden></div><p id="import-status" role="status"></p></div></div><details class="panel"><summary>Kết quả từng bài học</summary>${Object.keys(state.results).length?`<table class="table"><thead><tr><th>Bài học</th><th>Tốt nhất</th><th>Lượt</th></tr></thead><tbody>${lessons.filter(l=>state.results[l.id]).map(l=>`<tr><td>${l.id}. ${l.title}</td><td>${state.results[l.id].best}/5 ${state.results[l.id].best>=4?'✓':''}</td><td>${state.results[l.id].attempts}</td></tr>`).join('')}</tbody></table>`:'<p class="muted">Các kết quả sẽ xuất hiện sau khi con hoàn thành bài kiểm tra đầu tiên.</p>'}</details><details class="panel"><summary>Về nội dung học và quản lý dữ liệu</summary>${curriculumExplanation()}<p>Mỗi bài có 8 câu luyện tập và 5 câu thử tài. Các bài quen thuộc có thêm hoạt động chạm; bài bổ sung dùng câu chọn đáp án và tranh minh họa. Đạt 4/5 câu đánh dấu đạt lượt thử tài. Bản đồ kỹ năng theo dõi việc tự làm đúng qua nhiều ngày; không lấy điểm cũ để tự đánh dấu kỹ năng mới.</p><p>Không quảng cáo, không yêu cầu thông tin cá nhân. Âm thanh mặc định tắt. Thời gian học chỉ tính khi hoạt động học đang mở và bé có tương tác trong 60 giây gần nhất.</p><button class="danger" id="reset">Xóa tiến độ trên thiết bị này</button></details>`);
document.querySelectorAll('[data-weekly-drill]').forEach(b=>b.onclick=()=>startCurriculum(b.dataset.weeklyDrill,topicBySkill.get(b.dataset.weeklyDrill).minLevel));document.querySelector('#export').onclick=exportProgress;if(state.legacyIsland)document.querySelector('#export-legacy').onclick=()=>downloadJSON(JSON.stringify(state.legacyIsland,null,2),'dao-cu-ky-niem.json');document.querySelector('#import').onclick=()=>openParentGate(()=>document.querySelector('#import-file').click());document.querySelector('#import-file').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const s=normalizeImport(await readLocalBackup(f));confirmAction('Thay thế tiến độ hiện tại?',`Nhập ${s.days.length} ngày học và ${Object.keys(s.results).length} kết quả cùng tiến độ đảo và làng từ bản sao lưu. Việc đang làm ở làng sẽ được giữ; phiên học sẽ được đặt lại.`,()=>{const result=writeStorage(s,{replace:true});if(!result.ok){if(document.querySelector('#import-status'))document.querySelector('#import-status').textContent='Chưa lưu được bản nhập. Tiến độ hiện tại vẫn được giữ. Hãy tải bản sao và kiểm tra dung lượng trình duyệt.';return}state=result.state;harborView=newHarborView();storageMessage='';parentPage();toast('Đã khôi phục tiến độ.')})}catch(err){if(document.querySelector('#import-status'))document.querySelector('#import-status').textContent=err instanceof SyntaxError?'Tệp không phải JSON hợp lệ.':err.message}};document.querySelector('#reset').onclick=()=>openParentGate(()=>confirmAction('Xóa toàn bộ tiến độ?','Các bài đã học, ngôi sao, hòn đảo và hoạt động đang dở trên trình duyệt này sẽ bị xóa. Hãy xuất bản sao trước nếu cần.',()=>{const result=writeStorage(fresh(),{replace:true});if(!result.ok){toast('Chưa xóa được tiến độ. Dữ liệu hiện tại vẫn được giữ.');return}state=result.state;parentPage();toast('Đã xóa tiến độ trên thiết bị này.')}))}
function family(){familyRound=familyRound||createFamilyRound();page='games';shell(`<div class="eyebrow">CHƠI CÙNG GIA ĐÌNH</div><h1>Hai bên cùng giải toán</h1><p>Phần của người lớn dùng để chơi cùng, không ghi vào sổ kỹ năng của bé.</p>${familyCoopMarkup(familyRound)}<div class="lesson-actions"><button class="btn secondary" data-nav="games">Về sân chơi</button>${familyRound.completed?'<button class="btn" id="family-next">Vòng mới →</button>':''}</div>`);page='family';for(const side of ['child','adult'])bindSpeech(familyRound[side].question.prompt,`[data-family-speech="${side}"]`);document.querySelectorAll('[data-family-answer]').forEach(button=>button.onclick=()=>{const [side,index]=button.dataset.familyAnswer.split(':');answerFamily(familyRound,side,familyRound[side].question.choices[Number(index)]);render()});const next=document.querySelector('#family-next');if(next)next.onclick=()=>{familyRound=createFamilyRound(Date.now()%1000);render()}}
function postcardPayload(world){return {version:1,world:{id:world.id,voxels:Object.fromEntries(Object.entries(world.voxels).map(([key,b])=>[key,{material:b.material,color:b.color}])),objects:world.objects.map(o=>Object.fromEntries(['id','kind','x','y','z','rotation','color','setting','partnerId'].filter(k=>o[k]!==undefined).map(k=>[k,o[k]]))),links:{...world.links},nextId:world.nextId,camera:{zoom:world.camera.zoom,rotation:world.camera.rotation,panX:world.camera.panX,panY:world.camera.panY}}}}
function bindPostcardCreation(status,codeInput){
 const button=document.querySelector('#postcard-create');
 const label=document.querySelector('#postcard-world');
 const selected=activeWorld(islandDraft.snapshot(state.island));
 if(!selected){
  label.textContent='Chưa chọn được đảo. Vui lòng về đảo và chọn lại.';
  button.disabled=true;
  return;
 }
 const {id,name}=selected;
 label.textContent=`Đảo sẽ chia sẻ: ${name} · ${Object.keys(selected.voxels).length} khối, ${selected.objects.length} đồ vật.`;
 button.onclick=async()=>{
  if(button.disabled||document.querySelector('#postcard-create')!==button)return;
  // Do not silently replace a failed draft by the last committed world or
  // turn a public share into an implicit retry. Let the parent save it first.
  if(islandDraft.dirty){
   status.dataset.waiting='true';
   status.textContent=`Chưa gửi bưu thiếp. Hãy thử lưu lại “${name}” ở đầu trang trước.`;
   return;
  }
  const world=activeWorld(state.island);
  if(migrationPending||writeLocked||world?.id!==id||world.name!==name||
     (progressStore.matches(null)&&!save())||!progressStore.isCurrent()){
   status.textContent='Chưa gửi bưu thiếp. Hãy kiểm tra bản đã lưu và chọn lại đảo.';
   return;
  }
  button.disabled=true;
  try{
   const response=await fetch('/api/postcards',{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(postcardPayload(world))
   });
   const data=await response.json();
   if(!response.ok)throw Error(data?.error||'Chưa tạo được bưu thiếp.');
   if(typeof data?.code!=='string'||!/^\d{6}$/.test(data.code))throw Error('Mã bưu thiếp không hợp lệ.');
   codeInput.value=data.code;
   status.textContent=`Bưu thiếp “${name}” · Mã ${data.code} dùng được trong 30 ngày.`;
  }catch(error){status.textContent=error.message}
  finally{button.disabled=false}
 };
}
function bindCloudPanel(){const input=document.querySelector('#passport'),status=document.querySelector('#cloud-status'),qr=document.querySelector('#passport-qr');const read=()=>{syncPassport=formatPassport(input.value);input.value=syncPassport;qr.innerHTML=passportSvg(syncPassport);return syncPassport};if(syncPassport)try{read()}catch{}
 const current=(source,passport)=>source===state&&input.value===passport&&document.querySelector('#passport')===input&&!writeLocked;
 const changed='Tiến độ hoặc Hộ Chiếu đã thay đổi. Hãy kiểm tra lại trước khi tiếp tục.';
 const restoreRemote=async(passport,revision=null)=>{
  const source=state;
  const remote=await pullVault(passport,revision);
  const restored=await decryptState(remote,remote.keys.encKey,normalizeImport);
  if(!current(source,passport)){status.textContent=changed;return}
  restored.sync={enabled:true,lastSyncedRevision:remote.revision};
  confirmAction(revision===null?'Dùng bản trên đám mây?':`Khôi phục bản ${revision}?`,
   'Ứng dụng sẽ tải tệp dự phòng của máy hiện tại trước khi thay thế nguyên khối.',()=>{
    if(!current(source,passport)){status.textContent=changed;return}
    exportProgress();
    const result=writeStorage(restored,{replace:true});
    if(!result.ok){status.textContent='Chưa lưu được bản đám mây. Tiến độ hiện tại vẫn nguyên vẹn.';return}
    state=result.state;verifiedPassport=passport;harborView=newHarborView();parentPage();toast('Đã khôi phục bản đám mây.');
   });
 };
 document.querySelector('#passport-new').onclick=()=>{verifiedPassport=null;syncPassport=createPassport();input.value=syncPassport;qr.innerHTML=passportSvg(syncPassport);status.textContent='Đã tạo mã mới. Hãy lưu mã ở nơi riêng tư trước khi sao lưu.'};
 const saveButton=document.querySelector('#cloud-save');
 async function saveRemote(source,passport,baseRevision,confirmed=false){
  if(!current(source,passport)){status.textContent=changed;return}
  if(saveButton.disabled)return;
  saveButton.disabled=true;
  try{
   const result=await pushVault(passport,source,baseRevision);
   if(!current(source,passport)){status.textContent=result.conflict?changed:
    `Đám mây đã nhận bản ${result.revision}. ${changed}`;return}
   if(result.conflict){
    status.textContent=`Đám mây đang ở bản ${result.currentRevision}. Chưa có dữ liệu nào bị ghi đè.`;
    if(!confirmed)confirmAction('Giữ bản trên máy này?',
     'Bản đám mây cũ vẫn được giữ trong lịch sử. Chỉ tiếp tục nếu phụ huynh đã so sánh tiến độ.',
     ()=>saveRemote(source,passport,result.currentRevision,true));
    else status.textContent+=' Bản sao lại thay đổi. Hãy kiểm tra lịch sử trước khi thử lại.';
    return;
   }
   // Commit a candidate only after an acknowledged, monotonic revision.
   const local=writeStorage({...source,sync:{enabled:true,lastSyncedRevision:result.revision}});
   if(!local.ok){
    status.textContent=`Đám mây đã nhận bản ${result.revision} nhưng máy chưa lưu được mốc đồng bộ. Hãy kiểm tra lịch sử trước khi thử lại.`;
    return;
   }
   state=local.state;verifiedPassport=passport;
   status.textContent=`Đã sao lưu an toàn bản ${result.revision}.`;
  }catch(error){status.textContent=error.message}
  finally{saveButton.disabled=false}
 }
 saveButton.onclick=()=>{
  try{
   if(!persistDraft()||unsavedStudyTicks&&!save()){status.textContent='Chưa lưu được bản trên máy. Hãy xuất tệp dự phòng trước.';return}
   const passport=read();
   // Never authorize overwriting a different vault by coincidence of revision.
   // No passport identity is stored on disk. On reload an existing vault
   // must be confirmed once, even when lastSyncedRevision happens to match.
   const sameVault=passport===verifiedPassport;
   return saveRemote(state,passport,sameVault?state.sync.lastSyncedRevision:0);
  }
  catch(error){status.textContent=error.message}
 };
 document.querySelector('#cloud-load').onclick=async()=>{try{await restoreRemote(read())}catch(error){status.textContent=error.message}};
 document.querySelector('#cloud-history').onclick=async()=>{try{const passport=read(),result=await vaultHistory(passport);status.replaceChildren(document.createTextNode('Ba bản gần nhất: '));for(const item of result.history){const button=document.createElement('button');button.type='button';button.className='text-btn';button.textContent=`Bản ${item.revision}`;button.onclick=async()=>{try{await restoreRemote(passport,item.revision)}catch(error){status.textContent=error.message}};status.append(button)}}catch(error){status.textContent=error.message}};
 const postcardStatus=document.querySelector('#postcard-status'),codeInput=document.querySelector('#postcard-code'),preview=document.querySelector('#postcard-preview');
 bindPostcardCreation(postcardStatus,codeInput);
 document.querySelector('#postcard-open').onclick=async()=>{try{const code=codeInput.value.trim(),response=await fetch('/api/postcards?code='+encodeURIComponent(code)),data=await response.json();if(!response.ok)throw Error(data.error||'Không mở được bưu thiếp.');const world={...data.payload.world,name:'Đảo bưu thiếp'};preview.innerHTML=sceneSVG(world,{exporting:true,reduced:true});postcardStatus.textContent=`Đảo bạn có ${Object.keys(world.voxels).length} khối và ${world.objects.length} đồ vật. Đây là bản chỉ đọc.`}catch(error){preview.replaceChildren();postcardStatus.textContent=error.message}}}
function parentPage(){parent();const grid=document.querySelector('.parent-grid');if(document.documentElement.dataset.demo==='true'){grid?.insertAdjacentHTML('afterend','<div class="panel"><h2>Bản chơi thử riêng</h2><p>Tiến độ nằm trên trình duyệt này. Sao lưu đám mây và bưu thiếp không bật ở bản thử; xuất và nhập tệp cục bộ vẫn dùng được.</p></div>');return}grid?.insertAdjacentHTML('afterend',`<div class="panel cloud-panel"><h2>Hộ Chiếu sao lưu mã hóa</h2><p>Mã chỉ nằm trong phiên này và không gửi lên máy chủ. Hãy cất riêng mã để mở bản sao trên thiết bị khác.</p><label>Mã Hộ Chiếu<input id="passport" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${syncPassport||''}" placeholder="XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XX"></label><div class="lesson-actions"><button class="btn secondary" id="passport-new">Tạo mã mới</button><button class="btn" id="cloud-save">Sao lưu lên đám mây</button><button class="btn secondary" id="cloud-load">Khôi phục bản mới nhất</button><button class="btn secondary" id="cloud-history">Xem 3 bản gần nhất</button></div><div id="passport-qr"></div><p id="cloud-status" role="status"></p></div><div class="panel postcard-panel"><h2>Bưu thiếp Liên Đảo</h2><p>Chia sẻ một bản đảo chỉ đọc trong 30 ngày, không kèm tên hay lời nhắn tự do.</p><p id="postcard-world"></p><div class="lesson-actions"><button class="btn secondary" id="postcard-create" aria-describedby="postcard-world">Tạo mã 6 số</button><input id="postcard-code" inputmode="numeric" maxlength="6" aria-label="Mã bưu thiếp 6 số"><button class="btn secondary" id="postcard-open">Mở bưu thiếp</button></div><p id="postcard-status" role="status"></p><div id="postcard-preview" aria-live="polite"></div></div>`);bindCloudPanel()}
// Island exercises scroll inside a fixed panel; other exercises scroll the page.
// Wait for the freshly rendered controls (and any caller's scroll reset) before
// revealing the smallest necessary area. Never auto-submit or advance a question.
function revealStudyAction(){
 if(typeof window.requestAnimationFrame!=='function')return;
 const next=document.querySelector('.study #next');
 const feedback=document.querySelector('.study .feedback');
 const ready=document.querySelector('.exploration-activity [data-action="journey-next"]:enabled, .exploration-activity #activity-check:enabled:not([hidden])');
 const target=next || feedback || ready;
 if(!target)return;
 window.requestAnimationFrame(()=>{
  if(!target.isConnected)return;
  if(next)next.focus({preventScroll:true});
  target.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
 });
}
function render(){
 if(migrationPending){renderMigration();return}
 if(writeLocked&&page!=='harbor'){renderStorageGate();return}
 ({home,map,games,island,harbor,archipelago,garden,parent:parentPage,study,curriculum,family}[page]||home)();
 if(page==='study')revealStudyAction();
}
function downloadJSON(text,name){const url=URL.createObjectURL(new Blob([text],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)}
function renderMigration(){
 app.innerHTML=`<main class="migration-gate"><section class="panel"><h1>Lưu hành trình trước khi khám phá</h1><p>Trình duyệt chưa lưu được bản cập nhật và hành trình của bé. Dữ liệu cũ vẫn nguyên vẹn. Mình cần lưu thành công trước khi bé tiếp tục chơi.</p><p>Phụ huynh hãy tải bản sao, kiểm tra dung lượng trình duyệt rồi thử lưu lại.</p><div class="lesson-actions"><button class="btn secondary" id="migration-backup">↓ Tải bản sao cũ</button><button class="btn" id="migration-retry">Thử lưu lại</button></div><p id="migration-status" role="status"></p></section></main>`;
 document.querySelector('#migration-backup').onclick=()=>downloadJSON(originalProgress,'vuon-toan-truoc-cap-nhat.json');
 document.querySelector('#migration-retry').onclick=()=>{migrationPending=false;const result=writeStorage(state);if(result.ok){state=result.state;originalProgress=null;storageMessage='';render()}else{migrationPending=true;if(document.querySelector('#migration-status'))document.querySelector('#migration-status').textContent='Vẫn chưa lưu được. Dữ liệu cũ chưa bị thay đổi.'}};
}
function renderStorageGate(){const message=writeLockReason==='other_writer'?'Vườn Toán đang mở ở một thẻ khác. Đóng thẻ đó rồi tải lại tại đây để học tiếp.':writeLockReason==='unsupported_lock'?'Trình duyệt này chưa hỗ trợ lưu an toàn giữa nhiều thẻ. Hãy mở Vườn Toán bằng trình duyệt được cập nhật.':writeLockReason==='newer_version'?'Vườn Toán ở thẻ khác đã dùng phiên bản dữ liệu mới hơn.':writeLockReason==='stale_tab'?'Một thẻ khác vừa lưu tiến độ mới hơn.':'Dữ liệu đang lưu chưa đọc được an toàn.';app.innerHTML=`<main class="migration-gate"><section class="panel"><h1>Bảo vệ hành trình của bé</h1><p>${message} Thẻ này đã chuyển sang chỉ đọc để không ghi đè dữ liệu.</p><div class="lesson-actions"><button class="btn" id="storage-reload">↻ Tải lại Vườn Toán</button><button class="btn secondary" id="storage-draft">↓ Tải bản nháp thẻ này</button>${rawBackupString?'<button class="btn secondary" id="storage-raw">↓ Tải dữ liệu gốc cần cứu</button>':''}</div></section></main>`;document.querySelector('#storage-reload').onclick=()=>location.reload();document.querySelector('#storage-draft').onclick=()=>downloadJSON(JSON.stringify(exportSnapshot()),'vuon-toan-ban-nhap.json');const raw=document.querySelector('#storage-raw');if(raw)raw.onclick=()=>downloadJSON(rawBackupString,'vuon-toan-du-lieu-goc.txt')}
function restSeconds(){
  const minutes=Number(document.querySelector('#creative-island[data-voyage] [data-voyage-place][data-rest-minutes]')?.dataset.restMinutes);
  return minutes===0?Infinity:[10,15,20].includes(minutes)?minutes*60:900;
}
let lastInteraction=Date.now(),activePlaySeconds=0,lastRestReminder=0;['pointerdown','keydown'].forEach(ev=>document.addEventListener(ev,()=>lastInteraction=Date.now(),{passive:true}));setInterval(()=>{if(['study','island'].includes(page)&&document.visibilityState==='visible'&&Date.now()-lastInteraction<60000){activePlaySeconds+=5;if(activePlaySeconds-lastRestReminder>=restSeconds()){const reminder=document.querySelector('#rest-reminder');if(reminder && page==='island' && document.querySelector('#creative-island[data-voyage]') && !reminder.dispatchEvent(new CustomEvent('voyage-rest',{
  cancelable:true,
  detail:{leave(){
    // Every voyage action already has its own committed checkpoint.
    if(!persistDraft())return false;
    page='home';
    render();
    return true;
  }}
})))lastRestReminder=activePlaySeconds;
else if(reminder){reminder.hidden=false;reminder.innerHTML='<p>🌿 Mình đã khám phá được một lúc rồi. Duỗi tay và cho mắt nghỉ nhé!</p><button class="btn secondary" id="rest-save">Lưu và nghỉ một chút</button><button class="text-btn" id="rest-later">Để lát nữa</button>';document.querySelector('#rest-save').onclick=()=>{if(islandDraft.dirty?persistDraft():save()){lastRestReminder=activePlaySeconds;page='home';render()}};document.querySelector('#rest-later').onclick=()=>{lastRestReminder=activePlaySeconds;reminder.hidden=true}}}}if(page==='study'&&state.session&&state.session.phase!=='result'&&document.visibilityState==='visible'&&Date.now()-lastInteraction<60000){unsavedStudyTicks++;if(unsavedStudyTicks>=6)save()}},5000);window.addEventListener('storage',event=>{if(event.key!==null&&(event.key!==KEY||progressStore.matches(event.newValue)))return;writeLocked=true;const checked=inspectStoredVersion(event.newValue);writeLockReason=checked.status==='newer'?'newer_version':checked.status==='corrupt'?'corrupt':'stale_tab';if(checked.status==='corrupt')rawBackupString=event.newValue;render()});document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){stopSpeech();if(unsavedStudyTicks)save()}});window.addEventListener('pagehide',()=>{stopSpeech();if(unsavedStudyTicks)save();writer.release();writeLocked=true;writeLockReason='other_writer'});window.addEventListener('pageshow',event=>{if(event.persisted)location.reload()});render();
