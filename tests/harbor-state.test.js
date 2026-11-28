import {SIZE,HEIGHT,groundLevel} from '../dist/island-materials.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fresh,validState,migrate,normalizeImport,inspectStoredVersion} from '../dist/state.js';
import {prepareStorageCommit} from '../dist/storage-state.js';
import {emptyHarbor,harborCandidate,validHarbor} from '../dist/harbor-state.js';
import {buildAccess,editWorld} from '../dist/creative.js';
import {recordMission} from '../dist/island.js';
import {HARBOR_MODELS} from '../dist/harbor-catalog.js';
import {STORY_ANSWERS,repeatAnswer} from './harbor-oracle.mjs';

const day='2026-11-28';
const v13=JSON.parse(readFileSync(new URL('./fixtures/v13-harbor-backup.json',import.meta.url)));
const apply=(s,type,options={})=>{
  const next=harborCandidate(s,{type,...options},day);
  assert.ok(next,type);
  assert.ok(validState(next),type+' '+JSON.stringify(next.harbor.activeRun??next.harbor.receipt));
  return next;
};

function begin(s) {
  if (!s.harbor.activeRun) s=apply(s,'start');
  return apply(s,'begin');
}
function solve(s,answer) {
  const prepared=apply(s,'draft',{draft:{...s.harbor.activeRun.draft,answer}});
  return apply(prepared,'check');
}
function playStory(s,from,to) {
  for (let i=from;i<to;i++) s=solve(begin(s),STORY_ANSWERS[i]);
  return s;
}

test('v13 restore and in-place upgrade preserve old data and initialize v14 exactly once',()=>{
  const old=structuredClone(v13);
  assert.equal(inspectStoredVersion(JSON.stringify(old)).status,'known');
  const upgraded=migrate(old);
  assert.equal(upgraded.version,14);
  assert.deepEqual(upgraded.harbor,emptyHarbor());
  assert.deepEqual(upgraded.island,old.island);
  assert.deepEqual(upgraded.learningHistory,old.learningHistory);
  assert.deepEqual(upgraded.results,old.results);
  assert.equal(upgraded.storageRevision,5);
  assert.deepEqual(migrate(upgraded),upgraded);
  assert.deepEqual(normalizeImport(old).harbor,emptyHarbor());
  assert.deepEqual(old,v13);
  assert.equal(validState({...upgraded,harbor:undefined}),false);
});

test('drafts and chapter rewards publish together only after the writer commits',()=>{
  const s=playStory(migrate(v13),0,5);
  const started=begin(s);
  const draft={...started.harbor.activeRun.draft,answer:STORY_ANSWERS[5]};
  const waiting=apply(started,'draft',{draft});
  const raw=JSON.stringify(waiting);
  const next=apply(waiting,'check');
  assert.equal(waiting.harbor.activeRun.draft.answer,STORY_ANSWERS[5]);
  assert.equal(waiting.harbor.builtLayouts.h06,undefined);
  assert.equal(waiting.island.worlds[0].objects.length,0);
  assert.equal(next.island.worlds[0].objects[0].kind,'harbor-dock');
  assert.equal(next.harbor.receipt.worldId,'world-1');
  assert.equal(prepareStorageCommit(next,raw,{writerOwned:false,lastRaw:raw}).ok,false);
  assert.equal(prepareStorageCommit(next,JSON.stringify(next),{writerOwned:true,lastRaw:raw}).reason,'stale_tab');
  const saved=prepareStorageCommit(next,raw,{writerOwned:true,lastRaw:raw});
  assert.ok(saved.ok);
  assert.equal(inspectStoredVersion(saved.serialized).status,'known');
  assert.equal(harborCandidate(saved.prepared,{type:'check'},day),null);
  assert.deepEqual(normalizeImport(waiting).harbor.activeRun,waiting.harbor.activeRun);
});

test('all story chapters, full island queue, removal, and warehouse access preserve the village',()=>{
  const upgraded=migrate(v13);
  const full=upgraded.island.worlds[0];
  for(let y=0;y<SIZE;y++) for(let x=0;x<SIZE;x++) for(let z=groundLevel(x,y);z<HEIGHT;z++) full.voxels[[x,y,z]]={material:'grass',color:0};
  let s=playStory(upgraded,0,6);
  assert.deepEqual(s.harbor.rewardQueue,['harbor-dock']);
  assert.deepEqual(s.island.worlds,upgraded.island.worlds);
  assert.equal(s.harbor.receipt.worldId,null);
  s.island.activeWorldId='world-2';
  s=playStory(s,6,36);
  assert.deepEqual(s.harbor.cargoLots.harvest,{id:'first-harvest',total:12,kg:7,stage:'sold',baskets:[6,6],sold:[5,4,3]});
  assert.deepEqual(s.island.worlds[1].objects.map(o=>o.kind),HARBOR_MODELS.slice(1).map(m=>m[0]));
  const before=structuredClone(s.harbor);
  const world=s.island.worlds[1],{x,y,z}=world.objects[0];
  editWorld(world,{type:'erase',position:{x,y,z}},buildAccess(s.island,s.harbor));
  assert.deepEqual(s.harbor,before);
  assert.deepEqual(migrate(s).harbor,before);
});

test('the same CargoLot survives all three scenes, keeps every fruit, and rejects altered imports',()=>{
  let s=playStory(migrate(v13),0,36);
  // Use only storydiv evidence so the first eligible job is the linked run.
  s.learning={skills:{storydiv:s.learning.skills.storydiv}};
  s=begin(s);
  assert.equal(s.harbor.activeRun.id,'garden-delivery');
  const {seed}=s.harbor.activeRun,{id,total}=s.harbor.cargoLots.delivery;
  for (let index=0;index<3;index++) {
    s=solve(s,repeatAnswer('garden-delivery',seed,index));
    const lot=s.harbor.cargoLots.delivery;
    assert.equal(lot.id,id);
    assert.equal(lot.total,total);
    assert.equal(lot.baskets.reduce((a,b)=>a+b),total);
    if (index>0) assert.equal(lot.boats.reduce((a,b)=>a+b),lot.baskets.length);
    assert.equal(lot.opened+lot.remaining,total);
    s=normalizeImport(s);
    if (index<2) s=begin(s);
  }
  assert.equal(s.harbor.cargoLots.delivery.opened,total/2);
  assert.equal(s.harbor.completedTrips,1);
  const changed=structuredClone(s);
  changed.harbor.cargoLots.delivery.baskets[0]++;
  assert.equal(validHarbor(changed.harbor),false);
  const invalid=structuredClone(s.harbor);
  invalid.activeRun={kind:'trip',id:'garden-delivery',seed:'x',index:1};
  assert.equal(validHarbor(invalid),false);
  assert.equal(validHarbor({...emptyHarbor(),builtLayouts:{h02:[[0,3]]}}),false);
  assert.equal(validState({...fresh(),harbor:s.harbor}),false);
  assert.ok(s.learning.skills.storydiv.attempts>3);
  s=begin(s);
  assert.notEqual(s.harbor.activeRun.id,'garden-delivery');
  const other=s.harbor.activeRun;
  s=solve(s,repeatAnswer(other.id,other.seed,0));
  assert.equal(s.harbor.completedTrips,2);
});
