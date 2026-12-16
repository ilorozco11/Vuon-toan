// B64–67 and B74–75: a tag belongs to exactly one specimen. The chart,
// accessible description and feedback all read the same data, not pixels.
const ink='#194257', ivory='#fff8df', sand='#ffc75d';
const row = n => Array.from({length:n},(_,i)=>i);
const act = (id,label,title,next,selected=false) => ({id,label,title,next,selected});
const counts = list => [0,1].map(t=>list.filter(n=>n===t).length);
const totals = (pair,names) => pair.map((n,t)=>names[t]+': '+n).join(' · ');
const rotate = (list,k) => [...list.slice(k),...list.slice(0,k)];

// The paired B67 tasks offer a choice of trail. Both record the same
// population from opposite ends, so a change of order is not new evidence.
function population(level,seed,lesson) {
  const n=seed+lesson-64;
  const [a,b]=[
    [[2,1],[1,2],[2,2],[3,1],[1,3],[1,1]],
    [[4,1],[1,4],[2,3],[3,2],[4,0],[0,5],[3,3]],
    [[3,3],[2,4],[4,2],[5,1],[1,5],[0,6],[6,0]],
  ][level][n%(level?7:6)];
  const pool=Array(a).fill(0).concat(Array(b).fill(1));
  return rotate(pool,1+Math.floor(n/3)%(pool.length-1));
}
const namesFor = lesson => lesson===75?['Tròn','Thoi']:lesson===74?['Lá','Hoa']:['Cá','Bướm'];
const coast = ['Hồ','Suối'];
const here = lesson => lesson===74?'Đồi':lesson===75?'Vườn':'Hồ';
const atSite = (tokens,site) => site===1?[...tokens].reverse():tokens;
function choose(s) {
  return {
    attempted:false,ready:false,text:'Chọn nơi khảo sát: hồ hoặc suối.',
    moves:coast.map((name,i)=>act('visit-'+i,name,'Đến '+name.toLowerCase(),{...s,site:i,...(s.marks&&i?{marks:[...s.marks].reverse()}:{})})),
    feedback:'Chọn nơi đến.',success:'',
    draw(d) {
      for (const [i,x] of [-2.7,2.7].entries()) {
        d.slab(x,-1.1,4.8,3.7,ink,-.04);
        d.slab(x,-1.1,4.6,3.5,ivory,.015);
        d.label(coast[i],x,-2.28);
        if (i) {
          for(const k of row(7))
            d.slab(x+(k-3)*.50,-.78+.36*Math.sin(k),.75,.86,'#008499',.04);
        } else d.poly(ring(x,-.74,1.64,.83),'#008499',.04);
      }
    },
  };
}

const ring=(x,y,w,h)=>row(14).map(i=>[x+w*Math.cos(i*Math.PI/7),y-h*Math.sin(i*Math.PI/7)]);
function glyph(d,name,x,y,r,tint) {
  const dot=(a,b,w,h,c=tint,z=.10)=>d.poly(ring(x+a*r,y+b*r,w*r,h*r),c,z);
  const shape=(pts,c=tint,z=.1)=>d.poly(pts.map(([a,b])=>[x+a*r,y+b*r]),c,z);
  if (name==='Cá') {
    dot(-.18,0,.80,.59);
    shape([[.37,0],[1,.62],[1,-.62]]);
    dot(-.5,-.09,.14,.14,ivory,.14);
  } else if (name==='Bướm') {
    for(const a of [-1,1]) {
      dot(.52*a,-.33,.48,.56);
      dot(.4*a,.43,.39,.39);
    }
    dot(0,0,.15,.89,ink,.15);
  } else if (name==='Hoa') {
    for(const i of row(5)) dot(.57*Math.sin(i*1.257),.57*Math.cos(i*1.257),.42,.42);
    dot(0,0,.28,.28,sand,.14);
  } else if (name==='Lá') {
    shape([[-.93,.87],[.32,.65],[.85,.21],[.93,-.87],[-.32,-.65],[-.85,-.21]]);
    d.line(x-.66*r,y+.60*r,x+.64*r,y-.55*r,ivory,.14*r,.17);
  } else if (name==='Tròn') dot(0,0,.92,.92);
  else shape([[0,-1],[-1,0],[0,1],[1,0]]);
}
function plaque(d,x,y,w,h,fill=ivory) {
  d.slab(x,y,w,h,ink,-.05);
  d.slab(x,y,w-.10,h-.10,fill,.01);
}
function samples(d,list,names,at=-1,marks=null) {
  const stride=10.96/list.length;
  for(const [i,t] of list.entries()) {
    const x=(i-(list.length-1)/2)*stride;
    plaque(d,x,marks?-2.03:-2.51,stride-.07,marks?2.42:1.4,i===at?sand:ivory);
    glyph(d,names[t],x,marks?-2.15:-2.49,.53,i%2?'#00756d':'#af3966');
    if (marks) {
      d.label(String(i+1),x,-2.9,'tick');
      d.label(marks[i]===null?'·':names[marks[i]],x,-1.25,'tick');
    }
  }
}

