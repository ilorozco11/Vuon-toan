// Goods only change through a child action. No collision or rendering state
// participates in inventory, track selection or mathematical equivalence.
const range = n => Array.from({length:n},(_,i)=>i);
const tens = n => Math.floor(n/10);
const move = (id,label,title,next,selected=false) => ({id,label,title,next,selected});
const sign = n => n < 0 ? '−' : '+';
function shifted(items,seed) {
  const n = seed%items.length;
  return [...items.slice(n),...items.slice(0,n)];
}
function tags(total,seed,foil=total+1) {
  return shifted([...new Set([foil,total,total-1,total+1,total+10,total-10])]
    .filter(x=>x>=0 && x<=100).slice(0,3),seed);
}
function box(d,x,y,w,h,colour) {
  d.slab(x,y,w,h,'#794229',0,.15);
  d.slab(x,y,w-.06,h-.05,colour,.08,.07);
}
function wagon(d,x,y,t,u,caption) {
  for (const xx of [-1.65,1.65]) d.slab(x+xx,y+.83,.59,.51,'#234352',-.03);
  d.slab(x,y,5.18,1.67,'#237694',.01);
  d.slab(x,y-.08,5,1.33,'#fff1c2',.07);
  // A long bar is worth ten and an individual cube is worth one.
  for(let i=0;i<t;i++) box(d,x-2.17+.48*(i%10),y-.4-Math.floor(i/10)*.33,.41,.49,'#d9912c');
  for(let i=0;i<u;i++) box(d,x-2.17+.48*(i%10),y+.1+Math.floor(i/10)*.3,.27,.27,'#55cc87');
  d.label(caption,x,y-1.2);
}
const columns = (t,u) => t+' bó, '+u+' lẻ';
function inventory(level,seed) {
  const n = [[74,0,9,10,100,21,43],[36,58,70,84,91,62],[57,41,29,80,95,52]][level][seed%6];
  const a=tens(n), b=n%10;
  const prompt = level===2 ? 'Sửa toa thư để có '+n+' kiện rồi gắn nhãn.' :
    'Xếp '+a+' bó chục và '+b+' kiện lẻ. Gắn biển số cho toa.';
  return {
    fingerprint:'inventory:'+n, initial:{t:level===2?b:0,u:level===2?a:0,tag:null},
    confirm:'Gắn biển', prompt,
    hints:['Mỗi bó gồm mười kiện, kiện lẻ tính từng cái.',
      'Ví dụ: 3 bó và 2 kiện lẻ là 32, không phải 23.',
      'Xếp bó ở hàng trên, kiện lẻ ở hàng dưới. Đếm chục trước rồi đếm lẻ.'],
    describe(s) {
      const {t,u,tag}=s, value=t*10+u;
      const tagSet=tags(n,seed+level,10*b+a);
      return {
        text:'Toa có '+columns(t,u)+'. Biển: '+(tag??'chưa gắn')+'.',
        moves:[
          move('ten','+1 bó','Thêm một bó 10',value<=90?{...s,t:t+1}:null),
          move('one','+1 lẻ','Thêm một kiện lẻ',value<100 && u<9?{...s,u:u+1}:null),
          move('empty','Dỡ','Dỡ toàn bộ để xếp lại',value?{t:0,u:0,tag:null}:null),
          ...tagSet.map(v=>move('tag-'+v,''+v,'Treo biển số '+v,v!==tag?{...s,tag:v}:null,v===tag)),
        ],
        attempted:tag!==null,ready:t===a && u===b && tag===value,
        feedback:value!==n?'Toa chưa khớp đơn. Đếm lại bó và kiện lẻ nhé.':'Đổi biển cho khớp với toa nhé.',
        success:columns(t,u)+' là '+n+'. Tàu đã có biển!',
        draw(d) {
          wagon(d,-2.66,-.87,t,u,'Toa kiểm kê');
          d.slab(2.7,-.5,.23,1.9,'#80552e');
          box(d,2.7,-1.37,3.56,1.64,'#ffda62');
          d.label(tag===null?'Biển ?':String(tag),2.7,-1.44);
        },
      };
    },
  };
}
function compare(level,seed) {
  const a=[32,74,58][level]+seed%4, b=[41,47,56][level]+seed%4;
  const descending=(level+seed)%2 === 1;
  return {
    fingerprint:'order:'+Math.min(a,b)+':'+Math.max(a,b)+':'+Number(descending),
    prompt:'Đưa toa '+(descending?'nhiều':'ít')+' kiện hơn về đầu tàu bên trái.',
    confirm:'Nối toa', initial:{left:null},
    hints:['Nhìn số bó trước.', '2 bó 9 lẻ ít hơn 3 bó 1 lẻ.','Nếu hai toa bằng số bó, so số kiện lẻ.'],
    describe({left}) {
      const right=left===null?null:left===a?b:a;
      return {
        text:left===null?'Móc toa '+a+' hoặc '+b+' lên trước.':'Từ trái sang phải: '+left+', '+right+'.',
        moves:[a,b].map(v=>move('first-'+v,'Toa '+v,'Chọn toa '+v+' đi trước',v===left?null:{left:v},v===left)),
        attempted:left!==null, ready:descending?left>right:left<right,
        feedback:'Đếm số bó trước, rồi nhìn hàng kiện lẻ nhé.',
        success:'Đã nối: '+left+(descending?' > ':' < ')+right+'.',
        draw(d) {
          for(const [i,v] of [left??a,right??b].entries())
            wagon(d,i?2.72:-2.72,-.75,tens(v),v%10,(left!==null && !i?'Đầu · ':'')+v);
        },
      };
    },
  };
}
function track(level,seed) {
  const step=level===2?2:1, from=(seed%20)*3+level*10;
  const direction=(seed+level)%2===0?1:-1;
  const index=direction===1?1:4;
  const jumps=level===0?1:level+1;
  const dest=index+direction*jumps;
  const n=from+dest*step;
  return {
    fingerprint:['line',from,step,index,dest].join(':'),initial:{at:index,tag:null},
    prompt:'Từ '+(from+index*step)+', đi '+jumps+' bước sang '+(direction>0?'phải →':'trái ←')+'. Gắn biển ga, mỗi bước '+step+'.',
    confirm:'Đỗ tàu',hints:['Đếm khoảng, không đếm ga đang đứng.',
      'Từ 6 qua 7 tới 8 là 2 bước nếu mỗi bước thêm 1.',
      'Nhìn hướng mũi tên, dịch từng vạch rồi đọc số ga vừa tới.'],
    describe(s) {
      const {at,tag}=s;
      return {
        text:'Tàu cách đầu trái '+at+' bước. Biển: '+(tag??'chưa có')+'.',
        moves:[move('left','←','Đi sang trái một vạch',at>0?{...s,at:at-1}:null),
          move('right','→','Đi sang phải một vạch',at<5?{...s,at:at+1}:null),
          ...tags(n,seed+level).map(v=>move('tag-'+v,''+v,'Gắn biển '+v,tag!==v?{...s,tag:v}:null,tag===v))],
        attempted:tag!==null,ready:at===dest && tag===n,
        feedback:at!==dest?'Đếm lại các khoảng từ ga khởi hành.':'Biển chưa khớp vạch. Mỗi bước là '+step+'.',
        success:'Đúng ga '+n+'. Tàu đã đỗ!',
        draw(d) {
          d.slab(0,-.72,11,.16,'#21404f');
          for(const i of range(6)) {
            const x=(i-2.5)*2;
            d.slab(x,-.72,.12,.62,'#21404f',.03);
            d.label(i===dest || (level===2 && i!==index && i!==0)?'?':String(from+i*step),x,-.05);
          }
          const x=2*at-5;
          box(d,x,-1.48,1.49,.8,'#ffc954');
          d.label(tag===null?'?':String(tag),x,-1.55);
          d.label('Đi',2*index-5,-2.6);
        },
      };
    },
  };
}
function terms(kind,level,seed) {
  const minus=kind==='dispatch';
  const a=(minus?43:12)+level*4+seed%3, b=12+level+seed%2;
  const names=minus?['Số bị trừ','Số trừ','Hiệu']:['Số hạng','Tổng'];
  const answers=minus?[0,1,2]:[0,0,1];
  const values=[a,b,minus?a-b:a+b];
  return {
    fingerprint:'roles:'+kind+':'+a+':'+b,initial:{cards:[],at:0},
    prompt:'Treo đúng tên từng toa. Chạm một biển để gắn từ trái sang phải.',
    confirm:'Bật máy',
    hints:[minus?'Toa đầu là hàng ban đầu.':'Hai toa gộp với nhau là hai số hạng.',
      minus?'Trong 9 − 4 = 5, 4 là số trừ.':'Trong 8 + 7 = 15, 15 là tổng.',
      minus?'Từ trái: số bị trừ, số trừ, rồi hiệu.':'Gắn hai biển số hạng, cuối cùng là tổng.'],
    describe({cards,at}) {
      const equation=values[0]+(minus?' − ':' + ')+values[1]+' = '+values[2];
      return {
        text:equation+'. '+(at===3?'Đã treo đủ biển.':'Chọn biển cho toa '+(at+1)+'.'),
        moves:shifted(names,seed+level).map(name=>{
          const i=names.indexOf(name);
          return move('role-'+i,name,'Gắn '+name+' vào toa '+(at+1),at<3?{cards:[...cards,i],at:at+1}:null);
        }),
        attempted:at===3,ready:answers.every((v,i)=>v===cards[i]),
        feedback:'Có biển chưa khớp. Lùi để thay biển nhé.', success:answers.map(i=>names[i]).join(' · ')+'.',
        draw(d) {
          for(const i of range(3)) {
            const x=3.89*(i-1);
            box(d,x,-1.44,3.05,1.56,i===at?'#ffcd40':'#f8efd1');
            d.label(String(values[i]),x,-1.51);
            if(i!==2) d.label(i===1?'=':minus?'−':'+',x+1.94,-1.5);
            d.label(names[cards[i]]??(i===at?'↑':'…'),x,-.13,'tick');
          }
        },
      };
    },
  };
}
function difference(level,seed) {
  const a=15+seed%3, b=seed%5===1? a : a+(level===1?1:-1)*(3+seed%4);
  return {
    fingerprint:'balance:'+a+':'+b,initial:{matched:false,left:0,right:0},
    prompt:'Ghép đôi rồi lấy kiện dự phòng bù cho toa ít hơn, vừa bằng toa kia.',
    confirm:'Nối toa',hints:['Mỗi kiện bên này đi cùng một kiện bên kia.',
      'Một toa có 8, một toa có 6. Toa 6 thiếu 2 kiện.',
      'Khi ghép xong, đếm kiện chưa có đôi. Bù đúng số đó vào toa thiếu.'],
    describe(s) {
      const {left,right,matched}=s;
      return {
        text:'Toa A: '+a+' (bù '+left+'). Toa B: '+b+' (bù '+right+').',
        moves:[move('match','Ghép đôi','Ghép từng cặp kiện',!matched?{...s,matched:true}:null,matched),
          move('a','Bù A','Bù một kiện cho A',matched&&left<8?{...s,left:left+1}:null),
          move('b','Bù B','Bù một kiện cho B',matched&&right<8?{...s,right:right+1}:null)],
        attempted:matched,ready:matched && a+left===b+right && a+left===Math.max(a,b),
        feedback:'Chỉ bù cho toa thiếu. Hai toa đã bằng nhau thì không cần bù.',
        success:'Hai toa đã bằng nhau. Chênh lệch ban đầu là '+Math.abs(a-b)+'.',
        draw(d) {
          for (const [row,n] of [a+left,b+right].entries()) {
            const y=row?-.3:-2.15;
            d.label(row?'B':'A',-5.27,y);
            for(let i=0;i<n;i++) {
              const x=-4.59+i*.34;
              if (matched && row===0 && i<b+right) d.slab(x,-1.23,.055,1.38,'#5c7e80');
              box(d,x,y,.31,.81,i<(row?b:a)?'#ffd065':'#6cd395');
            }
          }
        },
      };
    },
  };
}

