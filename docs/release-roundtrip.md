# Kiểm tra nâng cấp và quay lui trên cùng một trình duyệt

Chạy trước khi đổi cơ chế lưu, định dạng bài tập hoặc phát hành. Đây là phép thử
bổ sung cho `npm test` và `python3 scripts/test-browser.py`, không thay thế hai bộ
đó. Dùng **mã nguồn thật của cả hai phiên bản cũ**; không đổi số phiên bản trên
một JSON mới để giả lập chuyển đổi.

## Cách chạy

Từ checkout của bản cần kiểm tra, chuẩn bị hai thư mục chỉ chứa `dist/` từ lịch sử
Git (ví dụ cho lần refactor PR #34). Cần Node 24, Python, Playwright, Chromium và WebKit
giống cấu hình CI. Kiểm tra các SHA tồn tại trong bản Git cục bộ trước khi chạy.

```sh
set -eu
v15=$(mktemp -d)
v16=$(mktemp -d)
git archive 54075987c4e3a7fc8585ed8c00ce3ac96c40fd63 dist | tar -x -C "$v15"
git archive fd3d17f6a5deee17ca1f249f8a251d353174d9a1 dist | tar -x -C "$v16"
node tests/release-equivalence.mjs --v15 "$v15" --rollback "$v16"
for engine in chromium webkit; do
  python3 tests/release-roundtrip.py --v15 "$v15" --rollback "$v16" --engine "$engine"
done
```

Có thể chỉ định `--candidate /đường/dẫn/checkout` hoặc đường dẫn trình duyệt
bằng `CHROMIUM_PATH`, `WEBKIT_PATH`. Playwright nạp tệp tại chỗ, dùng chung
origin và bộ nhớ giữa các lần mở trang trong một ngữ cảnh mới. Không dùng dữ liệu
của bé. Mọi kết nối ngoài đều bị chặn; API sao lưu được giả lập, còn thao tác mã hóa
và giải mã chạy thật trong trình duyệt.

## Kiểm tra trên CI

Trong hai job trình duyệt, `bash tests/prepare-releases.sh` tải đúng hai commit
ở trên và kiểm tra mã cây Git của từng thư mục `dist/`. Không dùng dữ liệu thật
hay thông tin đăng nhập ứng dụng. Job Chromium chạy thêm phép đối chiếu nội dung
bằng Node 24. Cả Chromium và WebKit chạy `release-roundtrip.py` và bộ giao diện
học trên điện thoại; Chromium kiểm tra thêm bản nháp khi xây. Kiểm tra quay lui
yêu cầu WebGL thật hoặc render bằng phần mềm, không coi màn hình khôi phục khi
thiếu WebGL là đã kiểm tra trò chơi.

Bản v15 là mốc trên main. Mốc v16 trước refactor có trong lịch sử nhánh PR #34.
Nếu dự định squash hoặc xóa nhánh, cần giữ commit v16 bằng tag bền vững trước
khi dọn lịch sử. Nếu không tải được một mốc, CI dừng thay vì tự thay bằng bản
mới. Không dùng SHA của bản sao cục bộ nếu SHA khác GitHub.

## Đối chiếu nội dung khi refactor

`release-equivalence.mjs` cấp cùng dãy số giả ngẫu nhiên cho hai bản v16 độc lập.
Nó kiểm tra:

- 1.152 biến thể nhiệm vụ đang học ở v15 sau khi nâng cấp và nạp lại.
- 720 hoạt động, 1.392 thẻ khám phá, 576 bộ câu hỏi theo chặng, 432 lượt nhiệm vụ.
- Gợi ý, đáp án mẫu, chấm điểm và chuỗi HTML của trạng thái đầu/cuối, cả chế độ dã ngoại.
- Mở khóa, làm sai, hoàn thành và chơi lại toàn bộ 36 nhiệm vụ, gồm phần thưởng.

Thẻ mới được phép thêm `contentVersion` nếu bằng `policyVersion`. Không bỏ qua
khác biệt nào khác trong đầu ra được so sánh. Phép thử phát hiện thay đổi so với
mốc refactor, không chứng minh bản cũ đúng về sư phạm hay giao diện y hệt theo
pixel. Khi **chủ động** đổi nội dung hoặc HTML, kiểm tra chênh lệch rồi cập nhật mốc
so sánh riêng; không vì thế đổi luôn mốc kiểm tra quay lui dữ liệu.

## Điều kiện đạt

| Kịch bản | Mốc bắt buộc |
| --- | --- |
| v15 → bản mới, hết dung lượng | Giữ nguyên từng byte, tải được tệp gốc, thử lại thành công khi cấp lại dung lượng. |
| Bài đang làm, hai thẻ | Thẻ thứ hai chỉ đọc. Đổi sang v16 cũ sau khi trả lời rồi quay lại bản mới, vẫn đúng câu. Khi hết chỗ ở bước nhận thưởng, thử lại chỉ được ghi một lần. |
| Hạ xuống v15 | Chỉ đọc, không thay đổi bản lưu v16. **Không dùng v15 làm bản quay lui để chơi tiếp**. |
| Bài Ga Gió | Cả lượt v15, lượt v16 và lượt mới mở từ bản đồ đều giữ thao tác dở khi chuyển bản. |
| Đảo đã hoàn thành | Đủ 24 nhiệm vụ, 3 huy hiệu và hải đăng; focus bàn phím, chạm xây, giảm chuyển động, khối cũ và mới còn sau quay lui. |
| Hộ Chiếu | Thiếu bản sao hoặc mất bản lịch sử không ghi dữ liệu. Hộ Chiếu chưa xác minh phải hỏi trước khi ghi đè kể cả khi trùng số phiên bản. Hủy không thay đổi tiến độ; xác nhận tải được bản dự phòng, khôi phục được bản mã hóa và v16 cũ mở được. |

Không kết luận đã thử trên Safari iPhone hay cơ sở dữ liệu thật từ kết quả này.
Nếu máy không có WebGL, cần chạy lại trên máy có WebGL; không bỏ qua phần đảo.
