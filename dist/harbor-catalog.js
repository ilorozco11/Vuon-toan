export const HARBOR_PLACES = [
  {id:'dock', name:'Bến đón bạn', icon:'⛵', color:'#947052', story:'Rùa Con đang chèo thuyền chở hạt giống. Cùng dựng một bến để đón bạn nhé!'},
  {id:'garden', name:'Vườn bên suối', icon:'🌱', color:'#427c51', story:'Hạt giống của Rùa Con đã tới. Cùng dẫn nước vào vườn và chuẩn bị mẻ cam cho chợ.'},
  {id:'market', name:'Phiên chợ nổi', icon:'🧺', color:'#a15b36', story:'Cam từ Vườn bên suối đã cập bến. Cáo Nâu đang đợi bé mở hàng.'},
  {id:'rail', name:'Tuyến tàu ven vịnh', icon:'🚃', color:'#496b9e', story:'Tàu Gió sắp chở hàng qua cầu. Cùng xếp toa và lên lịch cho tàu.'},
  {id:'post', name:'Bưu điện đầu sóng', icon:'💌', color:'#9c5271', story:'Hải Âu mang thư tới làng. Cùng phát bưu thiếp mời mọi nhà dự hội.'},
  {id:'fair', name:'Ngày hội sáu bến', icon:'🏮', color:'#775594', story:'Các bạn từ sáu bến sắp tới. Cùng chuẩn bị gian hội, bàn tiệc và chuyến thuyền cuối.'}
];

export const harborModelId = place => 'harbor-' + place.id;
export const HARBOR_MODELS = HARBOR_PLACES.map(place => [harborModelId(place), 'Mô hình ' + place.name, place.icon]);
export const earnedHarborModels = harbor => HARBOR_PLACES.filter((_,i) => Object.keys(harbor?.builtLayouts || {}).length >= (i+1)*6).map(harborModelId);

const amount = (answer, unit='') => ({kind:'amount', answer, unit});
const range = (answer, start, step, count, kind='line', unit='') => ({kind, answer, start, step, count, unit});
const clock = (hour, minute) => ({kind:'clock', hour, minute});
const date = (start, days) => ({kind:'calendar', start, days});
const choice = (answer, labels, art) => ({kind:'choice', answer, labels, art});
const bins = (values, labels, totals, options={}) => ({kind:'bins', values, labels, totals, ...options});
const copies = (count, value=1) => Array(count).fill(value);
const equalBins = (total, count, unit, name) => bins(copies(total), Array.from({length:count}, (_,i)=>name+' '+(i+1)),copies(count,total/count),{unit, all:true});
const series = (labels, counts, answer) => ({kind:'chart', labels, counts, answer});
const task = (title,skill,brief,prompt,spec,result) => ({title,skill,brief,prompt,spec,result});

