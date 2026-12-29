// A chapter is a sequence of different tasks. The final clue always uses the
// same physical evidence as the two preceding measurements, even after a replay.
const cases = [
 ['Chiếc bánh sinh nhật biến mất','bánh','foot','tally','Sóc đã mang bánh tới tiệc bất ngờ của Gấu.'],
 ['Chuyến tàu lúc 8 giờ 30','vé','train','order','Vé nằm trong toa cuối của chuyến tàu sớm.'],
 ['Bí mật phòng số 100','chìa khóa','chest','hundred','Chìa khóa dự phòng đã mở được phòng sách.'],
 ['Bản đồ bị xé','mảnh bản đồ','patch','shape','Ghép xong bản đồ, bé thấy đường ra vịnh.'],
 ['Biển số nhà bị đổi','biển số','house','neighbor','Hai nhà đã nhận lại đúng biển số.'],
 ['Ai mang nhầm giỏ táo?','giỏ táo','fruit','kg','Giỏ táo đã được đổi lại ở chợ.'],
 ['Mật mã hải đăng','ô đèn','lamp','line','Dãy đèn báo đường về đã sáng.'],
 ['Đàn vịt lạc đường','vịt con','bird','share','Cả đàn đã trở về ao.'],
 ['Thư từ tương lai','tem','mailbox','date','Một tờ lịch bị lật sớm. Thư đã đến đúng hẹn.'],
 ['Đồng xu cuối cùng','đồng xu','coin','pay','Đồng xu lăn vào khe sát quầy.'],
 ['Kho hàng khóa ba lớp','kiện','crate','place','Ba hàng số mở khóa kho.'],
 ['Dấu chân trong tuyết','dấu chân','foot','length','Lối mòn dẫn tới lều ấm.'],
 ['Đồng hồ chạy sai','bánh răng','gear','clock','Đã sửa đồng hồ quảng trường.'],
 ['Pha lê bị giấu','pha lê','crystal','solid','Viên đá nằm trong hộp có hai đáy tròn.'],
 ['Đơn hàng giao nhầm','hộp','crate','bundle5','Các gia đình đã nhận đủ hộp.'],
 ['Bảng điểm bị đảo','phiếu','flag','chart','Bảng điểm đã được sắp lại.'],
 ['Con đường bí mật','viên đá','rock','path','Con đường dẫn đến khu vườn bí mật.'],
 ['Tiệc thiếu ghế','ghế','chair','missing','Mỗi khách đều đã có ghế.'],
 ['Tín hiệu đảo xa','đốm sáng','star','line','Đã bắt được tín hiệu xin cập bến.'],
 ['Thám tử đầu tiên','huy hiệu','magnifier','bigadd','Bức thư của thám tử đầu tiên tiết lộ nơi giấu Ngọc Trí Tuệ.'],
];
const ocean = [
 ['Xưởng tàu ngầm','linh kiện','gear','Đếm linh kiện|Ghép thân|Lắp kính|Đong nước|Kiểm tra tải|Hạ thủy','tally length shape litre kg line'],
 ['Rạn san hô','nhánh san hô','flower','Phân màu|Đếm nhánh|Trồng theo nhóm|Chia khu|Đo khoảng cách|Khôi phục rạn','sort tally bundle5 share ruler add'],
 ['Vịnh cá heo','cá heo','fish','Đếm đàn|Chia nhóm|Theo tia số|Chọn đường|Tìm cá con|Dẫn đàn về','tally share line shorter missing add'],
 ['Hang ngọc trai','viên ngọc','shell','Tìm sò|Đếm ngọc|Ghép đủ chục|Cân túi|Chia kho|Mở cửa hang','find tally ten kg share place'],
 ['Xác tàu cổ','mảnh gỗ','plank','Tìm vị trí|Đọc số|Ghép bản đồ|Đo dây|Mở khóa|Lấy nhật ký','line place shape ruler hundred date'],
 ['Rừng rong biển','bó rong','leaf','Đo chiều dài|So sánh|Cắt theo đoạn|Chia bó|Xếp thùng|Trồng lại','ruler shorter length split order bundle2'],
 ['Thành phố chìm','khối đá','rock','Nối đường|Dẫn nước|Khôi phục đèn|Ghép nhà|Làm cầu|Mở quảng trường','path litre light shape length order'],
 ['Cung điện biển','viên ngọc','crystal','Giải mật mã|Đếm cột|Ghép hình|Chia ngọc|Sửa đồng hồ|Đánh thức cung điện','place tally shape share clock hundred'],
];
const dinos=['Triceratops','Stegosaurus','Brachiosaurus','Ankylosaurus','Parasaurolophus','Velociraptor','Tyrannosaurus','Pteranodon'];
const planets=['Số','Kẹo','Robot','Pha Lê','Thời Gian','Nước','Bí Ẩn'];
const parks=['Vòng quay','Tàu lượn','Mê cung','Cầu trượt nước','Tàu mini','Máy đóng hộp','Máy nước quả','Trung tâm robot'];
const unpack=([place,noun,asset,names,modes])=>({place,noun,asset,names:names.split('|'),modes:modes.split(' ')});
export const routes={
 detective:cases.map(([place,noun,asset,kind,outcome])=>({
  place,noun,asset,outcome,names:['Nhận tin','Tìm vật chứng','Đo dấu vết','Đối chiếu giờ','Ghép bằng chứng','Phá án'],
  modes:['find',kind,'evidence','witness','deduce','solve']
 })),
 dino:dinos.map((place,i)=>unpack([place,'mảnh xương','bone','Theo dấu chân|Đào hóa thạch|Phân loại xương|Ghép bộ xương|Dựng khu bảo tồn|Mở bảo tàng',
  ['find','line','sort',['tally','order','ruler','share','shape','path','length','shorter'][i],'split','bundle5'].join(' ')])),
 ocean:ocean.map(unpack),
 space:planets.map((name,i)=>unpack(['Hành tinh '+name,'tinh thể',['sign','berry','robot','crystal','clock','jar','star'][i],
  'Đọc tín hiệu|Nạp nhiên liệu|Chọn bãi đáp|Gặp cư dân|Tìm quy luật|Sửa trạm|Mở khóa|Về đảo',
  'order litre place share line '+['bigadd','bundle5','program','solid','clock','litre','missing'][i]+' '+['neighbor','share','program','shape','date','litre','split'][i]+' path'])),
 park:parks.map((place,i)=>unpack([place,['ghế','thanh ray','cọc','bình nước','vé','hộp','chai','robot'][i],
  ['fair','train','sign','jar','clock','crate','fruit','robot'][i],
  'Đọc bản vẽ|Gom vật liệu|Xây khung|Lắp máy|Chạy thử|Đón khách',
  ['shape tally length bundle2 share missing','ruler length path order split line','line find path shorter program order','ruler litre length split litre share','clock kg order date clock share','shape tally split bundle5 program share','litre kg length share litre bundle5','solid sort order program program line'][i]]))
};
export const jobSets={
 companion:['Hái quả/take/berry','Đo dây/ruler/plank','Chia lá/share/leaf','Vá tổ/ten/plank','Dẫn đường/line/foot','Đếm cánh/bundle2/leaf','Xếp cờ/order/flag','Tưới cây/litre/jar'],
 city:['Chở cam/basket/crate','Cân rau/kg/carrot','Thu tiền/pay/coin','Trả tiền/change/coin','Đọc giờ/clock/clock','Chọn ngày/date/mailbox','Chia hàng/share/crate','Đếm khách/tally/bunny'],
 detective:['Tìm biển/neighbor/sign','Đo dấu/ruler/foot','So lối/shorter/path','Tìm mã/place/chest','Tìm tiền/cost/coin','Sắp chứng cứ/order/magnifier','Tìm số/missing/sign','Đếm thư/tally/mailbox'],
 dino:['Đào xương/take/bone','Chia xương/share/bone','Đo hóa thạch/ruler/bone','Ghép rào/length/fence','Chia đất/split/fence','Đếm khách/tally/bunny','Xếp đá/order/rock','Phân loại/sort/bone'],
 ocean:['Đếm sò/tally/shell','Gom ngọc/ten/crystal','Cân hàng/kg/crate','Đong nước/litre/jar','Đo dây/length/plank','Cứu cá/share/fish','Tìm tàu/line/boat','Đọc bản đồ/path/sign'],
 space:['Đọc mã/place/gear','Nạp nước/litre/jar','Nhặt sao/take/star','Chọn giờ/clock/clock','Chia kẹo/share/berry','Xếp pha lê/order/crystal','Lái robot/program/robot','Mở cổng/hundred/portal'],
 park:['Đếm vé/tally/flag','Tính ghế/bundle2/chair','Ghép ray/length/train','Nước ép/litre/fruit','Chia toa/share/train','Đóng hộp/bundle5/crate','Đọc giờ/clock/clock','Lập trình/program/robot']
};
