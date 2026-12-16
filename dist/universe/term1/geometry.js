// The workshop uses coordinates in the plane of the diorama. Only the
// mathematical points, edges and paper pieces enter the checks.
const ink = '#193958', brass = '#f6bc48', cream = '#fff0c4', sea = '#107569', plum = '#83385c';
const ids = ['A', 'B', 'C', 'D'];
const move = (id, label, title, next, selected = false) => ({id, label, title, next, selected});
const toggle = (a, x) => a.includes(x) ? a.filter(y => y !== x) : [...a, x];
const pair = (a, x) => toggle(a, x).slice(-2);
const line = (d, a, b, color = ink, width = .065, height = .08) =>
  d.line(...a, ...b, color, width, height);
const label = (d, s, x, y) => d.label(String(s), x, y, 'tick');
const cycle = (a, shift) => a.slice(shift).concat(a.slice(0, shift));
const path = (d, points, color, width, height) => points.forEach((p, i) => {
  if (i) line(d, points[i - 1], p, color, width, height);
});
const border = (d, p, color, width, h) => path(d, [...p, p[0]], color, width, h);
function pin(d, [x, y], active) {
  d.slab(x, y, .31, .31, ink, .13, .09);
  d.slab(x, y, active ? .23 : .12, active ? .23 : .12, active ? brass : cream, .15, .04);
}
function edge(d, a, b, marked) {
  line(d, a, b, marked ? sea : ink, marked ? .19 : .063, marked ? .105 : .06);
  if (marked) d.slab((a[0] + b[0])/2, (a[1] + b[1])/2, .22, .22, brass, .12, .06);
}

