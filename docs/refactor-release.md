# Refactor Vườn Toán: ranh giới và cách nghiệm thu

Dùng kèm [lộ trình](maintainability-roadmap.md) và [hướng dẫn diễn tập phát hành](release-roundtrip.md).
Mục tiêu là giữ nguyên cách chơi và định dạng lưu, không thay renderer hoặc đổi nền tảng.

## Bản đồ thay đổi

- **Lưu tiến độ và Hộ Chiếu:** kiểm tra phản hồi theo mã HTTP và số phiên bản, không
  báo thành công trước khi máy lưu được mốc đồng bộ. Tiến độ dùng một cửa ghi;
  bản dựng đảo đang chỉnh là bản nháp riêng, không được tính là đã lưu.
- **Luật học:** hoạt động Toán chấm điểm độc lập với phần vẽ; hai định dạng
  hành trình có bộ tạo, kiểm tra, chuyển bước, chấm và gợi ý riêng. Vẫn đọc được
  phiên cũ và dùng đúng ngữ cảnh khi khôi phục hoặc ôn lại.
- **Danh mục và kết quả:** khai báo mã nhiệm vụ ổn định từ dữ liệu cũ; tra bản đồ
  bài học và số mốc từ danh mục thay vì dựa vào vị trí ngầm trong mảng.
  Điểm, thưởng, bằng chứng tự làm và huy hiệu có điều kiện riêng.
- **Đảo 3D:** camera, địa hình, mô hình đưa vào renderer, HUD và thao tác điều
  khiển/chỉnh sửa có ranh giới riêng. Renderer tiếp tục dùng WebGL; SVG nội bộ
  vẫn dùng cho vùng chọn hoặc ảnh xuất, không tạo lại trò 2D.
- **CSS và đóng gói:** các phần CSS theo màn tải theo đúng thứ tự cũ. Worker
  nhận asset từ thư mục con với MIME rõ ràng; không đưa asset gốc vào runtime.

## Rào kiểm tra trước khi phát hành

1. Build Worker rồi chạy toàn bộ kiểm thử Node.
2. Chạy Chromium (mọi bài học, đảo 3D và các tính năng phụ) và WebKit (đảo,
   nhiệm vụ, cảng, khôi phục khi thiếu WebGL).
3. Chạy diễn tập dữ liệu giả lập trên cùng origin: dùng v15 thật → bản mới →
   bản v16 trước refactor → mở lại bản mới. Kiểm bản gốc còn nguyên khi hết chỗ,
   lượt học đang dở còn mở được, điểm/thưởng không nhân đôi, và lưu/khôi phục
   mã hóa trên máy chủ giả lập. Chạy thêm bộ so sánh học liệu với bản gốc.
4. Người kiểm duyệt thử Safari trên iPhone/iPad thật nếu có trước khi phát
   hành. WebKit headless không thay thế hẳn thiết bị thật.
5. Giữ bản chạy chính nguyên vẹn trong lúc duyệt. Không đưa bản v15 lên thay
   v16 để xử lý sự cố: v15 phải ở chế độ chỉ đọc khi thấy dữ liệu phiên bản mới.

Không dùng dữ liệu của bé cho migration thử. Bản chơi thử riêng không nối với
kho sao lưu thật. Thay đổi nào về schema hoặc kết quả học trong tương lai phải
được kiểm tra riêng, không tính là refactor tương đương.

## Giới hạn đã biết từ trước refactor

Chuỗi máy liên kết chạy từ robot tới hai cổng và không sửa bản đồ, nhưng chỉ dấu
sáng theo đối tượng trong chế độ 3D còn phụ thuộc vào vật đang được chọn. Đối
chiếu sáu trường hợp hiển thị cho kết quả trùng với v16 trước refactor, kể cả
khi giảm chuyển động. Đây không phải lỗi mới của bản refactor; có thể bổ sung
vòng sáng độc lập với lựa chọn ở PR riêng, không cần phục hồi chế độ 2D.
