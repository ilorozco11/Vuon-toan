// HKII: objects in wind town, the survey crew and market vouchers.
// Geometry never decides whether a piece fits, a length matches or a tray is paid.
const ink = '#194359', paper = '#fff7da', sun = '#ffcc58', pine = '#087865';
const move = (id,label,title,next,selected=false) => ({id,label,title,next,selected});
const range = n => Array.from({length:n},(_,i)=>i);
const turn = (xs,n) => xs.slice(n%xs.length).concat(xs.slice(0,n%xs.length));
const fmt = n => n===1000 ? '1.000' : String(n);
const tag = (d,text,x,y) => d.label(String(text),x,y,'tick');
const plate = (d,x,y,w,h,fill=paper) => {
  d.slab(x,y,w,h,ink,.015,.1);
  d.slab(x,y,w-.1,h-.1,fill,.06,.07);
};
function choose(s,key,choices,prefix,verb) {
  return choices.map(v=>move(prefix+v,fmt(v),verb+' '+fmt(v),
    s[key]===v ? null : {...s,[key]:v},s[key]===v));
}

// Each vertex has its own elevation. Rotating the workbench changes orientation,
// not the solid, the scoring rules or the identity of pieces already mounted.
const paints = [
  ['#843d1f','#bd5829','#e87842','#ffa259','#ffce82'],
  ['#24516c','#237294','#3d99b1','#6cc4c5','#96e6dd'],
  ['#703974','#955a8f','#bd73a4','#ea9cad','#ffd6bd'],
];
function part(d,shape,x,y,angle,palette) {
  const c=Math.cos(angle), s=Math.sin(angle);
  const point=(u,v,z)=>[x+u*c-z*s,y+.64*(z*c+u*s)+.64,.71+.85*v];
  const ring=(r,v,sideways=false)=>range(16).map(i=>{
    const a=i*Math.PI/8, u=r*Math.cos(a), z=r*Math.sin(a);
    return sideways ? point(v,u,z) : point(u,v,z);
  });
  function wall(a,b,shade) {
    a.forEach((p,i)=>{
      const j=(i+1)%a.length;
      d.poly([p,a[j],b[j],b[i]],palette[shade(i)]);
    });
  }
  if(shape==='disc') {
    // A drawing on a flat tile, not a thin cylinder.
    d.poly(ring(.72,0),ink);
    d.poly(ring(.63,.01),palette[3]);
    d.poly(ring(.45,.02),paper);
  } else if(shape==='box') {
    const rim=v=>[[-1,1],[1,1],[1,-1],[-1,-1]].map(([a,b])=>point(.46*a,v,.46*b));
    wall(rim(-.39),rim(.39),i=>[1,2,0,1][i]);
    d.poly(rim(.39),palette[4]);
  } else if(shape==='cylinder') {
    const sideways = c < .5;
    const a=ring(.46,-.57,sideways), b=ring(.46,.57,sideways);
    wall(a,b,i=>Math.round(1.5+1.5*Math.cos(i*Math.PI/8+angle+2)));
    d.poly(a,palette[0]);
    d.poly(b,palette[4]);
  } else {
    let a=ring(.6*Math.sin(Math.PI/8),-.6*Math.cos(Math.PI/8));
    d.poly(a,palette[0]);
    for(let j=2;j<8;j++) {
      const t=j*Math.PI/8, b=ring(.6*Math.sin(t),-.6*Math.cos(t));
      wall(a,b,i=>Math.max(0,Math.min(4,Math.round((j-1)*.55+Math.cos(i*Math.PI/8+angle+2)))));
      a=b;
    }
    d.poly(a,palette[4]);
  }
}
const solidNames = {cylinder:'khối trụ',sphere:'khối cầu'};
const letters = 'ABCDE';
function solids(level,seed,lesson) {
  const n=seed+level*3+({46:0,47:4,72:8,75:12})[lesson];
  const extra=n%2?'cylinder':'sphere';
  const pieces=turn(['cylinder','sphere','disc','box',extra],n+2);
  const names=turn(['Lon','Bóng','Nét tròn','Hộp',extra==='cylinder'?'Ống':'Bi'],n+2);
  const required=turn(['cylinder','sphere'],Math.floor(n/2));
  const site=({46:'Bệ xưởng',47:'Tàu gió',72:'Cổng sao',75:'Vườn đêm'})[lesson];
  const target=type=>lesson===46 ? solidNames[type] :
    type==='sphere' ? 'đèn cầu' : lesson===72 ? 'cột trụ' : 'bồn trụ';
  const title=required.map(target);
  const slot=i=>i===-1?'…':letters[i];
  const hint=required.map(type=>letters[pieces.indexOf(type)]).join(' rồi ');
  const fingerprint='rack:'+required[0]+':'+pieces.join('.');
  return {
    fingerprint,params:{pieces,required},
    prompt:site+': trái '+title[0]+', phải '+title[1]+'. Chạm vật để lắp hoặc gỡ.',
    initial:{left:-1,right:-1,angle:level},
    confirm:lesson===46?'Xem bệ':'Lắp thử',
    hints:['Chạm Xoay để ngắm các mặt. Vật xoay vẫn là khối cũ.',
      'Quả bóng là khối cầu. Khối trụ có hai đáy tròn bằng nhau. Hình tròn vẽ trên giấy thì phẳng.',
      'Gỡ các vật đã lắp rồi thử '+hint+'. Ngắm lại hai bệ nhé.'],
    describe({left,right,angle}) {
      const attempted=left>=0 && right>=0;
      const ok1=pieces[left]===required[0], ok2=pieces[right]===required[1];
      const next=i=>left===i ? {left:-1,right,angle} : right===i ? {left,right:-1,angle} :
        left<0 ? {left:i,right,angle} : right<0 ? {left,right:i,angle} : null;
      return {
        text:'Trái: '+slot(left)+'. Phải: '+slot(right)+'. '+(attempted?'Gỡ để thay.':
          'Lắp bên '+(left<0?'trái':'phải')+' trước.'),
        moves:[...pieces.map((shape,i)=>{
          const used=left===i||right===i;
          return move('part-'+i,letters[i],(used?'Gỡ ':'Lắp ')+letters[i]+': '+names[i]+
            (shape==='disc'?' phẳng':'')+(used?(left===i?' bên trái':' bên phải'):''),next(i),used);
        }),move('spin','Xoay','Xoay các vật một phần tư vòng',{left,right,angle:(angle+1)%4})],
        attempted,ready:ok1 && ok2,
        feedback:pieces[left]==='disc'||pieces[right]==='disc' ? 'Nét tròn phẳng không phải khối.' :
          'Xoay và xem lại vật bên '+(!ok1?'trái':'phải')+'.',
        success:site+' đã lắp đủ! '+names[left]+': '+solidNames[pieces[left]]+'; '+names[right]+': '+solidNames[pieces[right]]+'.',
        draw(d) {
          plate(d,0,-1.99,11.42,2.61);
          for(const [i,shape] of pieces.entries()) {
            const x=(i-2)*2.21;
            tag(d,letters[i],x,-2.99);
            const tray=left===i||right===i;
            if(tray) d.slab(x,-1.8,.83,.11,ink,.12);
            part(d,shape,tray?(left===i?-1.35:1.35):x,tray ? .2 : -1.75,
              (angle+.34)*Math.PI/2,paints[(i+Math.floor(n/5))%3]);
          }
          for(const [j,i] of [left,right].entries()) {
            const side=j?1:-1;
            plate(d,side*2.84,.2,5.45,1.64,sun);
            tag(d,title[j]+' '+slot(i),side*3.93,.2);
          }
        },
      };
    },
  };
}

