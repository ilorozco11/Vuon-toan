import {choiceQuestion} from './question-policy.js';
import {explorationMission} from './exploration-catalog.js';
import {featuredJourneyModel,initialJourney,journeyCorrect,updateJourney,validJourney,demonstrateJourney} from './journey-engine.js';

export const EXPLORATION_VARIANTS = 48;

export const numbers = (length, start = 0) => Array.from({length}, (_, i) => start + i);
export const icons = (icon, n) => Array.from({length:n}, () => icon).join(' ');
const options = (answer, others = [answer - 1, answer + 1, answer + 2]) =>
  [...new Set([answer, ...others])].map(String);
const pick = (prompt, answer, choices, explanation, scene = []) =>
  ({mode:'pick', prompt, answer, labels:choices, explanation, scene});
const load = (prompt, bins, count, token, unit, explanation, capacity = count / bins.length) =>
  ({mode:'load', prompt, answer:capacity, labels:bins, scene:[], count, token, unit, explanation});
const sum = (prompt, target, values, unit, token, explanation, size = null) =>
  ({mode:'sum', prompt, answer:target, values, unit, token, size,
    labels:values.map(n => `${n.toLocaleString('vi-VN')} ${unit}`), explanation, scene:[]});

function classicModel(id, variant) {
  const n = variant % 8 + 2;
  const k = Math.floor(variant / 8) % 6 + 1;
  const start = n + k;
  switch (id) {
    case 'turtle-bay-1':
      return load('Chạm từng chú rùa để đưa cả đàn lên bãi. Có tất cả mấy chú?', ['Bãi cát'], n, '🐢', 'chú', `Đếm cả đàn được ${n} chú rùa.`);
    case 'turtle-bay-2': {
      const model = load(`Trên bãi có ${n} chú rùa. Đưa thêm mấy chú lên bãi để đủ 10?`,
        ['Bãi cát'], 10 - n + 2, '🐢', 'chú', `${n} + ${10 - n} = 10.`, 10 - n);
      return {...model, initial:n};
    }
    case 'turtle-bay-3':
      return pick(`Rùa đứng ở đá số ${start}, tiến thêm ${k} hòn. Chạm hòn đá Rùa sẽ đến.`,
        start + k, numbers(k + 3, start - 1), `${start} + ${k} = ${start + k}.`, [`🐢 Đá số ${start}`]);
    case 'turtle-bay-4':
      return load(`Chia đều ${2 * n} chú rùa lên hai bè. Hai bè có bao nhiêu chú mỗi bên?`,
        ['🛶 Bè lá sen', '🛶 Bè cỏ'], 2 * n, '🐢', 'chú', `${2 * n} : 2 = ${n} chú trên mỗi bè.`);
    case 'firefly-forest-1':
      return pick(`Có ${n} đom đóm, mỗi con có 2 cánh. Chạm số cánh của cả đàn.`,
        2 * n, options(2 * n), `2 × ${n} = ${2 * n} cánh.`, [icons('🪲', n)]);
    case 'firefly-forest-2':
      return load(`Treo 5 chiếc đèn lên mỗi cành. Có ${k + 1} cành.`,
        numbers(k + 1, 1).map(i => `🌿 Cành ${i}`), 5 * (k + 1), '🏮', 'đèn', `5 × ${k + 1} = ${5 * (k + 1)} chiếc đèn.`);
    case 'firefly-forest-3':
      return load(`Chia đều ${5 * k} hạt sáng cho 5 tổ.`, ['Sồi', 'Dẻ', 'Tre', 'Thông', 'Bàng'],
        5 * k, '✨', 'hạt', `${5 * k} : 5 = ${k} hạt mỗi tổ.`);
    case 'firefly-forest-4': {
      const trails = ['Lối Tre', 'Lối Sồi', 'Lối Thông'];
      const counts = [k, k + n, n];
      const shift = variant % 3;
      const rows = trails.map((name, i) => ({name, count:counts[(i + shift) % 3]}));
      return pick('Mỗi ✨ là một đom đóm. Chạm lối có nhiều đom đóm nhất.',
        rows.find(row => row.count === k + n).name, trails,
        `${k + n} lớn hơn cả ${k} và ${n}.`, rows.map(row => `${row.name} · ${icons('✨', row.count)}`));
    }
    case 'floating-market-1':
      return sum(`Chọn các giỏ quả để cân đúng ${n + k} kg.`, n + k, [n, k, n + k - 1, 1], 'kg', '🍎', `Có thể chọn ${n} + ${k} = ${n + k} kg.`);
    case 'floating-market-2':
      return sum(`Chọn các bình để đong đúng ${n + k} lít nước.`, n + k, [n, k, n + k + 1, 1], 'l', '🫗', `Cộng số lít trên các bình. Ví dụ ${n} + ${k} = ${n + k} l.`);
    case 'floating-market-3': {
      const bills = [5000, 2000, 2000, 1000, 1000, 1000, 5000];
      const price = [3000, 4000, 5000, 6000, 7000, 8000, 9000, 10000][n - 2];
      return sum(`Giỏ quả giá ${price.toLocaleString('vi-VN')} đồng. Chọn tiền trả vừa đủ.`, price, bills, 'đ', '💵', 'Cộng mệnh giá các tờ đã chọn. Tổng bằng giá giỏ quả là đúng.');
    }
    case 'floating-market-4': {
      const paid = k % 2 ? 10000 : 20000, price = n * 1000;
      return pick(`Khách đưa ${paid.toLocaleString('vi-VN')} đồng, giỏ giá ${price.toLocaleString('vi-VN')} đồng. Trả lại bao nhiêu đồng?`,
        paid - price, options(paid - price, [paid - price + 1000, price, paid]), `${paid} − ${price} = ${paid - price} đồng.`, ['🧺 Giỏ quả', '💵 Tiền khách trả']);
    }
    case 'cloud-bridge-1': {
      const shape = ['hình vuông', 'hình chữ nhật', 'hình tam giác'][variant % 3];
      return pick(`Chạm tấm ghép vừa khít mặt cầu ${shape}.`, shape,
        ['hình tam giác', 'hình vuông', 'hình chữ nhật', 'hình tròn'], `Mặt cầu ${shape} cần tấm cùng hình.`, [`Mặt cầu · ${shape}`]);
    }
    case 'cloud-bridge-2':
      return pick(`Tấm ván nằm giữa vạch ${k} cm và vạch ${k + n} cm. Chạm độ dài tấm ván.`,
        n, options(n), `Lấy vạch cuối trừ vạch đầu. ${k + n} − ${k} = ${n} cm.`, [`📏 ${k} cm ━━━ ${k + n} cm`]);
    case 'cloud-bridge-3':
      return sum(`Chọn đúng hai tấm ván ghép vừa khe cầu dài ${n + k + 3} cm.`,
        n + k + 3, [n, k + 3, n + 1, k + 2], 'cm', '🪵', `Hai tấm cần có tổng ${n + k + 3} cm. Ví dụ ${n} + ${k + 3} = ${n + k + 3}.`, 2);
    case 'cloud-bridge-4': {
      const distance = n + k + start + 1;
      return pick('Cộng độ dài ba đoạn đường gấp khúc. Cả đường dài mấy mét?', distance,
        options(distance), `${n} + ${k} + ${start + 1} = ${distance} m.`, [`↗ ${n} m ↘ ${k} m ↗ ${start + 1} m`]);
    }
    case 'wind-station-1': {
      const values = [n * 100 + k, n * 10 + k, n * 100 + k * 10];
      return {mode:'order', prompt:'Chạm các toa theo thứ tự từ số bé đến số lớn.', labels:values.map(String),
        answer:values.slice().sort((a,b) => a - b).join(' → '), scene:[], explanation:'So hàng trăm, rồi đến hàng chục và hàng đơn vị.'};
    }
    case 'wind-station-2':
      return sum(`Ghép kiện hàng gồm ${n - 1} trăm, ${k} chục và 1 đơn vị.`,
        (n - 1) * 100 + k * 10 + 1, [100 * (n - 1), k * 10, 1, 100, 10, 2], 'đơn vị', '📦',
        `Giá trị kiện hàng là ${(n - 1) * 100} + ${k * 10} + 1.`);
    case 'wind-station-3': {
      const hour = n + 1, minute = (k % 4) * 15;
      return {mode:'clock', prompt:`Chỉnh đồng hồ ga đến ${hour} giờ ${minute} phút.`,
        answer:`${hour}:${minute}`, labels:[], scene:[], explanation:`Kim dài chỉ số ${minute / 5 || 12}. Kim ngắn chỉ giờ ${hour} hoặc nằm giữa giờ ${hour} và giờ kế tiếp.`};
    }
    case 'wind-station-4': {
      const year = 2026 + k, month = variant % 12 + 1;
      const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
      const day = last - n % 4;
      return {mode:'calendar', prompt:`Tàu rời ga sau ngày ${day - 2} đúng 2 ngày. Chạm ngày khởi hành trong lịch tháng ${month} năm ${year}.`,
        year, month, answer:day, labels:numbers(last, 1).map(String), scene:[], explanation:`${day - 2} + 2 = ${day}. Tháng này có ${last} ngày.`};
    }
    case 'star-observatory-1': {
      const shapes = ['khối lập phương', 'khối trụ', 'khối cầu'];
      const clue = ['có sáu mặt vuông bằng nhau', 'có hai mặt đáy hình tròn', 'tròn như quả bóng'];
      return pick(`Chọn mẫu ${clue[variant % 3]} để lắp vào kính.`, shapes[variant % 3], shapes, 'Quan sát mặt và cạnh trên từng mẫu.');
    }
    case 'star-observatory-2': {
      const count = n + k;
      return pick('Đọc vạch kiểm đếm. Đài đã ghi được mấy ngôi sao?', count, options(count),
        `Mỗi nhóm gạch chéo có 5 vạch. Tổng là ${count} sao.`, [`${'||||╱  '.repeat(Math.floor(count / 5))}${'| '.repeat(count % 5)}`]);
    }
    case 'star-observatory-3':
      return pick('Mỗi ★ là một ngôi sao. Chòm Thỏ nhiều hơn chòm Rùa mấy sao?', k, options(k),
        `${n + k} − ${n} = ${k} sao.`, [`Thỏ · ${icons('★', n + k)}`, `Rùa · ${icons('★', n)}`]);
    case 'star-observatory-4': {
      const model = load(`Đài có ${n} sao rồi. Đưa thêm sao để thắp đủ ${n + k + 3} ô.`,
        ['Đài Sao'], k + 5, '⭐', 'sao', `${n + k + 3} − ${n} = ${k + 3} sao cần thêm.`, k + 3);
      return {...model, initial:n};
    }
    default: throw Error('Không tìm thấy thử thách.');
  }
}

