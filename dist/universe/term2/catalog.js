import { registry } from '../registry.js';
import { freeze } from '../contracts.js';
import { levels, routeKey } from '../term1/catalog.js';

export { levels, routeKey };
export const boards = freeze(registry.boards.filter(b=>b.semester===2));
const titles = [
  'Khay hạt của Thỏ','Gắn thẻ máy đếm','Đội xe hai bánh','Năm hạt một bó','Chia kho cho bạn',
  'Nhãn kho và khay','Đôi bạn làm vườn','Năm nhà trên cây','Bản tin Rừng Đom Đóm',
  'Kho khối trên mây','Đèn và bình của tàu',
  'Đổi hàng ở bến','Ray tròn chục','Đoàn xe lớn','Ba ngăn trong kho','Tách kiện nhận hàng',
  'Xếp hàng chờ tàu','Ba biển bị mờ',
  'Thước của Cáo Nâu','Phiếu ở chợ','Căng dây qua suối','Giao hàng hai bến',
  'Nạp ba ngăn','Tụ điện mười ô','Chuyển năng lượng','Mở gói dự trữ','Thắp sáng hang',
  'Sổ loài ven hồ','Bản đồ bằng tranh','Hộp hạt bí ẩn','Nhà quan sát nhỏ',
  'Địa chỉ từng lô','Rào chắn sao','Vườn phát điện','Đội cây con','Cổng khu vườn',
  'Phiên chợ vườn','Đài quan sát tại nhà','Ngày mở vườn',
];
const names={
  multmeaning:'Lập nhóm bằng nhau',multterms:'Tìm thừa số và tích',mult2:'Mỗi nhóm hai',mult5:'Mỗi nhóm năm',
  share:'Chia đều các khay',pack:'Đóng gói theo sức chứa',divterms:'Tìm kho, số chia và thương',
  div2:'Chia cho hai',div5:'Chia cho năm',storymult:'Đơn gộp nhóm',storydiv:'Đơn chia hàng',
  solids:'Quay và ghép khối',exchange1000:'Đổi mười lấy một',round1000:'Bến tròn chục, tròn trăm',
  compare1000:'So hai kiện',order1000:'Xếp theo số',read1000:'Đọc biển số',place1000:'Ghép hàng theo giá trị',
  lengthunits:'Đổi đơn vị',measurechoice:'Chọn cách đo',money:'Đủ số đồng',lengthcalc:'Đo từ hai mốc',
  addPlain:'Nạp không đổi',addCarry:'Nạp rồi đổi',subPlain:'Xuất không tách',subBorrow:'Mở gói để xuất',
  story1000:'Theo đơn của lò',tally:'Phân nhóm và đếm',pictograph:'Lập biểu đồ',chance:'Dự đoán rồi thử',
  nocarry:'Thêm cọc',unload:'Bớt cọc',add1:'Thêm cọc lẻ',add2:'Nối hai hàng',sub1:'Tách bó rút lẻ',sub2:'Tháo một đoạn',
  lines:'Nối tuyến',shapes:'Đo đường gấp khúc',flatshapes:'Tìm hình phẳng',draw:'Dựng cổng',assembly:'Ghép cổng',
  kg:'Cân gạo',litre:'Đong nước',clock:'Hẹn giờ',calendar:'Đặt ngày',
};
const isSeed=k=>/^(mult|div|storymult|storydiv|share|pack)/.test(k);
const group=k=>isSeed(k)?'Vườn hạt':k==='solids'?'Xưởng gió':
  ['tally','pictograph','chance'].includes(k)?'Đài Sao':
  ['lengthcalc','lengthunits','measurechoice','money','kg','litre'].includes(k)?'Chợ đêm':
  ['clock','calendar'].includes(k)?'Đài giờ': ['lines','shapes','flatshapes','draw','assembly'].includes(k)?'Cổng sao':
  ['addPlain','addCarry','subPlain','subBorrow','story1000'].includes(k)?'Hang nhạc':'Bến tàu';

function task(q,objectiveId,kind,where,extra={}) {
  const lesson=Number(q.lessonRef.slice(1));
  const place=registry.places.find(p=>p.placeId===where);
  const objective=registry.objectives.find(o=>o.objectiveId===objectiveId);
  const d={ ...objective, questId:q.questId, boardId:q.boardId, lessonRef:q.lessonRef,
    lesson, kind, section:group(kind), title:titles[lesson-37], label:names[kind],
    missionId:q.questId+'.field.'+kind, family:'field', ruleVersion:1, contentVersion:1,
    variants:levels, placeId:where, placeName:place.name, anchorId:'u2:'+where+':'+kind,
    returnAnchor:place.anchorId, grants:[], ...extra };
  if(!d.title || !d.label || !objective) throw Error('Missing island activity for '+kind);
  return d;
}
const rows=[];
for(const q of registry.lessons.filter(q=>boards.some(b=>b.boardId===q.boardId))) {
  const b=boards.find(b=>b.boardId===q.boardId);
  for(const objectiveId of q.objectiveIds) {
    const key=objectiveId.split('.').at(-1);
    const second=['money','chance','share','pack','storydiv','divterms','div2','div5'].includes(key);
    const placeId=second && b.places[1] || b.places[0];
    for(const kind of key==='nocarry'?[key,'unload']:[key]) rows.push(task(q,objectiveId,kind,placeId));
  }
}
export const missions=freeze(rows);
export const specials=freeze([
  ['C01','multmeaning','lamps','firefly-forest','Ngày hội Hạt Mầm','Treo hai mươi đèn'],
  ['C02','share','holds','tide-isle','Con tàu đi dưới trời sao','Chia hai khoang'],
].map(([trip,key,kind,placeId,title,label])=>{
  const src=registry.lessons.find(q=>q.objectiveIds.includes('g2.objective.'+key));
  return task(src,'g2.objective.'+key,kind,placeId,{trip,title,label,lessonRef:trip,
    section:'Vườn hạt',questId:'u2.'+trip,missionId:'u2.'+trip+'.'+kind,variants:[levels[1]]});
}));

// Extra stops are explicitly pinned; they never change a school row's count
// or make an old exercise disappear. One selectable stop per table entry.
const school=(lesson,kind)=>missions.find(d=>d.lesson===lesson && d.kind===kind);
export const tables=freeze([[39,'mult2'],[40,'mult5'],[43,'div2'],[44,'div5']].flatMap(([lesson,kind])=>
  Array.from({length:10},(_,seed)=>{
    const n=seed+1,step=Number(kind.at(-1)),prefix='u2.table.'+kind;
    return {...school(lesson,kind),table:n,fixedSeed:seed,questId:prefix,missionId:prefix+'.'+n,
      variants:[levels[1]],label:kind.startsWith('div')?n*step+' : '+step:step+' × '+n};
  })));
// Garden-day calendar is a checkpoint, not a 13th official B75 objective.
export const gardenDate=freeze({...school(73,'calendar'),title:'Ngày mở vườn',trip:'B75',lesson:75,
  label:'Chọn ngày mở vườn',lessonRef:'B75',questId:'u2.garden',missionId:'u2.garden.calendar',variants:[levels[1]]});