function lines(level, seed, repair) {
  // M is the centre. One side has two candidate points, the other just one.
  const side = seed % 2 ? 1 : -1;
  const row = (seed + level + 1) % 3 - 1;
  const miss = (2 - row + Math.floor(seed / 2) % 2) % 3 - 1;
  const points = cycle([[side, row], [-side, -row], [-side, miss]], Math.floor(seed / 3) % 3);
  const toolNames = ['Đoạn', 'Thẳng', 'Cong'];
  const tools = ['đoạn thẳng', 'đường thẳng kéo dài hai phía', 'đường cong tránh M'];
  const goal = repair ? (seed + 1) % 3 : level;
  const collinear = ([a, b]) => points[a][0] + points[b][0] === 0 && points[a][1] + points[b][1] === 0;
  const options = [[0, 1], [0, 2], [1, 2]];
  const correct = options.find(collinear);
  const name = a => a.map(i => ids[i]).join('');
  const guide = points.map(([x, y], i) => ids[i] + (x < 0 ? ' trái ' : ' phải ') + ['trên', 'giữa', 'dưới'][y+1]).join(', ');
  return {
    fingerprint: 'line:' + goal + ':' + points.map(p => p.join(',')).sort().join(':'),
    prompt: (repair ? 'Sửa nét. ' : '') + 'Chọn hai điểm thẳng hàng với M. Vẽ ' + tools[goal] + '.',
    initial: level === 2 || repair ? {ends:options.find(p => !collinear(p)), tool:(goal + 1) % 3} : {ends:[], tool:-1},
    confirm: 'Căng dây',
    hints: [
      'Đặt mép thước qua M ở giữa. Hai điểm cần nằm trên mép thước, ở hai phía.',
      'Ví dụ: P ở trái dưới, Q ở phải trên. PQ đi qua tâm bảng. Đoạn PQ dừng ở P và Q.',
      'Bỏ các điểm đã chọn. Chạm ' + name(correct).split('').join(' rồi ') + ', chọn “' + toolNames[goal] + '”.'
    ],
    describe({ends, tool}) {
      const two = ends.length === 2;
      const alignment = two && collinear(ends);
      const ready = alignment && tool === goal;
      return {
        text: guide + '. ' + (name(ends) || '…') + ' · ' + (toolNames[tool] || 'chọn nét'),
        moves: [
          ...points.map((_, i) => move('p' + i, ids[i], (ends.includes(i) ? 'Bỏ' : 'Chọn') + ' điểm ' + ids[i],
            {ends:pair(ends, i), tool}, ends.includes(i))),
          ...tools.map((t, i) => move('t' + i, toolNames[i], 'Vẽ ' + t, {ends, tool:i}, tool === i)),
        ],
        ready, attempted:two && tool >= 0,
        feedback: !two ? 'Chọn hai điểm để căng dây.' : !alignment ? 'M không nằm trên đoạn ' + name(ends) + '. Đổi một đầu dây.' :
          ['Đoạn thẳng dừng ở hai đầu.', 'Đường thẳng còn tiếp về hai phía.', 'Dây cần uốn cong để tránh M.'][goal],
        success: name(ends).split('').join(', ') + ' và M thẳng hàng. Nét vừa vẽ là ' + tools[goal] + '.',
        draw(d) {
          d.slab(0, -1.17, 10.97, 3.98, cream, .01);
          const pts = points.map(([x,y]) => [3.68*x, -1.17 + y*1.08]);
          for (const y of [-2.25, -1.17, -.09]) line(d, [-4.94, y], [4.94, y], '#c2a679', .025, .03);
          if (two) {
            const [[x, y], [u, v]] = ends.map(i => pts[i]);
            // A faint straightedge stays visible under a curved cord.
            line(d, [x,y], [u,v], '#9d7950', .04, .05);
            if (tool === 1) {
              const dy = (v-y) / 2, dx = (u-x) / 2, norm = Math.hypot(dx,dy);
              const tips = [-1,1].map(sign => {
                const a = sign * dx / norm, b = sign * dy / norm;
                const t = [dx ? 5.04*Math.sign(a) : x, dx ? (y+v)/2 + sign*dy*5.04/Math.abs(dx) : -1.17 + 1.76*Math.sign(b)];
                for (const s of [-1,1]) line(d,t,[t[0]-.36*a+s*.19*b,t[1]-.36*b-s*.19*a],plum,.10,.10);
                return t;
              });
              line(d, ...tips, plum, .11, .09);
            } else if (tool === 2) {
              const bend = (y+v)/2 <= -1.17 ? 1.22 : -1.22;
              path(d, Array.from({length:25}, (_,i) => {
                const t = i/24, bow = 4*t*(1-t);
                return [x+(u-x)*t - (x === u ? Math.sign(x)*bow : 0), y+(v-y)*t + (x === u ? 0 : bend*bow)];
              }), plum, .12, .09);
            } else if (tool === 0) line(d, [x,y], [u,v], plum, .12);
          }
          pin(d, [0,-1.17], false);
          label(d, 'M', 0, -1.71);
          pts.forEach((p,i) => {
            pin(d, p, ends.includes(i));
            label(d, ids[i], p[0] + Math.sign(p[0])*.65, p[1] + .43);
          });
        }
      };
    }
  };
}