// Units use integer centimetres internally, never decimal conversion questions.
// A repair may have two valid signs, e.g. 1 m → 10 dm or 100 cm.
const scale={cm:1,dm:10,m:100,km:100000};
const equivalents=[
  [1,'dm',10,'cm'],[1,'m',10,'dm'],[1,'m',100,'cm'],[1,'km',1000,'m'],
  [2,'dm',20,'cm'],[3,'m',30,'dm'],[2,'m',200,'cm'],[5,'dm',50,'cm'],
  [4,'m',40,'dm'],[5,'m',500,'cm'],[8,'dm',80,'cm'],[6,'m',60,'dm'],
];
function conversions(level,seed,lesson) {
  // The first trip through the three lessons visits every core relationship
  // without retiring a solved mission to get a new seed.
  const offset=({55:[0,1,3],58:[2,3,0],73:[1,0,2]})[lesson][level];
  const n=seed+offset;
  const [coarse,large,fine,small]=equivalents[n%equivalents.length];
  const reverse=level===1;
  const [from,unit,to,target]=reverse?[fine,small,coarse,large]:[coarse,large,fine,small];
  const values=turn(large==='km'?[1,100,1000]:[coarse,10*coarse,100*coarse],n+1);
  const units=turn(large==='km'?['dm','m','km']:['cm','dm','m'],Math.floor(n/2));
  const source=fmt(from)+' '+unit;
  const any=level===2;
  const site=large==='km'?'Đường đèo':lesson===73?'Dây hội':lesson===58?'Mép vải':'Thước mẫu';
  return {
    fingerprint:['unit',from,unit,any?'smaller':target].join(':'),
    params:{from,unit,target:any?null:target,values,units},
    prompt:site+': '+(any?'sửa biển '+source+' sang đơn vị nhỏ hơn.':'đổi '+source+' ra '+target+'. Ghép số với đơn vị.'),
    initial:any?{value:coarse,mark:small}:{value:null,mark:null},
    confirm:'Gắn biển',
    hints:['Đo cùng một đoạn bằng đơn vị nhỏ hơn thì số đo lớn hơn.',
      large==='km'?'Mỗi mét dài 10 dm; mỗi ki-lô-mét dài 1.000 m.':'Ví dụ: 7 dm bằng 70 cm. Mỗi đề-xi-mét có 10 xăng-ti-mét.',
      'Giữ nguyên chiều dài. Thử ghép '+fmt(to)+' với '+target+'.'],
    describe(s) {
      const {value,mark}=s;
      const attempted=value!==null&&mark!==null;
      const matches=any ? scale[mark]<scale[unit] : mark===target;
      const ready=attempted && matches && value*scale[mark]===from*scale[unit];
      const current=(value===null?'?':fmt(value))+' '+(mark??'?');
      return {
        moves:[...choose(s,'value',values,'num-','Đặt số'),...choose(s,'mark',units,'mark-','Đặt đơn vị')],
        attempted,ready,
        text:'Biển cũ: '+source+'. Biển mới: '+current+'.',
        feedback:!matches?'Xem lại đơn vị trên biển mới.':'Hai biển chưa chỉ cùng độ dài.',
        success:source+' = '+current+'. Hai biển chỉ cùng một đoạn!',
        draw(d) {
          plate(d,0,-1.16,11.2,3.98);
          tag(d,source,0,-2.75);
          for(let i=0;i<10;i++) d.slab(i-4.5,-1.89,.96,.47,i%2?pine:ink,.1);
          // Each marked span denotes one tenth of the whole, not one unit.
          tag(d,'Mỗi phần: '+fmt(fine/10)+' '+small,0,-1.12);
          plate(d,0,-.12,4.42,.9,sun);
          d.label(current,0,-.12);
        },
      };
    },
  };
}

