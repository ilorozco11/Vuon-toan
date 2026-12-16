// Place-value machines. A package is counted in its own column, never by
// screen area. Arithmetic quantities are in ascending powers of ten.
const weights = [1,10,100,1000];
const names = ['đơn vị','chục','trăm','nghìn'];
const slots = ['Lẻ','Chục','Trăm','Nghìn'];
const dyes = ['#68d39b','#ffc95a','#65c3ee','#da9ef3'];
const letters = 'ABCD';
const move = (id,label,title,next,selected=false) => ({id,label,title,next,selected});
const split = n => weights.map(w=>Math.floor(n/w)%10);
const sum = stock => stock.reduce((acc,n,i)=>acc+n*weights[i],0);
const inventory = stock => [...stock].reverse().map((n,i)=>n+' '+names[3-i])
  .filter((_,i)=>stock[3-i]>0).join(', ') || '0 đơn vị';
function rotate(items,key) {
  const i = key % items.length;
  return [...items.slice(i),...items.slice(0,i)];
}
function sceneName(lesson) {
  if(lesson===68) return 'Địa chỉ lô cây';
  if(lesson===70) return 'Đèn vườn';
  if(lesson===75) return 'Vườn sao';
  return lesson>=59 ? 'Lò ươm' : 'Kho';
}

// One, ten, hundred and thousand have different outlines and banding.
// Show every parcel (including the ten loose ones before an exchange).
function parcel(d,x,y,i,size) {
  const w = size*[.53,.39,.90,.96][i], h = size*[.53,.92,.90,.96][i];
  d.slab(x,y,w,h,'#254455',.04,.16);
  d.slab(x,y,w*.84,h*.84,dyes[i],.10,.06);
  if(i>=2) d.slab(x,y,w*.17,h*.86,'#fff8d7',.13,.03);
  if(i===3) d.slab(x,y,w*.86,h*.17,'#fff8d7',.14,.03);
}
function racks(d,stock,legend,showK=false) {
  const count = stock[3] || showK ? 4 : 3;
  const width = 11.35/count;
  for(let i=0;i<count;i++) {
    const x = width*((count-1)/2-i), n = stock[i];
    d.slab(x,-1.5,width-.12,3.39,'#24606a',-.04);
    d.slab(x,-1.5,width-.23,3.26,'#fff3d3',.01);
    d.slab(x,-2.70,width-.24,.83,dyes[i],.04);
    d.label(slots[i]+' '+n,x,-2.75,'tick');
    const stride=(width-.42)/5;
    for(let j=0;j<n;j++) {
      const gap = n<=10 ? 1.04 : .55;
      parcel(d,x+(j%5-2)*stride,-.29-Math.floor(j/5)*gap,i,Math.min(stride,gap));
    }
  }
  d.label(legend,0,.69,'tick');
}
function wagon(d,x,y,width,value,tag,highlight) {
  for(const s of [-1,1]) d.slab(x+s*width*.30,y+.68,.51,.42,'#143447',-.01);
  d.slab(x,y,width,1.32,'#287581',.02);
  d.slab(x,y,width-.19,1.10,highlight?'#ffd066':'#fff8e0',.10);
  d.label(String(value),x,y-.11);
  d.label(tag,x,y-1.11,'tick');
}

