// Open constructions and the B69 transfer. The renderer reads quantities,
// never determines success. Undo and hint history are owned by the engine.
const move=(id,label,title,next,selected=false)=>({id,label,title,next,selected});
const ink='#195164', cream='#fff1c8', chestnut='#97512b';
const bundles=(k)=>Math.floor(k/10);
const examples={
  nocarry:[[21,13],[44,25],[52,36]], unload:[[58,-14],[78,-65],[93,-41]],
  add1:[[57,6],[46,8],[29,3]], add2:[[39,16],[28,47],[45,38]],
  sub1:[[31,-5],[72,-8],[43,-9]], sub2:[[61,-24],[85,-37],[54,-28]],
};
function fence(kind,level,seed) {
  const [base,delta]=examples[kind][level];
  const options=Array.from({length:9},(_,i)=>10*(i+1)+base%10)
    .filter(a=>a+delta>=0 && a+delta<=100 && a!==base);
  const a=seed?options[(seed-1)%options.length]:base;
  const b=Math.abs(delta), add=delta>0;
  const sign=add?'+':'−', change=!['nocarry','unload'].includes(kind);
  return {
    params:{kind,a,delta},
    fingerprint:['freight',sign,...(add?[a,b].sort((x,y)=>x-y):[a,b])].join(':'),
    initial:{t:bundles(a),u:a%10,side:0,transfer:0},
    prompt:'Rào có '+a+' cọc. '+(add?'Nối thêm ':'Tháo đi ')+b+' cọc. Mỗi đoạn dài gồm 10 cọc.',
    confirm:'Dựng rào', hints:['Chọn nối thêm hay tháo đi theo lời dặn.',
      'Một đoạn dài đổi được 10 cọc rời. Giá trị không đổi.',
      'Đếm số cọc chuyển, đủ mười cọc rời thì ghép đoạn. Thiếu cọc rời thì mở đoạn.'],
    describe(s) {
      const {t,u,side,transfer}=s;
      const direction=side===(add?1:-1);
      const ready=direction && transfer===b && 10*t+u===a+delta && u<10;
      const moves=[];
      if(!side) {
        moves.push(move('attach','Nối','Nối cọc vào rào',{...s,side:1}),
          move('remove','Tháo','Tháo cọc khỏi rào',{...s,side:-1}));
      } else {
        for(const n of [10,1]) {
          const step=side*n, next={...s,t:t+(n===10?side:0),u:u+(n===1?side:0),transfer:transfer+n};
          const ok=next.t>=0 && next.u>=0 && next.t<=10 && next.u<=19 && next.t*10+next.u<=100 && next.transfer<=100;
          moves.push(move('post-'+n,(side>0?'+':'−')+n,(side>0?'Nối ':'Tháo ')+n+' cọc',ok?next:null));
        }
        if(change) moves.push(move('pack','Ghép 10','Ghép 10 cọc thành một đoạn',u>=10?{...s,t:t+1,u:u-10}:null),
          move('break','Mở','Mở một đoạn thành 10 cọc',t>0 && u<10?{...s,t:t-1,u:u+10}:null));
        moves.push(move('redo','Làm lại','Trả các cọc về như cũ',{t:bundles(a),u:a%10,side:0,transfer:0}));
      }
      return {ready,attempted:!!side && (transfer>0 || !direction) && u<10,moves,
        text:(side?(side>0?'Đã nối ':'Đã tháo ')+transfer+' cọc. ':'Chọn chiều. ')+
          'Rào: '+t+' đoạn dài, '+u+' cọc rời.'+(u>=10?' Còn đủ cọc để ghép.':''),
        success:a+' '+sign+' '+b+' = '+(a+delta)+'. Hàng rào đã thẳng!',
        feedback:direction?'Đếm lại số cọc đã chuyển. Ghép cho gọn nhé.':'Thử đổi chiều: cần thêm hay bớt?',
        draw(d) {
          d.slab(0,-1.07,11.35,4.28,'#bfe5ad',-.07);
          d.label('Đoạn 10: '+t,0,-2.76);
          for(let i=0;i<t;i++) {
            const x=(i-(t-1)/2)*1.05;
            d.slab(x,-1.95,.96,.7,chestnut,.05);
            for(let j=0;j<10;j++) d.slab(x+(j-4.5)*.09,-1.95,.046,.58,cream,.11);
          }
          for(let i=0;i<u;i++) d.slab((i%10-4.5)*.65,-.95+bundles(i)*.55,.28,.48,'#914525',.13);
          d.label('Cọc rời: '+u,0,.48);
        }};
    },
  };
}

function festival(kind) {
  const lamps=kind==='lamps';
  return {
    params:{kind,total:20},fingerprint:lamps?'lantern:20:2:5':'share:10:2',
    initial:{rows:[]},confirm:lamps?'Thắp đèn':'Cho tàu đi',
    prompt:lamps?'Treo đủ 20 đèn. Mỗi dây có 2 hoặc 5 đèn, các dây dài bằng nhau.':
      'Chia đều 20 kiện vào 2 khoang tàu. Mỗi khoang cần có hàng.',
    hints:lamps?['Mỗi lần treo một dây. Chọn một loại dây.','Đếm theo 2 hoặc theo 5.',
      'Thử bốn dây có năm đèn trên mỗi dây.']:
      ['So hai khoang với nhau.','Chia một cặp cho hai bên, mỗi bên một kiện.','Thử hai bó 5 trong mỗi khoang.'],
    describe({rows}) {
      const n=rows.reduce((a,b)=>a+b,0);
      const a=rows[0]??0,b=rows[1]??0;
      const moves=lamps?[2,5].map(m=>move('string-'+m,'Dây '+m,'Treo dây '+m+' đèn',
        n+m<=20?{rows:[...rows,m]}:null)):
        [0,1].flatMap(i=>[1,5].map(m=>{
          const next=[a,b];next[i]+=m;
          return move('hold-'+i+'-'+m,(i?'B':'A')+' +'+m,'Thêm '+m+' vào khoang '+(i?'B':'A'),
            n+m<=20?{rows:next}:null);
        }));
      return {ready:n===20 && rows.every(x=>x===a),attempted:n===20,
        text:(lamps?rows.length+' dây: '+(rows.join(', ')||'chưa có'):'A: '+a+' · B: '+b)+'. Còn '+(20-n)+'.',
        feedback:'Hai bên chưa đều. Lùi để sửa nhé.',
        success:lamps?rows.length+' dây, mỗi dây '+a+' đèn. Sáng cả vườn!':'Mỗi khoang 10 kiện, tàu cân bằng.',
        moves,
        draw(d) {
          if(lamps) {
            d.label('Đèn đã treo: '+n,0,-2.98);
            for(const [i,k] of rows.entries()) {
              const x=(i-(rows.length-1)/2)*1.04;
              d.line(x,-2.48,x,-2.48+k*.61,ink,.07);
              for(let j=0;j<k;j++) d.slab(x,-2.12+j*.61,.54,.43,'#fd9c24',.15,.26);
            }
          } else for(const [i,k] of [a,b].entries()) {
            const x=i?2.76:-2.76;
            d.slab(x,-.94,5.2,3.2,ink,.03);
            d.slab(x,-.94,4.94,2.95,cream,.05);
            d.label((i?'B':'A')+' · '+k,x,-2.93);
            for(let j=0;j<k;j++) d.slab(x+(j%5-2)*.9,-1.91+Math.floor(j/5)*.66,.7,.53,chestnut,.21);
          }
        }};
    },
  };
}
export const celebration=(kind,level,seed)=>['lamps','holds'].includes(kind)?festival(kind):fence(kind,level,seed);