const surveys=[
  ['bút chì','kẻ',15,'cm'],['cổng vườn','dây',2,'m'],['đường đèo','mốc',5,'km'],
  ['dây buộc','dây',6,'dm'],['viên phấn','kẻ',7,'cm'],['cột cờ','dây',3,'m'],
  ['đường núi','mốc',8,'km'],['dải vải','dây',9,'dm'],['chìa khóa','kẻ',6,'cm'],
  ['bàn gỗ','dây',2,'m'],['đường rừng','mốc',4,'km'],['dây đeo','dây',7,'dm'],
];
const toolName={'kẻ':'Thước kẻ 20 cm','dây':'Thước dây 3 m','mốc':'Cột cây số'};
function survey(level,seed,lesson) {
  const n=seed+level*2+({55:0,58:4,73:8})[lesson];
  const [item,tool,size,unit]=surveys[n%surveys.length];
  const tools=turn(['kẻ','dây','mốc'],n+1);
  const units=turn(['cm','dm','m','km'].filter(u=>u!==(unit==='dm'?'cm':'dm')),Math.floor(n/2));
  const badge=({55:'Đội đo',58:'Giao hàng',73:'Hội làng'})[lesson];
  const task=tool==='kẻ'?'Dùng thước thẳng ngắn.':tool==='mốc'?'Dọc đường có biển báo.':'Dùng thước cuộn 3 m đo một lần.';
  return {
    fingerprint:'survey:'+item.replaceAll(' ','-')+':'+size,params:{item,size,units,tools},
    prompt:badge+': '+item+' dài '+size+' … Chọn dụng cụ và đơn vị. '+task,
    confirm:'Giao bộ đo',
    initial:level===2?{tool:tools[(tools.indexOf(tool)+1)%3],unit:units[(units.indexOf(unit)+1)%3]}:{tool:null,unit:null},
    hints:['Chọn thước theo đồ cần đo, rồi nghĩ xem đơn vị nào hợp lý.',
      'Ví dụ: đường giữa hai thành phố thường đo bằng km. Thước kẻ hợp với vật nhỏ.',
      'Đặt '+toolName[tool].toLowerCase()+' rồi gắn “'+unit+'” sau số '+size+'.'],
    describe(s) {
      const current=toolName[s.tool]??'Chưa chọn thước';
      const display=size+' '+(s.unit??'?');
      return {
        text:current+' · '+item+': '+display+'.',
        moves:[...tools.map(t=>move('tool-'+({'kẻ':'ruler','dây':'tape','mốc':'post'})[t],t==='kẻ'?'Kẻ':t==='dây'?'Dây':'Mốc',
          'Chọn '+toolName[t].toLowerCase(),t===s.tool?null:{...s,tool:t},t===s.tool)),
          ...choose(s,'unit',units,'unit-','Gắn đơn vị')],
        attempted:s.tool!==null&&s.unit!==null,ready:s.tool===tool&&s.unit===unit,
        feedback:s.tool!==tool?'Dụng cụ chưa hợp với vật.':'Độ dài ấy có hợp với đồ cần đo không?',
        success:toolName[tool]+' hợp để đo '+item+' dài '+display+'.',
        draw(d) {
          plate(d,0,-1.17,11,4);
          tag(d,item+' · '+display,0,-2.7);
          if(s.tool==='mốc') {
            d.slab(0,-1.45,9.8,.76,ink,.1);
            for(const x of [-4,0,4]) {
              d.slab(x,-1.79,.73,1.05,pine,.2);
              d.slab(x,-2.08,.73,.38,sun,.23);
            }
          } else if (s.tool) {
            d.slab(0,-1.6,8,.72,sun,.12);
            for(let i=0;i<=20;i++) d.slab(i*.38-3.8,-1.77,.047,i%5 ? .22 : .53,ink,.15);
            if(s.tool==='dây') plate(d,-4,-1.56,1.55,1.48);
          } else d.line(-4,-1.53,4,-1.53,pine);
          tag(d,current,0,-.29);
        },
      };
    },
  };
}