const story = [
  [
    task('Đếm cọc dấu chân','number','Rùa Con để lại dấu chân bên các cọc.','Có bao nhiêu cọc có dấu chân?',choice(6,[5,6,7],{type:'count',icon:'🐾',count:6}),'Đã đánh dấu đủ cọc cho bến.'),
    task('Ghép ván vừa khe','lengthcalc','Một khe hở nằm giữa lối ra bến.','Ghép ván cho vừa khe dài 8 m.',bins([2,3,5,6],['Khe cầu'],[8],{unit:'m',theme:'plank'}),'Lối ra bến đã liền.'),
    task('Tìm chỗ neo','line','Các cọc neo được đánh số cách đều.','Chọn cọc nằm sau 14 hai bước. Mỗi bước thêm 2.',range(18,10,2,7),'Đã đánh dấu chỗ neo.'),
    task('Chia phao cho hai bè','div2','Hai bè cần số phao bằng nhau.','Chia đều 8 phao vào 2 bè.',equalBins(8,2,'phao','Bè'),'Hai bè đã có phao.'),
    task('Chỉnh giờ đón thuyền','clock','Rùa Con hẹn cập bến buổi sáng.','Chỉnh đồng hồ đến 8 giờ 30 phút.',clock(8,30),'Đồng hồ bến đã chạy đúng giờ.'),
    task('Đưa thuyền vào bến','add20','Rùa Con sắp cập bến với hạt giống.','Thuyền đi 7 m, rồi thêm 6 m. Chọn vị trí thuyền tới.',range(13,8,1,9,'line','m'),'Rùa Con đã cập bến và gửi hạt giống sang Vườn bên suối.')
  ],
  [
    task('Xếp khay chục','place1000','Hải Âu mang tới 34 hạt giống.','Chọn bao nhiêu khay đầy 10 hạt và bao nhiêu hạt lẻ?',choice('3 khay, 4 hạt lẻ',['2 khay, 14 hạt lẻ','3 khay, 4 hạt lẻ','4 khay, 3 hạt lẻ'],{type:'place',values:[3,4],labels:['Chục','Đơn vị']}),'Hạt giống đã vào khay.'),
    task('Gieo hạt theo nhóm','multmeaning','Luống cây có 10 hạt giống để gieo.','Chọn gieo từng nhóm 2 hoặc từng nhóm 5, rồi gieo hết 10 hạt.',bins(copies(10),['Nhóm 1','Nhóm 2','Nhóm 3','Nhóm 4','Nhóm 5'],null,{unit:'hạt',groupSizes:[2,5],all:true}),'Các nhóm hạt đã được gieo.'),
    task('So hai luống cây','lengthunits','Rùa Con cần biết luống nào dài hơn bao nhiêu.','Luống cam dài 9 m, luống đậu dài 6 m. Đo phần dài hơn.',range(3,0,1,10,'ruler','m'),'Đã đo xong hai luống.'),
    task('Nối ống dẫn nước','lengthcalc','Hai luống cần hai tuyến nước bằng nhau.','Dùng cả bốn đoạn 2, 3, 4 và 5 m. Nối hai tuyến, mỗi tuyến vừa đủ 7 m.',bins([2,3,4,5],['Luống cam','Luống đậu'],[7,7],{theme:'pipe',unit:'m',all:true}),'Nước đã tới cả hai luống.'),
    task('Đong nước vào hai bồn','litre','Hai bồn đã sẵn sàng giữ nước.','Đong đúng 5 lít vào mỗi bồn bằng các bình có sẵn.',bins([1,1,2,2,3,3],['Bồn A','Bồn B'],[5,5],{unit:'lít'}),'Hai bồn đã đủ nước.'),
    task('Cân mẻ cam đầu tiên','kg','Vườn hái được 12 quả cam để gửi Chợ.','Cân hai giỏ cam nặng 3 kg và 4 kg. Cả hai giỏ nặng bao nhiêu?',range(7,0,1,10,'ruler','kg'),'Mẻ 12 quả cam đã được cân và niêm lại để chuyển ra chợ.')
  ],
  [
    task('Kiểm đếm hàng cập bến','number','Cáo Nâu mở mẻ cam vừa nhận từ Vườn bên suối.','Đếm số cam cập bến.',null,'Số cam nhận khớp với số cam gửi.'),
    task('Đóng giỏ đủ cân','kg','Cáo Nâu cần chia mẻ cam vào hai giỏ.','Chia đều số cam cho hai giỏ. Mỗi quả ở mẻ này có cùng khối lượng.',null,'Hai giỏ cam đã được đóng đủ.'),
    task('Ghép tiền mua cam','money','Khách chọn một giỏ cam.','Trả đúng 10 nghìn đồng. Có nhiều cách ghép tiền.',bins([1,2,2,5,5,10],['Khay trả tiền'],[10],{theme:'money',unit:'nghìn đồng'}),'Cáo Nâu đã nhận đúng tiền.'),
    task('Trả tiền thừa','money','Khách trả 20 nghìn đồng cho một giỏ 12 nghìn đồng.','Chọn tiền để gửi lại khách đúng số tiền thừa.',bins([1,1,2,2,5,5,10],['Khay tiền thừa'],[8],{theme:'money',unit:'nghìn đồng'}),'Khách đã nhận đúng tiền thừa.'),
    task('Lập biểu đồ bán hàng','pictograph','Ba lượt bán dùng hết số cam trong mẻ của vườn.','Mỗi thẻ là 1 quả. Đặt 5 thẻ vào lượt đầu, 4 thẻ vào lượt hai, số còn lại vào lượt ba.',null,'Biểu đồ đã ghi đủ cả mẻ cam.'),
    task('Chuẩn bị quầy đông','pictograph','Cáo xem biểu đồ để chuẩn bị cho lượt đông nhất.','Lượt nào bán được nhiều cam nhất?',null,'Quầy đã sẵn sàng đón khách.')
  ],
  [
    task('Xếp toa đến 1.000','order1000','Các toa phải nối theo thứ tự tăng dần.','Đặt các toa theo thứ tự từ nhỏ đến lớn.',bins([1000,890,990,900],['Đường ray'],null,{order:'ascending',all:true}),'Đoàn tàu đã nối đúng thứ tự.'),
    task('Ghép kiện trăm, chục, đơn vị','place1000','Một kiện hàng mang số 342.','Chọn thẻ trăm, chục, đơn vị để ghép đúng 342.',bins([100,100,100,100,10,10,10,10,10,1,1,1],['Kiện hàng'],[342]),'Đã ghép xong kiện 342.'),
    task('Chia hàng lên toa','div2','Hai toa chở cùng số kiện để cân hàng.','Chia đều 14 kiện vào hai toa.',equalBins(14,2,'kiện','Toa'),'Hai toa đã cân hàng.'),
    task('Tính đường qua cầu','add1000','Tàu đi 230 m từ ga tới cầu, rồi đi 140 m từ cầu tới bến.','Tàu đi tất cả bao nhiêu mét?',amount(370,'m'),'Đã ghi độ dài đường tới bến.'),
    task('Đặt giờ tàu chạy','clockquarter','Tàu xuất phát lúc 9 giờ 15 phút sáng.','Chỉnh đồng hồ giờ khởi hành.',clock(9,15),'Đồng hồ ga đã đặt giờ tàu chạy.'),
    task('Lật lịch giao hàng','calendarfull','Hàng rời ga ngày 30/4.','Chọn ngày giao hàng sau 2 ngày. Dùng mũi tên để lật tháng.',date('2026-04-30',2),'Đã ghi ngày giao hàng ở tháng mới.')
  ],
  [
    task('Phân thư theo địa chỉ','compare1000','Các thư ghi số nhà ở hai dãy.','Đưa thư số 101 và 102 vào dãy 100, thư số 201 và 202 vào dãy 200.',bins([101,201,102,202],['Dãy 100','Dãy 200'],null,{category:100,all:true}),'Thư đã được phân về hai dãy.'),
    task('Tìm số nhà còn thiếu','next1000','Một biển số nhà cần được thay.','Tìm số còn thiếu giữa 149 và 151.',range(150,147,1,7),'Đã gắn lại biển số nhà.'),
    task('Đóng túi thư nhóm năm','div5','Chuyến phát có 15 lá thư.','Đóng 5 lá vào mỗi túi cho đến khi hết thư.',equalBins(15,3,'lá','Túi'),'Ba túi thư đã sẵn sàng.'),
    task('Đọc lịch chuyến phát','calendarfull','Hải Âu hẹn phát thư một tuần sau ngày 8/5.','Chọn ngày phát thư trên lịch tháng 5.',date('2026-05-08',7),'Đã hẹn ngày phát thư.'),
    task('Đếm thư còn trên thuyền','sub1000','Thuyền mang 85 lá thư. Bến đầu nhận 20 lá, bến sau nhận 15 lá.','Còn bao nhiêu lá thư trên thuyền?',amount(50,'lá thư'),'Đã kiểm đếm thư sau hai bến.'),
    task('Phát bưu thiếp mời hội','storydiv','Sáu ngôi nhà đều được mời tới hội.','Chia 12 bưu thiếp sao cho mỗi nhà nhận đúng 2 tấm.',equalBins(12,6,'thiếp','Nhà'),'Sáu lá cờ trước nhà báo rằng thiếp mời đã tới.')
  ],
  [
    task('Kiểm khách bằng vạch đếm','tally','Bạn ở cổng hội ghi một vạch cho mỗi người.','Đọc số khách trên bảng vạch đếm.',choice(8,[7,8,9],{type:'tally',count:8}),'Đã ghi đủ khách tới hội.'),
    task('Ghép gian hội','flatshapes','Gian hội cần một mái tam giác, một thân chữ nhật và một cửa vuông.','Chọn ba hình đúng và ghép vào gian hội.',bins(['circle','square','triangle','rectangle'],['Gian hội'],null,{shapes:['triangle','rectangle','square'],theme:'shape'}),'Gian hội đã dựng xong.'),
    task('Chia bàn tiệc','storydiv','Có 15 bạn cần chỗ ngồi.','Chia đều các bạn ngồi vào 3 bàn.',equalBins(15,3,'bạn','Bàn'),'Ba bàn đã đủ chỗ.'),
    task('Treo đèn theo nhóm','mult5','Ba dây đèn sẽ sáng quanh hội.','Treo 5 đèn trên mỗi dây.',equalBins(15,3,'đèn','Dây'),'Các dây đèn đã thắp sáng.'),
    task('Đọc biểu đồ chọn tiệc','pictograph','Các bạn bỏ phiếu chọn món ăn.','Món nào được nhiều phiếu nhất?',series(['Bánh','Cam','Chè'],[4,7,5],1),'Đã chọn món được nhiều phiếu nhất.'),
    task('Điều phối chuyến thuyền cuối','storydiv','Thêm 12 bạn đang đợi ở hai bờ.','Chia đều 12 bạn lên hai thuyền để tất cả tới hội.',equalBins(12,2,'bạn','Thuyền'),'Hai thuyền đã về bến. Chuông khai hội vang lên ở cả sáu nơi!')
  ]
];

