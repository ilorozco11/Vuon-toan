// The scene is a projection of the amounts, not the source of the answer.
const ink = '#17334b', wood = '#9d5430', straw = '#ffcc67', cream = '#fff1cb';
const leaf = '#347758', teal = '#13798f', water = '#48d5ee';
const move = (id, label, title, next, selected = false) => ({id, label, title, next, selected});
const settings = (a, b, plus) => ({
  a, b, plus, goal: plus ? a+b : a-b, sign: plus ? '+' : '−',
});

// The first 20 pairs are distinct even modulo commutativity. For subtraction
// the same two parts determine both inverse facts, e.g. 11−2 and 11−9.
const pairs = [];
for (let a=2; a<=9; a++)
  for (let b=a; b<=9; b++)
    if (a+b>10) pairs.push([a,b]);
pairs.push(...pairs.filter(([a,b]) => a!==b).map(([a,b]) => [b,a]));

function facts(kind, level, seed, lesson) {
  const offset = kind === 'story20' ? ({10:3,14:5,36:9}[lesson] ?? 0)
    : kind === 'moreless' && lesson === 36 ? 7 : 0;
  const i = seed + level*7 + offset;
  if (kind === 'add20' || kind === 'sub20') {
    const plus = kind === 'add20';
    const first = plus ? [8,7] : [6,8];
    const start = lesson === 7 || lesson === 11
      ? pairs.findIndex(([x,y]) => x === first[0] && y === first[1])
      : lesson === 8 ? 0 : (lesson*5) % pairs.length;
    const [x,y] = pairs[(start+i) % pairs.length];
    return plus ? settings(x,y,true) : settings(x+y,x,false);
  }
  if (kind === 'moreless') {
    const b = 2 + (3 + i) % 5;
    const plus = i%2 === 1;
    return settings(plus ? 6+i%8 : 10+(2+i)%6,b,plus);
  }
  // Before B11, taking away never requires breaking a ten.
  const b = 1 + (3+i) % 6, plus = i%2 === 0;
  const a = plus ? 6+(2+Math.floor(i/2))%4
    : lesson <= 10 ? 10+b+i%(10-b) : 9+i%8;
  return settings(a,b,plus);
}

function plot(d, x, n, label, noun, bundle = false) {
  // Two ten-frames, arranged in rows of five. The strap covers no seeds.
  d.slab(x,-1.44,5.07,3.26,wood,-.1,.22);
  d.slab(x,-1.45,4.93,3.12,straw,-.05);
  for (let row=0; row<4; row++) {
    const y = -2.51 + row*.7;
    const tied = bundle && row<2;
    d.slab(x,y,4.75,.66,tied ? leaf : '#663923',.01);
    for (let col=0; col<5; col++) {
      const cx = x + (col-2)*.91, filled = 5*row + col < n;
      d.slab(cx,y,.72,.5,filled ? '#5e422a' : '#9e6b45',.03,.03);
      if (!filled) continue;
      if (noun==='kiện') {
        d.slab(cx,y,.53,.36,straw,.085,.06);
        d.slab(cx,y,.08,.36,wood,.1,.02);
      } else if (noun==='củ') {
        d.poly([[cx-.19,y-.1],[cx+.2,y-.1],[cx,y+.23]],'#ffac5d',.095);
        d.line(cx,y-.09,cx+.11,y-.22,'#bdf67a',.09,.1);
      } else {
        d.poly([[cx-.27,y],[cx-.1,y-.2],[cx+.21,y-.17],[cx+.26,y+.04],
          [cx+.07,y+.2],[cx-.19,y+.15]],tied ? '#aff695' : cream,.09);
        d.line(cx-.08,y+.06,cx+.08,y-.07,wood,.055,.105);
      }
    }
  }
  if (bundle) d.slab(x,-1.46,4.86,.105,'#abf196',.12,.05);
  d.label(label,x,.54,'tick');
}

