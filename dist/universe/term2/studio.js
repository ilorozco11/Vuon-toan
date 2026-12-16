import { bounded, fields, freeze, uint } from '../contracts.js';
import { islandAsset } from '../../island-assets.js';

// A local, ungraded workshop. Nothing here grants inventory or touches a run.
const COLS=5, ROWS=3, CELLS=COLS*ROWS, HISTORY=12, MAX_BYTES=32000;
const pieces={tree:'Cây',flag:'Cờ',block:'Khối',lamp:'Đèn',spring:'Bệ nhún',water:'Vòi nước'};
const verbs={lamp:'Đèn đã bật',spring:'Bệ đã nhún',water:'Vòi đã tưới'};
const palette=[['Vàng','#f5bf47'],['Lam','#54b7e9'],['Hồng','#f388a6'],['Lá','#74bd55']];
const slotOK=slot=>typeof slot==='string' && /^world-[123]$/.test(slot);
export const studioKey=slot=>'vuontoan-pilot:xuong:'+slot;
const at=({row,col})=>row*COLS+col;
const locate=n=>({row:Math.floor(n/COLS),col:n%COLS});
const coordinates=n=>{const {row,col}=locate(n);return `hàng ${row+1}, ô ${col+1}`;};
const itemAt=(build,n)=>build.items.find(o=>at(o)===n);
const validItem=o=>fields(o,['kind','row','col','layer','turn','color']) &&
  typeof o.kind==='string' && Object.hasOwn(pieces,o.kind) && uint(o.row,ROWS-1) &&
  uint(o.col,COLS-1) && o.layer===0 && uint(o.turn,3) && uint(o.color,palette.length-1);
const validItems=list=>bounded(list,CELLS) && list.every((o,i)=>validItem(o) && (!i || at(list[i-1])<at(o)));
const validBuild=b=>fields(b,['items','commands']) && validItems(b.items) && bounded(b.commands,3) &&
  new Set(b.commands).size===b.commands.length && b.commands.every(n=>{
    const o=uint(n,CELLS-1) && itemAt(b,n);
    return !!o && Object.hasOwn(verbs,o.kind);
  });

export function validStudio(data,slot) {
  return slotOK(slot) && fields(data,['format','rules','slot','theme','draft','undo','redo','exhibit']) &&
    data.format===1 && data.rules===1 && data.slot===slot && data.theme==='vuon-hat' &&
    validBuild(data.draft) && bounded(data.undo,HISTORY) && bounded(data.redo,HISTORY) &&
    data.undo.length+data.redo.length<=HISTORY && data.undo.every(validBuild) && data.redo.every(validBuild) &&
    (data.exhibit===null || validItems(data.exhibit));
}

const empty=()=>({items:[],commands:[]});
const start=slot=>freeze({format:1,rules:1,slot,theme:'vuon-hat',draft:empty(),undo:[],redo:[],exhibit:null});
const readError='Chưa đọc được xưởng. Nhờ người lớn mở lại đúng trang này bằng phiên bản đã lưu xưởng. Đừng xóa dữ liệu trang.';
const saveError='Chưa lưu được. Bản lưu cũ vẫn nguyên. Con thử lại nhé.';
const conflict='Xưởng đã đổi ở chỗ khác. Con tải lại trang để tiếp tục nhé.';
const badAction='Nút này không dùng được ở bước này.';

