import {test} from 'node:test';
import assert from 'node:assert/strict';
import {townSnapshot, townSummary} from '../dist/universe/learning-town.js';
import {levels, missions, routeKey} from '../dist/universe/fields.js';
import {openVoyage, runAt} from '../dist/universe/voyage-store.js';
import {registry} from '../dist/universe/registry.js';
import {solution} from './term1-paths.mjs';

const school=missions.filter(d=>!d.table&&!d.trip);
const completed=d=>({missionId:d.missionId,status:'complete'});
const plain=runs=>townSnapshot({runs});

test('Empty journal renders all eleven actors and exactly 75 global lessons',()=>{
  const snapshot=plain([]);
  assert.deepEqual(Object.keys(snapshot),registry.places.map(p=>p.placeId));
  assert.equal(snapshot.home.totalLessons,75);
  for(const item of Object.values(snapshot)) {
    assert.equal(item.phase,'ready');
    assert.equal(item.completedLessons,0);
    assert.ok(item.totalLessons>0 && item.activity.actor && item.activity.hint);
    assert.ok(townSummary(item).endsWith('.'));
    assert.ok(Object.isFrozen(item) && Object.isFrozen(item.activity));
  }
});

test('Two modes or tasks in one lesson count once per place, and shared lessons once globally',()=>{
  const shelf=school.filter(d=>d.lesson===6);
  assert.ok(new Set(shelf.map(d=>d.placeId)).size>1);
  const duplicate = {...completed(shelf[0]),variantId:'different-mode'};
  const rows=[...shelf.map(completed), duplicate];
  const a=plain(rows);
  assert.deepEqual(a,plain([...rows].reverse()));
  assert.equal(a.home.completedLessons,1);
  for(const d of shelf) assert.equal(a[d.placeId].completedLessons,1);
  assert.equal(a.home.phase,'scaffold');
  assert.match(townSummary(a.home), /ít nhất một nhiệm vụ ở 1\/75 bài/);
});

test('Incomplete, old pilot routes, unknown and optional practice do not light the town',()=>{
  assert.deepEqual(plain([
    {missionId:school[0].missionId,status:'active'},
    {missionId:registry.definitions[0].missionId,status:'complete'},
    {missionId:'invalid.id',status:'complete'},
    ...missions.filter(d=>d.table||d.trip).map(completed),
  ]),plain([]));
});

test('Every canonical area has a finite full state; inputs are not modified',()=>{
  const runs=Object.freeze(school.map(d=>Object.freeze(completed(d))));
  const state=Object.freeze({runs});
  const snapshot=townSnapshot(state);
  for(const item of Object.values(snapshot)) {
    assert.equal(item.phase,'lit');
    assert.equal(item.completedLessons,item.totalLessons);
    assert.notEqual(item.activity.verb,plain([])[item.placeId].activity.verb);
  }
  assert.equal(state.runs,runs);
});

test('Correct answers change the town only after journal persistence; reload stays identical',()=>{
  let raw=null, denied=false;
  const storage={getItem:()=>raw,setItem:(_,v)=>{if(denied) throw Error('quota');raw=v;}};
  const load=()=>openVoyage('world-1',()=>true,()=>storage);
  const j=load(), d=school.find(d=>d.lesson===1);
  assert.equal(j.save(j.prepare(routeKey(d,levels[0]))),'');
  const move=id=>{
    const r=runAt(j.state);
    return j.act({runId:r.runId,expectedSeq:r.seq,...(id==='check'?{type:id}:{type:'move',targetId:id})});
  };
  const steps=solution(d.kind,0,runAt(j.state).seed,d.lesson);
  for(const id of steps) assert.equal(move(id),'');
  const pending=townSnapshot(j.state);
  denied=true;
  assert.ok(move('check'));
  assert.deepEqual(townSnapshot(j.state),pending);
  denied=false;
  assert.equal(move('check'),'');
  const finished=townSnapshot(j.state);
  assert.equal(finished[d.placeId].phase,'scaffold');
  assert.equal(finished[d.placeId].completedLessons,1);
  assert.deepEqual(finished,townSnapshot(load().state));
  assert.ok(move('check'));
  assert.deepEqual(finished,townSnapshot(j.state));
});
