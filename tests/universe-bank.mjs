import assert from 'node:assert/strict';
import { missions, routeKey } from '../dist/universe/fields.js';
import { fieldProblem } from '../dist/universe/term1/rules.js';
import { newSeed } from '../dist/universe/voyage-store.js';
import { solution as first } from './term1-paths.mjs';
import { solution as second } from './term2-paths.mjs';

// A few legacy path helpers search for .ready, which isn't an independent
// oracle. For these families compute the target from the prompt and visible
// model, then search enabled actions only. No call to the checker.
const numbers = text => text.match(/\d+/g)?.map(Number) ?? [];
const date = day => new Date(day * 86400000);
const column = day => (date(day).getUTCDay() + 6) % 7;
const week = day => 1 + Math.floor((date(day).getUTCDate()-1 + column(day-date(day).getUTCDate()+1))/7);
const days = ['Thứ Hai','Thứ Ba','Thứ Tư','Thứ Năm','Thứ Sáu','Thứ Bảy','Chủ nhật'];
function drawing(frame) {
  const data = {line:[],poly:[],label:[],slab:[]};
  frame.draw(Object.fromEntries(Object.keys(data).map(k=>[k,(...args)=>data[k].push(args)])));
  return data;
}
function target(p) {
  const {kind, lesson} = p.d;
  const q=p.prompt, [a,b]=numbers(q), start=p.initial, frame=p.describe(start);
  switch (kind) {
    case 'kg': case 'litre': {
      let quantity=a;
      if(lesson===15) quantity=Array.from({length:11},(_,x)=>x).find(n=>{
        const [,left,,right]=drawing(p.describe({...start,n})).line[0];
        return left===right;
      });
      if([18,36].includes(lesson)) quantity=a+(q.includes('Gộp')?b:-b);
      return s=>s.tool===kind && s.n===quantity;
    }
    case 'add20': case 'story20': case 'sub20': case 'moreless': {
      const compare=kind==='moreless';
      const add=compare?/B nhiều hơn A|A ít hơn B/.test(q):q.includes('nhận');
      const why=compare?(add?'B > A':'A > B'):(add?'Nhận':'Gửi');
      return s=>s.n===a+(add?b:-b) && s.bundle===(kind==='add20') && s.why===(lesson===14?why:'');
    }
    case 'lines': {
      const points=[...frame.text.matchAll(/[ABC] (trái|phải) (trên|giữa|dưới)/g)]
        .map(([,x,y])=>[x==='trái'?-1:1,['trên','giữa','dưới'].indexOf(y)-1]);
      const tool=q.includes('đoạn')?0:q.includes('cong')?2:1;
      return s=>s.ends.length===2 && s.tool===tool &&
        points[s.ends[0]].every((x,i)=>x+points[s.ends[1]][i]===0);
    }
    case 'shapes': {
      const total=[...frame.text.matchAll(/[A-D]{2} (\d+)/g)].reduce((n,m)=>n+Number(m[1]),0);
      return s=>s.edges.length===3 && !s.edges.includes('AD') && s.value===total;
    }
    case 'flatshapes': {
      const outline=[0,1].map(frame=>{
        const diagram=p.describe({frame,edges:[]});
        const points=drawing(diagram).label.map(([l,x,y])=>[l,Math.atan2(y+1.17,x)]).sort((a,b)=>a[1]-b[1]);
        const edges=points.map(([l],i)=>[l,points[(i+1)%4][0]].sort().join('')).sort();
        const walk=diagram.text.match(/[A-D]{5}/)[0];
        const path=[...walk.slice(0,4)].map((c,i)=>[c,walk[i+1]].sort().join('')).sort();
        return edges.join()===path.join()?edges.join():null;
      });
      assert.equal(outline.filter(Boolean).length,1);
      return s=>s.frame!==null && [...s.edges].sort().join()===outline[s.frame];
    }
    case 'draw':
      return s=>s.ends.length===2 && Math.abs(s.ends[1]-s.ends[0])===a && (!Number.isFinite(b) || s.ends.includes(b));
    case 'assembly': {
      const [v,u,w]=drawing(frame).poly[0][0];
      const square=Math.abs((u[0]-v[0])-(w[1]-u[1]))<1e-7;
      return s=>s.cut!==null && s.fold===s.cut && s.cut!==2 && s.placed.every(Boolean) &&
        s.turns[0]===s.turns[1] && (square || !(s.turns[0]%2));
    }
    case 'calendar': {
      if(lesson===32) {
        const day=start.day+(b-week(start.day))*7+days.findIndex(d=>q.includes(d))-column(start.day);
        return s=>s.day===day && s.reason===(week(start.day)===b?'column':'row');
      }
      const [d,m,y]=numbers(q.match(/\d+\/\d+\/\d+/)[0]);
      const delta=q.includes('liền')?(q.includes('trước')?-1:1):0;
      return s=>s.day===Date.UTC(y,m-1,d)/86400000 + delta;
    }
    case 'clock': {
      const [h,m]=q.includes(':')?[...q.matchAll(/(\d+):(\d+)/g)].at(-1).slice(1).map(Number):
        [a+12*Number(q.includes('tối')),q.includes('rưỡi')?30:q.includes('15 phút')?15:0];
      const why=lesson===32?(h===start.hour?'minute':'hour'):'';
      return s=>s.hour===h && s.minute===m && s.reason===why;
    }
  }
}