function sceneDraw(objects,selection,selectedRow,active,ghost,commands) {
  return d=>{
    const {slab,model,poly,line,label}=d;
    const center=(row,col)=>[(col-2)*1.77,-2.76+row*1.33];
    const byCell=new Map(objects.map(o=>[at(o),o]));
    slab(0,-1.42,9.22,4.35,'#254c3f',-.03,.3);
    for(let row=0;row<ROWS;row++) for(let col=0;col<COLS;col++) {
      const [x,y]=center(row,col), n=row*COLS+col;
      slab(x,y,1.68,1.24,selection===n?'#fff7c4':row===selectedRow?'#dfca86':(row+col)%2?'#8fba80':'#b1ce8c',.035,.13);
      const o=byCell.get(n);
      if(o && (n!==selection || !ghost)) paint(o,x,y,active.has(n));
      if(ghost && n===selection) {
        const ring=[[-.67,-.43],[.67,-.43],[.67,.43],[-.67,.43]];
        ring.forEach(([u,v],i)=>{const [a,b]=ring[(i+1)%4];line(x+u,y+v,x+a,y+b,'#ad6a25',.075,.075);});
        paint(ghost,x,y,false);
      }
    }
    const numbered=selectedRow!==null && selection===null && !ghost;
    for(let row=0;row<ROWS;row++) label('H'+(row+1),-5.07,-2.76+row*1.33,'tick');
    if(numbered) for(let col=0;col<COLS;col++) label(String(col+1),(col-2)*1.77,.86,'tick');
    for(const [i,n] of commands.entries()) {
      const {row,col}=locate(n), [x,y]=center(row,col);
      if(i) {
        const prev=locate(commands[i-1]),[px,py]=center(prev.row,prev.col);
        line(px+.60,py+.43,x+.60,y+.43,active.has(n)?'#ffe26a':'#546ea0',.058,.071);
      }
      label(String(i+1),x+.59,y+.43,'tick');
    }
    model('flower',5.1,-2.5,.72,.06);
    model('flower',5.1,-1.6,.56,.06);
    model('flower',5.1,-.7,.62,.06);

    function paint(o,x,y,running) {
      const {kind,color,turn}=o, [,tone]=palette[color];
      const facing=[[0,-1],[1,0],[0,1],[-1,0]][turn], [u,v]=facing;
      const arrow=(length,h,c)=>poly([[x+u*length,y+v*length],
        [x+u*.33+v*.16,y+v*.33-u*.16],[x+u*.33-v*.16,y+v*.33+u*.16]],c,h);
      slab(x,y,.91,.66,'#395251',.073,.06);
      slab(x,y,.81,.59,tone,.105,.064);
      arrow(.68,.15, '#244046');
      if(kind==='tree') sculpture(kind,o,x,y,.56);
      if(kind==='block') {
        slab(x,y,turn%2===0?.52:.33,turn%2===0?.33:.48,tone,.51,.41);
        arrow(.56,.53, '#fff7de');
      }
      if(kind==='flag') sculpture(kind,o,x,y,.66);
      if(kind==='lamp') {
        sculpture(kind,o,x,y,.55);
        if(running) {
          slab(x,y,1.14,.80,'#fff388',.087,.08);
          model('star',x,y,.64,.66);
        }
      }
      if(kind==='spring') {
        sculpture(kind,o,x,y,.58);
        if(running) model('bunny',x,y,.47,.82);
      }
      if(kind==='water') {
        slab(x,y,.28,.22,'#405e78',.45,.34);
        slab(x+u*.22,y+v*.22,u?.53:.16,u?.16:.48,tone,.45,.101);
        if(running) {
          for(let i=1;i<=3;i++) slab(x+u*.19*i,y+v*.20*i,.105,.095,'#81eafb',.49-i*.09,.071);
          slab(x+u*.6,y+v*.48,.37,.29,'#47aadb',.08,.06);
        }
      }
    }

    function sculpture(kind,o,x,y,scale) {
      const c=[1,0,-1,0][o.turn],s=[0,1,0,-1][o.turn];
      for(const {vertices,color} of islandAsset(kind,{variant:o.color,paint:[1,3,2,0][o.color]})) {
        const pts=vertices.map(([a,h,b])=>[(a*c+b*s)*scale,(b*c-a*s)*scale,h*scale]);
        const [a,b,f]=pts, u=b.map((k,i)=>k-a[i]),v=f.map((k,i)=>k-a[i]);
        const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
        const light=.80-.20*(n[2]*.84+n[1]*.46-n[0]*.28)/(Math.hypot(...n)||1);
        const shade='#'+color.slice(1).match(/../g).map(k=>Math.round(parseInt(k,16)*light).toString(16).padStart(2,'0')).join('');
        poly(pts.map(([px,py,h])=>[x+px,y+py*.64,.11+h]),shade);
      }
    }
  };
}

