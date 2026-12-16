import { fields, bounded, freeze, uint } from './contracts.js';
import { markTransfers } from './term2/evidence.js';
import { registry } from './registry.js';
import { createRun, validRun, transition } from './mission.js';
import { fieldDefinition, fieldRouteCount, routeInfo, routeKey } from './fields.js';
import { fieldProblem } from './term1/rules.js';

// P1 journeys and P2 fieldwork share the opt-in slot, never the profile.
export const journeys = freeze(['turtle-bay','wind-station','cloud-bridge'].map(placeId => ({
  ...registry.places.find(p => p.placeId === placeId),
  missionId:registry.definitions.find(d => d.placeId === placeId).missionId,
  variants:registry.definitions.find(d => d.placeId === placeId).variants,
})));
const place = id => registry.places.find(p => p.placeId === id);
const pilot = id => journeys.find(p=>p.placeId===id);
const routeCount = fieldRouteCount+journeys.length;
const validKey = key => typeof key==='string' && (pilot(key) || routeInfo(key));
export const runKey = r => fieldDefinition(r.missionId) ? routeKey(r,r) :
  journeys.find(j=>j.missionId===r.missionId)?.placeId;
const landing = key => {
  const field=routeInfo(key);
  const placeId=field?.d.placeId??key;
  return {placeId,anchorId:place(placeId).anchorId,...(field?{route:key}:{})};
};
export const currentKey = data => data.location.route ?? data.location.placeId;
export const runAt = (state,id=currentKey(state)) => state.runs.find(r => runKey(r)===id);
const initial = slot => freeze({format:1, slot, location:landing('home'), runs:[]});
const allowedSize = format => format===2?1500000:64000;

function validDate(stamp) {
  if (!uint(stamp.checkedAtMs,253402300799999) || !Number.isInteger(stamp.offsetMinutes) ||
    stamp.offsetMinutes < -720 || stamp.offsetMinutes > 840) return false;
  const t=stamp.checkedAtMs+stamp.offsetMinutes*60000;
  return uint(t,253402300799999) && new Date(t).toISOString().slice(0,10)===stamp.localDay;
}
const stampKeys=['checkedAtMs','localDay','offsetMinutes'];
// A later abandoned practice must not erase an earlier independent result.
// Only immutable completions for the same objective can precede a retirement.
function validPredecessors(entry,runs) {
  const f=routeInfo(entry.key), ids=entry.preceding;
  if(!bounded(ids,routeCount) || ids.length!==new Set(ids).size) return false;
  return ids.every(id=>f && runs.some(run=>run.runId===id && run.status==='complete' &&
    fieldDefinition(run.missionId)?.objectiveId===f.d.objectiveId));
}
function validRecords(data) {
  if (!bounded(data.stamps,routeCount) || !bounded(data.replaced,routeCount) ||
      new Set(data.replaced.map(r=>r?.key)).size!==data.replaced.length) return false;
  const checked=data.runs.filter(r=>fieldDefinition(r.missionId) && r.firstCheck!==null);
  return data.stamps.length===checked.length &&
    new Set(data.stamps.map(s=>s?.id)).size===checked.length &&
    data.stamps.every(s=>fields(s,['id',...stampKeys]) && checked.some(r=>r.runId===s.id) && validDate(s)) &&
    data.replaced.every(r=>fields(r,['key','maxHint','firstCheck','stamp','seed','preceding']) && validKey(r.key) &&
      validPredecessors(r,data.runs) &&
      uint(r.seed) && (routeInfo(r.key)?.d.fixedSeed??r.seed)===r.seed && uint(r.maxHint,3) && [null,'incorrect'].includes(r.firstCheck) &&
      (r.firstCheck && routeInfo(r.key) ? fields(r.stamp,stampKeys) && validDate(r.stamp) : r.stamp===null));
}
function validate(data,slot,known=new Set()) {
  const v2=data?.format===2;
  if (!fields(data,['format','slot','location','runs',...(v2?['stamps','replaced']:[])]) ||
      !v2 && data.format!==1 || data.slot !== slot || !/^world-[123]$/.test(slot) ||
      !fields(data.location,['placeId','anchorId',...(v2 && data.location?.route?['route']:[])]) ||
      !bounded(data.runs,v2?routeCount:3)) return false;
  const {placeId,anchorId,route}=data.location;
  if (!place(placeId) || anchorId!==place(placeId).anchorId || route && routeInfo(route)?.d.placeId!==placeId) return false;
  for(const r of data.runs) {
    if (!known.has(r) && !validRun(r)) return false;
    if (v2 && fieldDefinition(r.missionId)) continue;
    if (!journeys.some(j=>j.missionId===r.missionId && j.variants[0].variantId===r.variantId && r.seed===0)) return false;
  }
  if (new Set(data.runs.map(r=>r.runId)).size!==data.runs.length ||
      new Set(data.runs.map(runKey)).size!==data.runs.length ||
      data.runs.filter(r=>r.status==='active').length>3 || v2 && !validRecords(data)) return false;
  return currentKey(data)==='home' || !!runAt(data);
}
export const validVoyage=(data,slot)=>validate(data,slot);