function exchange(p,index) {
  const slot=index%21, i=slot===2?2:slot<2?slot:(slot-3)%2, unit=weights[i];
  // The parcel for 1,000 may not have anything else beside it.
  const loose = i===2 ? 10 : 10+(slot<3?0:Math.floor((slot-1)/2));
  const stock = [0,0,0,0];
  stock[i]=loose;
  const packed=stock.slice();
  packed[i]-=10;
  packed[i+1]++;
  return {
    params:{...p,unit,loose}, fingerprint:'exchange:'+unit+':'+loose,
    initial:{bound:false,bay:null},
    prompt:sceneName(p.lesson)+': buộc 10 '+names[i]+' lại rồi chọn ngăn cho gói mới.',
    confirm:'Cất gói',
    hints:['Mỗi hàng gấp mười lần hàng bên phải.',
      i===0?'Ví dụ: 10 chục gộp thành 1 trăm.':'Ví dụ: 10 đơn vị gộp thành 1 chục.',
      'Từ hàng đang buộc, đi sang trái một hàng. Phần dư nằm yên.'],
    describe({bound,bay}) {
      // The badge proposes a destination, never changes the package value.
      const moves = bound ? rotate([1,2,3],index).map(j=>
        move('bay-'+weights[j],slots[j],'Đặt gói vào ngăn '+names[j],
          bay===weights[j]?null:{bound,bay:weights[j]},bay===weights[j])) :
        [move('bind','Buộc 10','Buộc mười '+names[i]+' thành một gói',{bound:true,bay:null})];
      const remaining = loose-10;
      const tag=bay===null?'?':slots[weights.indexOf(bay)];
      return {
        moves, attempted:bound && bay!==null, ready:bound && bay===10*unit,
        text:bound?'Gói 10 '+names[i]+'. Còn '+remaining+' rời. Ngăn: '+tag+'.':
          'Trên kệ: '+loose+' '+names[i]+'.',
        feedback:'Gói mới lớn gấp mười mỗi phần bên trong.',
        success:loose+' '+names[i]+' = '+inventory(packed)+'.',
        draw(d) {
          if(!bound) return racks(d,stock,'Buộc đúng 10',true);
          // The binding stays unlabelled until the child picks a bay.
          d.slab(-2.62,-1.4,4.89,2.84,'#275866',.01);
          d.slab(-2.62,-1.4,4.69,2.66,'#f8efd2',.06);
          for(let j=0;j<10;j++) parcel(d,-4.26+(j%5)*.82,-2+Math.floor(j/5)*1.16,i,.76);
          d.slab(-2.62,-1.4,4.78,.24,'#d66247',.16,.08);
          d.label('10 '+names[i],-2.62,-3,'tick');
          d.label('Ngăn '+tag,-2.62,.59);
          d.label('Còn '+remaining,2.65,-3,'tick');
          for(let j=0;j<remaining;j++) parcel(d,1+(j%5)*.82,-2+Math.floor(j/5)*1.16,i,.76);
        },
      };
    },
  };
}

function round(p,index) {
  const unit = index%2 ? 100 : 10;
  const base = (1+Math.floor(index/2)%8)*100;
  const values = rotate([base+100,base+140,base+1+index%8,
    p.level===2?base+91:base],index);
  return {
    params:{...p,values,unit}, fingerprint:'round:'+unit+':'+base+':'+values.slice().sort((a,b)=>a-b).join(':'),
    initial:{cars:[]}, confirm:'Đóng ray',
    prompt:sceneName(p.lesson)+': chọn hết các toa có số tròn '+(unit===10?'chục':'trăm')+'.',
    hints:['Xem các chữ số bên phải.',
      'Ví dụ: 700 vừa tròn chục vừa tròn trăm. 730 chỉ tròn chục.',
      'Tròn chục có số 0 ở cuối. Tròn trăm phải có hai số 0 ở cuối.'],
    describe({cars}) {
      return {
        text:cars.length?'Đã kéo: '+cars.map(k=>values[k]).join(', ')+'. Chạm lần nữa để trả.':
          'Toa: '+values.join(', ')+'. Chạm để kéo lên ray.',
        moves:values.map((n,k)=>{
          const on=cars.includes(k);
          return move('car-'+k,String(n),(on?'Trả toa ':'Kéo toa ')+n,
            {cars:on?cars.filter(v=>v!==k):[...cars,k]},on);
        }),
        attempted:cars.length>0, ready:values.every((n,k)=>cars.includes(k)===(n%unit===0)),
        feedback:'Kiểm lại cả toa đã kéo và toa dưới ray.',
        success:'Đúng ray tròn '+(unit===10?'chục':'trăm')+': '+cars.map(k=>values[k]).join(', ')+'.',
        draw(d) {
          d.slab(0,-1.48,11.25,.14,'#224958');
          for(const [k,n] of values.entries()) {
            const on=cars.includes(k);
            wagon(d,(k-1.5)*2.8,on?-2.1:-.18,2.44,n,on?'Đã kéo':'Chờ',on);
          }
        },
      };
    },
  };
}

