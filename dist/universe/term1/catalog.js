import { registry } from '../registry.js';
import { freeze } from '../contracts.js';

// The P0/P1 rehearsal keys are pinned. Fieldwork has a separate identity and a
// separately versioned, replayable attempt for each objective AND learning mode.
export const levels = freeze([
  {variantId:'guide', name:'Thử có mẫu', level:0},
  {variantId:'solo', name:'Tự làm', level:1},
  {variantId:'apply', name:'Vận dụng', level:2},
]);
export const boards = registry.boards.filter(b => b.semester === 1);
export const titles = [
  'Xếp toa kiểm kê','Tìm ga thất lạc','Biển tên đoàn tàu','Cân hai toa','Sửa đường ray','Đoàn tàu thư',
  'Gieo đủ một hàng','Giàn hạt nảy mầm','Sóc ghé vườn','Chăm luống non','Mở khay hạt','Giao hạt giống',
  'Hai luống cạnh nhau','Khôi phục vườn','Cân gạo','Rót nước','Tiếp tế cho đảo','Giao đúng đơn',
  'Nhận hàng lẻ','Ghép hai toa','Hai chuyến tàu','Mở bó giao hàng','Chở hàng về bến','Điều độ ở ga',
  'Nối sao','Dựng đường đèn','Gấp cánh tàu','Sửa bản vẽ','Đặt giờ tàu','Lật lịch','Hẹn chuyến đi',
  'Cứu bảng giờ','Quầy bánh trăng','Cổng đèn sao','Chuyến giao đêm','Bốn trạm hội trăng',
];
const labels = {
  number:'Xếp bó và gắn nhãn', compare100:'So hai toa', line:'Đi dọc ray', terms:'Dán nhãn khi gộp',
  dispatch:'Dán nhãn khi tách', difference:'Ghép đôi cho đều', nocarry:'Nhận hàng', unload:'Giao hàng',
  add20:'Gieo thêm hạt', story20:'Sắp hạt theo lời nhắn', sub20:'Chuyển hạt ra', moreless:'Dựng luống thứ hai',
  kg:'Cân gạo', litre:'Đong nước', add1:'Nhận kiện lẻ', add2:'Gộp hai toa', sub1:'Giao kiện lẻ', sub2:'Giao bó và lẻ',
  lines:'Nối điểm', shapes:'Đường gấp khúc', flatshapes:'Dò bốn cạnh', draw:'Vẽ theo thước', assembly:'Gấp và ghép',
  clock:'Vặn đồng hồ', calendar:'Đóng dấu lịch',
};
const sections = [
  ['Bến tàu', 'number compare100 line terms dispatch difference nocarry unload add20 story20 sub20 moreless add1 add2 sub1 sub2'],
  ['Cổng sao','lines shapes flatshapes draw assembly'],
  ['Chợ đêm','kg litre'], ['Đài giờ','clock calendar'],
];
const lessons = registry.lessons.filter(q => boards.some(b => b.boardId === q.boardId));
const entries = [];
for (const quest of lessons) {
  const lesson = Number(quest.lessonRef.slice(1));
  const board = boards.find(b => b.boardId === quest.boardId);
  for (const objectiveId of quest.objectiveIds) {
    const objective = registry.objectives.find(o => o.objectiveId === objectiveId);
    const key = objectiveId.split('.').at(-1);
    const kinds = [key];
    if (key === 'terms') kinds.push('dispatch');
    if (key === 'nocarry') kinds.push('unload');
    for (const kind of kinds) {
      const placeId = (['line','lines','shapes','flatshapes','draw','assembly','sub1','sub2'].includes(kind)
        && board.places[1]) || board.places[0];
      const where = registry.places.find(p => p.placeId === placeId);
      const section = sections.find(([,keys]) => keys.split(' ').includes(kind))?.[0];
      if (!section || !labels[kind] || !titles[lesson-1]) throw Error('Missing fieldwork: ' + kind);
      entries.push({
        ...objective, questId:quest.questId, boardId:quest.boardId, lessonRef:quest.lessonRef,
        lesson, kind, section, title:titles[lesson-1], label:labels[kind],
        missionId:quest.questId+'.field.'+kind, family:'field', ruleVersion:1, contentVersion:1,
        variants:levels, placeId, placeName:where.name, anchorId:'u2:'+placeId+':'+kind, returnAnchor:where.anchorId,
        grants:[],
      });
    }
  }
}
export const missions = freeze(entries);
const byId = new Map(missions.map(d => [d.missionId,d]));
export const fieldDefinition = missionId => byId.get(missionId);
export const routeKey = (d,v) => d.missionId+':'+v.variantId;
const routes = new Map(missions.flatMap(d => levels.map(v => [routeKey(d,v),freeze({d,v})])));
export const routeInfo = id => routes.get(id);