export function explorationHelp(mode) {
  return ({
    pick:'Quan sát hình hoặc dữ kiện rồi chạm lựa chọn của bé.',
    sum:'Chạm để chọn một món, chạm lại để bỏ. Cộng các nhãn đã chọn.',
    order:'So số ở hàng trăm trước. Chạm các toa theo thứ tự, dùng Làm lại nếu cần.',
    load:'Chọn bến hoặc nhóm, rồi chạm mỗi món một lần để đưa vào.',
    clock:'Chọn giờ và phút rồi nhìn hai kim đồng hồ.',
    calendar:'Đếm tới trên lịch rồi chạm ngày khởi hành.',
    journey:'Làm từng bước rồi chạm Tiếp bước. Bé có thể quay lại sửa trước khi Kiểm tra.'
  })[mode];
}

const initialClassic = () => ({selected:[], counts:[], bin:0, hour:1, minute:0});
export const total = (data, state) => state.selected.reduce((value, index) => value + data.values[index], 0);

function gradeClassic(q, state) {
  const d = q.data;
  if (d.mode === 'load') return d.labels.every((_, i) => (state.counts[i] || 0) === Number(q.answer));
  if (d.mode === 'sum') return (!d.size || state.selected.length === d.size) && total(d,state) === Number(q.answer);
  if (d.mode === 'order') return state.selected.map(index => d.labels[index]).join(' → ') === q.answer;
  if (d.mode === 'clock') return `${state.hour}:${state.minute}` === q.answer;
  return d.labels[state.selected[0]] === q.answer;
}

