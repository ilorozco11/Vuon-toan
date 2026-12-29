// Only durable choices go here. The walking actor, camera and projections belong to the scene.
export const pets = {
  dragon: ['Rồng Lá', '🐉', 'Bay qua đảo và đến các bãi đáp.'],
  fox: ['Cáo Thám Hiểm', '🦊', 'Giúp tìm manh mối ở thị trấn.'],
  robot: ['Thỏ Máy', '🤖', 'Trông chừng dây chuyền đóng hộp.'],
  turtle: ['Rùa Cổ Đại', '🐢', 'Chở bé qua sông đến bến mới.'],
  penguin: ['Cánh Cụt', '🐧', 'Lặn xuống rạn san hô.'],
  owl: ['Cú Sao', '🦉', 'Giúp tìm sao khi trời tối.'],
  bird: ['Chim Hát', '🐦', 'Cùng dạo chơi trên đảo.'],
};
export const times = {dawn:'Sáng',day:'Trưa',dusk:'Chiều',night:'Tối'};
export const weatherNames = {
  sun:'Nắng', rain:'Mưa', wind:'Gió', rainbow:'Cầu vồng', fog:'Sương mù', stars:'Đêm sao', snow:'Tuyết',
};
export const events = [
  ['Hội chợ trái cây','city',2,'sun'],['Ngày hội khủng long','dino',1,'fog'],
  ['Thi thiết kế nhà','companion',2,'sun'],['Lễ hội đèn lồng','city',3,'stars'],
  ['Đua thuyền','ocean',1,'wind'],['Tuần lễ thám tử','detective',1,'rain'],
  ['Triển lãm robot','park',8,'rainbow'],['Mưa sao băng','space',7,'stars'],
  ['Lễ hội dưới biển','ocean',8,'rainbow'],['Sinh nhật Rồng Lá','companion',3,'snow'],
];
export const residents = [
  ['Gấu Nâu','Chủ vườn','🍎','Hái quả','Đóng giỏ','Tưới cây','Đếm giỏ'],
  ['Sóc Nâu','Chủ tiệm','🌰','Xếp hàng','Tính tiền','Trả lại tiền','Kiểm kê'],
  ['Rùa Con','Người đưa thư','💌','Nhận thư','Đánh số','Tìm đường','Về nhà'],
  ['Cáo Nâu','Thầy giáo','📚','Mở lớp','Chia sách','Xếp bàn','Lập lịch'],
  ['Hải Âu','Bác giữ thú','🐟','Đón khách','Chia thức ăn','Cân thú','Kiểm chuồng'],
  ['Thỏ Bông','Trưởng ga','🚂','Xếp toa','Đón tàu','Chia khách','Xem giờ'],
  ['Cừu Trắng','Thuyền trưởng','⛵','Gom kiện','Cân hàng','Chia thuyền','Cập bến'],
  ['Gấu Trúc','Bác sĩ thú y','🐾','Mở cửa','Đón thú','Xếp lịch','Đếm lượt thăm'],
];

export const blueprints = {
  companion: [['house','Nhà của Rồng'],['tree','Cây lá non'],['bush','Bụi quả'],['farm','Vườn ươm'],['fence','Hàng rào'],['pine','Thông xanh'],['flag','Bãi đáp'],['cloud','Mây bồng']],
  city: [['farm','Nông trại'],['market','Siêu thị'],['house','Nhà dân'],['clock','Trường học'],['fence','Sở thú'],['train','Ga tàu'],['boat','Bến tàu'],['jar','Trạm chăm sóc'],['windmill','Sân bay'],['fair','Tòa thị chính']],
  detective: [['sign','Biển chỉ dẫn'],['table','Bàn điều tra'],['lamp','Đèn soi'],['chest','Rương chứng cứ'],['mailbox','Hòm thư'],['house','Văn phòng']],
  dino: [['rock','Đá cổ'],['pine','Rừng cổ'],['fence','Khu bảo tồn'],['bush','Rặng dương xỉ'],['patch','Vườn khảo cổ'],['tree','Cây tiền sử'],['house','Bảo tàng'],['telescope','Đài quan sát']],
  ocean: [['boat','Xưởng tàu'],['flower','San hô'],['turtle','Hồ rùa'],['crystal','Ngọc trai'],['chest','Kho báu'],['bush','Rong biển'],['lamp','Đèn biển'],['house','Nhà kính']],
  space: [['telescope','Đài điều khiển'],['market','Máy kẹo'],['robot','Robot'],['crystal','Pha lê'],['clock','Tháp thời gian'],['jar','Đài nước'],['portal','Cổng dịch chuyển']],
  park: [['fair','Vòng quay'],['train','Tàu lượn'],['fence','Mê cung'],['spring','Cầu trượt'],['boat','Tàu mini'],['crate','Máy đóng hộp'],['jar','Nhà máy nước quả'],['robot','Trung tâm robot']],
};
export const commonPlans = [['path','Đường đi'],['bridge','Cầu'],['flower','Hoa'],['tree','Cây'],['flag','Cờ hội'],['lamp','Đèn']];
export const regionIds = Object.keys(blueprints);
export const maxLevel = {companion:8,city:10,detective:20,dino:8,ocean:8,space:7,park:8};
export const colors = ['Nguyên bản','Vàng','Xanh lá','Biển','Tím','Đỏ','Cam','Trắng'];
export const districtKey = (world,region,lot) => [world,region,lot].join('/');
export const tilesFor = level => Math.min(3,1+Math.floor(level/3));
export const readyPlans = (region,level) => [...blueprints[region].slice(0,level), ...commonPlans]
  .filter(([kind],i,list) => list.findIndex(plan=>plan[0]===kind)===i);
