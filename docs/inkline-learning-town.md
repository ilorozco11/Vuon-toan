# Thị trấn học toán 3D: bài học thiết kế từ Inkline Town

Nguồn tham khảo: [Inkline Town, a25c36d](https://github.com/SandroMaglione/inkline-town/tree/a25c36de142457239a856753424bc0f6af2c95a3), [thiết kế mô phỏng](https://github.com/SandroMaglione/inkline-town/blob/a25c36de142457239a856753424bc0f6af2c95a3/DEVELOPMENT.md). Bản tích hợp dùng mã và hình khối tự dựng, không dùng tên/biểu trưng của dự án nguồn.

| Hệ thống tham khảo | Quyết định cho Vườn Toán |
| --- | --- |
| Camera trực giao, hình khối sáng, cạnh mực và địa danh | Giữ camera điều hướng đã có, thêm phong cách nét mực vào vũ trụ thử nghiệm. Giữ hình dáng/nhãn riêng của các khu và tương phản để bé không phải phân biệt chỉ bằng màu. |
| ECS, mô phỏng cố định và kết xuất tách lớp | Chỉ mượn ranh giới kiến trúc, không thêm Ritmo hoặc Pixi. Tính hình ảnh thị trấn từ bản ghi học đã lưu; renderer không có quyền chấm bài, cấp thưởng hay ghi tiến độ. |
| Chuyến hàng, các tầng xây dựng | Minh họa đội xây dựng hoặc phương tiện và trạng thái của từng khu. Không phát sinh tiền tệ, hỏng công trình, hạn giờ, lịch buộc quay lại hoặc tụt cấp. |
| Tương tác chạm có bước xem trước | Giữ thao tác dễ hiểu đã có và kiểm tra không kích hoạt khi kéo/hủy; không đưa trình xây thị trấn mới vào giữa câu toán. Giữ nút rõ, dùng được với bàn phím, và lựa chọn bài trong luồng hiện tại. |
| Replay và thử nghiệm điện thoại | Dùng dữ liệu tổng hợp để kiểm tra sai → sửa đúng → lưu → cửa sổ mới. Giảm chuyển động giữ cùng thông tin nhưng không bắt buộc chạy hoạt ảnh. Không xuất tiến độ trẻ em hoặc chia sẻ công khai. |

## Ranh giới ra mắt

- Chỉ tích hợp vào `?pilot=vu-tru`; trang mặc định và sandbox xây đảo không chuyển sang phong cách mới.
- Không đổi ID, yêu cầu hoặc giới hạn của 75 bài Toán lớp 2, không thêm schema, điểm thưởng, phụ thuộc runtime hoặc ghi D1.
- Hoàn thành một nhiệm vụ thuộc bài không đồng nghĩa đã thành thạo bài. Tiến độ thị trấn chỉ có ý nghĩa minh họa.
- Trước khi coi là sẵn sàng lên web: kiểm tra luồng ga trên Chromium/WebKit; kiểm tra riêng iPhone Safari/Android, hỗ trợ giảm chuyển động, tải lại không nhân đôi, bàn phím và thao tác chạm. Không dùng bài học hoặc hồ sơ thật để test.
