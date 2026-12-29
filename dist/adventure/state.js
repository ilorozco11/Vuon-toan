import {recordLearning, skillStatus} from '../curriculum.js';
import {questionFingerprint, recordCorrection, shiftDay, validDay} from '../learning-history.js';
import {creditAnswer} from '../workshop.js';
import {JOBS, MISSIONS, REGIONS, missionById} from './catalog.js';
import {beginAnswer, correctAnswer, problemFor, validAnswer} from './math.js';
import {emptyLife, validLife, events} from './life.js';

// The story order is part of the save contract, independent of the menu order.
const routes = new Map(REGIONS.map(({id}) => [
  id, MISSIONS.filter(m => m.region === id).sort((a,b) => a.chapter - b.chapter || a.step - b.step)
]));
const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const integer = (n, min, max) => Number.isSafeInteger(n) && n >= min && n <= max;
const exact = (value, keys) => isRecord(value) && Object.keys(value).length === keys.length &&
  keys.every(key => Object.hasOwn(value,key));
const validSeed = (a, n) => integer(n, 0, a.nextSeed - 1);
const story = item => item.kind === 'story';

export function emptyAdventure() {
  return {
    version:1, completed:{}, checkpoints:{}, lastRegion:null, receipt:null,
    nextSeed:1, lastPlayed:{}, needsReview:{}, life:emptyLife()
  };
}

export const migrateAdventure = profile => profile.version >= 17 ?
  structuredClone(profile.adventure) : emptyAdventure();

export function progress(a, region) {
  if (region === undefined) return Object.keys(a.completed).length;
  return routes.get(region)?.filter(item => Object.hasOwn(a.completed, item.id)).length ?? 0;
}

function chapterDone(a, region, chapter) {
  const last = routes.get(region)?.findLast(item => item.chapter === chapter);
  return !!last && Object.hasOwn(a.completed, last.id);
}

export function unlocked(a, region) {
  switch (region) {
    case 'companion': return true;
    case 'city':
    case 'detective': return chapterDone(a, 'companion', 1);
    // A forged save cannot count its own dinosaur missions towards the initial ten.
    case 'dino': return progress(a) - progress(a, 'dino') >= 10;
    case 'ocean': return chapterDone(a, 'city', 7);
    case 'space': return chapterDone(a, 'companion', 8);
    case 'park': return chapterDone(a, 'city', 1);
    default: return false;
  }
}

export const canFly = a => chapterDone(a, 'companion', 7);
export const gems = a => REGIONS.filter(({id}) =>
  Object.hasOwn(a.completed, routes.get(id).at(-1).id)
).map(({id}) => id);

export function companions(profile) {
  const a = profile.adventure;
  const species = ['bird', 'dragon', 'fox'];
  const friends = new Set();
  if (chapterDone(a, 'companion', 1)) friends.add('dragon');
  if (chapterDone(a, 'companion', 5)) friends.add('fox');
  if (chapterDone(a, 'city', 7)) friends.add('turtle');
  if (chapterDone(a, 'ocean', 1)) friends.add('penguin');
  if (chapterDone(a, 'companion', 8)) friends.add('owl');
  if (chapterDone(a, 'park', 6)) friends.add('robot');
  for (const i of profile.archipelago?.pets ?? []) friends.add(species[i]);
  return [...friends];
}

export function nextMission(a, region) {
  if (!unlocked(a, region)) return null;
  return routes.get(region).find(item => !Object.hasOwn(a.completed, item.id)) ?? null;
}

export function available(a, id) {
  const item = typeof id === 'string' && missionById(id);
  if (!item || !unlocked(a, item.region)) return false;
  if (!story(item)) return chapterDone(a, item.region, 1);
  return Object.hasOwn(a.completed, id) || nextMission(a, item.region)?.id === id;
}

function skillPriority(learning, day, skill) {
  const status = skillStatus(learning, skill);
  if (status === 'learning') return 0;
  if (status === 'new') return 2;
  return learning.skills[skill].samples.at(-1).day <= shiftDay(day,-3) ? 1 : 3;
}

export function suggestedJob(a, learning, day) {
  const latest = Math.max(0, ...Object.values(a.lastPlayed));
  return JOBS.filter(item => available(a, item.id)).sort((left,right) => {
    const l = a.lastPlayed[left.id] ?? 0, r = a.lastPlayed[right.id] ?? 0;
    return Number(l > 0 && l === latest) - Number(r > 0 && r === latest) ||
      skillPriority(learning, day, left.skill) - skillPriority(learning, day, right.skill) || l - r;
  })[0] ?? null;
}