const pairsRound = [[240,200],[500,500],[490,540],[700,690],[360,420],[430,410],[150,150],[650,760],[890,900],[370,300],[990,960]];
const pairs = [[609,590],[305,350],[816,816],[709,790],[468,466],[119,211],[506,560],[909,900],[818,818],[275,257],[999,998]];
function compare(p,index) {
  const list = p.lesson===50 ? pairsRound : pairs;
  const values = list[index%list.length];
  const [a,b]=values;
  const signs = [['lt','<','bé hơn'],['eq','=','bằng'],['gt','>','lớn hơn']];
  const column = a===b ? -1 : [2,1,0].find(i=>split(a)[i]!==split(b)[i]);
  const description = p.level===2?inventory(split(a)):String(a);
  return {
    params:{...p,values}, fingerprint:'compare:'+a+':'+b,
    prompt:sceneName(p.lesson)+': nối hai toa bằng dấu đúng.',
    initial:{link:null},confirm:'Khớp nối',
    hints:['So hàng trăm trước, nếu bằng mới đến chục và đơn vị.',
      'Ví dụ: 402 lớn hơn 398 dù có ít chục hơn.',
      'Ở hàng đầu tiên khác nhau, đầu nhọn của dấu quay về số bé hơn. Bằng nhau thì dùng =.'],
    describe({link}) {
      const sign=signs.find(([id])=>id===link);
      return {
        moves:rotate(signs,index).map(([id,s,title])=>move(id,s,'Toa trái '+title+' toa phải',
          id===link?null:{link:id},id===link)),
        text:'Trái: '+description+'. Phải: '+b+'. Dấu: '+(sign?.[2]??'chưa có')+'.',
        attempted:link!==null, ready:link===(a<b?'lt':a>b?'gt':'eq'),
        feedback:column<0?'Hai toa có hàng nào khác nhau không?':'Đối chiếu hàng '+names[column]+'.',
        success:a+' '+(sign?.[1]??'?')+' '+b+'. Đã nối toa!',
        draw(d) {
          const left=p.level===2?split(a).slice(0,3).reverse().join(' | '):a;
          wagon(d,-3.13,-1.17,4.87,left,p.level===2?'Trăm | Chục | Lẻ':'Trái',false);
          wagon(d,3.13,-1.17,4.87,b,'Phải',false);
          d.slab(0,-1.2,1.24,.88,'#ffcd66');
          d.label(sign?.[1]??'?',0,-1.27);
        },
      };
    },
  };
}
function order(p,index) {
  const round=p.lesson===50, desc=p.level===2 || (p.level===1 && index%2===0);
  const base=100*(1+index%8);
  const high=base+(round?80:81), low=base+(round?20:12);
  const values = [high,low,base+50];
  if(p.level!==0) values.push(index%2===1?low:base+100);
  if(p.lesson===54 && index%3===0) values[0]=999;
  // Always supply a real ordering problem, never a pre-sorted stencil.
  if(index%2) [values[0],values[1]]=[values[1],values[0]];
  return {
    params:{...p,values,desc}, fingerprint:'order:'+values.slice().sort((a,b)=>a-b).join(':'),
    initial:{cars:[]},prompt:sceneName(p.lesson)+': nối toa từ '+(desc?'lớn đến bé':'bé đến lớn')+' (từ trái sang phải).',
    confirm:'Kéo còi',
    hints:['Chọn toa đứng đầu, rồi so các toa còn lại.',
      'Ví dụ: 307, 307, 370 xếp từ bé đến lớn. Hai toa bằng nhau đổi chỗ được.',
      'So lần lượt trăm, chục, đơn vị. Lùi một bước để tháo toa cuối.'],
    describe({cars}) {
      const lineup=cars.map(i=>values[i]), full=cars.length===values.length;
      const dir=desc?-1:1;
      return {
        text:(cars.length?'Đã nối: '+lineup.join(', ')+'. ':'')+
          (full?'Đã đủ toa.':'Còn: '+values.filter((_,i)=>!cars.includes(i)).join(', ')+'.'),
        moves:values.map((n,i)=>move('car-'+i,letters[i]+' '+n,'Nối toa '+letters[i]+', số '+n,
          cars.includes(i)?null:{cars:[...cars,i]},cars.includes(i))),
        attempted:full,ready:full && lineup.every((n,i)=>i===0 || (n-lineup[i-1])*dir>=0),
        feedback:'Xem hai toa liền nhau. Lùi để đổi thứ tự.',
        success:lineup.join(' → ')+'. Tàu đến vườn!',
        draw(d) {
          const width=11.32/values.length;
          d.slab(0,-.69,11.32,.18,'#235666');
          for(let i=0;i<values.length;i++) {
            const x=(i-(values.length-1)/2)*width;
            if(i<cars.length) wagon(d,x,-1.28,width-.24,lineup[i],letters[cars[i]],true);
            else d.label(i===cars.length?'↓':'·',x,-1.28);
          }
          d.label(desc?'Lớn → bé':'Bé → lớn',0,.48,'tick');
        },
      };
    },
  };
}

