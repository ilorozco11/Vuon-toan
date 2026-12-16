// Greenhouse packing line. The ith tray contains the next contiguous set of
// seeds from the store: [sum(previous trays), sum(previous trays)+size).
// Only a whole tray may enter/leave, so no seed is ever created or duplicated.
const totalOf = trays => trays.reduce((sum,n) => sum + n,0);
const move = (id,label,title,next,selected=false) => ({id,label,title,next,selected});
const ink = '#164456', soil = '#623a2e', gold = '#f9c054', mint = '#aff19b';
const garden = lesson => lesson === 71 ? 'Vườn cây' : lesson === 75 ? 'Hội vườn' : 'Nhà kính';

function plan(kind,level,seed,lesson) {
  const index = seed + level*3 + ({43:2,44:4,45:5,71:7,75:8}[lesson] ?? 0);
  const count = [3,2,4,6,5,7,8,9,10,1][index%10];
  const factor = [2,5,5,2][index%4];
  const division = ['share','pack','divterms','div2','div5','storydiv'].includes(kind);
  const operation = !division ? 'multiply' : kind==='pack' ? 'pack' : kind==='share' ? 'share'
    : index%2 ? 'pack' : 'share';
  // Whichever quantity is fixed is the divisor. A quotient of four can
  // mean four seeds per tray or four trays, even for the same 20 : 5.
  let k = kind.endsWith('2') ? 2 : kind.endsWith('5') ? 5 : factor;
  // For solo table practice the 1–10 chooser supplies the zero-based
  // fact index. Review routes elsewhere still vary by mode and encounter.
  const table = [39,40,43,44].includes(lesson) && /^(mult|div)[25]$/.test(kind);
  let n = table && level===1 ? seed%10+1 : count;
  if (lesson===43) k=2;
  if (lesson===44) k=5;
  // 2+2 and 2×2 have equal value; avoid this ambiguity on the story signs.
  if (kind==='storymult' && k===2 && n===2) n=3;
  if (division && (lesson===41 || lesson===42)) {
    k = [5,2,5,2][index%4];
    n = [4,5,3,6,7,8,2,9,10,1][index%10];
  }
  if (kind==='multterms') {
    k = index%2 ? 5 : 2;
    n = [5,4,3,6,4,7,8,9,10,1][index%10];
  }
  if (kind==='multmeaning' && lesson===75) {
    // In the garden the child decides how many trays to put in each bed.
    k = (seed+level)%2 ? 2 : 5;
    n = [4,6,5,7,8,3,9,6][(seed+level*3)%8];
  }
  const [each,groups] = operation==='share' ? [n,k] : [k,n];
  const orders = [[0,1,2],[1,2,0],[2,0,1],[0,2,1],[2,1,0],[1,0,2]];
  return {kind,level,lesson,operation,each,groups,total:each*groups,order:orders[level?index%6:0]};
}

function tray(d,x,y,dose) {
  d.slab(x,y,1.94,1.13,ink,-.02);
  d.slab(x,y,1.84,1.04,dose ? gold : '#95bcb4',.012,.05);
  d.slab(x,y,1.7,.91,dose ? soil : '#c2ddd3',.034,.045);
  for(let i=0;i<dose;i++) {
    const a = x+(i%5-2)*.32, b = y+(i<5 ? -.19 : .19);
    d.slab(a,b,.235,.26,mint,.095,.06);
    d.line(a-.065,b+.055,a+.065,b-.055,'#388357',.051,.103);
  }
}

// Two shelves of five trays, plus a sign on each shelf. Equivalent text in
// the live region makes neither the colours nor precise vision necessary.
function shelves(d,rows,top,bottom) {
  d.slab(0,-1.17,11.38,4.35,'#d8f2ce',-.095);
  for(const [i,row] of rows.entries()) {
    const y = -1.82+i*1.47;
    d.slab(.28,y+.57,10.82,.18,'#28736b',-.043);
    for(let j=0;j<5;j++) tray(d,.28+(j-2)*2.13,y,row[j]??0);
  }
  d.label(top,0,-2.91,'tick');
  d.label(bottom,0,.55,'tick');
}

function equation(each,groups) {
  const sum = Array(groups).fill(each).join('+');
  return sum+' = '+each+' × '+groups+' = '+each*groups;
}