function shapes(level, seed, repair) {
  const sets = [[3,4,5],[3,4,6],[3,3,5],[4,5,6],[4,4,6],[3,5,5],[3,3,6],[4,5,5],[4,4,5]];
  const lengths = cycle(sets[(seed + level) % sets.length], Math.floor(seed / sets.length) % 3);
  const total = lengths.reduce((s,n) => s+n, 0);
  const options = cycle([total, total-Math.min(...lengths), total+1], (seed + level + 1) % 3);
  const keys = ['AB','BC','CD','AD'];
  const broken = level === 2 || repair;
  const marks = lengths.map((l,i) => keys[i] + ' ' + l).join(', ') + ' cm';
  return {
    fingerprint: 'legs:' + [...lengths].sort().join(','),
    prompt: (broken ? 'Sửa tuyến đèn. ' : '') + 'Nối A qua B, C tới D. Chọn “Đo” rồi gắn thẻ độ dài cả đường gấp khúc.',
    confirm:'Thắp đèn',
    initial: {edges:broken ? ['AD'] : [], measuring:false, value:null},
    hints:[
      'Theo thứ tự các trạm. Cộng độ dài từng đoạn đã đi, không tính đường tắt.',
      'Ví dụ: đi 2 cm, 3 cm rồi 2 cm thì cả đường dài 2 + 3 + 2 = 7 cm.',
      'Chỉ bật AB, BC, CD. Chọn Đo, rồi gắn thẻ ' + lengths.join(' + ') + ' = ' + total + ' cm.'
    ],
    describe({edges, measuring, value}) {
      const missing = keys.slice(0,3).find(e => !edges.includes(e));
      const shortcut = edges.includes('AD');
      return {
        text: marks + '. Bật: ' + (edges.join(' ') || 'chưa có') + (value === null ? '' : '. Thẻ ' + value + ' cm'),
        moves: measuring ? [
          ...options.map(v => move('cm'+v, v+' cm', 'Gắn thẻ dài ' + v + ' cm', {edges,measuring,value:v}, value === v)),
          move('edit','Sửa nét','Trở lại các đoạn đường', {edges,measuring:false,value})
        ] : [
          ...keys.map(e => move(e.toLowerCase(), e, (edges.includes(e) ? 'Tắt' : 'Bật') + ' đèn đoạn ' + e,
            {edges:toggle(edges,e), measuring, value:null}, edges.includes(e))),
          move('measure','Đo','Chọn thẻ độ dài của đường gấp khúc', {edges,measuring:true,value}),
        ],
        ready:!missing && !shortcut && value === total, attempted:value !== null || edges.length > 0,
        feedback: shortcut ? 'AD đi tắt, bỏ qua B và C. ' + (measuring ? 'Chọn Sửa nét rồi tắt AD.' : 'Tắt AD nhé.') :
          missing ? 'Dây còn thiếu đoạn ' + missing + '.' + (measuring ? ' Chọn Sửa nét.' : '') :
          value === null ? (measuring ? 'Chọn thẻ độ dài của cả tuyến.' : 'Chọn Đo để gắn thẻ độ dài.') :
            (value < total ? 'Thẻ còn thiếu độ dài.' : 'Thẻ ghi dài hơn tuyến.') + ' Cộng lại cả ba đoạn.',
        success: 'Đường gấp khúc ABCD dài ' + lengths.join(' + ') + ' = ' + total + ' cm.',
        draw(d) {
          // Same scale for all three legs. Total horizontal span is centred.
          const spans = lengths.map(n => Math.sqrt((n*.72)**2 - 1.65**2));
          let x = -spans.reduce((a,b) => a+b)/2;
          const pts = ids.map((_,i) => {
            const y = -1.17 + ((seed + i) % 2 ? .825 : -.825);
            const p = [x,y];
            x += spans[i] || 0;
            return p;
          });
          d.slab(0,-1.17,10.94,3.97,cream,.01);
          if (shortcut) line(d, pts[0], pts[3], plum, .125, .05);
          pts.forEach((p,i) => {
            if (i) {
              const prev = pts[i-1];
              edge(d, prev, p, edges.includes(keys[i-1]));
              const middle = (p[0]+prev[0])/2;
              d.slab(middle,-1.17,1.31,.66,edges.includes(keys[i-1]) ? brass : '#fffdf0',.155,.045);
              label(d, lengths[i-1]+' cm', middle, -1.17);
            }
            pin(d, p, true);
            label(d, ids[i], p[0], p[1] + (p[1] < -1 ? -.58 : .58));
          });
        }
      };
    }
  };
}

