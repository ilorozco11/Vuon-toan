import { fields, uint } from '../contracts.js';
import { registry } from '../registry.js';
import { missions } from '../fields.js';

// Local display and recommendation preferences. They are not evidence,
// never alter an attempt and do not travel with a learning backup.
const intervals=[10,15,20,0];
const showInterval=n=>n?n+' phút':'Tắt';
const lessons=new Map(missions.filter(d=>!d.trip).map(d=>[d.lesson,d]));
const limit=192;
function valid(value,slot) {
  return fields(value,['format','slot','large','reduced','restMinutes','lesson']) &&
    value.format===1 && value.slot===slot && typeof value.large==='boolean' &&
    typeof value.reduced==='boolean' && intervals.includes(value.restMinutes) &&
    uint(value.lesson,75) && (!value.lesson || lessons.has(value.lesson));
}

export function familyOptions(slot,surface,canWrite,getStore=()=>globalThis.localStorage,onMotion=()=>{}) {
  let state={format:1,slot,large:false,reduced:false,restMinutes:15,lesson:0};
  const key=typeof slot==='string' && /^world-[123]$/.test(slot) ? 'vuontoan-pilot:prefs:'+slot : null;
  const unavailable='Chưa đọc được tùy chọn. Giữ nguyên dữ liệu cũ.';
  let raw, error='', disposed=false, revision=0;
  try {
    if (!key) throw Error();
    raw=getStore().getItem(key);
    if(raw!==null) {
      if (typeof raw!=='string' || raw.length>limit) throw Error();
      const parsed=JSON.parse(raw);
      if(!valid(parsed,slot)) throw Error();
      state=parsed;
    }
  } catch {error=unavailable;}

  const data=surface.dataset;
  function apply() {
    data.restMinutes=String(state.restMinutes);
    onMotion(state.reduced);
    if(state.reduced) data.motion='reduced'; else delete data.motion;
    if(state.large) data.text='large'; else delete data.text;
  }
  apply();

  function save(change) {
    if(error) return error;
    const next={...state,...change};
    try {
      const storage=getStore();
      if(!canWrite() || storage.getItem(key)!==raw) return 'Chưa thể lưu. Tải lại trang để xem tùy chọn mới nhất.';
      if(!valid(next,slot)) throw Error();
      const encoded=JSON.stringify(next);
      if(encoded.length>limit) throw Error();
      storage.setItem(key,encoded);
      if(storage.getItem(key)!==encoded) throw Error();
      raw=encoded;
      state=next;
      apply();
      return '';
    } catch {return 'Chưa lưu được tùy chọn. Vui lòng thử lại.';}
  }

  function open(ui,back) {
    if(disposed) return;
    const start=text=>{revision++;ui.clear(text);};
    function add(label,note,attrs,callback) {
      const page=revision;
      return ui.add(label,note,attrs,()=>{
        if(!disposed && page===revision) callback();
      });
    }
    const update=(change,focus)=>{
      const warning=save(change);
      menu(warning || 'Đã lưu trên thiết bị này.',focus);
    };
    function menu(message,focus) {
      start(message || error || 'Chỉ áp dụng cho đảo này. Âm thanh và nhạc chỉnh riêng ở dưới.');
      add('← Góc phụ huynh','',{'data-pref':'back'},()=>{revision++;back();});
      function option(id,label,note,callback,pressed) {
        const attrs={'data-pref':id};
        if(pressed!==undefined) attrs['aria-pressed']=String(pressed);
        if(focus===id) attrs.class='voyage-primary';
        add(label,note,attrs,callback);
      }
      for(const [id,label] of [['large','Chữ lớn'],['reduced','Giảm chuyển động']]) {
        option(id,label,state[id]?'Bật':'Tắt',()=>update({[id]:!state[id]},id),state[id]);
      }
      option('rest','Nhắc nghỉ',showInterval(state.restMinutes),rest);
      option('lesson','Ưu tiên gợi ý',lessons.get(state.lesson)?.lessonRef ?? 'Tự chọn',boards);
      ui.focus();
    }
    function rest() {
      start('Nhắc theo thời gian chơi. Con có thể nghỉ hoặc tiếp tục.');
      add('← Tùy chọn','',{},()=>menu('', 'rest'));
      for(const value of intervals) {
        const chosen=value===state.restMinutes;
        add(showInterval(value),chosen?'Đang chọn':'',{'data-pref-rest':String(value),'aria-pressed':String(chosen)},
          ()=>update({restMinutes:value},'rest'));
      }
      ui.focus();
    }
    function boards() {
      start('Chọn một bến để ưu tiên bài đang học. Mọi bài khác vẫn mở.');
      add('← Tùy chọn','',{},()=>menu('', 'lesson'));
      add('Không ưu tiên',state.lesson?'':'Đang chọn',{'data-pref-lesson':'0','aria-pressed':String(!state.lesson)},
        ()=>update({lesson:0},'lesson'));
      for(const board of registry.boards) {
        const group=[...lessons.values()].filter(d=>d.boardId===board.boardId);
        if(!group.length) continue;
        add(board.name,group[0].lessonRef+'–'+group.at(-1).lessonRef,{'data-pref-board':board.boardId.slice(-2)},
          ()=>choose(board,group));
      }
      ui.focus();
    }
    function choose(board,group) {
      start(board.name+' · Chọn bài ưu tiên.');
      add('← Chọn bến','',{},boards);
      for(const {lesson,lessonRef,title} of group) {
        const chosen=lesson===state.lesson;
        add(lessonRef+' · '+title,chosen?'Đang chọn':'',{'data-pref-lesson':String(lesson),'aria-pressed':String(chosen)},
          ()=>update({lesson},'lesson'));
      }
      ui.focus();
    }
    menu();
  }

  return {
    open,
    get lesson(){return state.lesson;},
    get restMinutes(){return state.restMinutes;},
    get reduced(){return state.reduced || !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;},
    dispose() {
      disposed=true;
      delete data.motion;
      delete data.text;
      delete data.restMinutes;
    },
  };
}