function applyClassic(q, state, action, value) {
  const d = q.data, index = Number(value);
  const bounded = (n, limit) => Number.isInteger(n) && n >= 0 && n < limit;
  if (action === 'reset') Object.assign(state, initialClassic());
  if (action === 'hour' && d.mode === 'clock' && bounded(index - 1, 12)) state.hour = index;
  if (action === 'minute' && d.mode === 'clock' && [0,15,30,45].includes(index)) state.minute = index;
  if (action === 'bin' && d.mode === 'load' && bounded(index, d.labels.length)) state.bin = index;
  if (action==='bundle'&&q.islandMission==='firefly-forest-2'&&d.mode==='load'){
    if(![1,2,5].includes(index)||d.count-state.selected.length<index)return state;
    const picked=new Set(state.selected);
    const next=numbers(d.count).filter(i=>!picked.has(i)).slice(0,index);
    for(const i of next)applyClassic(q,state,'choose',i);
    return state;
  }
  if (action !== 'choose') return state;
  if (d.mode === 'load') {
    if (bounded(index, d.count) && !state.selected.includes(index)) {
      state.counts = d.labels.map((_, i) => (state.counts[i] || 0) + Number(i === state.bin));
      state.selected.push(index);
    }
  } else if (bounded(index, d.labels.length)) {
    if (d.mode === 'sum' && state.selected.includes(index)) state.selected = state.selected.filter(i => i !== index);
    else if (['sum','order'].includes(d.mode)) {
      if (!state.selected.includes(index)) state.selected.push(index);
    } else state.selected = [index];
  }
  return state;
}