export function openStudio(slot,canWrite,getStore=()=>globalThis.localStorage) {
  const key=slotOK(slot)?studioKey(slot):null;
  let raw,state=start(key?slot:null),error='',closed=false;
  try {
    if(key===null) throw Error();
    raw=getStore().getItem(key);
    if(raw!==null) {
      if(typeof raw!=='string' || raw.length>MAX_BYTES) throw Error();
      const parsed=JSON.parse(raw);
      if(!validStudio(parsed,slot)) throw Error();
      state=freeze(parsed);
    }
  } catch { error=readError; }
  let phase='garden',intent=null,row=null,cell=null,ghost=null,selected=null,step=0;

  const reset=next=>{phase=next;intent=row=cell=ghost=selected=null;step=0;};
  const selectRow=why=>{reset('rows');intent=why;};
  const picked=()=>itemAt(state.draft,cell);
  const persist=next=>{
    if(closed) return badAction;
    if(error) return error;
    if(!validStudio(next,slot)) return 'Bản dựng không đúng định dạng của xưởng này.';
    try {
      const store=getStore();
      if(!canWrite() || store.getItem(key)!==raw) return conflict;
      const serialized=JSON.stringify(next);
      if(serialized.length>MAX_BYTES) return saveError;
      if(serialized!==raw) {
        store.setItem(key,serialized);
        if(store.getItem(key)!==serialized) return saveError;
      }
      raw=serialized;state=freeze(JSON.parse(serialized));
      return '';
    } catch { return saveError; }
  };
  const edit=draft=>persist({...state,draft,undo:[...state.undo,state.draft].slice(-HISTORY),redo:[]});
  const replaceState=next=>{
    const issue=persist(next);
    if(!issue) reset('garden');
    return issue;
  };

  function view() {
    const moves=[],dock=[];
    const move=(id,label,title=label,next=true,pressed=false)=>moves.push({id,label,title,next,selected:pressed});
    const button=(id,label,title,primary=false,disabled=false)=>dock.push({id,label,title,primary,disabled});
    const back=(id='garden',label='Về vườn',title='Quay lại vườn đang sửa')=>button(id,label,title);
    let prompt='Vườn của con',note='',items=state.draft.items,preview=null,showCell=null,showRow=null,active=new Set(),wiring=[];
    if(error || closed) note=error || 'Xưởng đã đóng.';
    else if(phase==='garden') {
      note='Chọn đồ để đặt. Con cũng có thể chạm Chọn ô để sửa đồ đã có.';
      for(const [kind,name] of Object.entries(pieces)) move('new-'+kind,name);
      button('choose-cell','Chọn ô','Chọn một ô trong vườn để xem hoặc sửa');
      button('history','Lùi / Tiến','Mở nút hoàn tác, làm lại hoặc dọn vườn');
      button('commands','Thử lệnh','Nối đèn, bệ nhún và vòi nước rồi chạy thử');
      button('exhibit','Trưng bày','Xem ô trưng bày riêng');
    } else if(phase==='rows' || phase==='cols') {
      const chain=intent==='command', adding=Object.hasOwn(pieces,intent);
      prompt=chain?'Thêm vào lệnh':adding?'Đặt '+pieces[intent].toLowerCase():'Chọn đồ trong vườn';
      if(phase==='rows') {
        note='Con chọn hàng trước nhé.';
        for(let i=0;i<ROWS;i++) move('row-'+i,`Hàng ${i+1}`);
      } else {
        showRow=row;
        note=`Hàng ${row+1}. Chọn một ô để xem trước.`;
        for(let i=0;i<COLS;i++) {
          const label=itemAt(state.draft,row*COLS+i)?.kind;
          move('col-'+i,`Ô ${i+1}`,`Hàng ${row+1}, ô ${i+1}: ${label?pieces[label]:'trống'}`);
        }
        button('rows','Đổi hàng','Quay lại chọn hàng');
      }
      if(chain) back('commands','Về lệnh','Quay lại dãy lệnh'); else back();
    } else if(phase==='occupied' || phase==='empty') {
      showCell=cell;
      const o=picked();
      prompt=o?pieces[o.kind]:'Ô trống';
      if(intent==='command') {
        const has=state.draft.commands.includes(cell);
        const allowed=!!o && Object.hasOwn(verbs,o.kind) && !has;
        note=`${coordinates(cell)}. ${has?'Đồ này đã có trong dãy.':allowed?'Bấm Thêm nếu con muốn thử món này.':'Chọn đèn, bệ nhún hoặc vòi nước nhé.'}`;
        if(allowed) button('add-command','Thêm','Lưu đồ này vào cuối dãy lệnh',true);
        back('commands','Về lệnh','Quay lại dãy lệnh');
      } else {
        note=`${coordinates(cell)}. ${o?'Ô này đang có đồ. Con có thể sửa hoặc chọn ô khác.':'Ô này chưa có đồ. Chọn vật trước để đặt.'}`;
        if(o) button('edit-item','Sửa vật','Sửa màu, hướng hoặc lấy đồ ra',true);
        back();
      }
      button('rows','Đổi ô','Chọn một ô khác');
    } else if(phase==='preview') {
      const o=picked();
      showCell=cell;preview=ghost;
      prompt='Xem thử · '+pieces[ghost.kind];
      note=`${coordinates(cell)}, màu ${palette[ghost.color][0].toLowerCase()}, hướng ${['lên','qua phải','xuống','qua trái'][ghost.turn]}. Chưa thay đổi bản lưu.`;
      move('rotate','Xoay','Xoay đồ một phần tư vòng');
      move('color','Đổi màu','Thử màu tiếp theo');
      if(o) move('delete-item','Lấy ra','Xem bước xác nhận lấy đồ khỏi ô này',false);
      button('confirm-item',o?'Lưu sửa':'Đặt đây',o?'Xác nhận sửa đồ':'Xác nhận đặt đồ vào ô này',true);
      button('rows','Đổi ô','Quay lại chọn ô');
      back('garden','Bỏ thử','Bỏ xem thử, trở về vườn');
    } else if(phase==='delete' || phase==='clear') {
      const all=phase==='clear';
      showCell=all?null:cell;
      prompt=all?'Dọn vườn nháp?':'Lấy vật ra?';
      note=all?'Dọn hết đồ và lệnh trong bản nháp này. Không đổi bản trưng bày hoặc bài học. Có thể bấm Lùi nếu đổi ý.':`Lấy ${pieces[picked().kind].toLowerCase()} tại ${coordinates(cell)}. Lệnh gắn với đồ này cũng được bỏ. Có thể bấm Lùi.`;
      button(all?'confirm-clear':'confirm-delete',all?'Dọn nháp':'Lấy ra',note,true);
      back(all?'history':'cancel-delete','Thôi','Không thay đổi gì');
    } else if(phase==='history') {
      prompt='Lùi và làm lại';
      note='Chỉ sửa vườn nháp và dãy lệnh, không thay đổi bài học hay bản trưng bày.';
      move('clear','Dọn nháp','Xem bước xác nhận dọn bản nháp',false);
      button('undo','↶ Lùi','Hoàn tác một thay đổi ở vườn nháp',true,!state.undo.length);
      button('redo','↷ Tiến','Làm lại một thay đổi trong vườn nháp',false,!state.redo.length);
      back();
    } else if(phase==='commands' || phase==='test') {
      const cmds=wiring=state.draft.commands;
      prompt=phase==='test'?'Vườn chạy thử':'Nối 1–3 món đồ';
      if(phase==='commands') {
        note=cmds.length?cmds.map((n,i)=>`Lệnh ${i+1}: ${pieces[itemAt(state.draft,n).kind]}`).join(' · ')+'. Chọn lệnh để đổi thứ tự.':'Chọn đèn, bệ nhún hoặc vòi nước đang có trong vườn. Dùng 1 đến 3 lệnh.';
        for(const [i,n] of cmds.entries()) move('command-'+i,String(i+1),`Lệnh ${i+1}: ${pieces[itemAt(state.draft,n).kind]}, ${coordinates(n)}`,true,i===selected);
        if(selected!==null) {
          showCell=cmds[selected];
          if(selected>0) move('up','Sớm hơn','Đưa lệnh lên sớm hơn');
          if(selected<cmds.length-1) move('down','Muộn hơn','Đưa lệnh xuống muộn hơn');
          move('remove-command','Bỏ lệnh','Bỏ lệnh đã chọn, giữ nguyên đồ trong vườn',false);
        }
        button('choose-command','Thêm lệnh','Chọn món đồ để thêm lệnh',!cmds.length,cmds.length>=3);
        button('run','Chạy thử','Mở chế độ chạy thử từng lệnh',!!cmds.length,!cmds.length);
        back();
      } else {
        const n=cmds[step-1];
        active=new Set(cmds.slice(0,step));
        showCell=step?n:cmds[0];
        note=step?`${step}/${cmds.length} · ${verbs[itemAt(state.draft,n).kind]} tại ${coordinates(n)}.`:'Chưa chạy lệnh nào. Bấm Tiếp để bật từng món, không mất đồ.';
        if(step<cmds.length) button('next','Tiếp',`Chạy lệnh ${step+1}: ${pieces[itemAt(state.draft,cmds[step]).kind]}`,true);
        else button('replay','Chạy lại','Đưa mọi món về trước lúc chạy thử',true);
        back('commands','Về lệnh','Dừng thử và giữ dãy lệnh');
      }
    } else if(['exhibit','show-confirm','hide-confirm'].includes(phase)) {
      const show=phase==='show-confirm',hide=phase==='hide-confirm';
      items=show?state.draft.items:state.exhibit??[];
      prompt=show?'Trưng bản chụp?':hide?'Cất bản trưng bày?':'Ô trưng bày';
      note=show?'Chụp đồ ở vườn nháp vào ô trưng bày này. Chỉ thấy trên máy, sửa nháp sau đó không đổi bản chụp.':
        hide?'Cất bản chụp trong ô này. Vườn nháp vẫn nguyên.':state.exhibit?'Đây là bản chụp, tách khỏi vườn đang sửa.':'Chưa có bản trưng bày. Con có thể trưng một bản chụp của vườn.';
      if(show) button('confirm-show','Trưng ở đây','Xác nhận trưng bản chụp mới trên máy này',true);
      else if(hide) button('confirm-hide','Cất ở đây','Xác nhận cất bản chụp, giữ vườn nháp',true);
      else {
        button('show','Chụp vườn','Xem trước bản chụp từ vườn nháp',true,!state.draft.items.length);
        button('hide','Cất bản','Xem bước xác nhận cất bản trưng bày',false,!state.exhibit);
      }
      if(show || hide) back('exhibit','Thôi','Không thay đổi bản trưng bày'); else back();
    }
    const text=`${prompt}. ${note} ${items.length} đồ vật.`+
      (items.length?' '+items.map(o=>`${pieces[o.kind]}, ${coordinates(at(o))}`).join('; ')+'.':'');
    return {d:{section:'Vườn hạt',boardId:'studio',lessonRef:'Xưởng của bé'},mode:{name:'Xưởng'},prompt,text,
      scene:{text:note,moves,draw:sceneDraw(items,showCell,showRow,active,preview,wiring)},
      actions:moves.map(m=>({type:'move',targetId:m.id})),dock};
  }

  function act(id) {
    if(closed) return badAction;
    if(error) return error;
    const {scene,dock}=view();
    if(!scene.moves.some(m=>m.id===id) && !dock.some(m=>m.id===id&&!m.disabled)) return badAction;
    const finish=(issue,next)=>{if(!issue) reset(next);return issue;};
    if(id.startsWith('new-')) selectRow(id.slice(4));
    else if(id==='choose-cell') selectRow('inspect');
    else if(id==='choose-command') selectRow('command');
    else if(['garden','commands','exhibit','history'].includes(id)) reset(id);
    else if(id==='rows') selectRow(intent);
    else if(id.startsWith('row-')) { row=Number(id.slice(4));phase='cols'; }
    else if(id.startsWith('col-')) {
      cell=row*COLS+Number(id.slice(4));
      if(picked()) phase='occupied';
      else if(Object.hasOwn(pieces,intent)) {
        ghost={kind:intent,...locate(cell),layer:0,color:0,turn:0};phase='preview';
      } else phase='empty';
    } else if(id==='edit-item') { ghost={...picked()};phase='preview'; }
    else if(id==='rotate') ghost={...ghost,turn:(ghost.turn+1)%4};
    else if(id==='color') ghost={...ghost,color:(ghost.color+1)%palette.length};
    else if(id==='delete-item') phase='delete';
    else if(id==='cancel-delete') phase='preview';
    else if(id==='clear') phase='clear';
    else if(id==='confirm-clear') return finish(state.draft.items.length?edit(empty()):'','history');
    else if(id==='confirm-delete') return finish(edit({items:state.draft.items.filter(o=>at(o)!==cell),
      commands:state.draft.commands.filter(n=>n!==cell)}),'garden');
    else if(id==='confirm-item') {
      const old=picked(), changed=!old||old.turn!==ghost.turn||old.color!==ghost.color;
      const items=[...state.draft.items.filter(o=>at(o)!==cell),ghost].sort((a,b)=>at(a)-at(b));
      return finish(changed?edit({...state.draft,items}):'','garden');
    } else if(id==='undo') return persist({...state,draft:state.undo.at(-1),undo:state.undo.slice(0,-1),redo:[...state.redo,state.draft]});
    else if(id==='redo') return persist({...state,draft:state.redo.at(-1),redo:state.redo.slice(0,-1),undo:[...state.undo,state.draft]});
    else if(id==='add-command') return finish(edit({...state.draft,commands:[...state.draft.commands,cell]}),'commands');
    else if(id.startsWith('command-')) selected=Number(id.slice(8));
    else if(['up','down','remove-command'].includes(id)) {
      const commands=[...state.draft.commands], idx=id==='up'?selected-1:id==='down'?selected+1:null;
      if(idx===null) commands.splice(selected,1);
      else [commands[idx],commands[selected]]=[commands[selected],commands[idx]];
      const issue=edit({...state.draft,commands});
      if(!issue) selected=idx;
      return issue;
    } else if(id==='run') reset('test');
    else if(id==='next') step++;
    else if(id==='replay') step=0;
    else if(id==='show') phase='show-confirm';
    else if(id==='hide') phase='hide-confirm';
    else if(id==='confirm-show') return finish(persist({...state,exhibit:state.draft.items}),'exhibit');
    else if(id==='confirm-hide') return finish(persist({...state,exhibit:null}),'exhibit');
    else return badAction;
    return '';
  }
  return {get state(){return state;},error,act,view,replaceState,
    // Parent UI must confirm separately. Deliberately honor the same CAS and
    // fail closed for unreadable snapshots; do not clear any other world slot.
    clear:()=>replaceState(start(slot)),dispose(){closed=true;reset('garden');}};
}