const key = (a,b) => [a,b].sort().join('');
function flatshapes(level, seed, repair) {
  const seq = (seed + level) % 3;
  const names = ['ABCD','ABDC','ACBD'][seq].split('');
  const twist = (seed + level + 1) % 2;
  const variant = (Math.floor(seed/2) + level) % 4;
  // Convex corners in cyclic order. The alternate route through the same
  // four pins visits opposite corners twice and forms a bow tie.
  const points = [
    [[-1.51,-1.02],[1.35,-1.02],[1.67,.99],[-1.64,.93]],
    [[-1.52,-.35],[.78,-1.29],[1.76,.82],[-1.18,1.22]],
    [[-1.65,-1.05],[1.53,-.56],[1.19,1.23],[-.84,.64]],
    [[-.61,-1.24],[1.47,-.87],[1.73,.59],[-1.63,1.12]]
  ][variant];
  const orders = [0,1].map(i => i === twist ? [0,2,1,3] : [0,1,2,3]);
  const edgesOf = route => route.map((v,i) => key(names[v], names[route[(i+1)%4]]));
  const outline = edgesOf([0,1,2,3]);
  const choices = ['AB','AC','AD','BC','BD','CD'];
  const valid = 1 - twist;
  return {
    fingerprint: 'corners:' + variant,
    prompt: (repair || level === 2 ? 'Sửa cánh tàu. ' : '') + 'Chọn khung hình tứ giác. Đánh dấu từng cạnh, không nối tắt.',
    initial: repair ? {frame:twist,edges:edgesOf(orders[twist])} :
      level === 2 ? {frame:valid,edges:[outline[1],key(names[0],names[2])]} : {frame:null,edges:[]},
    confirm:'Lắp khung',
    hints:[
      'Đi quanh viền đủ bốn cạnh. Các cạnh chỉ gặp nhau ở đỉnh.',
      'Ví dụ: nối P, Q, R, S theo vòng, rồi về P. Đoạn PR cắt ngang hình, không phải cạnh.',
      'Dùng khung ' + (valid+1) + '. Chỉ giữ các cạnh ' + outline.join(', ') + '.'
    ],
    describe({frame, edges}) {
      const chosen = frame !== null;
      const wrong = edges.find(e => !outline.includes(e));
      const missing = outline.filter(e => !edges.includes(e));
      const ring = chosen && edgesOf(orders[frame]);
      const extra = chosen && choices.filter(e => !ring.includes(e))[level === 2 ? 0 : seed % 2];
      const route = i => orders[i].map(n => names[n]).join('') + names[0];
      return {
        text: chosen ? 'Khung ' + (frame+1) + ' · ' + route(frame) + '. Đã đánh dấu: ' + (edges.join(' ') || 'chưa có') :
          'Góc theo vòng: ' + names.join('') + '. Khung 1: ' + route(0) + '. Khung 2: ' + route(1) + '.',
        moves: chosen ? [
          ...[...ring,extra].sort().map(e => move(e.toLowerCase(), e, (edges.includes(e) ? 'Bỏ dấu' : 'Đánh dấu') + ' đoạn ' + e,
            {frame,edges:toggle(edges,e)}, edges.includes(e))),
          move('swap','Đổi','Đổi sang khung ' + (2-frame) + ' và đánh dấu lại',{frame:1-frame,edges:[]}),
        ] : [0,1].map(i => move('frame'+i,'Khung '+(i+1),'Chọn khung số ' + (i+1),{frame:i,edges:[]})),
        ready:frame === valid && !wrong && !missing.length && edges.length === 4, attempted:chosen,
        feedback: !chosen ? 'Chọn khung trước.' : frame === twist ? 'Hai thanh cắt nhau ở giữa. Chọn Đổi để thử khung kia.' :
          wrong ? wrong + ' băng qua lòng cánh, không men theo viền.' : 'Còn thiếu ' + missing.length + ' cạnh ở viền cánh.',
        success:'Cánh có bốn cạnh ' + outline.join(', ') + '. Các cạnh không cắt nhau ở giữa.',
        draw(d) {
          for (const f of chosen ? [frame] : [0,1]) {
            const x = chosen ? 0 : f ? 2.71 : -2.71;
            d.slab(x,-1.17, chosen ? 10.9 : 5.21,3.96,cream,.01);
            const pts = points.map(([a,b]) => [x + a*(chosen ? 1.86 : 1), -1.17 + b]);
            if (chosen && f !== twist) d.poly(pts,'#aed9dd',.035);
            const drawEdge = (e, active) => edge(d, pts[names.indexOf(e[0])], pts[names.indexOf(e[1])], active);
            for (const e of edgesOf(orders[f])) drawEdge(e,edges.includes(e));
            if (chosen && edges.includes(extra)) drawEdge(extra,true);
            pts.forEach((p,i) => {
              pin(d,p,false);
              label(d,names[i],p[0] + Math.sign(points[i][0])*.48,p[1]);
            });
            if (!chosen) label(d,f+1,x,.45);
          }
        }
      };
    },
  };
}