const tickOptions=(p,n)=>turn([p,p===0?2:p-1,p===10?8:p+1],n);
const next=(values,current)=>values[(values.indexOf(current)+1)%values.length];
function length(level,seed,lesson) {
  const n=seed+({57:0,58:2,73:4,75:5})[lesson];
  const from=level===0?0:[2,1,3,2,1,3,2,1][n%8];
  const to=(level===0?[6,8,7,5,9,10,4,3]:[8,10,9,7,8,10,6,9])[n%8];
  const starts=tickOptions(from,1+n%2), ends=tickOptions(to,2-n%2);
  const span=to-from, values=turn([span,span+1,span-1],(n+2)%3);
  const compare=level===2, other=compare?span+((n+2)%3)-1:null;
  const sign=span>other?'>':span<other?'<':'=';
  const item=({57:'Ray',58:'Dây buộc',73:'Cờ',75:'Luống hoa'})[lesson];
  const unit=lesson===75?'dm':'cm';
  const prompt=item+' từ vạch '+from+' đến '+to+' '+unit+'. Kẹp hai đầu, chọn độ dài'+
    (compare?' rồi so với '+other+' '+unit+'.':'.');
  return {
    fingerprint:['measure',unit,from,to,other??'simple'].join(':'),params:{from,to,other,values,starts,ends},
    prompt,confirm:lesson===75?'Căng dây':'Chốt thước',
    initial:{a:starts[0],b:ends[0],value:null,sign:null},
    hints:['Chạm Đầu và Cuối để dời kẹp. Đếm các khoảng giữa hai kẹp, không đếm các vạch.',
      'Ví dụ: từ 1 đến 4 có ba khoảng vì 4 trừ 1 bằng 3.',
      'Kẹp ở '+from+' và '+to+'. Chọn '+span+' '+unit+(compare?' rồi chọn “'+sign+'”.':'.')],
    describe(s) {
      const {a,b,value}=s;
      const matches=a===from && b===to;
      const ruler=(value??'?')+' '+unit+(compare?' '+(s.sign??'?')+' '+other+' '+unit:'');
      const slider=(id,label,key,list)=>move(id,label,'Dời kẹp '+label.toLowerCase()+' từ '+s[key]+' tới '+next(list,s[key]),
        {...s,[key]:next(list,s[key])});
      const marks=compare ? [
        move('read','Đo '+(value??'?'),'Chọn số đo '+next(values,value)+' '+unit,{...s,value:next(values,value)}),
        ...['<','=','>'].map((v,i)=>move('cmp-'+i,v,'Đặt dấu '+['bé hơn','bằng','lớn hơn'][i],v===s.sign?null:{...s,sign:v},s.sign===v)),
      ] : choose(s,'value',values,'read-','Gắn độ dài');
      return {
        moves:[slider('start','Đầu','a',starts),slider('end','Cuối','b',ends),...marks],
        attempted:value!==null && (!compare || s.sign!==null),
        ready:matches && value===span && (!compare || s.sign===sign),
        text:'Kẹp: '+a+' và '+b+'. '+(compare?'Chạm Đo để đổi số. ':'')+ruler+'.',
        feedback:!matches?'Hai kẹp chưa trùng hai đầu của vật.':value!==span?'Đếm khoảng, không đếm số vạch.':'Đầu nhọn của dấu quay về số bé hơn.',
        success:to+' − '+from+' = '+span+' '+unit+'. '+(compare?ruler+'.':item+' đã đo xong!'),
        draw(d) {
          const x=i=>i-5;
          plate(d,0,-1.21,11.64,4.34);
          d.slab((x(from)+x(to))/2,-2.94,to-from,.32,pine,.13);
          for(const i of [from,to]) d.slab(x(i),-2.88,.12,.57,ink,.17);
          d.slab(0,-1.72,10.6,1.35,sun,.12);
          for(let i=0;i<=10;i++) {
            d.slab(x(i),-2.12,.065,i%5 ? .38 : .57,ink,.16);
            tag(d,i,x(i),-1.56);
          }
          d.line(x(a),-.86,x(b),-.86,pine,.12,.14);
          for(const i of [a,b]) {
            d.poly([[x(i),-1.11],[x(i)-.23,-.62],[x(i)+.23,-.62]],ink,.19);
            d.slab(x(i),-.68,.37,.21,ink,.13);
          }
          d.label(ruler,0,.19);
        },
      };
    },
  };
}