function labels(params) {
  const {each,groups,total,order,operation,level} = params;
  const mult = operation==='multiply', share = operation==='share';
  const roles = mult ? ['Thừa số','Tích'] : ['Số bị chia','Số chia','Thương'];
  const quantities = mult ? ['Hạt mỗi khay','Số khay','Tất cả'] :
    ['Tất cả',share?'Số khay':'Hạt mỗi khay',share?'Hạt mỗi khay':'Số khay'];
  const values = mult ? [each,groups,total] : [total,share?groups:each,share?each:groups];
  const expression = values[0]+(mult?' × ':' : ')+values[1]+' = '+values[2];
  const unit = share?'hạt mỗi khay':'khay';
  const description = mult ? each+' hạt mỗi khay, '+groups+' khay.' :
    total+' hạt '+(share?'chia đều vào '+groups+' khay.':'đóng '+each+' hạt mỗi khay.');
  const correct = mult ? [0,0,1] : [0,1,2];
  return {
    params, fingerprint:'labels:'+operation+':'+values.slice(0,2).join(':'),
    initial:{tags:level===2?[(correct[order[0]]+1)%roles.length]:[],preview:''}, confirm:'Gắn biển',
    prompt:description+(level===2?' Gỡ nhãn sai, gắn lại ba nhãn.':' Gắn tên cho ba số.'),
    hints:[
      mult?'Hai số nhân với nhau là thừa số. Kết quả là tích.':
        'Lượng đem chia là số bị chia. Kết quả là thương.',
      mult ? total===6 ? 'Ví dụ: 5 × 4 = 20. Hai thừa số là 5 và 4, tích là 20.' :
        'Ví dụ: 2 × 3 = 6. Hai thừa số là 2 và 3, tích là 6.' :
        total===10 ? 'Ví dụ: 15 : 5 = 3. 15 là số bị chia, 5 là số chia, 3 là thương.' :
        'Ví dụ: 10 : 2 = 5. 10 là số bị chia, 2 là số chia, 5 là thương.',
      expression+'. '+(mult?'Gắn Thừa số vào cả hai ô đầu, Tích vào ô cuối.':
        'Từ trái: số bị chia, số chia, thương. Thương ở đây tính bằng '+unit+'.'),
    ],
    describe(s) {
      const {tags,preview} = s, next = order[tags.length], full = tags.length===3;
      const marks = values.map((_,i)=>tags[order.indexOf(i)]);
      const moves = roles.map((role,i)=>move('role-'+i,role,'Gắn nhãn '+role,
        full||preview?null:{...s,tags:[...tags,i]}));
      for(const id of mult?['trays','flip']:['trays']) {
        const active=preview===id, flip=id==='flip';
        moves.push(move(id,active?'Trở lại':flip?'Đổi xếp':'Xem khay',
          active?'Về bảng nhãn':flip?'Xem cách xếp khác có cùng tổng':'Xem khay theo đề',
          {...s,preview:active?'':id},active));
      }
      moves.push(move('peel','Gỡ nhãn','Gỡ nhãn vừa gắn',tags.length && !preview?{...s,tags:tags.slice(0,-1)}:null));
      const assembled = marks.map((id,i)=>values[i]+': '+(roles[id]??'?')).join(' · ');
      const [size,count] = preview==='flip' ? [groups,each] : [each,groups];
      const grouping = count+' khay, mỗi khay '+size+' hạt.';
      return {
        moves, attempted:full && !preview, ready:full && !preview && correct.every((id,i)=>id===marks[i]),
        text:preview?grouping+' Chọn Trở lại để gắn nhãn.':
          (full?'Xem lại nhãn.':'Gắn cho '+quantities[next].toLowerCase()+' ('+values[next]+').')+' '+assembled,
        feedback:'Xem vai trò từng số, không chỉ nhìn giá trị. Gỡ nhãn rồi thử lại.',
        success:expression+'. '+(mult?'Xếp '+groups+' hạt mỗi khay vào '+each+' khay cũng được '+total+' hạt.':
          'Thương là '+values[2]+' '+unit+'.'),
        draw(d) {
          if (preview) {
            const trays = Array(count).fill(size);
            return shelves(d,[trays.slice(0,5),trays.slice(5)],grouping,
              mult ? size+' × '+count+' = '+total : expression);
          }
          for(let i=0;i<3;i++) {
            const x=(i-1)*3.91;
            d.slab(x,-1.73,3.57,2.94,ink,-.03);
            d.slab(x,-1.74,3.39,2.76,i===next?gold:'#fff3c7',.025);
            d.label(quantities[i],x,-2.6,'tick');
            d.label(String(values[i]),x,-1.77,'pin');
            d.label(roles[marks[i]]??(i===next?'↓ ?':'?'),x,-.91,'tick');
          }
          d.label(expression,0,.43,'tick');
        },
      };
    },
  };
}