function seedTrays(kind, level, seed, lesson) {
  const {a,b,plus,goal,sign} = facts(kind,level,seed,lesson);
  const exchange = kind === 'add20' || kind === 'sub20';
  const compare = kind === 'moreless';
  const inverse = compare && level === 2;
  const reason = lesson === 14;
  const noun = lesson === 33 ? 'kiện' : level === 2 ? 'củ' : 'hạt';
  const bed = compare ? 'B' : lesson === 33 ? 'Quầy' : level === 2 ? 'Sọt' : 'Khay';
  const other = compare ? 'A' : plus ? 'Giỏ' : 'Trạm';
  const action = plus ? 'nhận' : 'gửi';
  const relation = plus !== inverse ? 'nhiều' : 'ít';
  const why = compare ? (plus ? 'B > A' : 'A > B') : plus ? 'Nhận' : 'Gửi';
  const start = exchange && level === 2 ? a+(plus?1:-1) : a;
  const first = compare ? 'A có '+a+' '+noun+'. '+(inverse?'A':'B')+' '+relation+' hơn '+(inverse?'B':'A')+' '+b+' '+noun+'. Sửa B.'
    : exchange ? bed+' có '+a+' '+noun+', '+action+' '+b+'. '+(plus?'Gom 10.':'Mở 10.')+(level===2?' Sóc đã chuyển 1.':'')
    : level===2 ? 'Sổ Sóc: '+a+' củ. Phiếu '+action+': '+b+' củ. Sửa sọt.'
    : 'Sóc có '+a+' '+noun+', '+action+' '+b+' '+noun+'. Sửa '+bed.toLowerCase()+'.';
  const prompt = first + (reason ? ' Chọn lý do.' : '');
  const example = compare
    ? (goal===8 ? 'M có 7. M nhiều hơn N 2. Vậy N có 7 − 2 = 5.' : 'M có 6. M ít hơn N 2. Vậy N có 6 + 2 = 8.')
    : !exchange ? (plus ? 'Thỏ có 3, nhận 2, được 5.' : goal===7?'Thỏ có 6, gửi 2, còn 4.':'Thỏ có 9, gửi 2, còn 7.')
    : goal === 13 || goal === 7
      ? (plus ? '9 + 6 = 10 + 5 = 15.' : '15 − 6 = 10 − 1 = 9.')
      : (plus ? '9 + 4 = 10 + 3 = 13.' : '13 − 6 = 10 − 3 = 7.');
  const rule = compare ? 'Luống nào nhiều hơn? Đọc lại xem ai được so với ai.'
    : exchange ? (plus ? 'Chuyển đủ mười vào '+bed.toLowerCase()+', rồi gom thành một chục.' : 'Đếm phần lẻ. Nếu thiếu thì mở một chục.')
    : 'Nhận thì số lượng tăng. Gửi đi thì số lượng giảm.';
  const explain = a+' '+sign+' '+b+' = '+goal+' '+noun+'.';
  const walk = compare ? 'B phải '+(plus?'nhiều':'ít')+' hơn A. '
    : exchange ? (plus ? 'Bù '+(10-a)+' cho đủ mười, còn '+(goal-10)+' lẻ. '
      : 'Từ '+a+', gửi '+(a-10)+' lẻ. Mở chục, gửi tiếp '+(10-goal)+'. ') : '';
  return {
    fingerprint: kind+':'+(plus ? Math.min(a,b)+'+'+Math.max(a,b) : a+'-'+b),
    prompt, initial: {n:start, bundle:exchange && !plus, why:''}, confirm:compare?'Gắn biển':'Chốt sổ',
    hints:[rule,'Ví dụ: '+example,
      walk+explain+(reason?' Chọn “'+why+'”.':'')],
    describe(s) {
      const reserve = (plus ? a+b : a)-s.n;
      const loose = s.n-(s.bundle?10:0);
      const rightAmount = s.n === goal;
      const rightGroup = !exchange || s.bundle === plus;
      const rightWhy = !reason || s.why === why;
      const ready = rightAmount && rightGroup && rightWhy;
      const moves = [];
      const change = delta => {
        const n = s.n+delta, abs = Math.abs(delta);
        const ok = n >= (s.bundle?10:0) && n <= (exchange ? (plus?a+b:a) : 20);
        moves.push(move((delta>0?'add':'take')+abs,(delta>0?'+':'−')+abs,
          (delta>0?'Thêm ':'Bớt ')+abs+' '+noun+' ở '+bed,ok ? {...s,n} : null));
      };
      change(1);
      if (!reason || !exchange || plus) change(2);
      if (!reason && exchange) change(5);
      change(-1);
      if (!reason || !exchange || !plus) change(-2);
      if (exchange) moves.push(move('bundle',s.bundle?'Mở 10':'Gom10',
        s.bundle?'Mở một chục thành mười lẻ':'Gom mười lẻ thành một chục',
        s.n>=10 ? {...s,bundle:!s.bundle} : null));
      if (reason) {
        const options = compare ? [['A > B','A nhiều hơn B'],['B > A','B nhiều hơn A']]
          : [['Nhận','Vì nhận thêm'],['Gửi','Vì gửi đi']];
        options.forEach(([label,title],i) => moves.push(move('why'+i,label,title,
          s.why===label ? null : {...s,why:label},s.why===label)));
      }
      const feedback = !rightAmount
        ? (s.bundle && !plus && loose===0 ? 'Hết phần lẻ. Mở một chục để lấy tiếp.'
          : (s.n-a)*(goal-a)<0 ? 'Con đang làm ngược chiều. '+rule
          : bed+(s.n<goal?' còn thiếu.':' đang thừa.')+' So lại với '+(compare?'luống A.':'số cần '+action+'.'))
        : !rightGroup ? 'Đủ số rồi. Gom mười lẻ thành một chục.'
        : !rightWhy ? (s.why?'Lượng đã đúng. '+(compare?rule:'Số ban đầu tăng hay giảm?'):'Chọn lý do cho cách làm nhé.') : '';
      const left = bed+' '+(s.bundle?'1 chục '+loose+' lẻ':s.n);
      const right = other+' '+(compare?a:exchange?reserve:b);
      const status = compare ? 'A '+a+', B '+s.n : exchange ? left+', '+right : bed+' '+s.n+', lúc đầu '+a;
      return {
        text:status+(reason?' · Vì: '+(s.why||'?'):''),
        moves, ready, attempted:s.n!==start || s.bundle!==(exchange && !plus) || !!s.why,
        feedback, success:explain+(exchange && plus?' Một chục và '+(goal-10)+' lẻ.':''),
        draw(d) {
          if (compare) {
            plot(d,-2.73,a,right,noun);
            plot(d,2.73,s.n,left,noun);
          } else {
            plot(d,-2.73,s.n,left,noun,s.bundle);
            plot(d,2.73,exchange?reserve:a,exchange?right:'Lúc đầu '+a,noun);
          }
        },
      };
    },
  };
}

