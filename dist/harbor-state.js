import {HARBOR_MISSIONS, HARBOR_PLACES, STORY_HARVEST, earnedHarborModels, harborModelId,
  harborTask, harborTemplate, deliveryTotal, tripNumber, tripSteps} from './harbor-catalog.js';
import {initialAnswer, validHarborAnswer, checkHarborAnswer} from './harbor-math.js';
import {selectHarborTrip} from './harbor-selector.js';
import {recordLearning} from './curriculum.js';
import {questionFingerprint,recordCorrection,validDay} from './learning-history.js';
import {missionPassed} from './island-rules.js';
import {editWorld, occupied, positionOK, buildAccess, SIZE, HEIGHT} from './creative.js';

const record = value => value!==null&&typeof value==='object'&&!Array.isArray(value);
const natural = value => Number.isSafeInteger(value)&&value>=0;
const exactKeys = (value,keys) => record(value)&&Object.keys(value).length===keys.length&&keys.every(key=>Object.hasOwn(value,key));

export const emptyHarbor = () => ({
  activeRun:null, builtLayouts:{}, cargoLots:{}, rewardQueue:[], receipt:null, nextSeed:1, lastTrips:{}, completedTrips:0
});
export const migrateHarbor = state => state.version>=14?structuredClone(state.harbor):emptyHarbor();

export const harborProgress = harbor => Object.keys(harbor.builtLayouts).length;

function freshRun(kind,id,seed=0,index=0) {
  return {kind,id,seed,index,phase:'brief',draft:null};
}

export function blankHarborDraft(spec) {
  return {answer:initialAnswer(spec), selected:null, target:0, month:0, valve:false, wrong:false, helped:false, firstEvidenceDay:null};
}

function validDraft(spec,draft) {
  if (!exactKeys(draft,['answer','selected','target','month','valve','wrong','helped','firstEvidenceDay'])||!validHarborAnswer(spec,draft.answer)) return false;
  const bins=spec.kind==='bins';
  return (draft.selected===null||bins&&natural(draft.selected)&&draft.selected<spec.values.length)&&
    Number.isInteger(draft.target)&&(bins?draft.target>=-1&&draft.target<spec.labels.length:spec.kind==='clock'?[0,1].includes(draft.target):draft.target===0)&&
    (spec.kind==='calendar'?[-1,0,1,2].includes(draft.month):draft.month===0)&&
    typeof draft.valve==='boolean'&&(!draft.valve||spec.theme==='pipe')&&
    typeof draft.wrong==='boolean'&&typeof draft.helped==='boolean'&&
    (draft.firstEvidenceDay===null||draft.wrong&&validDay(draft.firstEvidenceDay));
}

function harvestLot(progress) {
  if (progress<12) return null;
  const stage=progress>=17?'sold':progress>=14?'packed':progress>=13?'arrived':'weighed';
  const baskets=progress>=14?[6,6]:[];
  const sold=progress>=17?[5,4,3]:[];
  return {id:'first-harvest',total:STORY_HARVEST,kg:7,stage,baskets,sold};
}

function deliveryLot(seed,stage) {
  const total=deliveryTotal(seed);
  const baskets=stage>=1?Array(total/2).fill(2):[];
  const boats=stage>=2?[baskets.length/2,baskets.length/2]:[];
  return {id:'delivery-'+seed,total,stage,baskets,boats,opened:stage===3?total/2:0,
    remaining:stage===3?total/2:total};
}

function sameRecord(value,expected) {
  return exactKeys(value,Object.keys(expected))&&Object.keys(expected).every(key=>
    Array.isArray(expected[key])
      ? Array.isArray(value[key])&&value[key].length===expected[key].length&&expected[key].every((entry,i)=>entry===value[key][i])
      : value[key]===expected[key]);
}

