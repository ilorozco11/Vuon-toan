import test from 'node:test';import assert from 'node:assert/strict';import {fresh} from '../dist/state.js';import {prepareStorageCommit} from '../dist/storage-state.js';import {submitQuestion} from '../dist/question-state.js';
test('storage preparation cannot overwrite an intervening first save or mutate the candidate',()=>{
 const candidate=fresh(),copy=structuredClone(candidate),raw=JSON.stringify({...fresh(),storageRevision:4,rewards:['test:1']});
 assert.equal(prepareStorageCommit(candidate,raw,{writerOwned:true,lastRaw:null}).reason,'stale_tab');
 assert.equal(prepareStorageCommit(candidate,raw,{writerOwned:false,lastRaw:raw,allowReplace:true}).reason,'other_writer');
 const prepared=prepareStorageCommit(candidate,raw,{writerOwned:true,lastRaw:raw});assert.equal(prepared.prepared.storageRevision,5);assert.deepEqual(candidate,copy);
 assert.equal(prepareStorageCommit(candidate,'broken',{writerOwned:true,lastRaw:'broken'}).reason,'corrupt');
 assert.equal(prepareStorageCommit(candidate,JSON.stringify({version:999}),{writerOwned:true,allowReplace:true,allowClearCorrupt:true}).reason,'newer_version');
});
test('wrong → reload → correction is assisted; duplicate submission and repair cannot score',()=>{
 const s={phase:'practice',engine:2,answered:false,score:0,wrong:false,usedHint:false};const original=structuredClone(s);
 const first=submitQuestion(s,false);assert.equal(first.retry,true);assert.equal(first.session.answered,false);assert.deepEqual(s,original);
 const afterReload=JSON.parse(JSON.stringify(first.session)),corrected=submitQuestion(afterReload,true);assert.equal(corrected.session.score,0);assert.equal(corrected.independent,false);assert.equal(corrected.session.answered,true);
 assert.equal(submitQuestion(corrected.session,true).accepted,false);
 const twice=submitQuestion(afterReload,false);assert.equal(twice.session.needsRepair,true);assert.equal(twice.session.answered,true);
 assert.equal(submitQuestion({...s,isRepair:true},true).session.score,0);
 const independent=submitQuestion(s,true);assert.equal(independent.session.score,1);assert.deepEqual(submitQuestion(s,true),independent);
});