export function suggestedReview(a, learning, day) {
  const due = Object.values(a.needsReview).sort((l,r) => l.day.localeCompare(r.day))[0];
  if (!due) return null;
  const item = missionById(due.id);
  // First prefer a transfer to a second context. A replay also uses new quantities.
  return JOBS.find(job => job.skill === item.skill && job.id !== item.id && available(a,job.id)) ??
    MISSIONS.find(m => m.skill === item.skill && m.id !== item.id && available(a,m.id)) ?? item;
}

export function suggested(a, learning, day) {
  const pending = a.checkpoints[a.lastRegion] ?? Object.values(a.checkpoints)[0];
  if (pending) return missionById(pending.id);
  const active = nextMission(a,a.lastRegion);
  if (active) return active;
  const next = REGIONS.map(({id}) => nextMission(a,id)).filter(Boolean);
  return next.sort((l,r) => skillPriority(learning,day,l.skill) -
    skillPriority(learning,day,r.skill))[0] ?? suggestedReview(a,learning,day) ?? suggestedJob(a,learning,day);
}

function validRun(a, region, run) {
  if (!exact(run,['id','seed','draft','bin','wrong','misses','helped','hint','family','firstEvidenceDay']) ||
      !available(a, run.id) || !validSeed(a,run.seed)) return false;
  const item = missionById(run.id);
  if (item.region !== region || (run.seed === 0) !== (story(item) && !a.completed[item.id])) return false;
  if (run.seed > 0 && run.seed <= (a.lastPlayed[item.id] || 0)) return false;
  const problem = problemFor(run.id,run.seed);
  return validAnswer(problem,run.draft) && integer(run.bin,0,problem.bins.length - 1) &&
    integer(run.hint,0,2) && integer(run.misses,0,2) && run.wrong === (run.misses > 0) &&
    run.hint >= run.misses && typeof run.family === 'boolean' && run.helped === (run.family || run.hint > 0) &&
    (run.firstEvidenceDay === null || (run.wrong && validDay(run.firstEvidenceDay)));
}

function validReceipt(a, receipt) {
  if (receipt === null) return true;
  if (!exact(receipt,['id','seed','day','draft','helped','family','first']) ||
      !available(a,receipt.id) || !validSeed(a,receipt.seed) || !validDay(receipt.day) ||
      typeof receipt.helped !== 'boolean' || typeof receipt.family !== 'boolean' ||
      (receipt.family && !receipt.helped) || receipt.first !== (receipt.seed === 0)) return false;
  const item = missionById(receipt.id);
  if (item.region !== a.lastRegion || a.checkpoints[item.region]) return false;
  const record = a.completed[item.id];
  if (story(item) && !record) return false;
  if (receipt.first) {
    if (!record || record.day !== receipt.day || record.helped !== receipt.helped) return false;
  } else if (a.lastPlayed[receipt.id] !== receipt.seed) return false;
  const problem = problemFor(receipt.id,receipt.seed);
  return validAnswer(problem,receipt.draft) && correctAnswer(problem,receipt.draft);
}

export function validAdventure(a) {
  if (!exact(a,['version','completed','checkpoints','lastRegion','receipt','nextSeed','lastPlayed','needsReview','life']) ||
      a.version !== 1 || !integer(a.nextSeed,1,Number.MAX_SAFE_INTEGER) ||
      ![a.completed,a.checkpoints,a.lastPlayed,a.needsReview].every(isRecord)) return false;
  for (const [id,record] of Object.entries(a.completed)) {
    const item = missionById(id);
    if (!item || !story(item) || !exact(record,['day','helped']) ||
        !validDay(record.day) || typeof record.helped !== 'boolean') return false;
  }
  for (const [region,entries] of routes) {
    const count = progress(a,region);
    if (count && (!unlocked(a,region) || entries.slice(0,count).some(m => !a.completed[m.id]))) return false;
  }
  if (a.lastRegion !== null && !unlocked(a,a.lastRegion)) return false;
  const seeds = new Set();
  for (const [id,seed] of Object.entries(a.lastPlayed)) {
    if (!available(a,id) || (story(missionById(id)) && !a.completed[id]) ||
        !seed || !validSeed(a,seed) || seeds.has(seed)) return false;
    seeds.add(seed);
  }
  for (const [region,run] of Object.entries(a.checkpoints)) {
    if (!validRun(a,region,run) || (run.seed && seeds.has(run.seed))) return false;
    if (run.seed) seeds.add(run.seed);
  }
  for (const [skill,review] of Object.entries(a.needsReview)) {
    if (!exact(review,['id','day']) || !available(a,review.id) || !validDay(review.day) ||
        skill !== missionById(review.id).skill || !(a.completed[review.id] || a.lastPlayed[review.id])) return false;
  }
  return validReceipt(a,a.receipt) && validLife(a.life);
}

