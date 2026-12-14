// Save keys, prerequisites and semester coverage are independent of presentation order.
export const REGIONS=[
 {id:'village',name:'Làng đầu tiên',icon:'🏡',color:'#bce4a7',description:'Dọn đất và dựng ngôi nhà đầu tiên.'},
 {id:'farm',name:'Nông trại vui vẻ',icon:'🥕',color:'#ffd777',description:'Trồng rau, thu hoạch và đưa hàng ra chợ.'},
 {id:'workshop',name:'Xưởng khám phá',icon:'🛠️',color:'#a8dcf5',description:'Lắp đường, sửa cầu và mở xưởng.'}
];
export const MISSIONS=[
 {id:'m01',requires:null,lessons:[1,2,3],region:0,title:'Dọn bãi đất',icon:'🪨',story:'Đếm số viên đá để dọn chỗ dựng nhà.',skill:'number',build:'cleared'},
 {id:'m02',requires:'m01',lessons:[4,5,6],region:0,title:'Xây móng nhà',icon:'🧱',story:'Gom đủ gạch để ngôi nhà đứng thật vững.',skill:'add20',build:'house'},
 {id:'m03',requires:'m02',lessons:[7,8,9],region:0,title:'Làm cửa sổ',icon:'🪟',story:'Đếm cạnh và ghép hình làm cửa sổ.',skill:'shapes',build:'window'},
 {id:'m04',requires:'m03',lessons:[10,11,12],region:0,title:'Mở cổng làng',icon:'🚪',story:'Tính số khối còn thiếu để mở cổng.',skill:'story20',build:'gate'},
 {id:'m05',requires:'m04',lessons:[13,14,15],region:1,title:'Gieo vườn cà rốt',icon:'🌱',story:'Tính số luống đất để gieo hạt.',skill:'add20',build:'garden'},
 {id:'m06',requires:'m05',lessons:[16,17,18],region:1,title:'Thu hoạch đúng cân',icon:'⚖️',story:'Cân cà rốt và tính số ki-lô-gam.',skill:'kg',build:'harvest'},
 {id:'m07',requires:'m06',lessons:[19,20,21],region:1,title:'Đưa hàng tới chợ',icon:'🧺',story:'Đong nước và chuẩn bị đơn hàng.',skill:'litre',build:'market'},
 {id:'m08',requires:'m07',lessons:[22,23,24],region:1,title:'Nối đường làng',icon:'🛤️',story:'Nhảy trên tia số để tìm đoạn đường còn thiếu.',skill:'line',build:'road'},
 {id:'m09',requires:'m08',lessons:[25,26,27],region:2,title:'Sửa cây cầu',icon:'🌉',story:'Đo các đoạn để sửa cây cầu qua suối.',skill:'geometry',build:'bridge'},
 {id:'m10',requires:'m09',lessons:[28,29,30],region:2,title:'Chuyển vật liệu',icon:'📦',story:'Cộng số thùng hàng chuyển tới xưởng.',skill:'add2',build:'delivery'},
 {id:'m11',requires:'m10',lessons:[31,32,33],region:2,title:'Lắp đồng hồ quảng trường',icon:'🕰️',story:'Đọc giờ để hẹn chuyến giao hàng.',skill:'clock',build:'clock'},
 {id:'m12',requires:'m11',lessons:[34,35,36],region:2,title:'Khánh thành xưởng',icon:'🏭',story:'Giải phép tính cuối để mở cửa xưởng.',skill:'finalcalc',build:'workshop'}
];

const byId = new Map(MISSIONS.map(m => [m.id, m]));
const byLesson = new Map(MISSIONS.flatMap(m => m.lessons.map(n => [n, m])));
export const SEMESTER_COUNT = byLesson.size;
export const islandMission = id => byId.get(id);
export const missionForLesson = lesson => byLesson.get(lesson);
export const nextIslandMission = id => MISSIONS.find(m => m.requires === id);

export function semesterMissionScore(progress, lesson) {
  const group = missionForLesson(lesson)?.lessons;
  if (!group?.every(n => progress.best[n] >= 2)) return null;
  return Math.min(...group.map(n => progress.best[n]));
}
