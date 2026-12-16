import { destinations } from '../atlas.js';
import { boards as first } from './catalog.js';
import { familyPages } from '../term2/family.js';
import { boards as second, tables } from '../term2/catalog.js';
import { levels, missions, routeInfo, routeKey } from '../fields.js';
import { journeys, runAt, runKey, observations } from '../voyage-store.js';

export const nameOf = id => {
  if (destinations.has(id)) return destinations.get(id).name;
  const f=routeInfo(id);
  return f ? f.d.lessonRef+' · '+f.d.label :
    journeys.find(p => p.placeId === id)?.name ?? 'Đảo Hạt Mầm';
};

export function fieldMenu(routes,message,journal,make,go,compass,services) {
  let level=levels[0], boards=first;
  const clear = text => {routes.replaceChildren();message.textContent=text;};
  function add(text,subtitle,attrs,run) {
    const el=make('button',{'type':'button',...attrs},text);
    if (subtitle) el.append(make('small',{},subtitle));
    el.onclick=event=>{event.stopPropagation();services.cancel();run();};
    routes.append(el);
    return el;
  }
  const focus = () => {
    routes.closest('.voyage-compass').scrollTop=0;
    const target=routes.querySelector('.voyage-primary') ?? routes.querySelector('button');
    target?.focus({preventScroll:true});
    target?.scrollIntoView({block:'nearest'});
  };
  const more=familyPages({add,focus,clear,routes,message,make},journal,go,compass,services);
  const school=missions.filter(d=>!d.trip && !d.table);
  const status = d => runAt(journal.state,routeKey(d,level))?.status;
  const finished = rows => rows.every(d=>status(d)==='complete');
  const count = rows => rows.filter(d=>status(d)==='complete').length+'/'+rows.length+' việc';
  function choices(next) {
    const bar=make('div',{'class':'voyage-levels'});
    for(const v of levels) {
      const el=make('button',{'type':'button','data-mode':v.variantId,'aria-pressed':String(level===v)},v.name);
      el.onclick=event=>{event.stopPropagation();services.cancel();level=v;next();};
      bar.append(el);
    }
    routes.append(bar);
  }
  function catalogue() {
    clear('Chọn bến rồi chọn việc. Không cần làm theo thứ tự.');
    add('← La bàn','',{},compass);
    for(const board of boards) {
      const list=school.filter(d=>d.boardId===board.boardId);
      const id=board.boardId.slice(-2);
      add(id+' · '+board.name,count(list),{'data-board':id},()=>lessons(board));
    }
    choices(catalogue);
    focus();
  }
  function lessons(board) {
    clear(board.name+' · Đổi cách chơi bằng ba nút phía dưới.');
    add('← Bảy bến','',{},catalogue);
    const refs=new Set(school.filter(d=>d.boardId===board.boardId).map(d=>d.lessonRef));
    for(const ref of refs) {
      const list=school.filter(d=>d.lessonRef===ref);
      add(ref+' · '+list[0].title,finished(list)?'Đã xong':count(list),{'data-lesson':ref},()=>tasks(ref));
    }
    choices(()=>lessons(board));
    focus();
  }
  function tasks(ref,section) {
    const list=school.filter(d=>d.lessonRef===ref);
    const board=boards.find(b=>b.boardId===list[0].boardId);
    clear(ref+' · '+list[0].title+'. '+(level.level?'Chưa rõ? Con có thể dùng gợi ý.':'Lượt thử, không tính tự làm. Chạm Gợi ý hai lần để xem mẫu.'));
    add(section?'← Bốn trạm':'← '+board.name,'',{},()=>section?tasks(ref):lessons(board));
    choices(()=>tasks(ref,section));
    if(ref==='B75') add('Ngày mở vườn','Ba chặng',{'data-trip':'B75'},()=>more.trip('B75'));
    if(tables.some(d=>d.lessonRef===ref)) add('Tập cả bảng','Từ 1 đến 10',{'data-table':ref},()=>table(ref));
    if (ref==='B36' && !section) {
      for(const name of new Set(list.map(d=>d.section))) {
        const members=list.filter(d=>d.section===name);
        add(name,count(members),{'data-section':name},()=>tasks(ref,name));
      }
    } else {
      const history=observations(journal.state);
      let primary=false;
      for(const d of list.filter(d=>!section || d.section===section)) {
        const id=routeKey(d,level), saved=runAt(journal.state,id);
        const item=history.find(o=>o.key===id);
        const note=!saved?d.placeName:saved.status==='active'?'Làm tiếp':
          item?.independent?'Đúng lần đầu':saved.maxHint?(item?.corrected?'Đã sửa sau gợi ý':'Có gợi ý'):
          item?.corrected?'Đã tự sửa':'Đã xong';
        const b=add(d.label,note,{'data-mission':d.missionId},()=>go(id));
        if(!primary && !finished([d])) {b.className='voyage-primary';primary=true;}
      }
    }
    focus();
  }
  function table(ref) {
    clear('Chọn từng lượt. Tự làm với dữ kiện đã gặp là ôn lại đề cũ.');
    add('← '+ref,'',{},()=>tasks(ref));
    for(const d of tables.filter(d=>d.lessonRef===ref)) {
      const key=routeKey(d,d.variants[0]),r=runAt(journal.state,key);
      add(d.label,r?.status==='complete'?'Đã xong':r?'Làm tiếp':'Tự làm',{'data-fact':d.table},()=>go(key));
    }
    focus();
  }
  function replace(id,restart=false) {
    clear(restart?'Hết chỗ ghi bước. Con có thể đổi đề, không tính tự làm lại.':
      'Ba việc đang dở. Làm tiếp một việc hoặc chọn việc muốn thay.');
    add('Giữ nguyên','Về la bàn',{},compass);
    for(const r of journal.state.runs.filter(r=>r.status==='active')) {
      const old=runKey(r);
      if(restart && old!==id) continue;
      if(!restart) add('Tiếp '+nameOf(old),routeInfo(old)?.v.name,{},()=>go(old));
      const confirm=()=>{
        clear('Bỏ các bước của '+nameOf(old)+'? Mốc gợi ý và lần kiểm đầu vẫn được giữ.');
        add('Giữ việc cũ','',{},compass);
        add('Đồng ý thay',nameOf(id),{'data-replace':r.runId},()=>go(id,r.runId));
        focus();
      };
      add('Thay '+nameOf(old),routeInfo(old)?.v.name,{'data-retire':r.runId},confirm);
    }
    focus();
  }
  function places() {
    clear('Chọn nơi đến chơi. Chạm mô hình để thử, chọn biển chỉ đường để đi tiếp.');
    add('← La bàn','',{},compass);
    for (const [id,{name,placeId}] of destinations)
      add(name,placeId==='home'?'Bến xuất phát':'',{'data-atlas':placeId},()=>go(id));
    focus();
  }
  function home() {
    if(journal.error) {
      message.textContent+=' Nhờ người lớn mở lại đúng phiên bản đã lưu chuyến đi. Đừng xóa dữ liệu trang.';
      return;
    }
    add('Khám phá 10 vùng','Ghé chơi tự do',{'data-voyage':'atlas'},places);
    add('Khám phá học kỳ I','7 bến · 36 bài',{'data-voyage':'term1'},()=>{boards=first;catalogue();});
    add('Khám phá học kỳ II','7 bến · 39 bài',{'data-voyage':'term2'},()=>{boards=second;catalogue();});
    add('Chuyến lớn','Tàu, đèn và mở vườn',{'data-voyage':'trips'},more.chooseTrip);
    add('Xưởng sáng tạo','Bày vườn và chạy thử',{'data-voyage':'studio'},()=>go('studio'));
    add('Việc để nhớ lâu','Ôn theo dấu chân',{'data-voyage':'review'},more.review);
    add('Góc phụ huynh','Sổ quan sát',{'data-voyage':'family'},more.family);
    for(const r of journal.state.runs.filter(r=>r.status==='active')) {
      const id=runKey(r),f=routeInfo(id);
      if(f) add('Tiếp '+nameOf(id),f.v.name,{'data-resume':id},()=>go(id));
    }
  }
  function returnTo(id) {
    const f=routeInfo(id);
    level=f.v;
    boards=f.d.lesson<=36?first:second;
    if(f.d.trip) return more.trip(f.d.trip);
    if(f.d.table) return table(f.d.lessonRef);
    tasks(f.d.lessonRef,f.d.lesson===36?f.d.section:undefined);
  }
  return {home,places,replace,returnTo,trip:more.trip,review:more.review};
}