function delivery(params) {
  const {kind,level,lesson,operation,each,groups,total} = params;
  const multiply = operation==='multiply', share = operation==='share';
  const divisor = share ? groups : each;
  const bed = lesson===71?'luống':lesson===39?'chuyến':lesson===40?'bó':'khay';
  const unit = share?'seed':'tray';
  const word = share?'hạt mỗi '+bed:bed;
  const size = n => n+' hạt mỗi '+bed;
  const plural = n => n+' '+bed;
  const story = kind==='storymult';
  const context = story?'Sóc cần ':kind==='storydiv'?'Sóc có ':lesson===39?'Rô chở ':
    lesson===40?'Nạp thùng: ':lesson===41?'':garden(lesson)+': ';
  const order = multiply ? plural(groups)+', '+size(each) :
    total+' hạt'+(share?' chia đều vào '+plural(groups):', mỗi '+bed+' '+each+' hạt');
  const goal = story?' Chọn phép tính.':multiply?'':' Tìm gì?';
  const sample = level===0 && groups>1;
  // In an application round, the robot has loaded the wrong first tray.
  // It can always be removed, including when the old load uses all stock.
  const initial = {trays:sample?[each]:level===2?[each===1?2:each-1]:[],dose:0,unit:''};
  if (story) initial.sign='';
  const guide = level===2 ? 'Gỡ '+bed+' sai.' : sample ? 'Xếp tiếp như mẫu.' : 'Chỉnh rồi đặt.';
  const example = multiply ? (total===6?'5+5 = 5 × 2 = 10.':'2+2+2 = 2 × 3 = 6.') :
    share ? (total===10?'15 hạt chia đều 5 khay: mỗi khay 3 hạt.':'10 hạt chia đều 2 khay: mỗi khay 5 hạt.') :
      (total===10?'15 hạt, mỗi khay 5 hạt: đủ 3 khay.':'10 hạt, mỗi khay 2 hạt: đủ 5 khay.');
  const success = multiply ? equation(each,groups)+'.' :
    total+' : '+divisor+' = '+(total/divisor)+'. '+(share?'Mỗi '+bed+' có '+each+' hạt.':'Có '+plural(groups)+'.')+
      (lesson===44?' Thử lại: 5 × '+(total/5)+' = '+total+'.':'');
  return {
    params, fingerprint:operation+':'+(multiply?[Math.min(each,groups),Math.max(each,groups)]:[each,groups]).join(':'), initial,
    prompt:context+order+'. '+guide+goal, confirm:lesson>=71?'Gieo hạt':'Gửi Rô',
    hints:[
      'Chỉnh số hạt bằng − và +. Đặt một '+bed+' mỗi lần. Gỡ để sửa.',
      'Ví dụ: '+example,
      'Xếp '+plural(groups)+', '+size(each)+'.'+(story?' Chọn '+each+' × '+groups+'.':
        multiply?'':' Cần tìm số '+word+'.'),
    ],
    describe(s) {
      const {dose,trays} = s;
      const used = totalOf(trays);
      const left = total-used;
      const room = trays.length<10 && (multiply || dose<=left);
      const loaded = trays.length>0;
      const moves = [
        move('less','−','Giảm số hạt cho lần đặt tiếp theo',{...s,dose:dose<=1?10:dose-1}),
        move('more','+','Tăng số hạt cho lần đặt tiếp theo',{...s,dose:dose%10+1}),
        move('load','Đặt','Đặt '+(dose?dose+' hạt vào ':'')+'một '+bed+' mới',
          dose && room ? {...s,trays:[...trays,dose]} : null),
        move('lift','Gỡ','Gỡ '+bed+' cuối',loaded ? {...s,trays:trays.slice(0,-1)} : null),
      ];
      if (story) {
        for (const name of ((groups+level)%2 ? ['groups','add'] : ['add','groups'])) {
          const times = name==='groups', active = s.sign===name;
          moves.push(move('mark-'+name,each+(times?'×':'+')+groups,
            'Chọn '+each+(times?' nhân ':' cộng ')+groups,active?null:{...s,sign:name},active));
        }
      } else if (!multiply) {
        for (const [name,label,title] of [['seed','Hạt','số hạt mỗi '+bed],['tray',bed==='khay'?'Khay':'Luống','số '+bed]]) {
          const active = s.unit===name;
          moves.push(move('unit-'+name,label,'Tìm '+title,active?null:{...s,unit:name},active));
        }
      }
      const equal = trays.every(n=>n===each), count = trays.length===groups;
      const changed = trays.length!==initial.trays.length || trays[0]!==initial.trays[0];
      const attempted = loaded && (story ? !!s.sign : multiply ? changed : !!s.unit);
      const ready = attempted && equal && count && (story ? s.sign==='groups' : multiply || unit===s.unit);
      const feedback = !trays.every(n=>n===trays[0]) ? 'Các '+bed+' chưa đều. Gỡ từ cuối nhé.' :
        !multiply && left ? 'Kho vẫn còn hạt.' :
          !count || !equal ? 'Xem lại số '+bed+' và số hạt mỗi '+bed+'.' :
            story ? 'Mỗi khay đều có '+each+' hạt. Con đang lặp lại một nhóm.' :
              'Con tìm số '+bed+' hay số hạt mỗi '+bed+'?';
      const doseLabel = 'Sắp đặt: '+(dose||'?')+' hạt';
      const supply = multiply ? 'Đã xếp: '+used+' hạt' : 'Còn: '+left+' hạt';
      const picked = story ? ' · Chọn: '+(!s.sign?'?':each+(s.sign==='groups'?'×':'+')+groups) :
        multiply ? '' : ' · Tìm: '+(s.unit==='seed'?'hạt':s.unit?bed:'?');
      const report = loaded ? plural(trays.length)+': '+trays.join('+') : 'Chưa xếp '+bed;
      return {
        moves, attempted, ready, feedback, success,
        text:doseLabel+'. '+report+'. '+supply+picked+'.'+
          (!multiply && !left ? ' Đã dùng hết hạt.' : dose && !room ?
            (trays.length===10?' Đầy chỗ.':' Không đủ hạt để đặt.'):''),
        draw(d) {
          const short = (report+picked).length>34 ? plural(trays.length) : report;
          shelves(d,[trays.slice(0,5),trays.slice(5)],doseLabel+' · '+supply,short+picked);
        },
      };
    },
  };
}