const capacity = 10;
function sack(d,x,y,k) {
  d.poly([[x-.84*k,y],[x-.88*k,y-.7*k],[x-.32*k,y-1.2*k],[x-.55*k,y-1.51*k],
    [x+.55*k,y-1.51*k],[x+.32*k,y-1.2*k],[x+.88*k,y-.7*k],[x+.84*k,y]],straw,.07);
  d.slab(x,y-1.15*k,k*.93,.1,wood,.1,.06);
  d.poly([[x-.32*k,y-.6*k],[x,y-.92*k],[x+.32*k,y-.6*k],[x,y-.28*k]],leaf,.11);
}

function balance(d,n,weight,large) {
  // A heavier pan goes down; the beam reveals comparison, never the answer.
  const tilt = Math.sign(weight-n)*.33;
  d.slab(0,-1.32,10.9,3.74,cream,-.1,.25);
  d.poly([[-.86,-.14],[0,-2.48],[.86,-.14]],teal,-.05);
  d.line(-2.94,-2.65+tilt,2.94,-2.65-tilt,ink,.14,.05);
  d.slab(0,-2.65,.41,.41,wood,.11);
  for (const side of [-1,1]) {
    const x = side*2.94, y = -.59-side*tilt;
    for (const end of [-1,1]) d.line(x,y-2.06,x+end*2.05,y,wood,.056,-.01);
    d.slab(x,y,4.2,.16,ink,.12,.08);
    if (side < 0) sack(d,x,y-.07,large ? .99 : .76);
    else for (let i=0; i<n; i++) {
      const cx = x + (i%5-2)*.61, cy = y-.35-Math.floor(i/5)*.54;
      d.slab(cx,cy,.5,.36,teal,.07,.1);
      d.slab(cx,cy-.19,.2,.1,ink,.09,.04);
    }
  }
  d.label(large?'Bao lớn':'Bao nhỏ',-2.94,.55,'tick');
  d.label(n+' kg',2.94,.55,'tick');
}

