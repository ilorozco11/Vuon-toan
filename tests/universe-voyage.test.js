import test from 'node:test';
import assert from 'node:assert/strict';
import { bayDefinition, bridgeDefinition } from '../dist/universe/registry.js';
import { bayRules, bridgeRules } from '../dist/universe/shore-rules.js';
import { createRun, describeRun, maxRunEvents, transition, validRun } from '../dist/universe/mission.js';
import { openVoyage, runAt, validVoyage } from '../dist/universe/voyage-store.js';
import { adapter as bay } from '../dist/universe/bay-view.js';
import { adapter as bridge } from '../dist/universe/bridge-view.js';

const make = def => createRun(def,{runId:'qa-1',variantId:def.variants[0].variantId,seed:0});
const event = (run, name) => ({runId:run.runId, expectedSeq:run.seq,
  ...(['undo','check','hint'].includes(name) ? {type:name} : {type:'move',targetId:name})});
function advance(run, name) {
  const result = transition(run,event(run,name));
  assert.ok(result.ok,name);
  return result.run;
}

test('B02 counts intervals, not the starting stone; hints and first result survive undo', () => {
  const p = bayRules.make(bayDefinition,'raft-1-plus-3',0);
  const raft = advance(make(bayDefinition),'turtle');
  assert.equal(bayRules.replay(p,['stone-4']),null);
  for (let x = -1; x <= 6; x++) {
    const result = transition(raft,event(raft,'stone-'+x));
    if (x < 0 || x === 1 || x > 5) { assert.equal(result.ok,false); continue; }
    const checked = advance(result.run,'check');
    assert.equal(checked.status,x === 4 ? 'complete' : 'active');
    if (x === 4) continue;
    const helped = advance(checked,'hint');
    assert.equal(transition(helped,event(helped,'check')).ok,false);
    const corrected = ['undo','stone-4','check'].reduce(advance,helped);
    assert.equal(corrected.firstCheck,'incorrect');
    assert.equal(corrected.status,'complete');
    assert.equal(corrected.maxHint,1);
    assert.ok(validRun(structuredClone(corrected)));
    assert.equal(validRun({...corrected,firstCheck:'correct'}),false);
  }
});

test('B57 independent endpoint oracle for all 1,024 placements, including two distinct fours', () => {
  const p = bridgeRules.make(bridgeDefinition,'span-8',0);
  const sizes = [3,5,4,4];
  let solutions = 0, invalid = 0;
  for (let i=0; i<4; i++) for (let j=0; j<4; j++) {
    for (let a=0; a<8; a++) for (let b=0; b<8; b++) {
      const steps = ['plank-'+i+':'+a, 'plank-'+j+':'+b];
      const pos = bridgeRules.replay(p,steps);
      if (i === j) { assert.equal(pos,null); invalid++; continue; }
      const fits = sizes[i]+sizes[j] === 8 && ((a === 0 && b === sizes[i]) || (b === 0 && a === sizes[j]));
      const result = bridgeRules.check(p,pos);
      assert.equal(result.ready,fits,steps.join('/'));
      if (fits) {
        solutions++;
        const finished = [...steps,'check'].reduce(advance,make(bridgeDefinition));
        assert.equal(finished.status,'complete');
        assert.ok(validRun(finished));
      }
    }
  }
  assert.equal(solutions,8);
  assert.equal(invalid,256);
  assert.equal(bridgeRules.replay(p,['plank-2:8']),null);
  assert.deepEqual(bridgeRules.check(p,bridgeRules.replay(p,['plank-1:0','plank-0:4'])).objectiveFacts,
    {holes:[7],overlaps:[4],excess:0});
});