// B75: any partition into two non-empty beds is valid, provided every tray
// is the prescribed size. No validation against a particular screenshot.
function twoBeds(params) {
  const {each,groups,total,level} = params;
  const initial = {a:level===0?[each]:[], b:level===2?[each===5?2:5]:[]};
  return {
    params, fingerprint:'garden:'+each+':'+groups, initial,
    prompt:'Gieo '+total+' hạt. Mỗi khay '+each+' hạt, mỗi luống 1 đến 5 khay.',
    confirm:'Mở vườn',
    hints:['Chọn A hoặc B rồi xem số hạt trên nút. Mỗi lần đặt một khay.',
      groups===5 ? 'Ví dụ: 4 khay có thể xếp 1 bên A và 3 bên B, hoặc ngược lại.' :
        'Ví dụ: 5 khay có thể xếp 2 bên A và 3 bên B, hoặc ngược lại.',
      'Cần '+groups+' khay, mỗi khay '+each+' hạt. Thử '+Math.floor(groups/2)+' bên A và '+
        Math.ceil(groups/2)+' bên B.'],
    describe(s) {
      const {a,b} = s, used = totalOf(a)+totalOf(b), left = total-used;
      const moves=[];
      for (const key of ['a','b']) {
        const row = s[key], name = key.toUpperCase();
        for(const amount of [2,5]) {
          moves.push(move(key+'-'+amount,name+'+'+amount,'Đặt khay '+amount+' hạt ở luống '+name,
            amount<=left && row.length<5 ? {...s,[key]:[...row,amount]} : null));
        }
        moves.push(move('lift-'+key,'Gỡ '+name,'Gỡ khay cuối ở luống '+name,
          row.length ? {...s,[key]:row.slice(0,-1)} : null));
      }
      const uniform = [...a,...b].every(n=>n===each);
      const attempted = !!(a.length && b.length) || left===0;
      const ready = [a,b].every(row=>row.length>0 && row.length<=5) && !left && uniform;
      const summary = 'A: '+(a.join('+')||'trống')+' · B: '+(b.join('+')||'trống');
      return {
        moves, attempted, ready, text:summary+'. Còn '+left+' hạt.',
        feedback:!uniform?'Có khay sai số hạt. Gỡ khay đó nhé.':left?'Kho còn hạt.':'Nhớ gieo cả hai luống.',
        success:'Vườn đã mở! A có '+a.length+' khay, B có '+b.length+' khay. '+each+' × '+groups+' = '+total+'.',
        draw(d) {
          shelves(d,[a,b],'Còn '+left+' hạt · Mỗi hàng một luống',summary);
          d.label('A',-5.42,-1.82,'tick');
          d.label('B',-5.42,-.35,'tick');
        },
      };
    },
  };
}

export function seeds(kind,level,seed,lesson) {
  const params = plan(kind,level,seed,lesson);
  if (kind==='multterms' || kind==='divterms') return labels(params);
  if (lesson===75 && kind==='multmeaning') return twoBeds(params);
  return delivery(params);
}