export function validHarbor(harbor) {
  if (!exactKeys(harbor,Object.keys(emptyHarbor()))||!record(harbor.builtLayouts)||!record(harbor.cargoLots)||
      !record(harbor.lastTrips)||!natural(harbor.nextSeed)||harbor.nextSeed<1||!natural(harbor.completedTrips)) return false;
  const {activeRun:run,receipt,cargoLots:lots,lastTrips,rewardQueue}=harbor;
  const progress=harborProgress(harbor);
  if (progress>HARBOR_MISSIONS.length||Object.keys(lots).some(key=>!['harvest','delivery'].includes(key))) return false;
  const harvest=harvestLot(progress);
  if (harvest?!sameRecord(lots.harvest,harvest):Object.hasOwn(lots,'harvest')) return false;
  if (!HARBOR_MISSIONS.slice(0,progress).every(item=>Object.hasOwn(harbor.builtLayouts,item.id)&&
      checkHarborAnswer(harborTask({kind:'story',id:item.id},lots).spec,harbor.builtLayouts[item.id]))) return false;

  const trips=Object.entries(lastTrips);
  if (trips.length>harbor.completedTrips||harbor.completedTrips>=harbor.nextSeed||
      (harbor.completedTrips>0)!==!!trips.length||
      new Set(Object.values(lastTrips)).size!==trips.length||
      !trips.every(([id,seed])=>harborTemplate(id)&&natural(seed)&&seed>0&&seed<harbor.nextSeed)||
      progress<36&&(trips.length||harbor.nextSeed!==1)) return false;
  if (!Array.isArray(rewardQueue)||new Set(rewardQueue).size!==rewardQueue.length||
      !rewardQueue.every(id=>earnedHarborModels(harbor).includes(id))) return false;

  if (run!==null) {
    if (!exactKeys(run,['kind','id','seed','index','phase','draft'])||!natural(run.index)||
        (run.kind==='story'
          ? run.id!==HARBOR_MISSIONS[progress]?.id||run.seed!==0||run.index!==0
          : run.kind!=='trip'||progress!==36||!harborTemplate(run.id)||!natural(run.seed)||
            run.seed!==harbor.nextSeed-1||run.seed<=Math.max(0,...Object.values(lastTrips))||run.index>=tripSteps(run.id))) return false;
  }
  const delivery=run?.kind==='trip'&&run.id==='garden-delivery'?deliveryLot(run.seed,run.index):
    (lastTrips['garden-delivery']?deliveryLot(lastTrips['garden-delivery'],3):null);
  if (delivery?!sameRecord(lots.delivery,delivery):Object.hasOwn(lots,'delivery')) return false;
  if (run!==null) {
    const item=harborTask(run,lots);
    if (!item||(run.phase==='brief'?run.draft!==null:run.phase!=='work'||!validDraft(item.spec,run.draft))) return false;
  }
  if (receipt===null) return true;
  if (!exactKeys(receipt,['kind','id','seed','index','answer','worldId'])||typeof receipt.id!=='string') return false;
  if (receipt.kind==='story') {
    return run===null&&receipt.seed===0&&receipt.index===0&&receipt.id===HARBOR_MISSIONS[progress-1]?.id&&
      JSON.stringify(receipt.answer)===JSON.stringify(harbor.builtLayouts[receipt.id])&&
      (receipt.worldId===null||progress%6===0&&typeof receipt.worldId==='string'&&/^world-[123]$/.test(receipt.worldId));
  }
  if (receipt.kind!=='trip'||!harborTemplate(receipt.id)||!natural(receipt.index)||
      receipt.index>=tripSteps(receipt.id)||receipt.worldId!==null) return false;
  const current=run?.kind==='trip'&&run.id===receipt.id&&run.seed===receipt.seed&&run.index===receipt.index+1&&run.phase==='brief';
  const finished=run===null&&receipt.seed===lastTrips[receipt.id]&&receipt.index===tripSteps(receipt.id)-1;
  return !!(current||finished)&&checkHarborAnswer(harborTask(receipt,lots).spec,receipt.answer);
}

function nextRun(state,day) {
  const harbor=state.harbor;
  const mission=HARBOR_MISSIONS[harborProgress(harbor)];
  if (mission) return freshRun('story',mission.id);
  const template=selectHarborTrip(state.learning,harbor,day);
  const previous=harbor.lastTrips[template.id];
  let seed=harbor.nextSeed;
  if (previous) {
    if (template.id==='garden-delivery') {
      while (deliveryTotal(seed)===deliveryTotal(previous)) seed++;
    } else {
      const previousSpec=JSON.stringify(template.make(tripNumber(previous)).spec);
      while (JSON.stringify(template.make(tripNumber(seed)).spec)===previousSpec) seed++;
    }
  }
  harbor.nextSeed=seed+1;
  if (template.id==='garden-delivery') harbor.cargoLots.delivery=deliveryLot(seed,0);
  return freshRun('trip',template.id,seed);
}