function draw(level, seed, repair) {
  const start = level === 0 ? 0 : 1 + Math.floor(seed/3) % 4;
  const ticks = Array.from({length:6}, (_,i) => start+i);
  const want = 2 + (seed+level+2) % 3;
  const free = level === 2;
  const anchor = free ? null : start + (level ? 1 + seed % (5-want) : 0);
  const a = anchor ?? start;
  const fix = repair || free;
  return {
    fingerprint: 'ruler:' + start + ':' + want + ':' + (anchor ?? 'free'),
    prompt: (fix ? 'Sửa nét' : 'Vẽ đoạn thẳng') + ' dài ' + want + ' cm' +
      (free ? '. Chọn hai vạch bất kỳ cách nhau đúng độ dài đó.' : ', một đầu ở vạch ' + anchor + '. Chạm hai vạch.'),
    initial: {ends:fix ? [a,a+want-1] : []},
    confirm:'Kẻ nét',
    hints:[
      'Đếm khoảng giữa hai vạch. Mỗi khoảng dài 1 cm.',
      'Ví dụ: từ vạch 10 tới vạch 15 có 15 − 10 = 5 khoảng, dài 5 cm.',
      'Bỏ các mốc đã chọn. Chạm vạch ' + a + ' và ' + (a+want) + ' theo thứ tự nào cũng được.'
    ],
    describe({ends}) {
      const two = ends.length === 2, anchored = free || ends.includes(anchor);
      const length = two ? Math.abs(ends[1]-ends[0]) : 0;
      return {
        text: 'Thước ' + start + ' tới ' + (start+5) + ' cm. ' + (ends.length ? 'Mốc: ' + ends.join(' và ') : 'Chưa có mốc.'),
        moves:ticks.map(n => move('mark'+n, String(n), (ends.includes(n) ? 'Bỏ' : 'Chọn') + ' vạch ' + n + ' cm',
          {ends:pair(ends,n)}, ends.includes(n))),
        ready:two && anchored && length === want && ends.every(n=>ticks.includes(n)), attempted:two,
        feedback: !two ? 'Cần hai đầu mút khác nhau.' : !anchored ? 'Một đầu phải ở vạch ' + anchor + '.' :
          'Nét đang dài ' + length + ' cm. ' + (length < want ? 'Dời hai đầu xa nhau hơn.' : 'Dời hai đầu gần nhau hơn.'),
        success:'Từ ' + Math.min(...ends) + ' tới ' + Math.max(...ends) + ' có ' + length + ' khoảng, dài ' + length + ' cm.',
        draw(d) {
          const x = n => (n-start-2.5)*1.78;
          d.slab(0,-.69,10.76,2.08,ink,.01);
          d.slab(0,-.7,10.65,1.95,cream,.04);
          for (const n of ticks) {
            const selected = ends.includes(n);
            line(d,[x(n),-1.66],[x(n),-.9],ink,.075,.065);
            label(d,n,x(n),-.39);
            line(d,[x(n),-2.32],[x(n),-1.64],selected ? sea : '#78929f',selected ? .115 : .04,.07);
            pin(d,[x(n),-2.32],selected);
          }
          label(d,'cm',5.04,-1.16);
          if (two) line(d,[x(ends[0]),-2.32],[x(ends[1]),-2.32],plum,.16,.115);
        }
      };
    }
  };
}

