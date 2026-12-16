import { recall, strands, describeEvidence } from './recall.js';
import { routeInfo } from '../fields.js';
import { validVoyage, runAt, runKey } from '../voyage-store.js';
import { journey, trips } from './trips.js';

const name=k=>{
  const f=routeInfo(k.replace(/^practice:/,''));
  return f ? f.d.lessonRef+' · '+f.d.label : 'Chặng thám hiểm';
};
export function familyPages(ui,journal,go,compass,services) {
  const {add,focus,clear,message,routes,make}=ui;
  const back=(fn,caption='La bàn')=>add('← '+caption,'',{},fn);
  const summary=()=>recall(journal.state,Date.now(),services.options()?.lesson??0);
  const note=(text)=>routes.append(make('p',{'class':'family-note'},text));
  const nextButton=c=>add(name(c.key),c.reason,{'data-review':c.key},()=>go(c.key));
  function review() {
    const s=summary();
    clear('Chọn một việc thôi cũng được. Lúc nào con muốn, mình quay lại.');
    back(compass);
    const pending=s.active.at(-1);
    if(pending) add('Tiếp việc đang dở',name(runKey(pending)),{},()=>go(runKey(pending)));
    if(s.next) nextButton(s.next);
    else note('Con đã ghé hết các việc. Thử bày vườn theo cách của con nhé!');
    add('Tìm chỗ mới','Chuyến lớn và xưởng',{},chooseTrip);
    focus();
  }
  function details(g) {
    clear(g.label+' · '+g.labelNow);
    back(()=>area(g.strand),g.strand);
    if(g.transfer) note('Đã tự làm ở chỗ khác · '+g.transfer.localDay);
    for(const p of g.pending) add('Làm tiếp '+name(runKey(p)),p.maxHint?'Có gợi ý':'Đang thử',{},()=>go(runKey(p)));
    if(g.choice) nextButton(g.choice);
    for(const r of g.retired) note((r.stamp?.localDay??'Lượt đã thay')+' · '+name(r.key)+' · '+
      (r.maxHint?'Có gợi ý':'Cần thử thêm'));
    if(!g.records.length) note('Chưa có lần kiểm tra. Chơi ở xưởng không tính là làm toán.');
    for(const r of [...g.records].reverse()) {
      const label=describeEvidence(r);
      note(r.localDay+' · '+name(r.key)+' · '+label+(r.maxHint && r.corrected?' · đã sửa sau gợi ý':''));
    }
    focus();
  }
  function area(label) {
    clear('Chọn việc để xem những lần đã thử.');
    back(family,'Góc phụ huynh');
    for(const g of summary().groups.filter(g=>g.strand===label))
      add(g.label,g.labelNow,{'data-objective':g.objectiveId},()=>details(g));
    focus();
  }
  function family() {
    const {history,next,active}=summary();
    const latest=active.length?runKey(active.at(-1)):history.at(-1)?.key;
    const independent=history.findLast(o=>o.independent);
    clear('Lịch sử tại máy này. Hoàn thành không có nghĩa là đã nắm vững.');
    back(compass);
    note('Bé đang học gì? '+(latest?name(latest):'Chưa có lượt học.'));
    note('Bé đã tự làm ở đâu? '+(independent?name(independent.key)+' · '+independent.localDay:'Chưa có bài tự làm.'));
    if(!history.some(o=>o.context==='transfer')) note('Chưa có bài tự làm ở nơi khác.');
    if(next) add('Việc vừa sức tiếp theo',name(next.key),{'data-next':next.key},()=>go(next.key));
    for(const label of strands) add(label,'Xem lịch sử',{'data-strand':label},()=>area(label));
    const early=journal.state.runs.filter(r=>!routeInfo(runKey(r)));
    if(early.length) note('Chặng trước có '+early.filter(r=>r.status==='complete').length+' việc đã xong. Chưa đủ dữ liệu xét tự làm.');
    const opts=services.options();
    if(opts) add('Cài đặt cho bé','Chữ, chuyển động, nhắc nghỉ, bài học',{'data-voyage':'options'},()=>opts.open(ui,family));
    add('Bản sao trên máy','Lưu hoặc khôi phục',{'data-voyage':'backups'},backups);
    focus();
  }
  // Separate files per storage key. Never import a slot, a v16 profile, or
  // a partial payload by mistake. Preview before an explicit CAS replace.
  async function backups() {
    clear('Bản sao riêng tư, chỉ lưu trên máy. Không gửi Hộ chiếu hay thay đổi đảo cũ.');
    back(family,'Góc phụ huynh');
    backup('journal','Nhật ký học',journal,validVoyage);
    const marker=routes.firstChild;
    try {
      const {studio,valid}=await services.workshop();
      if(routes.firstChild!==marker) return;
      if(studio.error) note(studio.error);
      else backup('studio','Vườn sáng tạo',studio,valid);
    } catch { if(routes.firstChild===marker) note('Chưa mở được xưởng.'); }
    if(routes.firstChild===marker) focus();
  }
  function backup(kind,title,store,valid) {
    const slot=journal.state.slot;
    const state=store.state;
    const caption=kind==='journal'?state.runs.length+' lượt':state.draft.items.length+' vật';
    const save=()=>{
      const a=make('a',{download:kind+'-'+slot+'.json'});
      const url=URL.createObjectURL(new Blob([JSON.stringify(state)],{type:'application/json'}));
      a.href=url; document.body.append(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(url),10000);
    };
    add('Tải '+title,caption,{'data-export':kind},save);
    function confirmation(data) {
      const count=data?.runs?.length??data?.draft?.items.length;
      const action=data?'Thay bằng bản có '+count+(kind==='journal'?' lượt':' vật'):'Xóa trên máy';
      clear('Chỉ áp dụng cho '+title+' · '+slot+'. Không thể hoàn tác bằng nút Lùi.');
      note(action+'. Dữ liệu hiện tại ('+caption+') sẽ bị thay. Hãy tải bản sao trước.');
      add('Giữ nguyên','',{},backups);
      add('Tải bản hiện tại',title,{},save);
      add('Xác nhận',action,{'data-confirm':kind},()=>{
        if(store.state!==state) return void(message.textContent='Mốc đã thay đổi. Mở lại phần sao lưu.');
        const err=data?store.replaceState(data):store.clear();
        if(err) return void(message.textContent=err);
        // A restored journal can point at a different in-flight route.
        // Remount from the stored checkpoint; don't reuse the old renderer.
        location.reload();
      });
      focus();
    }
    const file=make('input',{type:'file',accept:'.json,application/json',hidden:'','data-import-file':kind});
    file.onchange=async()=>{
      try {
        const f=file.files?.[0];
        if(!f) return;
        if(f.size>1600000) throw Error();
        const data=JSON.parse(await f.text());
        if(!file.isConnected || !routes.contains(file)) return;
        if(!valid(data,slot)) throw Error();
        confirmation(data);
      } catch {
        file.value='';
        if(file.isConnected) message.textContent='Bản sao không hợp lệ hoặc khác đảo. Chưa thay đổi gì.';
      }
    };
    routes.append(file);
    add('Nhập '+title,'Xem trước',{'data-import':kind},()=>file.click());
    add('Xóa '+title,'Trên máy này',{'data-erase':kind},()=>confirmation(null));
  }
  function chooseTrip() {
    clear('Làm từng chặng theo thứ tự con thích. Từng chặng đều có mốc riêng.');
    back(compass);
    for(const {id,title} of trips) {
      const t=journey(journal.state,id);
      add(title,t.total+'/'+t.stops.length+' chặng',{'data-trip':id},()=>trip(id));
    }
    add('Xưởng sáng tạo','Tự bày vườn',{},()=>go('studio'));
    focus();
  }
  function trip(id) {
    const t=journey(journal.state,id);
    clear(t.title+' · '+(t.complete?'Đã đến đích!':t.total+'/'+t.stops.length+' chặng'));
    back(chooseTrip,'Các chuyến');
    for(const s of t.stops) add(s.label,s.note,{'data-stop':s.key},()=>services.ride(id,s.key));
    if(t.ready) add(id==='B75'?'Xem vườn lớn':'Cho tàu đi','Không tính thêm lượt',{'data-parade':id},()=>go('show:'+id));
    else note(id==='C01'?'Cần có cầu và đủ hàng để tàu chạy.':'Hoàn thành các chặng rồi cùng xem thành quả nhé!');
    add('Bày vườn của con','Xưởng sáng tạo',{},()=>go('studio'));
    focus();
  }
  return {review,family,chooseTrip,trip};
}