function solve(p) {
  const {kind,lesson}=p.d, accept=target(p);
  if(!accept) return null;
  const queue=[[p.initial,[]]], seen=new Set();
  for(const [s,ids] of queue) {
    const key=JSON.stringify(s);
    if(seen.has(key)) continue;
    seen.add(key);
    assert(seen.size<10000,kind);
    if(ids.length && accept(s)) return ids;
    for(const {id,next} of p.describe(s).moves) if(next) queue.push([next,[...ids,id]]);
  }
  assert.fail('No route to '+kind+' in B'+lesson);
}

// Stop too soon, or replace one operation with another available at that
// exact step. Use only legal moves and the submit affordance, never the score.
function counterexample(problem, expected) {
  const {kind}=problem.d, facts=problem.params;
  if(kind==='order1000') return expected.toReversed();
  if(kind==='chance') {
    if(facts.goal===null) return [expected[0]==='say-0'?'say-1':'say-0','draw'];
    return expected.map(()=>'put-'+(facts.goal===2?facts.target:1-facts.target));
  }
  if(kind==='solids') {
    const different=facts.pieces.findIndex(x=>x!==facts.required[1] && facts.pieces.indexOf(x)!==Number(expected[0].slice(5)));
    return [expected[0],'part-'+different];
  }

  let position=problem.initial, alternate=null;
  for (const [i,id] of expected.entries()) {
    const scene=problem.describe(position);
    if(i && scene.attempted) return expected.slice(0,i);
    for (const move of scene.moves) {
      if (move.id!==id && move.next && problem.describe(move.next).attempted)
        alternate=[...expected.slice(0,i),move.id];
    }
    position=scene.moves.find(m=>m.id===id).next;
  }
  return alternate;
}

const history={runs:[]}, seen=new Set(), routes=[];
for (const d of missions) {
  const {lessonRef,questId,objectiveId,family,kind,lesson,boardId,section,missionId,trip,table}=d;
  for (const v of d.variants) {
    const key=routeKey(d,v), seed=newSeed(history,key);
    const p=fieldProblem(d,v.variantId,seed);
    const expected=solve(p) ?? (lesson<=36?first:second)(kind,v.level,seed,lesson);
    const wrong=v.level===0 ? counterexample(p,expected) : null;
    if(v.level===0) assert(wrong?.length,key);
    assert(expected.length && p.hints.length===3,key);
    const independent=v.level>0 && !seen.has(p.fingerprint);
    routes.push({lessonRef,questId,objectiveId,family,kind,lesson,boardId,section,missionId,trip,table,
      key,mode:v.variantId,seed,expected,counterexample:wrong,hints:p.hints,independent,place:d.placeId});
    seen.add(p.fingerprint);
    history.runs.push({missionId,variantId:v.variantId,seed});
  }
}

const school=routes.filter(r=>!r.table && !r.trip);
assert.equal(new Set(school.map(r=>r.boardId)).size,14);
assert.equal(new Set(school.map(r=>r.lessonRef)).size,75);
assert.equal(new Set(school.map(r=>r.lessonRef+':'+r.objectiveId)).size,200);
assert.equal(new Set(school.map(r=>r.objectiveId)).size,53);
assert.equal(school.filter(r=>r.lesson<=36).length,294);
assert.equal(school.filter(r=>r.lesson>36).length,327);
assert.equal(routes.filter(r=>r.table).length,40);
assert.equal(routes.filter(r=>r.trip).length,3);
assert.equal(new Set(routes.map(r=>r.key)).size,664);
process.stdout.write(JSON.stringify(routes));
