# Vườn Toán v16 · Đảo mở 3D

## Chạy trên máy

```sh
npm ci
npm run build
npm test
npm start
```

Mở http://localhost:4173. Máy chủ tĩnh cho phép học, xây và lưu cục bộ; API Hộ Chiếu/Bưu thiếp chỉ chạy với Worker đã cấu hình. Trên bản chơi thử riêng, hai chức năng online tắt rõ ràng và dữ liệu trình duyệt cách ly theo tên miền. Không đưa tiến độ của trẻ hoặc mã sao lưu thật vào fixture, screenshot hay CI.

## Vòng chơi

- **Hôm nay** mở ngay buổi 6 câu. Sau nửa chặng với ít nhất 2 câu tự đúng, bé thử đặt cỏ/trồng cây và quay lại học tiếp. Hoàn thành buổi đầu cũng mở cỏ/cây nếu chưa đạt mốc giữa chặng, để phần xây không phạt bé vì học chậm.
- Cỏ và cây là bộ khởi đầu, không đánh dấu hoàn thành Nhiệm vụ 1. Bộ vật liệu đầy đủ và các vùng liên quan vẫn mở theo mốc học cũ.
- **Đảo** dùng thanh đồ nhanh và hai chế độ khám phá/xây. Không có chiến đấu hay mất công trình vì hết giờ. Tắt WebGL không ngăn bé luyện toán hoặc xây bằng bàn 2D.
- Cảm hứng điều khiển từ [Minecraft Controls](https://www.minecraft.net/en-us/article/minecraft-controls); đồ họa/vật liệu/nội dung và mã hoàn toàn của Vườn Toán.

## Lưu và phát hành

Schema 16 giữ công trình, phần thưởng và phiên hợp lệ từ schema 15; chỉ bổ sung mốc Hôm nay và quyền đồ khởi đầu. Client v15 phải không ghi đè schema 16. Không đổi quy tắc thưởng phía máy chủ. Trước khi phát hành, thử nhập bản sao giả lập có công trình, đặt–hoàn tác–làm lại, làm mới trang, khôi phục mã hóa trên Miniflare và tải tiếp trên Safari thật. Không thử tới lui v15/v16 trên cùng dữ liệu gia đình; trước khi rollout hãy giữ một bản sao v15 riêng để quay lui.

## Nghiệm thu người dùng

1. Ở màn rộng và điện thoại, bé tự vào Hôm nay, mở cỏ, đặt ô, tiếp tục đúng câu và kết thúc buổi.
2. Quan sát bé đi đến nhiệm vụ trong đảo bằng bàn phím và nút cảm ứng. Kiểm tra bàn 2D khi WebGL tắt; chế độ giảm chuyển động không làm mất chức năng.
3. Dùng câu mới cùng kỹ năng ngay sau lượt học và sau 2–3 ngày. Ở pilot 5 gia đình, mục tiêu ít nhất 4/5 bé tự bắt đầu/kết thúc; ít nhất 4/5 phụ huynh biết nên luyện tiếp gì. Không xem CI, mô phỏng điện thoại, số phút ngồi chơi hoặc badge là kết quả học ở trẻ thật.
