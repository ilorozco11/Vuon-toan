# Vườn Toán: rà kiến trúc và lộ trình refactor

**Phạm vi:** review độc lập head PR #34 a3285de và rà thử các nhiệm vụ mới. Đây là đề xuất có thứ tự, không phải mã đã được viết lại.

## Kết luận

Không đổi stack hoặc viết lại game. 55 module JS tại mốc review không có vòng import. Giữ renderer WebGL, bộ hình gốc và các fixture. Điểm khó nằm ở ranh giới giữa chấm bài, lưu, giao diện và phần thưởng.

| Điểm cần tách | Số đo tại mốc review | Hệ quả |
| --- | --- | --- |
| dist/app.js | ~85 KB, 37 module import, 74 .onclick, 43 lần gọi save() | Một chỉnh sửa luồng học có thể đụng lưu, khôi phục, phần thưởng lẫn DOM. |
| dist/island-builder.js | ~55 KB, 59 tên action, dùng 29 thuộc tính API | Khó tách luật đặt khối, camera, input, HUD và vòng đời tài nguyên. |
| dist/state.js | Kéo 27 module, kể cả phần hình học/giao diện | Lớp lưu phụ thuộc quá xa vào lớp trình bày. |
| dist/style.css và scripts/build-worker.mjs | Dòng CSS dài đến 13.270 ký tự; bộ đóng gói chỉ quét một tầng dist | Chuyển thư mục vội có thể làm thiếu asset hoặc sai MIME dù test JS xanh. |

Phát hiện cần chặn trước production: nếu xác nhận ghi đè Hộ Chiếu và server vẫn trả xung đột, đường chạy cũ có thể cập nhật local metadata dù không có revision mới. Agent tái hiện bằng DOM, kho lưu và server giả; không dùng dữ liệu thật. Preview tĩnh không bật API này. Sửa ở PR độc lập, không trộn với nhiệm vụ. Trong bản nhiệm vụ này đã giữ decoder câu V1, tách model V2 và sửa khởi động lại không đổi V2 về V1.

## Đích kiến trúc và 5 PR tuần tự

| PR | Thay đổi | Nghiệm thu tối thiểu |
| --- | --- | --- |
| **1. Hàng rào dữ liệu** | Thêm fixture v15→v16, phiên đang dở theo loại bài, quota, xung đột Hộ Chiếu; giữ raw để có đường cứu. Sửa trạng thái sao lưu trước khi release. | 409→409 không đổi bản local; 409→200 chỉ nhận revision hợp lệ; quota sau 200 báo rõ; reload hai lần không mất phiên; hai tab không ghi đè nhau. |
| **2. Cô lập ghi tiến độ** | Tạo ProgressStore.commit(candidate) một cửa, kết quả saved/conflict/error có kiểu. Chuyển từng luồng, bắt đầu bài/đáp án, tách bản nháp xây chưa lưu. | Lỗi ghi không đổi tiến độ đã lưu, điểm hay phần thưởng; không báo thành công giả. Phiên học tiếp tục đúng câu. |
| **3. Tách engine học** | Registry per dạng bài: generate, validate, transition, grade, hint, repair. Reducer thuần không gọi DOM; version nội dung độc lập với chính sách đáp án. Lấy Journey làm mẫu, không đổi mọi loại cùng lúc. | Oracle độc lập cho biến thể, không trùng câu trong đề, không lấy gợi ý làm bằng chứng tự giải, sửa đúng kỹ năng. Lượt cũ còn đọc được và không nhận model đã bị sửa. |
| **4. Danh mục và báo cáo** | ID nhiệm vụ khai báo cố định thay vì sinh theo vị trí. Tính tổng vùng/mốc từ danh mục, tách tiến độ chơi, phần thưởng, và bằng chứng học. Dùng alias chỉ khi cần. | Đổi thứ tự hiển thị không đổi ID, cửa khóa, thưởng hay sáu đèn. Snapshot dữ liệu cũ/ mới cho kết quả tương đương về công trình. |
| **5. Chia lớp đảo và gói build** | Tách camera/input, editor, HUD và renderer. WebGL nhận snapshot; SVG dùng cho vùng chạm hoặc ảnh xuất, không khôi phục game 2D. Nâng packager trước khi dời thư mục; tách CSS theo màn. | Chạm/kéo/xoay/zoom còn trúng vị trí; mất WebGL về Hôm nay an toàn. Kiểm MIME, tải asset, thời gian vào đảo và Safari thật; không đưa GLB tác giả vào bundle runtime. |

Bắt đầu bằng PR 1 và PR 2. Không đổi key lưu hay nâng schema chỉ vì chia module. Không chạy thử migration bằng dữ liệu của bé. Trước khi merge nhánh có auto-deploy: trên origin thử nghiệm, nhập v15 giả lập, ghi v16, reload, rồi kiểm bản rollback vẫn đọc được v16. Quay code về v15 có thể giữ byte nhưng khóa luồng chơi. Sau kiểm tra kỹ thuật mới pilot với phụ huynh đồng ý.
