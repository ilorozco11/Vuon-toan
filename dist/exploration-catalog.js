// Explicit IDs and gates keep v16 saves valid even when the map layout changes.
export const EXPLORATION_REGIONS = [
  {id:'turtle-bay', name:'Vịnh Rùa Con', icon:'🐢', reward:'Tượng Rùa đội lá',
    palette:0, color:'#6cbb99', story:'Rùa Con muốn dẫn cả đàn qua vịnh. Bé giúp các bạn tìm đường và chèo bè sang bờ nhé!', missions:[
      {id:'turtle-bay-1', requires:null, dailySlot:0, landmark:'🐢', title:'Đếm rùa lên bãi', skill:'number', activity:'ten'},
      {id:'turtle-bay-2', requires:'turtle-bay-1', dailySlot:1, landmark:'🍃', title:'Ghép đàn đủ 10', skill:'pairs10', activity:'ten'},
      {id:'turtle-bay-3', requires:'turtle-bay-2', dailySlot:2, landmark:'🪨', title:'Dẫn rùa qua đá', skill:'line', activity:'line'},
      {id:'turtle-bay-4', requires:'turtle-bay-3', dailySlot:3, landmark:'🛶', title:'Chia rùa lên hai bè', skill:'div2', activity:'groups'},
    ]},
  {id:'firefly-forest', name:'Rừng Đom Đóm', icon:'✨', reward:'Lọ đom đóm',
    palette:1, color:'#e8be62', story:'Đom đóm đang chuẩn bị hội đèn. Bé giúp chia hạt sáng và tìm lối rực rỡ nhất.', missions:[
      {id:'firefly-forest-1', requires:null, dailySlot:4, landmark:'🪲', title:'Đếm cánh theo đôi', skill:'mult2', activity:'groups'},
      {id:'firefly-forest-2', requires:'firefly-forest-1', dailySlot:5, landmark:'🏮', title:'Treo đèn theo nhóm 5', skill:'mult5', activity:'groups'},
      {id:'firefly-forest-3', requires:'firefly-forest-2', dailySlot:6, landmark:'✨', title:'Chia hạt sáng cho tổ', skill:'div5', activity:'groups'},
      {id:'firefly-forest-4', requires:'firefly-forest-3', dailySlot:7, landmark:'🌳', title:'Tìm lối nhiều đom đóm', skill:'pictograph', activity:null},
    ]},
  {id:'floating-market', name:'Chợ Nổi Cáo Nâu', icon:'🦊', reward:'Thuyền chở trái cây',
    palette:2, color:'#ee947c', story:'Cáo Nâu vừa mở phiên chợ trên sông. Mình cân quả, đong nước và trả tiền cùng Cáo nhé!', missions:[
      {id:'floating-market-1', requires:null, dailySlot:8, landmark:'🍎', title:'Cân giỏ quả', skill:'kg', activity:'shop'},
      {id:'floating-market-2', requires:'floating-market-1', dailySlot:9, landmark:'🫗', title:'Đong nước', skill:'litre', activity:'shop'},
      {id:'floating-market-3', requires:'floating-market-2', dailySlot:10, landmark:'🧺', title:'Chọn tiền trả đúng', skill:'money', activity:'wallet'},
      {id:'floating-market-4', requires:'floating-market-3', dailySlot:11, landmark:'⛵', title:'Tính tiền thừa', skill:'money', activity:'wallet'},
    ]},
  {id:'cloud-bridge', name:'Xưởng Cầu Mây', icon:'🌉', reward:'Mô hình cầu mây',
    palette:3, color:'#7dc7db', story:'Mưa làm gãy cầu qua suối. Bé cùng các bạn đo ván và ghép lại lối đi.', missions:[
      {id:'cloud-bridge-1', requires:null, dailySlot:12, landmark:'🧩', title:'Ghép mặt cầu', skill:'flatshapes', activity:'shape'},
      {id:'cloud-bridge-2', requires:'cloud-bridge-1', dailySlot:13, landmark:'📏', title:'Đo tấm ván', skill:'lengthcalc', activity:'shape'},
      {id:'cloud-bridge-3', requires:'cloud-bridge-2', dailySlot:14, landmark:'🪵', title:'Chọn ván vừa khe cầu', skill:'lengthcalc', activity:'shape'},
      {id:'cloud-bridge-4', requires:'cloud-bridge-3', dailySlot:15, landmark:'🌉', title:'Đo đường qua suối', skill:'lengthcalc', activity:'shape'},
    ]},
  {id:'wind-station', name:'Ga Tàu Gió', icon:'🚂', reward:'Đầu tàu gió',
    palette:4, color:'#ad9ad8', story:'Tàu Gió sắp rời ga. Bé xếp toa, ghép kiện hàng và tìm giờ khởi hành.', missions:[
      {id:'wind-station-1', requires:null, dailySlot:16, landmark:'🚃', title:'Xếp toa theo số', skill:'order1000', activity:'place1000'},
      {id:'wind-station-2', requires:'wind-station-1', dailySlot:17, landmark:'📦', title:'Ghép kiện hàng', skill:'place1000', activity:'place1000'},
      {id:'wind-station-3', requires:'wind-station-2', dailySlot:18, landmark:'🕰️', title:'Chỉnh đồng hồ ga', skill:'clockquarter', activity:'clock15'},
      {id:'wind-station-4', requires:'wind-station-3', dailySlot:19, landmark:'🚂', title:'Tìm ngày khởi hành', skill:'calendarfull', activity:'time'},
    ]},
  {id:'star-observatory', name:'Đài Sao', icon:'🔭', reward:'Kính thiên văn',
    palette:5, color:'#e3a2bc', story:'Đài Sao đang chờ đêm quan sát. Bé giúp chọn thấu kính và đếm sao để thắp đài.', missions:[
      {id:'star-observatory-1', requires:null, dailySlot:20, landmark:'🔭', title:'Tìm thấu kính', skill:'solids', activity:'shape'},
      {id:'star-observatory-2', requires:'star-observatory-1', dailySlot:21, landmark:'🗒️', title:'Kiểm đếm sao', skill:'tally', activity:null},
      {id:'star-observatory-3', requires:'star-observatory-2', dailySlot:22, landmark:'🌟', title:'Đọc biểu đồ chòm sao', skill:'pictograph', activity:null},
      {id:'star-observatory-4', requires:'star-observatory-3', dailySlot:23, landmark:'🌌', title:'Thắp sáng đài sao', skill:'missingadd', activity:'ten'},
    ]},
].map(region => ({...region, missions:region.missions.map(m => ({...m, region:region.id}))}));

// The v16 daily rotation and saved reward colors are not display positions.
export const EXPLORATION_MISSIONS = EXPLORATION_REGIONS
  .flatMap(region => region.missions)
  .sort((a,b) => a.dailySlot-b.dailySlot);
export const EXPLORATION_COLORS = EXPLORATION_REGIONS.map(region => region.color);
export const showcaseMilestones = Object.freeze({
  'cloud-bridge':'cloud-bridge-3', 'wind-station':'wind-station-1', 'floating-market':'floating-market-4'
});
const byId = new Map(EXPLORATION_MISSIONS.map(m => [m.id, m]));
export const explorationMission = id => byId.get(id);
export const explorationRegion = id => EXPLORATION_REGIONS.find(region => region.id === id);