test('The event cap cannot strand either family after an incorrect attempt', () => {
  for (const [def,first,wrong,right] of [[bayDefinition,'turtle','stone-5','stone-4'],
    [bridgeDefinition,'plank-1:0','plank-2:5','plank-0:5']]) {
    let run = make(def);
    for (let i=0; i<125; i++) run = [first,'undo'].reduce(advance,run);
    run = [first,wrong,'check'].reduce(advance,run);
    assert.ok(!describeRun(run).actions.some(a => a.type === 'hint'));
    const done = ['undo',right,'check'].reduce(advance,run);
    assert.ok(validRun(done));
    assert.equal(done.seq,maxRunEvents);
    assert.equal(done.status,'complete');
  }
});

test('Landing, hint and completion are atomic; reject stale lease, tampering, corrupt or cross-slot save', () => {
  let unlocked = true, blocked = false;
  const data = new Map([['vuontoan-pilot:ga-gio:world-1','unchanged']]);
  const key = 'vuontoan-pilot:vu-tru:world-1';
  const store = {
    getItem:k=>data.get(k)??null,
    setItem(k,v) { assert.equal(k,key); if (blocked) throw Error('quota'); data.set(k,v); },
  };
  const load = () => openVoyage('world-1',()=>unlocked,()=>store);
  let j = load();
  const move = name => j.act(event(runAt(j.state),name));
  const delayed = j.prepare('wind-station');
  assert.equal(data.has(key),false);
  assert.equal(j.save(j.prepare('turtle-bay')),'');
  assert.ok(j.save(delayed));
  const stale = load();
  assert.equal(move('turtle'),'');
  assert.ok(stale.save(stale.prepare('cloud-bridge')));
  blocked = true;
  const before = j.state;
  assert.ok(j.save(j.prepare('home')));
  assert.ok(move('hint'));
  assert.equal(j.state,before);
  blocked = false;
  unlocked = false;
  assert.ok(move('stone-4'));
  unlocked = true;
  assert.equal(move('stone-4'),'');
  blocked = true;
  assert.ok(move('check'));
  assert.equal(runAt(load().state).status,'active');
  blocked = false;
  j = load();
  assert.equal(move('check'),'');
  const done = runAt(j.state);
  assert.ok(move('check'));
  for (const id of ['wind-station','cloud-bridge','home','turtle-bay']) {
    assert.equal(j.save(j.prepare(id)),'');
    j = load();
    assert.deepEqual(runAt(j.state,'turtle-bay'),done);
  }
  assert.equal(j.state.runs.length,3);
  assert.equal(validVoyage(j.state,'world-2'),false);
  assert.equal(validVoyage({...j.state,stars:9},'world-1'),false);
  for (const bad of ['{','null',JSON.stringify({...j.state,runs:[done,done]}),' '.repeat(64001)]) {
    data.set(key,bad);
    const invalid = load();
    assert.ok(invalid.error);
    assert.equal(invalid.prepare('home'),null);
    assert.equal(data.get(key),bad);
  }
  assert.equal(data.get('vuontoan-pilot:ga-gio:world-1'),'unchanged');
});

test('Projected targets are non-overlapping, in the play field and at least 48px on small screens', () => {
  for (const [adapter,run] of [[bridge,make(bridgeDefinition)],[bay,advance(make(bayDefinition),'turtle')]]) {
    const frame = adapter(describeRun(run),false);
    for (const [width,height,top,bottom] of [[320,568,168,76],[360,640,165,72],
      [640,360,76,70],[844,390,76,70],[1280,800,143,72]]) {
      const {buttons,vertices} = frame.draw({width,height,top,bottom});
      assert.ok(vertices.length && vertices.every(Number.isFinite));
      for(const t of buttons) {
        assert.ok(t.w>=48 && t.h>=48 && t.x-t.w/2>=0 && t.x+t.w/2<=width);
        assert.ok(t.y-t.h/2>=top && t.y+t.h/2<=height-bottom);
        assert.ok(buttons.every(u=>u===t ||
          Math.abs(t.x-u.x)>=(u.w+t.w)/2 || Math.abs(t.y-u.y)>=(u.h+t.h)/2));
      }
    }
  }
});
