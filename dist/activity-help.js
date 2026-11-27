import {explorationHelp} from './exploration-questions.js';

export function activityHelp(q){
 if(q.family==='exploration')return {text:explorationHelp(q.data.mode),selector:'[data-action]'};
 const guides={
  ten:['Chạm một củ cà rốt để đưa vào khay. Sau đó chọn phép tính và bấm Kiểm tra.','[data-action="move"]'],
  line:['Chọn độ dài bước nhảy, chọn hướng rồi bấm Nhảy. Đến vị trí bé muốn thì bấm Kiểm tra.','[data-action="step"]'],
  shop:['Chạm một gói hàng để cho vào giỏ. Chạm lại để bỏ ra; đủ lượng đề cần thì bấm Kiểm tra.','[data-action="select"]'],
  shape:q.data.mode===4?['Chọn mảnh xanh, xoay cho khớp nét mẫu, rồi chạm ô để đặt. Ghép đủ hai mảnh rồi Kiểm tra.','[data-action="piece"]']:q.data.mode===5?['Chạm hai vạch trên thước để chọn hai đầu đoạn thẳng, rồi Kiểm tra.','[data-action="mark"]']:['Chạm từng cạnh, đỉnh hoặc hình để đánh dấu. Chọn đáp án rồi bấm Kiểm tra.','[data-action]'],
  time:q.data.mode>=3?['Nhìn tên thứ trên đầu lịch. Chạm một ngày trong lịch rồi bấm Kiểm tra.','[data-action="day"]']:['Chạm số giờ, rồi chọn số phút. Xem hai kim và bấm Kiểm tra.','[data-action="hour"]'],
  place1000:['Chạm dấu cộng hoặc trừ ở từng cột trăm, chục, đơn vị để ghép số. Chọn đáp án rồi Kiểm tra.','[data-action="h"]'],
  regroup1000:!q.data.regroupPlace&&!q.data.subtract?['Khay đã gộp các thẻ. Đọc trăm, chục, đơn vị, chọn kết quả bên dưới rồi bấm Kiểm tra.','[data-action="value"]']:['Chạm nút đổi hàng đang sáng để đổi thẻ giữa hai cột. Với phép trừ, lấy bớt sau khi đổi. Chọn đáp án rồi Kiểm tra.','[data-action]:not([data-action="reset"]):not([data-action="value"])'],
  groups:['Chạm “Đặt 1 vật” để chia vật vào các nhóm. Chọn phép tính hoặc kết quả rồi Kiểm tra.','[data-action="group-add"]'],
  wallet:['Chạm một tờ tiền để chọn. Chạm lại để bỏ; xem tổng tiền rồi bấm Kiểm tra.','[data-action="pick-bill"]'],
  clock15:['Chạm số giờ và số phút bên dưới đồng hồ. Bé cũng có thể chọn kim rồi kéo. Xong thì bấm Kiểm tra.','[data-action="hour"]']
 };
 const [text,selector]=guides[q.family];return {text,selector};
}
