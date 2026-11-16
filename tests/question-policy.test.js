import test from 'node:test';
import assert from 'node:assert/strict';
import {lessons,makeQuestion,questionSet} from '../dist/content.js';
import {practiceSet,activityQuestion,renderActivity,initialInteraction} from '../dist/activities.js';
import {worlds,stageQuestions,wordQuest,questQuestion} from '../dist/quests.js';
import {MISSIONS,missionQuestions} from '../dist/island.js';
import {upgradeSession,replacementQuestion} from '../dist/learning-session.js';
import {fresh,stars} from '../dist/state.js';
function checkChoice(q,level){assert.equal(q.type,'choice');assert.ok(q.choices.includes(q.answer));assert.equal(q.choices.filter(a=>a===q.answer).length,1);assert.equal(new Set(q.choices).size,q.choices.length);assert.ok(q.choices.length>=2);assert.ok(q.choices.length<=(level===1?3:4))}
test('every lesson and mission uses touch answers with the promised mix',()=>{
 for(const l of lessons.slice(0,36))for(let repeat=0;repeat<10;repeat++){
  const qs=practiceSet(l);assert.equal(qs.filter(q=>q.type==='choice').length,6);assert.equal(qs.filter(q=>q.type==='activity').length,2);
  for(const q of qs){assert.equal(q.level,1);if(q.type==='choice'){checkChoice(q,1);assert.doesNotMatch(q.prompt,/□|quy luật|rồi lấy|Ba đoạn/)}else assert.doesNotMatch(renderActivity(q,initialInteraction(q)),/<input/)}
  questionSet(l,5).forEach(q=>checkChoice(q,1));
 }
 for(const m of MISSIONS)for(let repeat=0;repeat<10;repeat++){const qs=missionQuestions(m.id);assert.equal(qs.length,3);qs.forEach(q=>{checkChoice(q,m.region+1);assert.equal(q.level,m.region+1)})}
});
test('all 72 stages use choices and enforce cognitive levels independently of the numeric range',()=>{
 for(const w of worlds)for(const level of [1,2,3])for(let round=1;round<=4;round++){
  const qs=stageQuestions(`${w.id}:${level}:${round}`);
  assert.equal(qs.filter(q=>q.type==='choice').length,w.id==='detective'?6:4);
  for(const q of qs){assert.equal(q.level,level);if(q.type==='choice')checkChoice(q,level);else assert.doesNotMatch(renderActivity(q,initialInteraction(q)),/<input/)}
 }
 for(const w of worlds)for(const level of [1,2])for(let v=0;v<36;v++){
  const q=wordQuest(w.id,level,v);assert.ok(!['missingAdd','sequence','sum3','addSubtract'].includes(q.model.op),q.prompt);assert.doesNotMatch(q.prompt,/□|quy luật|rồi lấy|rồi lùi|Sau 30/);
  if(level===1&&w.id==='time')assert.match(q.prompt,/giờ đúng/);
  if(w.id==='shape'&&q.prompt.startsWith('Hai đầu'))assert.match(q.prompt,/vạch 0 cm/);
 }
 const advanced=Array.from({length:12},(_,i)=>wordQuest('detective',3,i));
 for(const op of ['missingAdd','sequence','addSubtract'])assert.ok(advanced.some(q=>q.model.op===op));
});
test('old sessions retain completed answers, scores, rewards and manipulation while simplifying pending work once',()=>{
 const state=fresh();state.rewards=['test:1'];state.island.blocks=48;
 const finished={...wordQuest('detective',3,4),type:'input'};delete finished.policyVersion;delete finished.minLevel;
 const pending={...finished,quest:{world:'detective',level:1,variant:4,interactive:false}};
 state.session={lesson:7,questId:'detective:1:1',phase:'practice',questions:[finished,pending],index:1,score:1,answered:false,interaction:{value:'2'},attempts:1};
 assert.ok(upgradeSession(state.session));assert.equal(state.session.questions[0].prompt,finished.prompt);assert.equal(state.session.questions[0].answer,finished.answer);assert.equal(state.session.score,1);assert.equal(stars(state),5);assert.equal(state.island.blocks,48);assert.equal(state.session.interaction,null);
 assert.notEqual(state.session.questions[1].model.op,'addSubtract');assert.equal(state.session.questions[1].type,'choice');assert.equal(upgradeSession(state.session),false);
 const q=activityQuestion('ten',0);delete q.policyVersion;
 const s={lesson:7,phase:'practice',questions:[q],index:0,score:0,answered:false,interaction:{moved:1,value:''}};
 upgradeSession(s);assert.equal(s.interaction.moved,1);assert.equal(s.questions[0].answer,q.answer);assert.ok(s.questions[0].choices.includes(q.answer));
 const old={...makeQuestion('add20',2),type:'input'};delete old.policyVersion;
 const s2={lesson:7,phase:'practice',questions:[old],index:0,score:1,answered:true};upgradeSession(s2);assert.equal(s2.answered,true);assert.equal(s2.score,1);assert.equal(s2.questions[0].answer,old.answer);
});
test('similar-question repair keeps difficulty and remains touch-only',()=>{
 for(const world of worlds)for(const level of [1,2,3])for(const interactive of [true,false]){
  const q=replacementQuestion(questQuestion(world.id,level,4,interactive),1);assert.equal(q.level,level);assert.notEqual(q.type,'input');assert.equal(q.quest.world,world.id);
 }
 const old=activityQuestion('shape',2);const q=replacementQuestion(old,1);assert.notEqual(q.data.mode,2);assert.doesNotMatch(renderActivity(q,initialInteraction(q)),/<input/);
});