function tally(level,seed,lesson) {
  const tokens=population(level,seed,lesson), names=namesFor(lesson);
  const n=tokens.length, edit=level===2;
  const marks=Array(n).fill(null);
  // An old, misplaced tag is visible and editable in the repair round.
  const old=seed%n;
  if(edit) marks[old]=1-tokens[old];
  return {
    fingerprint:'tally:'+counts(tokens).join('-'),params:{kind:'tally',tokens},
    initial:{site:lesson===67?null:0,at:0,marks},confirm:'Ghi sổ',
    prompt:(lesson===67?'Khảo sát':here(lesson))+': '+(edit?'sửa thẻ sai và gắn đủ thẻ.':'gắn thẻ từng hình, đừng dựa vào màu.'),
    hints:['Mỗi hình có đúng một thẻ. Dùng mũi tên để xem lại.',
      'Ví dụ: ba ngôi sao và một cờ cần ba thẻ sao, một thẻ cờ.',
      'Nhìn vật số 1 trước. Chọn tên đúng hình rồi so lại cả các thẻ cũ.'],
    describe(s) {
      if(s.site===null) return choose(s);
      const list=atSite(tokens,s.site);
      const {at,marks}=s, pair=counts(marks);
      const wrong=marks.findIndex((m,i)=>m!==null&&m!==list[i]);
      const attempted=!marks.includes(null);
      const moves=names.map((name,t)=>{
        const tagged=marks.map((m,i)=>i===at?t:m);
        const next=row(n).map(i=>(at+i+1)%n).find(i=>tagged[i]===null);
        return act('tag-'+t,name,'Gắn thẻ '+name+' cho hình '+(at+1),
          marks[at]===t?null:{...s,marks:tagged,at:next??at},marks[at]===t);
      });
      moves.push(act('prev','←','Về hình trước',{...s,at:(at+n-1)%n}),
        act('next','→','Đến hình tiếp',{...s,at:(at+1)%n}));
      return {
        moves,attempted,ready:attempted&&wrong<0,
        text:'Hình '+(at+1)+'/'+n+': '+names[list[at]]+'. Thẻ: '+(names[marks[at]]??'trống')+'. '+totals(pair,names)+'.',
        feedback:wrong<0?'Còn ô chưa gắn thẻ.':'Dò lại thẻ số '+(wrong+1)+' bằng mũi tên.',
        success:(lesson===67?coast[s.site]:here(lesson))+' · '+totals(pair,names)+'. Mỗi hình chỉ được đếm một lần.',
        draw(d) {
          samples(d,list,names,at,marks);
          for(const [t,count] of pair.entries()) {
            const x=t?2.78:-2.78;
            plaque(d,x,.06,5.28,1.22);
            d.label(names[t]+': '+count,x-1.39,.04,'tick');
            for(let i=0;i<count;i++) d.slab(x-.13+i*.44,.04,.22,.62,'#256747',.1);
          }
        },
      };
    },
  };
}