// Exact paper coordinates (twentieths of a board unit). After cutting a
// diagonal the two tiles are right triangles, each half the area of the wing.
// They tile it iff all their vertices are corners and their shared side is
// a diagonal. The check accepts either diagonal and either placement order.
const slits = ['/', '\\', '|'];
const directions = ['chéo lên', 'chéo xuống', 'dọc'];
const corners = ['trên trái', 'trên phải', 'dưới phải', 'dưới trái'];
function panels(rect, slit) {
  const [a,b,c,d] = rect, top = [0,a[1]], bottom = [0,c[1]];
  if (slit === 0) return [[a,b,d], [c,d,b]];
  if (slit === 1) return [[b,c,a], [d,a,c]];
  return [[a,top,bottom,d], [top,b,c,bottom]];
}
function rotate(points, turns) {
  return points.map(([x,y]) => [[x,y],[-y,x],[-x,-y],[y,-x]][turns]);
}
function foldOver([x,y], [u,v], [a,b]) {
  const dx = a-u, dy = b-v;
  const t = ((x-u)*dx+(y-v)*dy)/(dx*dx+dy*dy);
  return [2*(u+t*dx)-x, 2*(v+t*dy)-y];
}
function assembly(level, seed, repair) {
  const [w,h] = [[26,26],[28,20],[21,27],[27,23],[24,28]][(level+seed)%5];
  const rect = [[-w,-h],[w,-h],[w,h],[-w,h]];
  const base = [Math.floor(seed/5)%4, (Math.floor(seed/5)+1+level)%4];
  const reset = {fold:null,cut:null,turns:base,placed:[false,false]};
  const fixed = repair || level === 2;
  const initial = fixed ? {fold:seed%2,cut:seed%2,turns:base,placed:[true,true]} : reset;
  const fit = p => p.map(([x,y]) => rect.findIndex(([u,v]) => x === u && y === v));
  const replace = (a,i,n) => a.map((x,j) => i === j ? n : x);
  const guide = base.map((n,i) => n ? ids[i] + ' ' + (4-n) + ' lần' : '').filter(Boolean).join(', ');
  return {
    fingerprint:'paper:' + [w,h,...base,initial.cut ?? '-'].join(','),
    prompt: fixed ? 'Cánh tàu ghép sai. Xoay hai tam giác cho kín khung. Chọn “Lại” để gấp từ đầu.' :
      'Gấp giấy, mở và cắt theo nếp chéo. Xoay rồi đặt hai tam giác kín khung cánh.',
    confirm:'Thử cánh', initial,
    hints:[
      'Nếp chéo nối hai góc đối diện. Khi ghép, hai cạnh dài nhất của hai tam giác phải trùng nhau.',
      'Ví dụ: gấp dọc tờ giấy hình vuông rồi cắt theo nếp thì được hai hình chữ nhật, không phải tam giác.',
      'Chọn Lại nếu cần. Gấp / rồi Cắt /. Xoay ' + guide + ' rồi Đặt A và Đặt B.'
    ],
    describe(s) {
      const {fold,cut,turns,placed} = s;
      const unfolded = fold === null, cutDone = cut !== null;
      const pieces = cutDone ? panels(rect,cut).map((p,i) => rotate(p,turns[i])) : [];
      const [a,b] = pieces.map(fit);
      const outside = cutDone && (a.includes(-1) || b.includes(-1));
      const both = placed.every(Boolean);
      const shared = cutDone ? a.filter(v => b.includes(v)) : [];
      const tiled = cutDone && !outside && shared.length === 2 && Math.abs(shared[0]-shared[1]) === 2;
      const diagonal = cutDone && cut !== 2 && cut === fold;
      const status = i => {
        const [x,y] = pieces[i][0];
        const position = (x > 0 ? (y > 0 ? 2 : 1) : (y > 0 ? 3 : 0));
        return ids[i] + (placed[i] ? ' đã đặt' : ' chờ') + (cut !== 2 ? ' ' + corners[position] : '');
      };
      const restart = move('reset','Lại','Gỡ các mảnh và gấp từ đầu',reset);
      const actions = cutDone ? [
        ...[0,1].map(i => move('turn'+i,'↻ '+ids[i],'Xoay mảnh ' + ids[i] + ' một phần tư vòng sang phải',
          {...s,turns:replace(turns,i,(turns[i]+1)%4)})),
        ...[0,1].map(i => move('place'+i,(placed[i] ? 'Gỡ ' : 'Đặt ') + ids[i],
          (placed[i] ? 'Gỡ' : 'Đặt') + ' mảnh ' + ids[i] + ' ở khung cánh',
          {...s,placed:replace(placed,i,!placed[i])},placed[i])),
        restart
      ] : slits.map((symbol,i) => move((unfolded ? 'fold' : 'cut')+i,(unfolded ? 'Gấp ' : 'Cắt ') + symbol,
        (unfolded ? 'Gấp' : 'Mở giấy rồi cắt') + ' theo đường ' + directions[i],unfolded ? {...s,fold:i} : {...s,cut:i}));
      if (!unfolded && !cutDone) actions.push(restart);
      return {
        text: unfolded ? 'Giấy ở trái, khung ở phải. Chọn nếp gấp.' : !cutDone ?
          'Nếp ' + directions[fold] + ' ' + slits[fold] + '. Chọn đường cắt.' :
          (cut === 2 ? 'Hai hình chữ nhật. ' : 'Chốt góc: ') + status(0) + ', ' + status(1) + '.',
        moves: actions,
        ready:diagonal && both && tiled, attempted:cutDone,
        feedback: unfolded ? 'Gấp giấy trước nhé.' : !cutDone ? 'Chọn đường cắt qua nếp vừa gấp.' :
          cut === 2 ? 'Cắt dọc được hai hình chữ nhật. Chọn Lại để gấp chéo.' :
          cut !== fold ? 'Vết cắt lệch nếp gấp. Chọn Lại và cắt theo nếp chéo.' :
          !both ? 'Đặt cả hai mảnh vào khung.' :
          outside ? 'Mảnh ' + (a.includes(-1) ? 'A' : 'B') + ' nhô khỏi khung. Xoay thêm một nấc.' :
          'Hai mảnh chồng lên nhau. Đặt hai chốt ở hai góc đối diện.',
        success:'Hai tam giác chung một cạnh chéo, vừa kín cánh tàu và không chồng lên nhau.',
        draw(d) {
          const at = (piece,x,k=1) => piece.map(([u,v]) => [x+k*u/20, -1.19+k*v/20]);
          const tile = (p,color,h) => {
            d.poly(p,color,h);
            border(d,p,ink,.066,h+.01);
          };
          d.slab(0,-1.17,11,4,cream,.01);
          const target = at(rect,2.7);
          tile(target,'#acdce2',.03);
          if (!cutDone) {
            const paper = at(rect,-2.7);
            if (unfolded) {
              tile(paper,brass,.075);
              paper.forEach(p => pin(d,p,false));
            } else {
              const [fixed, loose] = panels(paper,fold);
              // For a non-square sheet the reflected flap does not fall
              // exactly on top of the other triangle.
              const flap = fold === 2 ? fixed : [foldOver(...loose),loose[1],loose[2]];
              border(d,paper,'#b29867',.044,.04);
              tile(fixed,brass,.06);
              tile(flap,'#eb9a64',.08);
              line(d,fixed[1],fixed[2],plum,.155,.105);
            }
            label(d,'Giấy',-2.7,.52);
            label(d,'Khung',2.7,.52);
          } else {
            const centres = pieces.map((piece,i) => {
              const pts = placed[i] ? at(piece,2.7) : at(piece,-4.05+2.77*i,.85);
              tile(pts,i ? '#f28865' : brass,.065+i*.03);
              if (cut !== 2) pin(d,pts[0],true);
              return pts.reduce(([x,y],[u,v]) => [x+u/pts.length,y+v/pts.length],[0,0]);
            });
            // Keep both names visible when one piece obscures the other.
            if (Math.hypot(centres[0][0]-centres[1][0],centres[0][1]-centres[1][1]) < .86)
              label(d,'A+B',2.7,-1.19);
            else centres.forEach((p,i) => label(d,ids[i],...p));
            border(d,target,sea,.104,.125);
          }
        }
      };
    },
  };
}

export function geometry(kind, level, seed, lesson) {
  return ({lines, shapes, flatshapes, draw, assembly})[kind](level, seed, lesson === 28);
}
