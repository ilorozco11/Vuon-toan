# Thắp sáng Đảo Thỏ · Một trò, nhiều cách làm Toán

## Bản hiện tại

Đảo là nơi bắt đầu và quay lại sau bài. Hôm nay vẫn là đường tắt luyện tiếp khi máy không có WebGL. Không có chế độ chơi đảo 2D. Nhà Thỏ mở tuyến nhiệm vụ xây; các cột mốc và sổ nhiệm vụ dẫn vào bài cùng thế giới, còn phụ huynh ở màn riêng. Chỉ dùng nội dung và mô hình gốc.

Phản hồi khi bé tự làm đúng: thêm ván vào cầu, thắp ô đèn, thêm luống rau, lát gạch hình, xếp kiện hàng hoặc đặt cọc. Sau khi được trợ giúp, hiển thị lời giải bình thường nhưng không cộng ô tự làm. Hiệu ứng ngắn, không rung màn hình; chế độ giảm chuyển động chỉ làm nổi trạng thái cuối. Thành công trong phần xây/khám phá được lưu trước khi thông báo.

Một số bẫy cũ đã sửa: thứ tự hiển thị ổn định nhưng khác nhau theo câu ở bài chọn nhóm/tổng hoặc xếp thứ tự; giữ ID thật để reload không mất lựa chọn. Bài treo đèn cho treo theo bó 1/2/5 ở cành đang chọn, ngoài thao tác từng đèn. Nút Làm lại vẫn được giữ; không tự chọn bó đáp án.

## Ba nơi vừa có thử thách mới

1. **Cầu Mây:** ghép hai cặp ván khác nhau cùng độ dài; sau đó dùng độ dài cả cầu và hai nhịp đã biết để tìm phần thiếu. Chỉ đảo trật tự hai tấm không tính là cách thứ hai.
2. **Ga Gió:** chỉ đúng cặp toa bị đảo, giải thích hàng nào phải so, rồi xếp lại ba toa từ bé đến lớn.
3. **Chợ Nổi:** thử hai cách phối mệnh giá khi mua, rồi đổi vai người bán để tính và chọn đúng các tờ tiền thối. Đổi sang tờ khác cùng mệnh giá không tính là cách mới.

Mỗi lượt có một câu nổi bật nhiều bước và hai câu chuyển giao từ tuyến cũ. Qua màn vẫn theo luật 2/3 câu tự làm. Cảnh cầu, tàu hoặc thuyền chỉ đổi khi bé đã tự giải đúng câu nổi bật ở mốc tương ứng và qua lượt. Hiệu ứng chạy một lần; sau khi tải lại cảnh mới và huy hiệu còn, chuyển động không tua lại. Lưu giữ câu V1 đang dở, câu V2 mới và vị trí giữa bước.

## Ý tưởng thử tiếp

- **Vịnh Rùa:** từ tìm điểm đến chuyển sang tìm điểm xuất phát trên cùng tia số. **Đom Đóm:** so sánh hai cách chia nhóm, không tăng số chạm theo độ khó.
- **Hải đăng:** sáu ô đèn hiện tiến độ sáu vùng; nút nhận nhiệm vụ quay lại đúng nơi còn dở. Chỉ đo học bằng câu mới làm không gợi ý, không dùng đèn sáng hay badge thay bằng chứng.

## Kiểm chứng

Pilot người dùng nên quan sát bé tự đi tới mốc, hiểu thao tác và tự hoàn thành một bài. Sau 2–3 ngày đưa bài mới cùng kỹ năng không gợi ý; kết quả học không suy ra từ phút chơi hay số sao. Bố trí nút chính lớn, vùng chạm mục tiêu 44×44 CSS px khi có thể, kiểm tra điện thoại thật và fallback tới đường luyện nhanh.

Nguồn: [Minecraft Education: Toán](https://education.minecraft.net/en-us/resources/math), [IES: Dạy Toán tiểu học](https://ies.ed.gov/ncee/wwc/PracticeGuide/26), [IES: Ôn cách quãng](https://ies.ed.gov/ncee/wwc/PracticeGuide/1), [W3C: giảm chuyển động](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html), [W3C: vùng chạm](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html).
