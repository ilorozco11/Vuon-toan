# Vườn Toán v16 · Đảo mở 3D

## Chạy trên máy

```sh
npm ci
npm run build
npm test
npm start
```

Mở http://localhost:4173 để vào thẳng đảo. Dùng http://localhost:4173/?view=camp để mở lối Hôm nay riêng khi cần luyện nhanh hoặc khi thiết bị không có WebGL. Máy chủ tĩnh cho phép học, xây và lưu cục bộ; API Hộ Chiếu/Bưu thiếp chỉ chạy với Worker đã cấu hình. Trên bản chơi thử riêng, hai chức năng online tắt rõ ràng và dữ liệu trình duyệt cách ly theo tên miền. Không đưa tiến độ của trẻ hoặc mã sao lưu thật vào fixture, screenshot hay CI.

## Vòng chơi

- **Hôm nay** mở ngay buổi 6 câu. Sau nửa chặng với ít nhất 2 câu tự đúng, bé thử đặt cỏ/trồng cây và quay lại học tiếp. Hoàn thành buổi đầu cũng mở cỏ/cây nếu chưa đạt mốc giữa chặng, để phần xây không phạt bé vì học chậm.
- Cỏ và cây là bộ khởi đầu, không đánh dấu hoàn thành Nhiệm vụ 1. Bộ vật liệu đầy đủ và các vùng liên quan vẫn mở theo mốc học cũ.
- **Một trò chơi 3D:** Đi dạo, nhận nhiệm vụ và xây là các thao tác trong cùng một đảo. Không có chiến đấu hay mất công trình vì hết giờ. Không có nút hay chế độ chơi đảo 2D; nếu WebGL không sẵn sàng, vào Hôm nay để học, tiến độ xây giữ nguyên. SVG nội bộ vẫn dùng cho chọn khối hoặc xuất ảnh công trình chứ không mở một trò chơi khác.
- **Phản hồi theo kỹ năng:** Thêm ván cầu, luống rau, ô đèn, gạch hình hoặc kiện hàng ứng với câu bé tự giải đúng; đây là phản hồi trực quan, không thay điều kiện mở vật liệu hay tiêu chí thành thạo.
- Cảm hứng điều khiển từ [Minecraft Controls](https://www.minecraft.net/en-us/article/minecraft-controls); đồ họa/vật liệu/nội dung và mã hoàn toàn của Vườn Toán.

## Lưu và phát hành

Schema 16 giữ công trình, phần thưởng và phiên hợp lệ từ schema 15; chỉ bổ sung mốc Hôm nay và quyền đồ khởi đầu. Client v15 phải không ghi đè schema 16. Không đổi quy tắc thưởng phía máy chủ. Trước khi phát hành, thử nhập bản sao giả lập có công trình, đặt–hoàn tác–làm lại, làm mới trang, khôi phục mã hóa trên Miniflare và tải tiếp trên Safari thật. Không thử tới lui v15/v16 trên cùng dữ liệu gia đình; trước khi rollout hãy giữ bản sao v15 riêng; sau khi người dùng đã ghi schema 16, rollback code đơn thuần về v15 có thể khóa ghi. Chuẩn bị và kiểm tra một bản rollback vẫn đọc được schema 16.

## Nghiệm thu người dùng

1. Ở màn rộng và điện thoại, bé tự vào Hôm nay, mở cỏ, đặt ô, tiếp tục đúng câu và kết thúc buổi.
2. Quan sát bé đi đến nhiệm vụ trong đảo bằng bàn phím và nút cảm ứng. Khi WebGL tắt, phải vào Hôm nay được mà không mất đảo; chế độ giảm chuyển động không làm mất chức năng.
3. Dùng câu mới cùng kỹ năng ngay sau lượt học và sau 2–3 ngày. Ở pilot 5 gia đình, mục tiêu ít nhất 4/5 bé tự bắt đầu/kết thúc; ít nhất 4/5 phụ huynh biết nên luyện tiếp gì. Không xem CI, mô phỏng điện thoại, số phút ngồi chơi hoặc badge là kết quả học ở trẻ thật.