function pictograph(level,seed,lesson) {
  const tokens=population(level,seed,lesson), names=namesFor(lesson), [a,b]=counts(tokens);
  const less=lesson!==74 && level>0 && (lesson+seed)%2===1;
  const order=less?'ít':'nhiều';
  const select=lesson===74?'Đặt tên đồi theo nhóm nhiều hơn.':'Chọn nhóm '+order+' hơn.';
  // The repair has a plausible total but one misplaced sign.
  const shift=a===0 || (b>0&&seed%2===0)?1:-1;
  const initial=level===2?[a+shift,b-shift]:[0,0];
  return {
    fingerprint:'chart:'+a+'-'+b+'-'+Number(less&&a!==b),
    params:{kind:'pictograph',tokens,less},
    initial:{site:lesson===67?null:0,bars:initial,swap:false,compare:false,pick:null},
    confirm:lesson===74?'Gắn biển':'Treo bảng',
    prompt:(level===2?'Sửa':'Xếp')+' bảng theo mẫu, 1 hình là 1. '+select,
    hints:['Mỗi vật ở trên cần đúng một dấu ở hàng của nó.',
      'Ví dụ: hai thuyền, một bè thì hàng thuyền có hai dấu. Thuyền nhiều hơn.',
      'Đếm từng nhóm. Dùng + và − để sửa, rồi bấm So. Ngang nhau thì chọn =.'],
    describe(s) {
      if(s.site===null) return choose(s);
      const {bars,pick,swap,compare}=s, list=atSite(tokens,s.site);
      const wanted=a===b?2:((a>b)!==less?0:1);
      const matches=bars[0]===a&&bars[1]===b;
      const choices=[...names,'Bằng'];
      const moves=[];
      if(compare) {
        for(const [i,name] of choices.entries()) {
          moves.push(act('pick-'+i,i===2?'=':name,i===2?'Hai nhóm bằng nhau':name+' '+order+' hơn',
            pick===i?null:{...s,pick:i},pick===i));
        }
        moves.push(act('edit','Sửa','Quay lại sửa bảng',{...s,compare:false,pick:null}));
      } else {
        for(const [t,name] of names.entries()) {
          for(const k of [1,-1]) {
            const updated=bars[t]+k;
            moves.push(act((k>0?'add-':'cut-')+t,name+(k>0?'+':'−'),(k>0?'Thêm':'Bớt')+' một dấu '+name,
              updated<0||updated>6?null:{...s,bars:bars.map((n,i)=>i===t?updated:n)}));
          }
        }
        moves.push(act('compare','So','So sánh hai hàng',bars.some(Boolean)?{...s,compare:true}:null));
      }
      moves.push(act('swap','Đảo','Đảo thứ tự hai hàng',{...s,swap:!swap},swap));
      const answer=wanted===2?'Hai nhóm bằng nhau':names[wanted]+' '+order+' hơn';
      const title=wanted===2?'Đồi Lá Hoa':'Đồi '+names[wanted];
      return {
        moves,attempted:pick!==null,ready:matches&&pick===wanted,
        text:'Mẫu: '+list.map(i=>names[i]).join(', ')+'. '+totals(bars,names)+'. '+
          (compare?'Chọn: '+(choices[pick]??'…')+'.':'Xong bấm So.'),
        feedback:!matches?'Mỗi hình mẫu ứng một dấu. Bấm Sửa.':'So độ dài hai hàng. '+select,
        success:(lesson===74?title+'! ':'')+totals(bars,names)+'. '+answer+'.',
        draw(d) {
          samples(d,list,names);
          for(const t of [0,1]) {
            const y=(swap?1-t:t)*1.25-.97;
            plaque(d,0,y,10.96,1.17);
            d.label(names[t],-4.39,y,'tick');
            for(let i=0;i<6;i++) {
              const x=-2.79+i*1.33;
              if(i<bars[t]) glyph(d,names[t],x,y,.44,t?'#af3966':'#00756d');
              else d.slab(x,y,.34,.08,'#808b8d',.05);
            }
            d.label(String(bars[t]),4.82,y,'pin');
          }
        },
      };
    },
  };
}