const digits=['không','một','hai','ba','bốn','năm','sáu','bảy','tám','chín'];
function words(n) {
  if(n===1000) return 'một nghìn';
  if(n<10) return digits[n];
  const [u,t,h]=split(n);
  const parts=h?[digits[h],'trăm']:[];
  if(t===1) parts.push('mười');
  else if(t>1) parts.push(digits[t],'mươi');
  else if(u) parts.push('lẻ');
  if(u) parts.push(t>1 && u===1?'mốt':t && u===5?'lăm':digits[u]);
  return parts.join(' ');
}
const stockNumbers=[305,350,500,428,408,710,196,821,915,230,204,665,501,140,742,618,527,830,952];
const boundaryNumbers=[0,99,999,100,110,305,698,1000,820,101,951,503];
function read(p,index) {
  const pool = p.lesson===54 ? boundaryNumbers : stockNumbers;
  const n=pool[index%pool.length], count=String(n).length;
  return {
    params:{...p,n}, fingerprint:'read:'+n,initial:{tiles:[]},
    prompt:sceneName(p.lesson)+': “'+words(n)+'”. '+(p.level===2?'Thay biển hỏng.':'Ghép biển từ trái sang phải.'),
    confirm:'Treo biển',
    hints:['Mỗi chữ số ở một hàng.',
      'Ví dụ: bốn trăm lẻ bảy là 407. Hàng chục bằng 0 vẫn cần một ô.',
      'Đọc theo từng hàng, viết số 0 vào hàng trống ở giữa hoặc cuối.'],
    describe({tiles}) {
      const slot=count-1-tiles.length, full=slot<0;
      const card=tiles.join('')+'?'.repeat(count-tiles.length);
      const digit = full?0:Math.floor(n/weights[slot])%10;
      const options=[digit,(digit+1)%10,digit===0?5:0];
      if(options[1]===options[2]) options[2]=8;
      const stock=[0,0,0,0];
      tiles.forEach((v,k)=>{stock[count-k-1]=v;});
      const moves=full?[move('clear','Gỡ biển','Gỡ các chữ số trên biển',{tiles:[]})]:
        rotate(options.sort((a,b)=>a-b),index+slot).map(v=>move('digit-'+v,String(v),
          'Gắn số '+v+' vào hàng '+names[slot],{tiles:[...tiles,v]}));
      return {
        moves, attempted:full, ready:full && tiles.join('')===String(n),
        text:'Biển: '+card+'. '+(full?'Lùi nếu muốn đổi số.':'Đến hàng '+names[slot]+'.'),
        feedback:'Đọc lại từng hàng của biển nhé.',
        success:words(n)+' là '+n+'.',
        draw:d=>racks(d,stock,'Biển: '+card,count===4),
      };
    },
  };
}
function place(p,index) {
  const n = stockNumbers[(index+(p.lesson===52?3:0))%stockNumbers.length];
  const wanted=split(n).slice(0,3);
  return {
    params:{...p,n},fingerprint:'place:'+n,initial:{tiles:[null,null,null]},
    prompt:sceneName(p.lesson)+': ghép '+n+' từ nhãn giá trị từng hàng. Hàng trống có thể bỏ qua.',
    confirm:'Gắn nhãn',
    hints:['Chọn giá trị từng hàng, không chọn riêng chữ số.',
      'Ví dụ: 603 có thể ghép từ 600 và 3, hoặc 600, 0 và 3.',
      'Chọn nhãn trăm, rồi chục, rồi đơn vị. Chạm lại để tháo.'],
    describe({tiles}) {
      const moves=[];
      for(const i of [2,1,0]) {
        const w=weights[i], v=wanted[i], alt=v===9?8:v+1;
        for(const k of rotate([v,alt],v+index+i)) {
          // A zero card is optional. If two columns are empty one zero
          // card suffices, and either zero may be omitted.
          if(!k && moves.some(m=>m.id==='tile-0')) continue;
          const selected=tiles[i]===k, placed=tiles.slice();
          placed[i]=selected?null:k;
          moves.push(move('tile-'+w*k,String(w*k),(selected?'Gỡ':'Gắn')+' nhãn '+w*k+' ở hàng '+names[i],
            {tiles:placed},selected));
        }
      }
      const parts=tiles.map((x,i)=>x===null?null:x*weights[i]).reverse().filter(x=>x!==null);
      const caption=parts.join(' + ') || 'Chưa gắn';
      return {
        text:caption+'. Mỗi hàng một nhãn.',
        moves:rotate(moves,index),attempted:parts.length>0,
        ready:wanted.every((v,i)=>v===(tiles[i]??0)),
        feedback:'So giá trị mỗi nhãn với hàng tương ứng.',
        success:n+' = '+caption+'.',
        draw:d=>racks(d,tiles.map(x=>x??0),caption),
      };
    },
  };
}

