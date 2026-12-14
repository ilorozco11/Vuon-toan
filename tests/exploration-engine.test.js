import test from 'node:test';
import {createHash} from 'node:crypto';
import {activityHelp} from '../dist/activity-help.js';
import assert from 'node:assert/strict';
import {explorationEngine, explorationVersion, EXPLORATION_VARIANTS} from '../dist/exploration-engine.js';
import {EXPLORATION_MISSIONS, EXPLORATION_REGIONS} from '../dist/island-exploration.js';
import {missionQuestion, recordMission} from '../dist/island.js';
import {fresh, normalizeImport} from '../dist/state.js';
import {validSession} from '../dist/session-validation.js';
import {replacementQuestion, upgradeSession} from '../dist/learning-session.js';
import {submitQuestion} from '../dist/question-state.js';
import {recordLearning, emptyLearning} from '../dist/curriculum.js';
import {emptyLearningHistory, weeklyEvidence} from '../dist/learning-history.js';

const journeyIds = ['cloud-bridge-3','cloud-bridge-4','wind-station-1','floating-market-3','floating-market-4'];
const copy = x => JSON.parse(JSON.stringify(x));

function ready() {
  const s = fresh();
  recordMission(s.island,'m01',3,2);
  for (const region of EXPLORATION_REGIONS) {
    for (const m of region.missions) recordMission(s.island,m.id,3,2);
  }
  return s;
}
const active = (q,interaction) => ({
  lesson:7,phase:'practice',game:'island',engine:2,islandRulesVersion:2,
  islandMission:q.islandMission,questions:[q],index:0,matched:[],interaction,score:0
});

test('legacy, v16 and explicit content versions: canonical models, pure transitions and preview-safe saves', () => {
  const s = ready();
  for (const m of EXPLORATION_MISSIONS) for (let variant=0;variant<EXPLORATION_VARIANTS;variant++) {
    for (const version of journeyIds.includes(m.id) ? [1,2] : [1]) {
      const q = missionQuestion(m.id,variant,version);
      const engine = explorationEngine(q);
      assert.equal(explorationVersion(q),version);
      assert.equal(q.policyVersion,version,'v16 rollback reader');
      assert.ok(engine.validate(q),m.id+' variant '+variant);
      assert.ok(engine.hint(q,99));
      const x = engine.initial(q), snapshot = copy(x);
      const action = version===2 ? 'journey-choose' : q.data.mode==='clock' ? 'hour' : 'choose';
      const changed = engine.transition(q,x,action,q.data.mode==='clock'?4:0);
      assert.deepEqual(x,snapshot,'original save is unchanged');
      assert.notDeepEqual(changed,x);
      assert.ok(engine.valid(q,changed));
      const legacy = copy(q);
      delete legacy.contentVersion;
      if (version===1 && variant%2===0) delete legacy.policyVersion;
      s.session = active(legacy,changed);
      assert.ok(validSession(s.session,s));
      assert.equal(upgradeSession(s.session),false);
      assert.deepEqual(s.session.questions[0],legacy);
      const fixed = replacementQuestion(legacy,1);
      assert.equal(fixed.skill,q.skill);
      assert.equal(explorationVersion(fixed),version);
      assert.equal(fixed.islandMission,q.islandMission);
      assert.notEqual(fixed.variant,q.variant);
      if (variant===0) {
        for (const card of [q,legacy]) {
          s.session = active(card,changed);
          const backup = normalizeImport(copy(s));
          assert.deepEqual(backup.session,s.session);
          assert.equal(upgradeSession(backup.session),false);
          assert.deepEqual(normalizeImport(copy(backup)).session,s.session);
        }
      }
    }
  }
});

test('invalid version pair and changed option-to-value mapping cannot be resumed', () => {
  const s = ready();
  for (const q of [missionQuestion('cloud-bridge-3',6,1),missionQuestion('cloud-bridge-3',6,2)]) {
    const legacy = copy(q);
    delete legacy.contentVersion;
    for (const patch of [{contentVersion:3},{policyVersion:null},{contentVersion:3-q.contentVersion}]) {
      assert.equal(validSession(active({...legacy,...patch},null),s),false);
    }
    const altered = copy(q);
    if (q.data.mode==='journey') altered.data.stages[0].target++;
    else altered.data.labels.reverse();
    assert.equal(validSession(active(altered,null),s),false);
  }
});