export const HARBOR_MISSIONS = story.flatMap((tasks,place)=>tasks.map((item,step)=>({
  ...item, place, id:'h'+String(place*6+step+1).padStart(2,'0')
})));

const repeat = (id,place,skill,title,make) => ({id,place,skill,title,make});
export const HARBOR_TEMPLATES = [
  repeat('dock-planks',0,'lengthcalc','Thay ván ở bến', n=>task('Thay ván ở bến','lengthcalc','Một khe trên lối xuống bến cần ván mới.',`Ghép ván vừa khe dài ${n+5} m.`,bins([n,2,3,5,n+3],['Khe cầu'],[n+5],{unit:'m',theme:'plank'}),'Lối xuống bến đã sửa xong.')),
  repeat('dock-clock',0,'clockquarter','Hẹn giờ đón bạn', n=>task('Hẹn giờ đón bạn','clockquarter','Rùa Con gửi giờ cập bến mới.',`Chỉnh đồng hồ đến ${n} giờ ${n%2?15:30} phút.`,clock(n,n%2?15:30),'Bến đã hẹn giờ đón bạn.')),
  repeat('garden-water',1,'lengthcalc','Đổi ống tưới', n=>task('Đổi ống tưới','lengthcalc','Hai luống cần thay đường ống.',`Dùng cả bốn ống, nối hai tuyến cùng dài ${n+5} m.`,bins([2,3,n+2,n+3],['Luống cam','Luống đậu'],[n+5,n+5],{theme:'pipe',unit:'m',all:true}),'Nước lại chảy tới vườn.')),
  repeat('garden-delivery',1,'storydiv','Chở cam qua ba bến', () => null),
  repeat('market-money',2,'money','Tính tiền giỏ quả', n=>task('Tính tiền giỏ quả','money','Cáo Nâu đổi giá giỏ cam.',`Trả đúng ${n+5} nghìn đồng.`,bins([1,1,2,2,5,5,10],['Khay trả tiền'],[n+5],{theme:'money',unit:'nghìn đồng'}),'Đã trả đủ tiền.')),
  repeat('market-chart',2,'pictograph','Đọc sổ bán hàng', n=>task('Đọc sổ bán hàng','pictograph','Cáo Nâu ghi số giỏ bán được vào sổ.','Chọn loại quả có nhiều giỏ bán nhất.',series(['Cam','Ổi','Táo'],[n,n+2,n+1].map((_,i,a)=>a[(i+n)%3]),(4-n%3)%3),'Đã tìm được loại quả bán nhiều nhất.')),
  repeat('rail-order',3,'order1000','Nối đoàn toa mới', n=>task('Nối đoàn toa mới','order1000','Bốn toa mới đang đứng lệch thứ tự.','Nối toa theo thứ tự tăng dần.',bins([n*100,n*100-10,n*100+5,n*100-20],['Đường ray'],null,{order:'ascending',all:true}),'Đoàn toa đã nối xong.')),
  repeat('rail-calendar',3,'calendarfull','Hẹn ngày giao kiện', n=>task('Hẹn ngày giao kiện','calendarfull','Tàu rời ga vào ngày cuối tháng 4.',`Chọn ngày giao kiện sau ${n} ngày kể từ 30/4.`,date('2026-04-30',n),'Đã lưu hẹn giao kiện.')),
  repeat('post-split',4,'div5','Đóng túi thư mới', n=>task('Đóng túi thư mới','div5','Bưu điện có thư cho chuyến sáng.',`Chia ${(n%3+2)*5} lá, mỗi túi 5 lá.`,equalBins((n%3+2)*5,n%3+2,'lá','Túi'),'Các túi đã sẵn sàng.')),
  repeat('post-address',4,'next1000','Điền biển nhà mới', n=>task('Điền biển nhà mới','next1000','Một biển số nhà lại bị gió thổi bay.',`Tìm số nhà giữa ${n*100+8} và ${n*100+10}.`,range(n*100+9,n*100+6,1,7),'Đã gắn đúng biển nhà.')),
  repeat('fair-tally',5,'tally','Đếm khách ghé hội', n=>task('Đếm khách ghé hội','tally','Bạn ở cổng vừa ghi thêm khách.','Đọc số khách theo vạch đếm.',choice(n+5,[n+4,n+5,n+6],{type:'tally',count:n+5}),'Đã cập nhật số khách.')),
  repeat('fair-tables',5,'storydiv','Xếp lại bàn hội', n=>task('Xếp lại bàn hội','storydiv','Một nhóm bạn mới vừa đến.',`Chia đều ${n*2} bạn vào 2 bàn.`,equalBins(n*2,2,'bạn','Bàn'),'Mọi bạn đã có chỗ ngồi.'))
];