function scale(d,n) {
  d.slab(-2.6,-1.14,5.7,2.9,teal,-.1,.25);
  d.slab(-2.6,-1.14,5.4,2.62,cream,-.04);
  d.slab(-2.6,-2.85,4.9,.33,ink,.03);
  const tick = (i,r) => [-2.6-r*Math.cos(i*Math.PI/10),-.75-r*Math.sin(i*Math.PI/10)];
  for (let i=0; i<=10; i++) d.line(...tick(i,1.14),...tick(i,1.4),ink,i%5===0?.11:.062,.02);
  d.line(-2.6,-.75,...tick(n,1.11),'#cb4036',.13,.07);
  d.slab(-2.6,-.75,.36,.3,ink,.12);
  d.label('0',-4.46,-.7,'tick');
  d.label('10',-.77,-.7,'tick');
  d.label(n+' kg',-2.6,.48,'tick');
  d.slab(2.98,-1.48,4.79,2.83,wood,-.1);
  d.slab(2.98,-1.48,4.54,2.58,cream,-.03);
  for(let i=0;i<n;i++) sack(d,1.29+(i%5)*.84,-1.58+Math.floor(i/5)*1.17,.44);
  d.label('Gạo',2.98,.48,'tick');
}

function jug(d,n) {
  // The markings correspond to whole litres, including both end stops.
  const bottom = -.06;
  d.slab(-1.94,-1.49,5.75,3.25,ink,-.06);
  d.slab(-1.94,-1.51,5.46,3.02,cream,-.02);
  if (n) d.slab(-1.94,bottom-.145*n,5.41,.29*n,water,.025,.04);
  for(let i=0;i<=capacity;i++) {
    const y = bottom-.29*i;
    d.slab(-4.19,y,i%5===0?.86:.43,.05,ink,.065,.04);
    if (i%5===0) d.label(String(i),-3.05,y,'tick');
  }
  d.slab(3.32,-1.41,2.21,1.56,teal,.04);
  d.slab(3.32,-1.78,2.21,.77,water,.08,.06);
  d.slab(3.32,-2.19,2.54,.12,ink,.1,.06);
  d.line(4.46,-1.13,5.04,-1.13,teal,.14,.08);
  d.line(4.46,-1.83,5.04,-1.83,teal,.14,.08);
  d.line(5.04,-1.83,5.04,-1.13,teal,.14,.08);
  d.label(n+' lít',-1.4,.61,'tick');
  d.label('Ca 1 lít',3.34,.61,'tick');
}