// Solve from the visible givens, not demonstrate(), model targets or the stored answer.
function solve(q) {
  const d = q.data, engine = explorationEngine(q);
  let x = engine.initial(q);
  const n = q.variant%8+2, k = Math.floor(q.variant/8)+1;
  const pick = i => { x=engine.transition(q,x,'journey-choose',i); };
  const next = () => { x=engine.transition(q,x,'journey-next',0); };
  const sumTo = (choices, goal, min, max, previous) => {
    for (let mask=1;mask<2**choices.length;mask++) {
      const indexes=choices.map((_,i)=>i).filter(i=>mask&(1<<i));
      if (indexes.length<min || indexes.length>max) continue;
      const values=indexes.map(i=>choices[i]).sort((a,b)=>a-b);
      if (values.join(',')===previous || values.reduce((a,b)=>a+b,0)!==goal) continue;
      indexes.forEach(pick);
      return values.join(',');
    }
    assert.fail('unreachable '+q.islandMission+':'+q.variant);
  };
  const [first,second,last] = d.stages.map(stage=>stage.options);
  if (d.kind==='bridge' || d.kind==='buyer') {
    const plank=d.kind==='bridge';
    const goal=plank?Number(d.scene[0].match(/\d+/)[0]):(4+q.variant%5)*1000;
    const prev=sumTo(first,goal,plank?2:1,plank?2:6);
    next(); sumTo(second,goal,plank?2:1,plank?2:6,prev);
  } else if (d.kind==='gap') {
    const [total,a,b] = d.scene.join(' ').match(/\d+/g).map(Number);
    pick(first.indexOf(a+b)); next(); pick(second.indexOf(total-a-b));
  } else if (d.kind==='train') {
    const i=last[0]>last[1]?0:1;
    const digit=[100,10,1].findIndex(place=>Math.floor(last[i]/place)!==Math.floor(last[i+1]/place));
    pick(i); next(); pick(digit); next();
    [...last].sort((a,b)=>a-b).forEach(value=>pick(last.indexOf(value)));
  } else {
    const change=(k%2?10000:20000)-1000*n;
    pick(first.findIndex(label=>Number(label.replace(/\D/g,''))===change)); next();
    sumTo(second,change,1,8);
  }
  return x;
}

test('independent solutions for 240 journeys; help and corrections never grant independent credit', () => {
  for (const id of journeyIds) for (let variant=0;variant<EXPLORATION_VARIANTS;variant++) {
    const q = missionQuestion(id,variant,2);
    const x = solve(q);
    const correct = explorationEngine(q).grade(q,x);
    assert.ok(correct,id+':'+variant);
    for (const flags of [{usedHint:true},{isRepair:true},{wrong:true},{}]) {
      const s = {...active(q,x),...flags};
      const h=emptyLearningHistory('2026-12-01');
      recordLearning(emptyLearning(),s,q,correct,'2026-12-01',h);
      const result=submitQuestion(s,correct);
      const expected=Object.keys(flags).length?0:1;
      assert.equal(result.session.score,expected);
      assert.equal(weeklyEvidence(h,'2026-12-01').rows[0]?.correct??0,expected);
    }
  }
});

// Oracle recorded from the pre-refactor v16 build. Keep the iteration order
// independent of the map's display order and the new registry.
test('all 1,392 classic and journey prompts retain Why, Help and tiered hints across reload', () => {
  const digest = createHash('sha256');
  for (const region of ['turtle-bay','firefly-forest','floating-market','cloud-bridge','wind-station','star-observatory']) {
    for (let n=1; n<=4; n++) {
      const id = region+'-'+n;
      for (let v=0; v<48; v++) for (const version of journeyIds.includes(id) ? [1,2] : [1]) {
        const q = missionQuestion(id,v,version);
        const restored = copy(q);
        delete restored.contentVersion;
        for (const model of [q,copy(q),restored]) {
          const engine = explorationEngine(model);
          for (const level of [1,2,3,99]) {
            assert.equal(engine.hint(model,level),q.hints[Math.min(level-1,q.hints.length-1)]);
          }
          assert.deepEqual(activityHelp(model),activityHelp(q));
          assert.deepEqual(model.steps,q.steps);
        }
        digest.update(JSON.stringify([id,v,version,restored.hints,restored.steps,activityHelp(restored)]));
      }
    }
  }
  assert.equal(digest.digest('hex'),'9153e98a08b1b8475d30f44b7b113c8ef219c3a9ab4b9de5401f5ce2ad0b1406');
});