const wide = new Set(['house','market','workshop','farm','fair','windmill','clock','telescope']);
export function footprint({kind,x,y,rotation}) {
  const span = wide.has(kind) ? [2,2] : ['train','bridge','boat','fence'].includes(kind) ? [2,1] : [1,1];
  const [w,h] = rotation%2 ? span.reverse() : span;
  return Array.from({length:w*h},(_,i)=>[x+i%w,y+Math.floor(i/w)]);
}
export function fits(buildings, plan) {
  const taken = new Set(buildings.flatMap(footprint).map(String));
  return footprint(plan).every(([x,y])=>x>=0&&x<16&&y>=0&&y<16&&!taken.has(String([x,y])));
}
export function emptyLife() {
  return {active:'auto', friends:{}, time:'dawn', weather:'sun', districts:{}, album:[],
    lines:{}, deliveries:0, parcel:null, festivals:[], family:0};
}
const record = x => x && typeof x==='object' && !Array.isArray(x);
const fields = (o,keys) => record(o) && Object.keys(o).length===keys.length && keys.every(k=>Object.hasOwn(o,k));
const int = (x,max) => Number.isSafeInteger(x) && x>=0 && x<=max;
const count = x => int(x,Number.MAX_SAFE_INTEGER);
const knownKind = new Set([...commonPlans,...Object.values(blueprints).flat()].map(plan=>plan[0]));
function validDistrict([key,buildings]) {
  const [world,region,lot] = key.split('/');
  if(!/^world-[123]$/.test(world)||!regionIds.includes(region)||!['0','1','2'].includes(lot)
    ||key!==districtKey(world,region,lot)||!Array.isArray(buildings)||buildings.length>256)return false;
  const occupied = new Set();
  for(const b of buildings){
    if(!fields(b,['x','y','kind','paint','rotation'])||!knownKind.has(b.kind)||!int(b.x,15)||!int(b.y,15)||
      !int(b.paint,7)||!int(b.rotation,3))return false;
    for(const [x,y] of footprint(b)){
      const pos=x+y*16;
      if(x>=16||y>=16||occupied.has(pos))return false;
      occupied.add(pos);
    }
  }
  return true;
}
export function validLife(life) {
  if(!fields(life,Object.keys(emptyLife()))||!Object.hasOwn(times,life.time)||!Object.hasOwn(weatherNames,life.weather))return false;
  if(!['auto','rest',...Object.keys(pets)].includes(life.active)||!record(life.friends))return false;
  if(!Object.entries(life.friends).every(([k,f])=>Object.hasOwn(pets,k)&&fields(f,['name','paint','care'])&&
    typeof f.name==='string'&&f.name.length<=32&&int(f.paint,7)&&int(f.care,7)))return false;
  if(!record(life.districts)||!Object.entries(life.districts).every(validDistrict))return false;
  if(!Array.isArray(life.album)||life.album.length>24||!life.album.every(photo=>
    fields(photo,['region','friend','weather','time','stage','paint','day'])&&regionIds.includes(photo.region)
    &&(photo.friend===null||Object.hasOwn(pets,photo.friend))&&Object.hasOwn(times,photo.time)
    &&Object.hasOwn(weatherNames,photo.weather)&&int(photo.stage,120)&&int(photo.paint,7)&&/^\d{4}-\d\d-\d\d$/.test(photo.day)))return false;
  if(!Array.isArray(life.festivals)||new Set(life.festivals).size!==life.festivals.length
    ||!life.festivals.every(x=>int(x,events.length-1)))return false;
  if(!record(life.lines)||!Object.entries(life.lines).every(([key,line])=>
    /^world-[1-3]\/[0-7]$/.test(key)&&validLine(line)))return false;
  return count(life.family)&&count(life.deliveries)&&validParcel(life.parcel);
}

// Each delivery retains the original lot. Later stages use its physical baskets and vehicle loads.
export function shipment(deliveries) {
  const total=[20,40,60,80][deliveries%4], baskets=total/5, load=baskets/2, sold=[6,7,9,8][deliveries%4];
  return [
    {story:'Hái '+total+' quả cam. Mỗi giỏ đựng 5 quả.',prompt:'Cần mấy giỏ?',answer:baskets,token:'crate'},
    {story:'Xe chở '+baskets+' giỏ đến ngã rẽ. Chia đều cho hai xe.',prompt:'Mỗi xe chở mấy giỏ?',answer:load,token:'truck'},
    {story:'Một xe có '+load+' giỏ, mỗi giỏ có 5 quả cam.',prompt:'Xe đó chở mấy quả?',answer:load*5,token:'market'},
    {story:'Xe vừa giao '+load*5+' quả cho siêu thị. Sóc bán '+sold+' quả.',prompt:'Còn lại mấy quả của xe này?',answer:load*5-sold,token:'bush'}
  ];
}
function validParcel(p) {
  return p===null||fields(p,['index','mistakes'])&&int(p.index,3)&&typeof p.mistakes==='boolean';
}

export function newLine() {
  return {batch:5,loops:4,step:0,program:[],draft:[]};
}
export function validLine(line) {
  return fields(line,['batch','loops','step','program','draft'])&&int(line.batch,10)&&line.batch>0&&
    int(line.loops,10)&&line.loops>0&&int(line.step,line.loops)&&
    [line.program,line.draft].every(arr=>Array.isArray(arr)&&arr.length<=12&&arr.every(x=>['forward','left','right'].includes(x)));
}
export function machineSnapshot(line,target) {
  const used = Math.min(target,line.step*line.batch);
  return {used,left:target-used,packed:Math.floor(used/line.batch),exact:line.step===line.loops&&line.step*line.batch===target};
}