// Stable per question, not per render. Buttons still submit their original data indices.
export function explorationChoiceOrder(q) {
  const indices=numbers(q.data.labels.length);
  if(!['sum','order'].includes(q.data.mode))return indices;
  let rng=2166136261;
  for(const c of `${q.islandMission}:${q.variant}:${q.data.labels.join('|')}`)rng=Math.imul(rng^c.charCodeAt(0),16777619)>>>0;
  for(let i=indices.length-1;i>0;i--){
    rng=(Math.imul(rng,1664525)+1013904223)>>>0;
    const j=Math.floor(rng/4294967296*(i+1));
    [indices[i],indices[j]]=[indices[j],indices[i]];
  }
  return indices;
}

function validClassic(q, x) {
  const modes = ['pick','calendar','sum','order','clock','load'];
  if (!modes.includes(q.data.mode) || !Array.isArray(x?.selected) || !Array.isArray(x.counts)) return false;
  const d = q.data, limit = d.mode === 'load' ? d.count : d.labels.length;
  return Number.isInteger(x.bin) && x.bin >= 0 && x.bin < Math.max(1, d.labels.length) &&
    Number.isInteger(x.hour) && x.hour >= 1 && x.hour <= 12 && [0,15,30,45].includes(x.minute) &&
    new Set(x.selected).size === x.selected.length && x.selected.every(i => Number.isInteger(i) && i >= 0 && i < limit) &&
    x.counts.length <= d.labels.length && x.counts.every(n => Number.isInteger(n) && n >= 0 && n <= limit) &&
    (d.mode !== 'load' || x.counts.reduce((sum,n) => sum + n,0) === x.selected.length);
}

function demonstrateClassic(q, step) {
  const x = initialClassic(), d = q.data;
  if (!step) return x;
  if (d.mode === 'load') {
    x.counts = d.labels.map(() => Number(q.answer));
    x.selected = numbers(x.counts.reduce((sum,n) => sum + n,0));
  } else if (d.mode === 'sum') {
    for (let mask = 1; mask < (1 << d.labels.length); mask++) {
      x.selected = numbers(d.labels.length).filter(i => mask & (1 << i));
      if (gradeClassic(q,x)) break;
    }
  } else if (d.mode === 'order') {
    x.selected = numbers(d.labels.length).sort((a,b) => Number(d.labels[a]) - Number(d.labels[b]));
  } else if (d.mode === 'clock') {
    [x.hour, x.minute] = q.answer.split(':').map(Number);
  } else x.selected = [d.labels.indexOf(q.answer)];
  return x;
}

// v16 originally encoded the content format in policyVersion. Keep that
// wire mirror for old clients; choiceQuestion's own policy can evolve freely.
const CLASSIC = 1, JOURNEY = 2;
export function explorationVersion(q) {
  if (q.contentVersion !== undefined && q.policyVersion !== undefined &&
      q.contentVersion !== q.policyVersion) return null;
  return q.contentVersion !== undefined ? q.contentVersion :
    q.policyVersion !== undefined ? q.policyVersion : CLASSIC;
}

function question(mission, variant, data, version) {
  if (['pick','order','sum'].includes(data.mode)) data.labels = data.labels.map(String);
  if (data.mode === 'pick' && mission.id !== 'turtle-bay-3') {
    const labels = data.labels;
    data.labels = choiceQuestion({answer:data.answer, choices:labels}, labels.length > 3 ? 2 : 1).choices;
  }
  const hints = data.hints || [explorationHelp(data.mode), data.explanation];
  const steps = data.hints ? [...data.hints, data.explanation] : [...hints];
  return {
    type:'activity', family:'exploration', islandMission:mission.id, variant,
    level:2, contentVersion:version, policyVersion:version, skill:mission.skill,
    data, prompt:data.prompt, answer:String(data.answer), choices:[],
    praise:'Bé vừa tiến thêm một bước!', explanation:data.explanation, hints, steps
  };
}