const problemOf=r=>fieldProblem(fieldDefinition(r.missionId),r.variantId,r.seed);
export function newSeed(state,key,offset=0) {
  const f=routeInfo(key);
  if (!f) return 0;
  if (f.d.table) return f.d.fixedSeed;
  if (f.d.lesson===75 && f.d.kind==='multmeaning' && !f.v.level) return 0;
  const past=state.replaced?.find(item=>item.key===key);
  const seen=new Set(state.runs.filter(r=>fieldDefinition(r.missionId)?.objectiveId===f.d.objectiveId)
    .map(r=>problemOf(r).fingerprint));
  for(const entry of state.replaced??[]) {
    const other=routeInfo(entry.key);
    if(other?.d.objectiveId===f.d.objectiveId)
      seen.add(fieldProblem(other.d,other.v.variantId,entry.seed).fingerprint);
  }
  const first=((past?past.seed+1:0)+offset)>>>0;
  for(let i=0;i<72;i++) {
    const seed=(first+i)>>>0;
    if (!seen.has(fieldProblem(f.d,f.v.variantId,seed).fingerprint)) return seed;
  }
  return first; // finite family exhausted: practice, not fresh evidence
}

// Never trust a stored independent boolean. Earlier encounters, including
// abandoned and guided attempts, rule out fresh evidence on the same problem.
export function observations(state) {
  const seen=new Set(), out=[];
  for (const run of state.runs) {
    const key=runKey(run), f=routeInfo(key);
    if (!f) continue;
    const {fingerprint}=problemOf(run);
    // The bounded retirement record retains only the latest seed. After
    // any retirement, freshness on this objective cannot be established
    // for newer work, but the already completed attempts are immutable.
    const fresh=!seen.has(fingerprint) && !state.replaced.some(r=>
      routeInfo(r.key)?.d.objectiveId===f.d.objectiveId && !r.preceding.includes(run.runId));
    seen.add(fingerprint);
    if (!run.firstCheck) continue;
    const {id,...stamp}=state.stamps.find(s=>s.id===run.runId);
    out.push({...stamp,runId:id,key,objectiveId:f.d.objectiveId,family:f.d.family,fingerprint,
      context:'practice',firstOutcome:run.firstCheck,maxHint:run.maxHint,
      corrected:run.firstCheck==='incorrect' && run.status==='complete',
      independent:fresh && f.v.level>0 && !run.maxHint && run.firstCheck==='correct'});
  }
  return markTransfers(state,out);
}
function now(id) {
  const date=new Date(), checkedAtMs=date.getTime(), offsetMinutes=-date.getTimezoneOffset();
  return {id,checkedAtMs,offsetMinutes,localDay:new Date(checkedAtMs+offsetMinutes*60000).toISOString().slice(0,10)};
}
const failed = 'Chưa lưu được. Mốc cũ vẫn nguyên. Con thử lại nhé.';
const conflict = 'Chuyến đi đã đổi. Tải lại trang để tiếp tục nhé.';
const invalid = 'Chưa đọc được chuyến đi. Dữ liệu cũ vẫn nguyên.';
export function openVoyage(slot,canWrite,getStore=()=>globalThis.localStorage) {
  const key='vuontoan-pilot:vu-tru:'+slot;
  let raw,state=initial(slot),error='';
  try {
    raw=getStore().getItem(key);
    if(raw!==null) {
      if(raw.length>allowedSize(2)) throw Error();
      const data=JSON.parse(raw);
      if(raw.length>allowedSize(data?.format) || !validVoyage(data,slot)) throw Error();
      state=freeze(data);
    }
  } catch { error=invalid; }

  // An explicit confirmation is required to retire a pending attempt. The
  // first error and highest hint survive replacement, but not the old objects.
  function prepare(id,replace) {
    if(error || id!=='home' && !validKey(id)) return null;
    const f=routeInfo(id);
    let runs=[...state.runs], stamps=[...(state.stamps??[])], replaced=[...(state.replaced??[])];
    const draft=()=>runs.filter(r=>r.status==='active');
    const exists=runAt(state,id);
    if(replace) {
      const old=draft().find(r=>r.runId===replace);
      if(!old || id==='home' || exists && old!==exists ||
         (old===exists ? old.seq<190 || !f : draft().length<3)) return null;
      const retired=runKey(old);
      const prev=replaced.find(r=>r.key===retired);
      const stamp=stamps.find(s=>s.id===old.runId);
      const objective=routeInfo(retired)?.d.objectiveId;
      const preceding=prev?.preceding??runs.filter(r=>objective && r.status==='complete' &&
        fieldDefinition(r.missionId)?.objectiveId===objective).map(r=>r.runId);
      const history={key:retired,preceding,maxHint:Math.max(prev?.maxHint??0,old.maxHint),
        seed:old.seed,firstCheck:prev?.firstCheck??old.firstCheck,
        stamp:prev?.stamp??(stamp?Object.fromEntries(stampKeys.map(k=>[k,stamp[k]])):null)};
      replaced=[...replaced.filter(r=>r.key!==retired),history];
      stamps=stamps.filter(s=>s.id!==old.runId);
      runs=runs.filter(r=>r!==old);
    }
    if(id!=='home' && (!exists || replace)) {
      if(draft().length>=3) return null;
      const d=f?.d??registry.definitions.find(d=>d.placeId===id);
      const r=createRun(d,{runId:globalThis.crypto.randomUUID(),variantId:f?.v.variantId??d.variants[0].variantId,
        seed:newSeed({...state,replaced},id)});
      if(!r) return null;
      runs.push(r);
    }
    const next={...state,location:landing(id),runs};
    if(f || replace || state.format===2) Object.assign(next,{format:2,stamps,replaced});
    return freeze({source:state,next});
  }
  function save(candidate) {
    if(error) return error;
    if(candidate?.source!==state || !validate(candidate.next,slot,new Set(state.runs))) return conflict;
    try {
      const store=getStore();
      if(!canWrite() || store.getItem(key)!==raw) return conflict;
      const serialized=JSON.stringify(candidate.next);
      if(serialized.length>allowedSize(candidate.next.format)) return failed;
      if(serialized!==raw) store.setItem(key,serialized);
      raw=serialized;
      state=freeze(candidate.next);
      return '';
    } catch {return failed;}
  }
  function act(action) {
    const run=runAt(state);
    if(!run) return conflict;
    const result=transition(run,action);
    if(!result.ok) return result.reason==='event-limit'?
      'Còn ít bước. Mình hoàn tất chuyến này nhé.':'Chọn lại vật đang có nhé.';
    const next={...state,runs:state.runs.map(r=>r===run?result.run:r)};
    if(fieldDefinition(run.missionId) && run.firstCheck===null && result.run.firstCheck!==null)
      next.stamps=[...state.stamps,now(run.runId)];
    return save({source:state,next});
  }
  function replaceState(next) {
    return save({source:state,next});
  }
  return {get state(){return state;},error,prepare,save,act,replaceState,clear:()=>replaceState(initial(slot))};
}
