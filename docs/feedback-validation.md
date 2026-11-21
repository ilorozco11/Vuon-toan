# Kiểm thử cải tiến theo phản hồi

Báo cáo dựa trên câu đủ điều kiện trong hôm nay và sáu ngày trước, tính theo ngày địa phương. Lịch sử bắt đầu từ khi nâng cấp, không suy đoán từ điểm cũ; giữ tối đa 14 ngày. Cùng câu cùng ngày chỉ tính một lần, kể cả đổi thứ tự đáp án. Lần tự thử đầu tiên mới tính tỷ lệ; gợi ý, sửa sau sai, câu sửa sai tương tự, ghép đôi và chơi gia đình không tạo kết luận độc lập. Một kỹ năng cần ít nhất 5 lần tự thử ở 2 ngày; mạnh từ 80%, cần ôn dưới 60%. Sao lưu JSON tối đa 2 MB khi nhập, sao lưu mã hóa tối đa 512 KB; app cảnh báo thay vì cắt dữ liệu.

## Pilot chưa thực hiện

Mời 5 gia đình có bé lớp 2, quan sát riêng không hướng dẫn: mở app, tìm việc hôm nay, bắt đầu và hoàn thành 6 câu, dùng hướng dẫn và đọc đề, rồi để phụ huynh tìm việc luyện tiếp. Ghi thời gian, điểm vướng và lời nói của người tham gia, không thu thông tin cá nhân. Mục tiêu: ít nhất 4/5 bé tìm, bắt đầu và hoàn thành không cần hướng dẫn; ít nhất 4/5 phụ huynh xác định được việc luyện tiếp. Kiểm tra Safari/iPad và iPhone thật, loa/giọng tiếng Việt, mất mạng, đóng/mở app và sao lưu trước phát hành. Chromium giả lập không thay thế các bước này.

## Nghiệm thu Đảo trên thiết bị thật — chưa thực hiện

Ghi ngày, phiên bản bản dựng, mẫu máy, phiên bản hệ điều hành/trình duyệt và hướng màn hình cho từng lượt. Dùng dữ liệu thử có bản sao, không dùng công trình duy nhất của bé.

- Trên iPhone và iPad thật với Safari, thử dọc và ngang: chọn vật liệu; xây theo mặt đất, mặt trên và mặt bên; xoay đủ bốn góc; kiểm tra tầng 1–6, mép đảo và ô đã có vật. Đối chiếu preview với khối được đặt.
- Kéo một ngón, chụm hai ngón, chạm HUD, đóng bảng, chuyển ứng dụng và hủy cử chỉ; xác nhận không phát sinh thay đổi ngoài ý muốn. Kiểm tra Hoàn tác, Làm lại, về giữa, VoiceOver/focus, giảm chuyển động, âm thanh và vùng an toàn.
- Mở món khóa, hoàn thành nhiệm vụ hợp lệ, quay lại cùng đảo/góc nhìn; kiểm tra thưởng và trạng thái lưu. Thử chạy miễn phí, bắt đầu và tiếp tục lượt Xưởng đang dở; xác nhận pin chỉ trừ một lần. Kiểm tra nhập bản sao cũ và lỗi lưu trong môi trường thử.
- Với cùng thiết bị và công trình thử đã ghi số khối, ghi thời gian phản hồi từ thả tay đến phản hồi hiển thị và FPS khi kéo/zoom bằng công cụ đo hoặc video có thời gian/khung hình. Lặp ít nhất 10 thao tác và ghi kết quả từng lần, công cụ, điều kiện và kết luận so với mục tiêu dưới 100 ms và tối thiểu 30 fps. Không dùng kết quả máy phát triển làm kết quả của thiết bị thật.
- Mời 5 bé thử riêng sau hướng dẫn ngắn: tự chọn vật liệu, xây 3 khối, gỡ 1 khối, hoàn tác và về giữa. Ghi số bé hoàn thành không cần trợ giúp, bước vướng và loại trợ giúp; mục tiêu là 4/5. Không ghi thông tin nhận dạng của trẻ.

Chưa có kết quả cho các bước trên. Chỉ đánh dấu đạt khi đã ghi bằng chứng thực tế; kiểm tra WebKit trên Linux không thay thế Safari thiết bị thật.