const equal = (a,b) => JSON.stringify(a) === JSON.stringify(b);
const stringList = xs => Array.isArray(xs) && xs.every(x => typeof x === 'string');

function validModel(q, model) {
  if (!model || !q.data || !stringList(q.hints) || !stringList(q.steps) ||
      !Array.isArray(q.data.labels) || q.prompt !== model.prompt ||
      q.answer !== String(model.answer) || Object.keys(q.data).length !== Object.keys(model).length) return false;
  // Only single-choice sets shuffle labels. Order, values and banknote
  // indices must keep the canonical correspondence to the saved picks.
  const randomLabels = model.mode === 'pick' && q.islandMission !== 'turtle-bay-3';
  const labels = model.labels.map(String);
  return Object.keys(model).every(key => {
    if (key !== 'labels') return equal(q.data[key],model[key]);
    return randomLabels ? equal([...q.data.labels].sort(), labels.sort()) : equal(q.data.labels,labels);
  });
}

// Two real content formats: do not route a failed Journey decoder through
// the classic model. A non-featured mission falls back only during generation.
function format(version, {model, initial, apply, grade, valid, demonstrate}) {
  function generate(mission, variant) {
    const data = model(mission.id,variant);
    return data ? question(mission,variant,data,version) : null;
  }
  return Object.freeze({
    generate, initial, grade, demonstrate, valid,
    validate(q) {
      const mission = explorationMission(q?.islandMission);
      return !!mission && q.type === 'activity' && q.family === 'exploration' &&
        explorationVersion(q) === version && mission.skill === q.skill &&
        Number.isInteger(q.variant) && q.variant >= 0 && q.variant < EXPLORATION_VARIANTS &&
        validModel(q,model(mission.id,q.variant));
    },
    transition(q, state, action, value) {
      // Legacy mutators act on a private draft, never on the session snapshot.
      return apply(q,structuredClone(state),action,value);
    },
    hint(q, level = 1) {
      return q.hints[Math.max(0,Math.min(q.hints.length - 1, level - 1))] ?? explorationHelp(q.data.mode);
    },
    repair(q, offset) {
      return generate(explorationMission(q.islandMission),(q.variant + offset) % EXPLORATION_VARIANTS);
    }
  });
}
const classic = format(CLASSIC, {
  model:classicModel, initial:initialClassic, grade:gradeClassic, apply:applyClassic,
  valid:validClassic, demonstrate:demonstrateClassic
});
const journey = format(JOURNEY, {
  model:featuredJourneyModel, initial:initialJourney,
  grade:(q,x) => journeyCorrect(q.data,x),
  apply:(q,x,action,value) => updateJourney(q.data,x,action,value),
  valid:(q,x) => validJourney(q.data,x),
  demonstrate:(q,step) => demonstrateJourney(q.data,step)
});
const byVersion = new Map([[CLASSIC,classic],[JOURNEY,journey]]);
export const explorationEngine = q => byVersion.get(explorationVersion(q));

export function explorationModel(id,variant,version=CLASSIC) {
  return (version === JOURNEY ? featuredJourneyModel(id,variant) : null) ?? classicModel(id,variant);
}
export function explorationQuestion(mission,variant,version=CLASSIC) {
  const engine = byVersion.get(version);
  if (!engine) throw Error('Không hỗ trợ phiên bản thử thách này.');
  return engine.generate(mission,variant) ?? classic.generate(mission,variant);
}
export const initialExploration = q => q ? explorationEngine(q).initial(q) : initialClassic();
export const explorationCorrect = (q,x) => explorationEngine(q).grade(q,x);
export const demonstrateExploration = (q,step) => explorationEngine(q).demonstrate(q,step);
export const validExplorationInteraction = (q,x) => explorationEngine(q)?.valid(q,x) ?? false;
// Keep the existing controller API (holds a reference to the interaction).
export function updateExploration(q, x, action, value) {
  return Object.assign(x,explorationEngine(q).transition(q,x,action,value));
}
