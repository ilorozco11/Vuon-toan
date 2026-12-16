import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {registry} from '../dist/universe/registry.js';
import {fieldDefinition} from '../dist/universe/fields.js';
import {createRun,describeRun,validRun,transition} from '../dist/universe/mission.js';
import {observations,validVoyage} from '../dist/universe/voyage-store.js';

// Use the very same independently derived inputs as the (slower) DOM
// rehearsal. Never regenerate a target using the answer being tested.
test('Q01–02: 664 routes, including wrong work, three hints, resume and repair on every guide',()=>{
  const routes=JSON.parse(execFileSync(process.execPath,['tests/universe-bank.mjs'],{
    encoding:'utf8',maxBuffer:4*1024*1024,
  }));
  const state={format:2,slot:'world-1',runs:[],stamps:[],replaced:[],
    location:{placeId:'home',anchorId:registry.places.find(p=>p.placeId==='home').anchorId}};
  let repairs=0;
  for(const [i,row] of routes.entries()){
    const {missionId,mode,seed,counterexample,expected,hints,key}=row;
    let run=createRun(fieldDefinition(missionId),{runId:'replay-'+i,variantId:mode,seed});
    assert.ok(run,key);
    const act=(type,targetId)=>{
      const args={runId:run.runId,expectedSeq:run.seq,type};
      if(type==='move') args.targetId=targetId;
      const result=transition(run,args);
      assert.ok(result.ok,JSON.stringify([key,type,targetId,result.reason]));
      run=result.run;
    };
    if(counterexample) {
      repairs++;
      for(const id of counterexample) act('move',id);
      act('check');
      assert.equal(run.firstCheck,'incorrect',key);
      for(const hint of hints) {
        act('hint');
        assert.equal(describeRun(run).hint,hint,key);
      }
      run=JSON.parse(JSON.stringify(run));
      assert.ok(validRun(run),key);
      for(const _ of counterexample) act('undo');
    }
    for(const id of expected) act('move',id);
    act('check');
    assert.equal(run.status,'complete',key);
    assert.equal(run.firstCheck,counterexample?'incorrect':'correct',key);
    assert.equal(run.maxHint,counterexample?3:0,key);
    assert.ok(validRun(JSON.parse(JSON.stringify(run))),key);
    state.runs.push(run);
    state.stamps.push({id:run.runId,checkedAtMs:i+1,localDay:'1970-01-01',offsetMinutes:0});
  }
  assert.ok(validVoyage(state,state.slot));
  assert.equal(repairs,207);
  assert.equal(routes.length,664);
  assert.deepEqual(observations(state).map(r=>[r.key,r.independent,r.corrected]),
    routes.map(r=>[r.key,r.independent,!!r.counterexample]));
});