function market(kind,level,seed,lesson) {
  const weigh = lesson === 15, arithmetic = lesson === 18 || lesson === 36;
  const choice = lesson>=17, kg = kind === 'kg';
  const material = kg ? 'gạo' : 'nước', unit = kg ? 'kg' : 'lít';
  const tool = kg ? 'cân' : 'ca';
  const i = seed+level*5+(lesson===35?3:lesson===36?6:0), plus = i%2===1;
  const a = (plus ? 2 : 6) + i%4;
  const b = plus ? 3+(1+Math.floor(i/4))%3 : 2+Math.floor(i/4)%3;
  const goal = arithmetic ? (plus ? a+b : a-b) : 3+(i+(kg?0:1))%7;
  const amount = n => n+' '+unit;
  const quantity = amount(goal);
  const preset = weigh ? (goal===5?7:5) : goal-2;
  const initial = {n:level===2 && !choice ? preset : 0, tool:choice?'':kind, bag:0};
  const equation = arithmetic ? amount(a)+(plus?' + ':' − ')+amount(b)+' = '+quantity+'.' : '';
  const task = plus ? 'Gộp '+amount(a)+' và '+amount(b)+' '+material+'.'
    : level===2 ? 'Cần '+amount(a)+' '+material+', có '+amount(b)+'. Lấy phần thiếu.'
    : 'Có '+amount(a)+' '+material+', giao '+amount(b)+'. Lấy phần còn lại.';
  const prompt = weigh ? 'Hai bao gạo nặng như nhau. Cân một bao rồi dán nhãn.'
    : arithmetic ? task+' Chọn dụng cụ.'
    : (choice?'Chọn dụng cụ. ':'')+'Lấy '+quantity+' '+material+'.'+(!kg?' Bình chứa tối đa 10 lít.':'');
  const rule = weigh ? 'Bên nào thấp hơn thì nặng hơn. Mỗi quả cân nặng 1 kg.'
    : kg ? 'Dùng cân để đo khối lượng gạo bằng ki-lô-gam.' : 'Dùng ca đong nước. Mỗi ca đầy được một lít.';
  const example = goal===5 ? [7,3] : [8,3];
  const other = goal===5 ? 4 : 5;
  const demo = arithmetic ? (plus ? amount(other-2)+' + '+amount(2) : amount(example[0])+' − '+amount(example[1]))+' = '+amount(other)
    : kg ? other+' quả cân 1 kg cân bằng một bao '+amount(other) : other+' ca 1 lít rót được '+amount(other);
  const guide = weigh ? 'Đặt '+goal+' quả cân 1 kg. Hai bên ngang nhau thì dán nhãn.'
    : 'Dùng '+tool+'. '+(equation || 'Đưa số đo tới '+quantity+'.');
  return {
    fingerprint:kind+':'+(arithmetic ? (plus?Math.min(a,b)+'+'+Math.max(a,b):a+'-'+b) : (weigh?'bag':'order')+goal),
    prompt, initial, hints:[rule,'Ví dụ: '+demo+'.',guide], confirm:weigh?'Dán nhãn':'Giao hàng',
    describe(s) {
      const correctTool = s.tool===kind, ready = correctTool && s.n===goal;
      const moves = [];
      if (choice) {
        moves.push(move('kg','Cân','Chọn cân',s.tool==='kg'?null:{...s,tool:'kg'},s.tool==='kg'));
        moves.push(move('litre','Ca','Chọn ca đong',s.tool==='litre'?null:{...s,tool:'litre'},s.tool==='litre'));
      }
      if (weigh) moves.push(move('bag',s.bag?'Bao nhỏ':'Bao lớn','Đổi sang bao '+(s.bag?'nhỏ':'lớn'),{...s,bag:1-s.bag}));
      for (const delta of [1,2,-1]) {
        const n = s.n+delta;
        const label = (delta>0?'+':'−')+Math.abs(delta)+(kg?' kg':' ca');
        const title = (delta>0?(weigh?'Đặt thêm ':kg?'Thêm ':'Rót vào '):(kg?'Bớt ':'Múc ra '))+amount(Math.abs(delta));
        // Switching tools never converts or relabels a saved measurement.
        moves.push(move(delta>0?'add'+delta:'take1',label,title,correctTool && n>=0 && n<=capacity ? {...s,n} : null));
      }
      const tilt = s.n===goal?'Cân thăng bằng':s.n<goal?'Bao nặng hơn':'Quả cân nặng hơn';
      const feedback = !correctTool ? rule : ready ? ''
        : weigh ? tilt+'. '+(s.n<goal?'Thêm':'Bớt')+' quả cân.'
        : (s.n<goal?'Còn thiếu ':'Đang dư ')+material+'. '+(arithmetic ? (plus?'Gộp hai phần nhé.':'Tìm phần chênh lệch nhé.') : 'So lại với đơn hàng.');
      const text = !s.tool ? 'Dùng cân hay ca đong?' : !correctTool ? (s.tool==='kg'?'Đang chọn cân.':'Đang chọn ca.')
        : weigh ? tilt+' · Quả cân: '+amount(s.n) : (kg?'Cân: ':'Bình: ')+amount(s.n)+(s.n===capacity&&!kg?' · Đã đầy':'');
      return {
        moves, ready, text, feedback, attempted:!!s.tool && (!correctTool || s.n!==initial.n),
        success:weigh ? 'Cân thăng bằng. Mỗi bao đều nặng '+quantity+'.' : equation || 'Đã giao '+quantity+' '+material+'.',
        draw(d) {
          if (weigh) balance(d,s.n,goal,s.bag);
          else if (correctTool) kg ? scale(d,s.n) : jug(d,s.n);
          else {
            // No reading from the wrong instrument. Show the two tools.
            d.slab(-2.72,-1.23,4.82,3.19,s.tool==='kg'?straw:cream,-.08);
            d.slab(2.72,-1.23,4.82,3.19,s.tool==='litre'?straw:cream,-.08);
            d.poly([[-3.4,-.52],[-2.72,-2.32],[-2.04,-.52]],leaf,.07);
            d.slab(-2.72,-2.32,3.41,.13,ink,.11);
            for (const x of [-4.12,-1.32]) {
              d.slab(x,-1.67,.08,1.32,ink,.07);
              d.slab(x,-1.01,1.24,.18,teal,.09);
            }
            d.slab(2.5,-1.65,2.14,1.71,teal,.04);
            d.slab(3.82,-1.8,.64,.89,teal,.02);
            d.slab(2.5,-2.41,2.38,.18,water,.06);
            d.label('Cân',-2.72,.03,'tick');
            d.label('Ca',2.72,.03,'tick');
          }
        },
      };
    },
  };
}

export function harvest(kind,level,seed,lesson) {
  return kind==='kg' || kind==='litre' ? market(kind,level,seed,lesson) : seedTrays(kind,level,seed,lesson);
}