const templateById = new Map(HARBOR_TEMPLATES.map(template=>[template.id,template]));
export const harborTemplate = id => templateById.get(id);
export const tripNumber = seed => 2+(seed%7);
export const deliveryTotal = seed => 12+4*(seed%3);
export const tripSteps = id => id==='garden-delivery'?3:1;
export const STORY_HARVEST = 12;

export function harborTask(run, cargoLots) {
  if (!run) return null;
  if (run.kind==='story') {
    const item=HARBOR_MISSIONS.find(mission=>mission.id===run.id);
    if (!item || item.spec) return item;
    const total=cargoLots.harvest?.total;
    if (!total) return null;
    const specs={
      h13:choice(total,[total-2,total,total+2],{type:'count',icon:'🍊',count:total}),
      h14:equalBins(total,2,'quả','Giỏ'),
      h17:bins(copies(total),['Lượt đầu','Lượt hai','Lượt ba'],[5,4,total-9],{unit:'quả',all:true,theme:'chart'}),
      h18:series(['Lượt đầu','Lượt hai','Lượt ba'],cargoLots.harvest.sold,0)
    };
    return {...item,spec:specs[item.id]};
  }

  const template=harborTemplate(run.id);
  if (!template) return null;
  if (template.id!=='garden-delivery') {
    return {...template.make(tripNumber(run.seed)),place:template.place,id:template.id};
  }
  const total=cargoLots.delivery?.total;
  if (!total) return null;
  const baskets=cargoLots.delivery.baskets.length||total/2;
  const onBoat=cargoLots.delivery.boats[0]||baskets/2;
  const route=[
    {...task('Đóng giỏ cam ở vườn',template.skill,'Một mẻ cam sẽ đi từ Vườn qua Bến đến Chợ.',`Chia ${total} quả cam, mỗi giỏ 2 quả.`,equalBins(total,baskets,'quả','Giỏ'),'Các giỏ cam đã được gửi ra Bến.'),place:1},
    {...task('Chở giỏ cam qua bến',template.skill,'Bến nhận đúng số giỏ vừa đóng ở Vườn.',`Chia đều ${baskets} giỏ lên hai thuyền.`,equalBins(baskets,2,'giỏ','Thuyền'),'Hai thuyền đã tới Chợ.'),place:0},
    {...task('Mở một thuyền ở chợ',template.skill,`Chợ nhận hai thuyền cùng một mẻ cam, mỗi thuyền có ${onBoat} giỏ, mỗi giỏ 2 quả.`,'Mở một thuyền. Có bao nhiêu quả cam trên thuyền đó?',choice(total/2,[total/2-2,total/2,total/2+2],{type:'count',icon:'🧺',count:onBoat,caption:'Mỗi giỏ có 2 quả cam'}),'Một thuyền đã mở hàng. Số cam còn lại được giữ trên thuyền kia.'),place:2}
  ];
  return {...route[run.index],id:template.id};
}