// The only exchanges in these manifests are single carries or borrows.
// Tests independently count them column by column, including the 1,000 edge.
const loads = {
  addPlain:[[246,132],[320,148],[401,235],[713,82],[156,243],[307,612],[10,980],[900,99],[270,106],[405,502],[104,193],[252,334],[603,205]],
  addCarry:[[246,138],[260,170],[600,400],[319,142],[527,145],[180,221],[630,270],[373,218],[437,355],[540,262],[418,303],[607,123],[352,228]],
  subPlain:[[684,231],[810,410],[529,109],[777,777],[999,256],[480,60],[203,102],[762,431],[444,41],[306,105],[523,110],[356,124],[700,200]],
  subBorrow:[[352,126],[502,130],[204,120],[743,106],[377,159],[720,315],[303,111],[241,135],[214,105],[600,130],[131,24],[860,247],[456,239]],
};
function arithmetic(p,index) {
  const {kind,level,lesson}=p;
  const table=kind==='story1000'?['addPlain','subBorrow','addCarry','subPlain'][index%4]:kind;
  const [a,b]=loads[table][index%loads[table].length];
  const op=table.startsWith('add')?1:-1;
  const canExchange=['addCarry','subBorrow'].includes(table);
  const direction=level===2 || lesson>=63;
  const name=sceneName(lesson);
  const cargo=lesson===70?'đèn':lesson===75?'hoa':'hạt';
  const order=name+' có '+a+' '+cargo+', '+(op===1?'nhận thêm ':'giao đi ')+b+'.';
  const required=op===1?[Math.min(a,b),Math.max(a,b)]:[a,b];
  return {
    params:{...p,a,b,op},fingerprint:['cargo',op,...required].join(':'),
    prompt:order+' '+(direction?'Chọn chiều, xếp gọn.':'Xếp gọn theo hàng.'),
    confirm:lesson>=70?'Mở vườn':'Bật lò',
    initial:{sign:direction?0:op,stock:split(a),moved:[0,0,0],changed:false},
    hints:[
      'Đọc xem số '+cargo+' trong kho tăng hay giảm. Chuyển theo từng hàng.',
      canExchange ? (op===1?'Ví dụ: 18 thêm 5 có 13 lẻ, đổi 10 lẻ thành 1 chục.':
        'Ví dụ: 42 bớt 6, mở 1 chục để có 12 lẻ.'):
        'Ví dụ: chuyển 213 thì chạm 2 lần ở trăm, 1 lần ở chục, 3 lần ở lẻ.',
      !canExchange?'Xếp theo từng hàng của đơn, không cần đổi gói.':
        op===1?'Hàng nào đủ 10 thì gói thành 1 ở hàng lớn hơn.':
        'Nếu thiếu lẻ thì mở 1 chục. Nếu thiếu chục thì mở 1 trăm.',
    ],
    describe(s) {
      const {sign,stock,moved,changed}=s;
      const moves=[];
      const incoming=sign===1, verb=incoming?'nhận':'giao';
      const total=sum(stock), amount=sum(moved);
      if(!sign) {
        moves.push(move('in','Nhận','Nhận vào kho',{...s,sign:1}),
          move('out','Giao','Giao khỏi kho',{...s,sign:-1}));
      } else {
        for(const i of [2,1,0]) {
          const w=weights[i], more=incoming?total+w<=1000:stock[i]>0;
          const next={...s,stock:[...stock],moved:[...moved]};
          next.stock[i]+=sign;
          next.moved[i]++;
          moves.push(move('shift-'+w,(incoming?'+':'−')+w,(incoming?'Nhận ':'Giao ')+w+' '+cargo,
            more && moved[i]<9 ? next : null));
        }
        if(canExchange && !changed) {
          for(const i of (incoming?[0,1,2]:[1,2])) {
            const from=weights[i], target=i+sign;
            const available=stock[i]>=(incoming?10:1);
            const next={...s,stock:[...stock],changed:true};
            next.stock[i]-=incoming?10:1;
            next.stock[target]+=incoming?1:10;
            moves.push(move((incoming?'bind-':'open-')+from,(incoming?'Bó ':'Mở ')+slots[i].toLowerCase(),
              incoming?'Gộp 10 '+names[i]+' thành 1 '+names[target]:
                'Tách 1 '+names[i]+' thành 10 '+names[target],available?next:null));
          }
        }
      }
      const compact=stock.every(n=>n<10);
      const legend=!sign?'Nhận hay giao?':'Đã '+verb+': '+amount;
      const instruction=compact?'':!incoming?' Giao tiếp cho gọn.':
        !canExchange || changed?' Lùi lại, hàng này đã quá đầy.':' Bó gọn hàng đủ mười.';
      return {
        moves,
        text:legend+'. Kệ: '+inventory(stock)+'.'+instruction,
        // A quantity waiting to be bundled is not a submitted wrong answer.
        attempted:amount>0 && compact,
        ready:sign===op && compact && amount===b && total===a+op*b && changed===canExchange,
        feedback:sign!==op?'Đọc lại chiều chuyển hàng. Lùi để chọn lại.':
          'So số đã '+verb+' với đơn. Lùi nếu chuyển quá tay.',
        success:a+(op===1?' + ':' − ')+b+' = '+total+'. '+name+' sáng rồi!',
        draw:d=>racks(d,stock,legend),
      };
    },
  };
}

export function thousands(kind,level,seed,lesson) {
  const p={kind,lesson,level};
  // The first three variants of a lesson use distinct fixtures; changing
  // scenes alone never makes an item count again as a new fingerprint.
  const offset=({63:3,68:6,70:7,75:10})[lesson]??0;
  const index=seed*5+level+offset;
  switch(kind) {
    case 'exchange1000': return exchange(p,lesson===68?index+17:index);
    case 'round1000': return round(p,index);
    case 'compare1000': return compare(p,index);
    case 'order1000': return order(p,index);
    case 'read1000': return read(p,lesson===68?index+4:index);
    case 'place1000': return place(p,lesson===68?index+4:index);
    case 'addPlain': case 'addCarry': case 'subPlain': case 'subBorrow': case 'story1000':
      return arithmetic(p,index);
    default: throw Error('Unknown thousands task: '+kind);
  }
}