// Fixtures plus constrained variations. The sign means relative to the wagon.
const examples={
  nocarry:[[42,13],[23,46],[72,17]], unload:[[55,-13],[69,-46],[89,-17]],
  add1:[[47,8],[36,7],[58,4]], add2:[[36,27],[48,35],[59,24]],
  sub1:[[43,-8],[50,-7],[72,-9]], sub2:[[64,-28],[60,-24],[72,-39]],
};
function freight(kind,level,seed,lesson) {
  let [a,delta]=examples[kind][level];
  if(lesson===21 && kind==='add1' && level===0 && seed===0) [a,delta]=[95,5];
  else if(seed) {
    const possible=range(9).map(t=>10*(t+1)+a%10).filter(x=>x+delta>=0 && x+delta<=100);
    a=possible[seed%possible.length];
  }
  const b=Math.abs(delta), add=delta>0, due=a+delta;
  const mode=lesson===24 || level===2 || kind==="nocarry";
  const tagNeeded=mode || add && level>0;
  const split=kind==='add2' && lesson!==24;
  const exchange=!['nocarry','unload'].includes(kind);
  const prompt=split?'Gộp kho A ('+a+') và B ('+b+') vào toa, bó gọn'+(tagNeeded?' và gắn biển.':'.'):
    'Toa có '+a+' kiện, '+(add?'nhận thêm ':'cần giao ')+b+'. '+
    (mode?'Chọn chiều, xếp gọn và sửa biển.':tagNeeded?'Xếp gọn, gắn biển.':'Xếp đúng đơn, gọn bó và lẻ.');
  const initial={t:split?0:tens(a),u:split?0:a%10,source:split?a:0,dock:add?b:0,
    direction:mode?0:add?1:-1, tag:null};
  const hints=exchange ?
    [add?'Đủ 10 lẻ thì bó được một chục.':'Không đủ lẻ? Mở một bó để có thêm 10 lẻ.',
      add?'Ví dụ: 18 thêm 4, có 12 lẻ. Bó 10 lẻ, còn 2 lẻ.':'Ví dụ: 31 bớt 6, mở bó được 2 chục 11 lẻ.',
      add?'Chở cả bó lẫn lẻ sang toa. Cứ 10 kiện lẻ đổi thành một bó.':
        'Chuyển đúng số bó cần giao. Thiếu kiện lẻ thì mở một bó rồi giao lẻ.'] :
    ['Đọc yêu cầu nhận hay giao.','Ví dụ: 12 kiện là 1 bó và 2 lẻ.','Chuyển đúng số bó rồi chuyển lẻ. Không cần đổi bó.'];
  return {
    fingerprint:['freight',sign(delta),...(add?[a,b].sort((m,n)=>m-n):[a,b])].join(':'),
    initial,confirm:add?'Kéo còi':'Giao hàng',prompt,hints,
    describe(s) {
      const {t,u,dock,source,tag,direction}=s;
      const directionOK=direction===(add?1:-1);
      const loaded=t*10+u, compact=u<10;
      const ready=directionOK && !source && dock===(add?0:b) && loaded===due && compact;
      const controls=[];
      if(!directionOK) {
        controls.push(move('receive','Nhận','Nhận hàng từ bến',{...s,direction:1},direction===1),
          move('send','Giao','Giao hàng xuống bến',{...s,direction:-1},direction===-1));
      } else if(tagNeeded && ready) {
        for(const v of tags(due,seed+level,Math.max(due-10,0)))
          controls.push(move('tag-'+v,''+v,'Sửa biển thành '+v,v===tag?null:{...s,tag:v},v===tag));
      } else {
        const from=(name,key,amount) => {
          for (const n of [10,1]) {
            if (n===10 && (key==='dock' && b<10)) continue;
            const loose = n===1;
            const legal=add?(loose?amount%10>0:amount>=10):(loose?u>0 && dock%10<9:t>0 && dock<=89);
            const next={...s,t:t+(loose?0:direction),u:u+(loose?direction:0),[key]:amount-n*direction};
            controls.push(move(key+'-'+n,name+(add?'+':'−')+n,
              (add?'Chuyển lên toa ':'Giao xuống bến ')+(loose?'một kiện lẻ':'một bó')+(split?' từ '+name:''),
              legal?next:null));
          }
        };
        if (split) from('A','source',source);
        from(split?'B':'','dock',dock);
        if (exchange) {
          controls.push(move('bind','Bó 10','Bó mười kiện lẻ',u>=10?{...s,u:u-10,t:t+1}:null));
          if (!add) controls.push(move('open','Mở','Mở một bó thành mười lẻ',t>0 && u<10?{...s,t:t-1,u:u+10}:null));
        }
      }
      const text=!directionOK ? 'Đọc lời dặn để chọn nhận hay giao.' :
        tagNeeded && ready?'Biển toa: '+(tag??'chưa sửa')+'. Chọn biển khớp số kiện.' :
        'Toa: '+columns(t,u)+'. '+(split?'A: '+source+' · B: ':'Bến: ')+dock+'.';
      return {
        text,moves:controls,
        // A wrong total can be submitted on every delivery, even too small.
        attempted:direction!==0 && (!directionOK || (!add || (!dock && !source)) && (!tagNeeded || !ready || tag!==null)),
        ready:ready && (!tagNeeded || tag===due),
        feedback:!directionOK?'Đang đi ngược chiều.':!compact?'Còn đủ mười lẻ để bó.':
          ready?'Hàng đã đúng nhưng biển chưa khớp.':'So lại số kiện đã giao với lời dặn.',
        success:a+' '+sign(delta)+' '+b+' = '+due+'. '+(due===100?'Mười bó là một trăm!':'Tàu có thể đi rồi!'),
        draw(d) {
          wagon(d,-2.67,-.76,t,u,'Toa · '+columns(t,u));
          if(split) {
            d.label('Kho A: '+source,2.7,-2.54);
            d.label('Kho B: '+dock,2.7,-.61);
            for(const [r,q] of [source,dock].entries()) {
              for(let i=0;i<tens(q);i++) box(d,.6+.48*i,-1.96+r*1.94,.36,.51,'#d99024');
              for(let i=0;i<q%10;i++) box(d,.6+.48*i,-1.43+r*1.94,.27,.27,'#55cc87');
            }
          } else wagon(d,2.67,-.76,tens(dock),dock%10,'Bến · '+dock);
          if(tagNeeded && ready) d.label('Biển: '+(tag??'?'),-2.67,.65);
        },
      };
    },
  };
}
export function train(kind,level,seed,lesson) {
  if(kind==='number') return inventory(level,seed);
  if(kind==='compare100') return compare(level,seed);
  if(kind==='line') return track(level,seed);
  if(kind==='difference') return difference(level,seed);
  if(kind==='terms' || kind==='dispatch') return terms(kind,level,seed);
  return freight(kind,level,seed,lesson);
}