function start(a, action) {
  if (!available(a,action.id)) return false;
  const item = missionById(action.id);
  const prior = a.checkpoints[item.region];
  if (prior && prior.id !== item.id && !action.replace) return false;
  a.receipt = null;
  a.lastRegion = item.region;
  if (prior?.id === item.id) {
    if (action.family) prior.helped = prior.family = true;
    return true;
  }
  let seed = 0;
  if (!story(item) || a.completed[item.id]) {
    // Changing cards or starting a new day must not bring back identical quantities.
    const old = a.lastPlayed[item.id] ?? 0;
    const oldFacts = JSON.stringify(problemFor(item.id,old).facts);
    for (let attempt = 0; attempt < 24; attempt++) {
      if (a.nextSeed >= Number.MAX_SAFE_INTEGER) return false;
      seed = a.nextSeed++;
      if (JSON.stringify(problemFor(item.id,seed).facts) !== oldFacts) break;
    }
  }
  const family = action.family === true;
  a.checkpoints[item.region] = {
    id:item.id, seed, draft:beginAnswer(problemFor(item.id,seed)), bin:0, wrong:false,
    misses:0, helped:family, hint:0, family, firstEvidenceDay:null
  };
  return true;
}

function saveAttempt(next, item, run, problem, day, correct) {
  const question = {
    skill:item.skill, type:'adventure', prompt:problem.prompt,
    answer:'complete', data:{kind:problem.kind, facts:problem.facts}
  };
  next.learningHistory = structuredClone(next.learningHistory);
  if (run.wrong) {
    if (run.firstEvidenceDay) recordCorrection(next.learningHistory,{
      wrong:true, learningDay:run.firstEvidenceDay, learningKey:questionFingerprint(question)
    },question,correct);
    return;
  }
  next.learning = structuredClone(next.learning);
  const session = {engine:2, phase:'practice', usedHint:run.helped};
  const recorded = recordLearning(next.learning,session,question,correct,day,next.learningHistory);
  if (recorded && !correct) run.firstEvidenceDay = day;
  if (recorded && correct && !run.helped) {
    next.workshop = {...next.workshop};
    creditAnswer(next.workshop,session,true);
  }
}

function submit(next, run, problem, day) {
  const a = next.adventure;
  const item = missionById(run.id);
  const correct = correctAnswer(problem,run.draft);
  saveAttempt(next,item,run,problem,day,correct);
  if (!correct) {
    run.misses = Math.min(2,run.misses + 1);
    run.hint = Math.max(run.misses,run.hint);
    run.helped = run.wrong = true;
    return;
  }
  if (run.helped) a.needsReview[item.skill] = {id:item.id, day};
  else delete a.needsReview[item.skill];
  if (!next.days.includes(day)) next.days = [...next.days,day];
  const first = story(item) && !a.completed[item.id];
  if (first) a.completed[item.id] = {day, helped:run.helped};
  else a.lastPlayed[item.id] = run.seed;
  if(run.family)a.life.family=Math.min(Number.MAX_SAFE_INTEGER,a.life.family+1);
  if (story(item)) {
    const festival=events.findIndex(([,region,chapter])=>region===item.region && chapter===item.chapter);
    if(festival>=0 && chapterDone(a,item.region,item.chapter) && !a.life.festivals.includes(festival)){
      a.life.festivals.push(festival);
    }
  }
  a.receipt = {id:item.id, seed:run.seed, day, draft:run.draft, helped:run.helped, family:run.family, first};
  delete a.checkpoints[item.region];
}

// Return an isolated candidate. The caller publishes it only after ProgressStore.commit succeeds.
export function adventureCandidate(profile, action, day) {
  if (!validDay(day) || !isRecord(action)) return null;
  const a = structuredClone(profile.adventure);
  const next = {...profile, adventure:a};
  if (action.type === 'life') {
    if (!validLife(action.life)) return null;
    a.life = structuredClone(action.life);
    return next;
  }
  if (action.type === 'start') return start(a,action) ? next : null;
  if (action.type === 'dismiss') {
    if (!a.receipt) return null;
    a.receipt = null;
    return next;
  }
  if (!routes.has(action.region)) return null;
  const run = a.checkpoints[action.region];
  if (!run || (action.id && action.id !== run.id)) return null;
  const problem = problemFor(run.id,run.seed);
  a.lastRegion = action.region;
  a.receipt = null;
  if (action.type === 'input') {
    if (action.draft !== undefined) {
      if (!validAnswer(problem,action.draft)) return null;
      run.draft = structuredClone(action.draft);
    }
    if (action.bin !== undefined) {
      if (!integer(action.bin,0,problem.bins.length-1)) return null;
      run.bin = action.bin;
    }
  } else if (action.type === 'hint') {
    run.hint = Math.min(2, run.hint + 1);
    run.helped = true;
  } else if (action.type === 'submit') submit(next,run,problem,day);
  else return null;
  return next;
}