function money(level,seed,lesson) {
  const n=seed+({56:0,58:3,73:6})[lesson];
  const bills=turn([100,100,200,200,500,level===0?1000:500],n);
  const totals=level===0?[200,300,400,500,600,1000]:[1000,700,900,400,800,600,500,300];
  const goal=totals[n%totals.length];
  const item=({56:'Khay chợ',58:'Thuyền hàng',73:'Hội làng'})[lesson];
  const sum=selected=>selected.reduce((v,i)=>v+bills[i],0);
  const initial=level===2?[bills.findIndex(v=>v!==goal)]:[];
  return {
    fingerprint:['cash',goal,...[...bills].sort((a,b)=>a-b)].join(':'),
    params:{bills,goal},initial:{selected:initial},confirm:'Giao khay',
    prompt:item+': '+(level===2?'sửa khay':'chọn thẻ mẫu')+' cho đủ '+fmt(goal)+' đồng. Chạm lại để cất.',
    hints:['Đọc mệnh giá từng thẻ. Các thẻ giống nhau vẫn là những thẻ khác nhau.',
      goal===400?'Ví dụ: 500 đồng và 100 đồng được 600 đồng.':'Ví dụ: hai thẻ 200 đồng được 400 đồng.',
      'Cất hết thẻ. Chọn một thẻ lớn nhất không vượt số còn thiếu, rồi lặp lại.'],
    describe({selected}) {
      const total=sum(selected);
      const chosen=selected.map(i=>fmt(bills[i])).join(' + ');
      return {
        text:chosen?'Khay: '+chosen+' đồng.':'Khay trống. Thẻ minh họa, không phải tiền thật.',
        moves:bills.map((v,i)=>{
          const used=selected.includes(i);
          const list=used?selected.filter(j=>j!==i):[...selected,i];
          return move('bill-'+i,fmt(v),(used?'Cất':'Đặt')+' thẻ '+(i+1)+': '+fmt(v)+' đồng',{selected:list},used);
        }),
        attempted:!!selected.length,ready:total===goal,
        feedback:total>goal?'Khay nhiều hơn đơn. Cất bớt hoặc đổi thẻ.':'Khay còn thiếu. Thử thêm hoặc đổi thẻ.',
        success:chosen+' đồng, vừa đủ '+fmt(goal)+' đồng!',
        draw(d) {
          plate(d,0,-1.12,11.62,4.25);
          d.label('Thẻ mẫu · đồng',0,-2.79);
          d.slab(0,-.06,11.1,1.63,pine,.15);
          bills.forEach((v,i)=>{
            const x=(i-2.5)*1.84, y=selected.includes(i) ? -.06 : -1.63;
            d.slab(x,y,1.72,1.08,ink,.21);
            d.slab(x,y,1.57,.94,sun,.24);
            tag(d,fmt(v),x,y-.11);
          });
        },
      };
    },
  };
}

const families={solids,lengthunits:conversions,measurechoice:survey,lengthcalc:length,money};
export function market(kind,level,seed,lesson) {
  const problem=families[kind](level,seed,lesson);
  return {...problem,params:{kind,level,lesson,...problem.params}};
}