const forecasts=['Chắc chắn','Có thể','Không thể'];
const seeds=['xanh','vàng'];
function chance(level,seed,lesson) {
  const code=seed+(lesson===74?2:lesson===75?4:0)+level;
  const count=(level?4:3)+Math.floor(code/3)%3;
  const target=Math.floor(code/3)%2, desired=code%3;
  const build=level===2&&lesson!==66;
  const hits=desired===0?count:desired===1?1+Math.floor(code/3)%(count-1):0;
  const box=rotate(Array(hits).fill(target).concat(Array(count-hits).fill(1-target)),code%count);
  const goal=seeds[target], where=lesson===66?'Hộp':lesson===74?'Đồi':'Vườn';
  const codeFor = list => list.every(n=>n===target)?0:list.includes(target)?1:2;
  return {
    fingerprint:build?'create:'+count+'-'+target+'-'+desired:'predict:'+counts(box).join('-')+'-'+target,
    params:{kind:'chance',target,box:build?[]:box,count,goal:build?desired:null},
    initial:{list:build?[]:box,pick:null,draws:[]},confirm:'Chốt hộp',
    prompt:build?where+': xếp '+count+' hạt để bốc hạt '+goal+' là “'+forecasts[desired].toLowerCase()+'”.':
      where+': bốc một hạt '+goal+'? Đoán trước, rồi bốc thử và trả lại.',
    hints:['Chỉ xét cả hộp, đừng kết luận từ một lần bốc. “Có thể” là lúc được, lúc không.',
      'Ví dụ: hộp toàn bi trắng thì chắc chắn bốc được bi trắng, không thể bốc bi đen.',
      'Tìm hạt '+goal+'. Tất cả: chắc chắn. Không có: không thể. Có cả hai: có thể.'],
    describe(s) {
      const {list,pick,draws}=s;
      let moves;
      if (build) {
        moves=seeds.map((name,t)=>act('put-'+t,t?'Vàng+':'Xanh+','Thêm hạt '+name,
          list.length<count?{...s,list:[...list,t]}:null));
        moves.push(act('empty','Dỡ','Lấy hết hạt ra',list.length?{...s,list:[]}:null));
      } else {
        moves=forecasts.map((name,i)=>act('say-'+i,['Chắc','Có thể','Không'][i],
          name+' bốc được hạt '+goal,pick===i?null:{...s,pick:i,draws:[]},pick===i));
        // The draw is an illustration with replacement, never the oracle.
        const drawn=box[(seed+draws.length)%count];
        moves.push(act('draw','Bốc','Bốc thử rồi bỏ hạt lại',pick!==null&&draws.length<3?
          {...s,draws:[...draws,drawn]}:null));
      }
      const pair=counts(list), summary=totals(pair,['Xanh','Vàng']);
      const ready=build?list.length===count&&codeFor(list)===desired:draws.length>0&&pick===codeFor(list);
      return {
        moves,attempted:build?list.length===count:draws.length>0,ready,
        text:summary+'. '+(build?'Đã xếp '+list.length+'/'+count+'.':
          (forecasts[pick]??'Chọn dự đoán')+'. '+(draws.length?'Đã bốc: '+draws.map(i=>seeds[i]).join(', ')+'.':'Bốc thử 1–3 lần.')),
        feedback:build?'Kiểm lại cả hộp. Dỡ rồi xếp lại nhé.':'Xem cả hộp, không chỉ hạt vừa bốc.',
        success:summary+'. '+forecasts[codeFor(list)]+' bốc được hạt '+goal+'.',
        draw(d) {
          plaque(d,0,-1.98,10.92,2.21);
          for(let i=0;i<count;i++) {
            const x=(i-(count-1)/2)*10.3/count;
            if(i<list.length) glyph(d,list[i]?'Thoi':'Tròn',x,-1.92,.68,list[i]?'#d18b00':'#007553');
            else d.slab(x,-1.94,1.08,.12,ink,.05);
          }
          plaque(d,0,.05,10.92,1.38);
          d.label('Tròn: xanh',-3.53,.05,'tick');
          d.label('Thoi: vàng',3.53,.05,'tick');
          if(build) d.label(list.length+'/'+count,0,.05,'pin');
          else if(!draws.length) d.label('?',0,.05,'pin');
          else for(const [i,t] of draws.entries())
            glyph(d,t?'Thoi':'Tròn',i-1,.05,.40,t?'#d18b00':'#007553');
        },
      };
    },
  };
}

export function survey(kind,level,seed,lesson) {
  if(kind==='tally') return tally(level,seed,lesson);
  if(kind==='pictograph') return pictograph(level,seed,lesson);
  if(kind==='chance') return chance(level,seed,lesson);
  throw new RangeError('Unknown survey task');
}