function awardModel(state,place) {
  const kind=harborModelId(HARBOR_PLACES[place]);
  const active=state.island.worlds.find(world=>world.id===state.island.activeWorldId);
  if (active.objects.length<256&&active.nextId<1e9) {
    // Prefer the center, then search outwards on the ground before using higher layers.
    const near=Array.from({length:SIZE},(_,i)=>(i+7)%SIZE);
    for (let z=0;z<HEIGHT;z++) {
      for (const y of near) for (const x of near) {
        const position={x,y,z};
        if (!positionOK(position)||occupied(active,position)) continue;
        editWorld(active,{type:'object',kind,position,color:place},buildAccess(state.island,state.harbor));
        return active.id;
      }
    }
  }
  state.harbor.rewardQueue.push(kind);
  return null;
}

// Equivalent arrangements share one learning item.
const evidenceQuestion = item => ({
  skill:item.skill,type:'harbor',prompt:item.prompt,answer:'complete',data:item.spec
});
function recordHarborAttempt(state,item,draft,day,correct) {
  const question=evidenceQuestion(item);
  if (draft.firstEvidenceDay) {
    recordCorrection(state.learningHistory,{
      wrong:true,learningDay:draft.firstEvidenceDay,learningKey:questionFingerprint(question)
    },question,correct);
    return;
  }
  if (!draft.wrong&&recordLearning(state.learning,{
    engine:2,phase:'practice',usedHint:draft.helped
  },question,correct,day,state.learningHistory)&&!correct) draft.firstEvidenceDay=day;
}

function finishTask(state,run,item,day) {
  const {harbor}=state;
  const {answer}=run.draft;
  if (!state.days.includes(day)) state.days=[...state.days,day];
  harbor.activeRun=null;
  harbor.receipt={kind:run.kind,id:run.id,seed:run.seed,index:run.index,answer,worldId:null};
  if (run.kind==='story') {
    harbor.builtLayouts[run.id]=answer;
    const progress=harborProgress(harbor);
    if (progress===12) harbor.cargoLots.harvest={...harvestLot(progress),kg:answer};
    const lot=harbor.cargoLots.harvest;
    if (progress===13) Object.assign(lot,{stage:'arrived',total:answer});
    if (progress===14) Object.assign(lot,{stage:'packed',baskets:answer.map(group=>group.length)});
    if (progress===17) Object.assign(lot,{stage:'sold',sold:answer.map(group=>group.length)});
    if (progress%6===0) harbor.receipt.worldId=awardModel(state,item.place);
    return;
  }
  if (run.id==='garden-delivery') {
    const lot=harbor.cargoLots.delivery;
    lot.stage++;
    if (lot.stage===1) lot.baskets=answer.map(group=>group.length);
    if (lot.stage===2) lot.boats=answer.map(group=>group.length);
    if (lot.stage===3) Object.assign(lot,{opened:answer,remaining:lot.total-answer});
  }
  if (run.index+1<tripSteps(run.id)) {
    harbor.activeRun=freshRun('trip',run.id,run.seed,run.index+1);
  } else {
    harbor.lastTrips[run.id]=run.seed;
    harbor.completedTrips++;
  }
}

// Return a candidate only. The caller publishes it after the writer has stored it.
export function harborCandidate(state,action,day) {
  if (!missionPassed(state.island,'m01')) return null;
  const next={...state,harbor:structuredClone(state.harbor)};
  const {harbor}=next;
  const run=harbor.activeRun;
  if (action.type==='start'&&!run) {
    harbor.receipt=null;
    harbor.activeRun=nextRun(next,day);
    return next;
  }
  if (action.type==='acknowledge'&&run?.phase==='brief'&&harbor.receipt) {
    harbor.receipt=null;
    return next;
  }
  const item=harborTask(run,harbor.cargoLots);
  if (!item) return null;
  if (action.type==='begin'&&run.phase==='brief') {
    run.phase='work';
    run.draft=blankHarborDraft(item.spec);
    harbor.receipt=null;
    return next;
  }
  if (run.phase!=='work') return null;
  if (action.type==='draft'&&validDraft(item.spec,action.draft)) {
    run.draft={...structuredClone(action.draft),wrong:run.draft.wrong,firstEvidenceDay:run.draft.firstEvidenceDay};
    return next;
  }
  if (action.type!=='check') return null;
  const correct=checkHarborAnswer(item.spec,run.draft.answer);
  next.learning=structuredClone(state.learning);
  next.learningHistory=structuredClone(state.learningHistory);
  recordHarborAttempt(next,item,run.draft,day,correct);
  if (!correct) {
    run.draft.wrong=true;
    return next;
  }
  const chapterEnd=run.kind==='story'&&(harborProgress(harbor)+1)%6===0;
  if (chapterEnd) next.island=structuredClone(state.island);
  finishTask(next,run,item,day);
  return next;
}
