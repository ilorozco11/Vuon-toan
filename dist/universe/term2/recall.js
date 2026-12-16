// All summaries are derived from the current validated journal. They never
// escape this device, assign grades, or depend on a timer or a streak.
import { observations, runKey, newSeed } from '../voyage-store.js';
import { missions, routeKey, routeInfo } from '../fields.js';
import { day, representation } from './evidence.js';
import { createRun } from '../mission.js';
import { fieldProblem } from '../term1/rules.js';

const strands=['Số và phép tính','Đo lường','Hình học','Thời gian','Dữ liệu'];
function strand(d) {
  if(['kg','litre','money','measurechoice','lengthcalc','lengthunits'].includes(d.kind)) return strands[1];
  if(['solids','lines','shapes','flatshapes','draw','assembly'].includes(d.kind)) return strands[2];
  if(['clock','calendar'].includes(d.kind)) return strands[3];
  return ['tally','pictograph','chance'].includes(d.kind)?strands[4]:strands[0];
}
export { strands };
export function describeEvidence(o) {
  if(!o) return 'Chưa thử';
  if(o.maxHint) return 'Có gợi ý';
  if(o.corrected) return 'Đã tự sửa';
  if(o.context==='transfer') return 'Đã tự làm ở chỗ khác';
  return o.independent?'Tự làm đúng lần đầu':o.firstOutcome==='incorrect'?'Cần thử thêm':'Đã thử';
}
const compare=(a,b)=>a.priority-b.priority || a.order-b.order || a.d.lesson-b.d.lesson ||
  (a.d.missionId<b.d.missionId?-1:1);
export function recall(state,now=Date.now(),preference=0) {
  const rows=observations(state,now);
  const byId=new Map(rows.map(r=>[r.runId,r]));
  const sorted=(state.stamps??[]).flatMap(s=>byId.has(s.id)?[byId.get(s.id)]:[]);
  const active=state.runs.filter(r=>r.status==='active' && routeInfo(runKey(r)));
  const used=new Set(state.runs.map(runKey));
  const list=new Map();
  for(const d of missions) {
    if(!list.has(d.objectiveId)) list.set(d.objectiveId,{
      objectiveId:d.objectiveId,label:d.label,strand:strand(d),work:[],records:[],pending:[],choice:null,
    });
    const g=list.get(d.objectiveId);
    g.work.push(d);
  }
  for(const o of sorted) list.get(o.objectiveId).records.push(o);
  for(const run of active) list.get(routeInfo(runKey(run)).d.objectiveId).pending.push(run);
  const options=[];
  for(const g of list.values()) {
    const last=g.records.at(-1), recent=g.records.filter(o=>o.independent).slice(-2);
    const transfer=g.records.findLast(o=>o.context==='transfer');
    // A retired guided or incorrect attempt remains a reason to revisit.
    // The original note is retained even if the underlying objects are gone.
    g.retired=(state.replaced??[]).filter(r=>routeInfo(r.key)?.d.objectiveId===g.objectiveId &&
      (r.maxHint || r.firstCheck==='incorrect'));
    const retiredHelp=g.retired.some(r=>!g.records.some(o=>o.independent && !r.preceding.includes(o.runId)));
    const help=retiredHelp || g.pending.some(r=>r.maxHint || r.firstCheck==='incorrect') ||
      !!(last && (last.maxHint || last.firstOutcome==='incorrect'));
    g.last=last;
    g.transfer=transfer;
    g.labelNow=retiredHelp || (help && transfer)?'Nên ôn lại':g.pending.length?'Đang thử':describeEvidence(last);
    const due=last && now-last.checkedAtMs>=(transfer?7:1)*day;
    const priority=help?0:due?1:g.work.some(w=>w.lesson===preference)?2:!last?3:4;
    const seen=new Set(recent.map(o=>representation(routeInfo(o.key).d)));
    const choices=[];
    for(const d of g.work) {
      for(const v of d.variants) {
        const key=routeKey(d,v);
        if(used.has(key)) continue;
        const transferFit=recent.length===2 && due && !seen.has(representation(d));
        const retry=g.retired.some(r=>routeInfo(r.key).d.missionId===d.missionId);
        const score=(retry?12:0)+(v.level===1?0:v.level===2?1:2)+(transferFit&&v.level?0:5)+
          (d.lesson===preference?0:3)+(d.table?2:0);
        choices.push({d,key,v,score});
      }
    }
    const selected=choices.sort((a,b)=>a.score-b.score)[0];
    if(!selected && g.pending.length) continue;
    if(!selected) {
      // Never reopen a completed run or erase first evidence to get more
      // practice. Guided sandbox replays cannot change the saved ledger.
      const d=g.work.find(d=>!d.trip && !d.table && d.lesson===preference) ??
        g.work.find(d=>!d.trip && !d.table);
      if(!d) continue;
      const key='practice:'+routeKey(d,d.variants[1]);
      g.choice={key,d,reason:'Ôn thêm · không ghi kết quả',priority:6,order:last?.checkedAtMs??0};
      options.push(g.choice);
      continue;
    }
    const {d,key,v}=selected;
    const fingerprint=fieldProblem(d,v.variantId,newSeed(state,key)).fingerprint;
    const repeat=g.records.some(r=>r.fingerprint===fingerprint);
    const reason=repeat?'Ôn lại đề cũ':help?'Lần trước còn vướng':due?'Đã đến lúc thử lại':
      priority===2?'Bài được ưu tiên':!last?'Tìm chỗ mới':'Thử cách khác';
    g.choice={key,d,reason,priority:repeat?5:priority,order:last?.checkedAtMs??0};
    options.push(g.choice);
  }
  return {groups:[...list.values()],history:sorted,active,next:options.sort(compare)[0]};
}

// Transient, labelled practice. Try unseen data first; be honest when a
// finite family repeats. This never turns into a graded attempt on reload.
export function rehearsal(state,id,round=0) {
  if(!id.startsWith('practice:')) return null;
  const key=id.slice(9),f=routeInfo(key);
  if(!f || f.d.trip || f.d.table || f.v.level!==1) return null;
  if(state.runs.some(r=>r.status==='active' && routeInfo(runKey(r))?.d.objectiveId===f.d.objectiveId)) return null;
  const seed=newSeed(state,key,round);
  const run=createRun(f.d,{runId:'practice-'+round,variantId:f.v.variantId,seed});
  const fingerprint=fieldProblem(f.d,f.v.variantId,seed).fingerprint;
  const old=observations(state).some(o=>o.fingerprint===fingerprint);
  return {run,old,round};
}
