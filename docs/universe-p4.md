# Vũ trụ lớp 2 · kiểm tra trước khi mở thử

**Phạm vi:** bản thử của Vườn Toán, tách khỏi tiến độ chính. Không đổi mặc định,
không chuyển sang schema 17 và không ghi thử vào D1 thật. Đây là quy trình để
người khác kiểm tra lại; không phải biên bản phê duyệt phát hành.

## Chơi từ lối vào bình thường

Chạy `npm start` để xem nhanh ở `http://localhost:4173`. Dùng dữ liệu giả.
Không mở bằng `file://`. Chỉ dùng một tham số `pilot`:

| Địa chỉ | Kỳ vọng |
| --- | --- |
| `/` | Đảo thường; không gắn La bàn thử nghiệm, không sửa nhật ký thử. |
| `/?view=camp` | Lối vào cũ Hôm nay. |
| `/?pilot=ga-gio` | [Ga Tàu Gió](wind-train-pilot.md) riêng, không phải vũ trụ. |
| `/?pilot=vu-tru` | Đảo → La bàn → 10 vùng, hai học kỳ, ôn, chuyến, xưởng và Góc phụ huynh. |
| `/?pilot=khac` hoặc `/?pilot=vu-tru&pilot=ga-gio` | Tắt cả hai bản thử. |

1. Chọn **La bàn → Khám phá 10 vùng**. Nhà và 10 bến nối thành các đường
   đi hai chiều. Chạm vật hoặc nút tương ứng, thử ba lần, đi sang bến bên
   cạnh rồi trở lại. Các cảnh nhỏ này dùng lại sân khấu 3D. Không phải thế
   giới địa hình vô hạn. Tham quan không tính điểm hay chiếm chỗ bản nháp.
2. Chọn **Thử có mẫu** hoặc **Làm tiếp** tại bến. Thử sai, xin gợi ý, rời việc,
   quay lại bằng La bàn, hoàn tác và sửa. Dùng Tab/Shift+Tab, Enter hoặc
   phím cách, Escape và màn hình cảm ứng; không cần màu hay tiếng để trả lời.
   Kiểm tra cùng URL, một canvas và không bật khu bài học 2D.
3. Chọn trực tiếp một học kỳ để mở từng bảng và bài. Mở **Góc phụ huynh**
   thử chữ lớn, giảm chuyển động, nhắc nghỉ và sao lưu. Ưu tiên giảm chuyển
   động của hệ điều hành ngay cả khi tùy chọn trên đảo tắt. Nhạc và âm thanh
   mặc định tắt. Nút **Nghe** trong nhiệm vụ chỉ dùng giọng Việt cục bộ;
   nếu thiếu giọng, nội dung vẫn ở trên màn hình. Đọc giờ, ví dụ 05:30 và
   19:30, không được đọc thành phép chia. Tắt nhạc khi đọc, khi ẩn trang
   không được tiếp tục phát giọng cũ.
4. Chặn tải một cảnh chưa mở, kiểm tra mốc cũ rồi thử lại sau khi có mạng.
   Chỉ cảnh đã nạp mới dùng được khi mất mạng. Nếu lỗi ở mô-đun lồng nhau
   ngay lúc mở La bàn, WebKit có thể giữ lỗi trong cache mô-đun: tải lại
   trang khi có mạng. Không tải lại giữa lúc đang ngoại tuyến. Mất WebGL thì
   kiểm tra màn phục hồi; không đòi giữ cùng context sau khi tải lại.

## Cách đếm và giới hạn sư phạm

- B01–36: 98 nhiệm vụ × 3 chế độ = 294 lượt; B37–75: 109 × 3 = 327.
  Tổng cộng 621 lượt theo bài, 200 cặp bài/mục tiêu, 53 mục tiêu khác nhau
  trên 14 bảng. Thêm 40 phép tính bảng và 3 chặng riêng = **664** đường đi.
  Không tính thêm ba ví dụ của bản thử đầu hoặc 84 bài cũ vào số trên.
- Một nhiệm vụ có mẫu, đã nhờ giúp, trùng dữ kiện hoặc tự sửa không được
  báo là tự làm mới. Thay bản nháp không xóa trợ giúp. Lần khác ở cùng mục
  tiêu chỉ được xét khi khác nhiệm vụ và dữ kiện; đối chiếu tối đa 96 bộ
  dữ kiện cũ mỗi mục tiêu. Lịch sử quá lớn hoặc không rõ thì không suy
  thêm kết quả tự làm từ lần thay đó.
- Bằng chứng vận dụng cần hai lần độc lập trước đó và lần khác cách ít nhất
  24 giờ, đổi cách biểu diễn thực sự. Hiện 7/53 mục tiêu có mô hình thứ hai
  (`nocarry`, `add1`, `add2`, `sub1`, `sub2`, `multmeaning`, `share`).
  Không lấy đổi màu hay đổi bài làm bằng chứng vận dụng cho 46 mục tiêu còn
  lại. Không diễn giải thành đã thuộc chương trình; cần giáo viên đối chiếu
  bộ sách, xem lời giải, phản ví dụ và nội dung từng bài.

## Bảo vệ tiến độ

- Hồ sơ thường dùng `vuontoan-v1` schema 16. Hộ Chiếu mã hóa và tệp hồ sơ
  thường **không** chứa dữ liệu bản thử. Nhật ký, xưởng và tùy chọn thử
  nằm ở các khóa độc lập theo đảo `world-1`…`world-3`. Không ghép ID các
  nhiệm vụ cũ 37–84 với HKII. Không xuất vị trí di chuyển hay giọng đọc.
- Trước khi thay dữ liệu, vào **La bàn → Góc phụ huynh → Bản sao trên máy**
  tải riêng **Nhật ký học** và **Vườn sáng tạo**. Tệp JSON này **không mã
  hóa**; giữ riêng trên thiết bị tin cậy, không đưa lên CI, issue hoặc chat.
  Chỉ phục hồi tệp đúng đảo; phần nhập có xác nhận thay thế, không trộn
  lịch sử hai máy. Tùy chọn hiển thị không đi theo tệp.
- Không dùng dữ liệu của trẻ khi diễn tập. Mở ba việc dở; thử việc thứ tư,
  hủy rồi thử lại có xác nhận. Ép đầy bộ nhớ, bỏ qua một lần ghi và sửa
  từ tab thứ hai. Không hiện gợi ý hay báo xong nếu không đọc lại được
  đúng mốc vừa ghi. Khi báo xung đột, dừng, giữ nguyên dữ liệu, đóng tab
  phụ và tải lại. Với tệp lạ, quá cỡ hay phiên bản tương lai, không xóa khóa
  hay ép giảm phiên bản để qua kiểm tra.

## Kiểm thử lặp lại

Dùng Node 24, Python 3.12 và phiên bản Playwright của CI. Chạy lần lượt từ
gốc repo; không khởi động đồng thời hai lệnh build cùng thư mục.

```sh
npm ci
npm run build
npm test
python3 -m pip install playwright==1.62.0
python3 -m playwright install --with-deps chromium webkit
python3 scripts/test-browser.py
ISLAND_BROWSER_ONLY=1 BROWSER_ENGINE=webkit python3 scripts/test-browser.py
```

- `npm test` phát lại 664 lượt ở tầng luật, có 207 lần thử sai, ba gợi ý,
  khôi phục và sửa ở các lượt có mẫu. Đây là mẫu seed tái lập, không phải
  mọi hoán vị của mọi đề. Xem riêng G01–G10 cho bài chuyển hàng.
- Hai lệnh trình duyệt chạy các bài thử từ Worker **đã đóng gói** ở loopback
  (GET, không có API/D1), đối chiếu byte và MIME với `dist/`. Các bài cũ
  vẫn dùng máy chủ tĩnh. Log phải ghi engine, SHA-256 gói và từng suite thực
  chạy. WebKit không có WebGL chỉ kiểm tra phục hồi, **không** tính là đạt
  3D. Buộc chạy đủ pilot bằng `UNIVERSE_ONLY=1`; thiếu WebGL sẽ báo lỗi.
- Chạy thêm ngân hàng thao tác DOM trước khi gửi duyệt, từng engine riêng:
  ```sh
  for engine in chromium webkit; do
    UNIVERSE_ONLY=1 UNIVERSE_BANK=1 BROWSER_ENGINE="$engine" \
      UNIVERSE_BANK_REPORT="/tmp/vuon-$engine.jsonl" python3 scripts/test-browser.py || exit 1
  done
  ```
  Một hồ sơ giả đi qua mọi menu, thử sai/sửa ở mỗi nhiệm vụ có mẫu, kiểm
  vị trí, lời giúp, phản hồi và nạp lại toàn bộ. Phần duyệt dùng kích hoạt
  DOM, không thay thế kiểm bằng ngón tay, bàn phím hoặc đọc màn hình. Không
  đưa báo cáo vào Git. Xem từng dòng `lessonRef`, `questId`, `objectiveId`,
  `seed`, `expected`, `counterexample`, `hints`, `worldEffect` và `result`.
- Chạy [đối chiếu v15/v16](release-roundtrip.md), không giả bằng cách đổi
  trường version. Dùng cùng giao thức, máy chủ và cổng cho A → B → A; đổi
  tên miền preview không chuyển localStorage. Với P2/P3, lưu mẫu ở nhánh cũ,
  chuyển cùng máy chủ sang bản mới, mở tiếp và ghi thêm. Quay về P3 phải
  đọc được; P2 gặp bài HKII chưa biết phải giữ nguyên bản gốc, không ghi đè.
  Trở lại P4 kiểm mốc, số lượt và nội dung. Không có chuyển đổi v17 ở đây.
- Xem thủ công Worker bằng `node scripts/serve-pilot-worker.mjs` sau
  `npm run build`. Mở URL được in kèm `/?pilot=vu-tru`. Mỗi lần khởi động
  dùng cổng ngẫu nhiên: để diễn tập đổi phiên bản hãy giữ một origin cố định
  bằng máy chủ tĩnh ở trên hoặc định tuyến trong context Playwright.

## Điều kiện chưa thể kết luận từ CI

- Sáu kích thước kiểm tự động: 360×640, 640×360, 390×844, 844×390, 768×1024,
  1280×800; thử thêm đồng hồ, lịch và nhóm đồ vật ở 320×568, 568×320, 360×640
  và 640×360. Ở mức mô phỏng chữ 200%, phím thao tác dàn lại; số trên hình
  bám theo đồng hồ hoặc ô lịch, có mô tả chữ lớn cuộn được. Kiểm 20 vòng
  Nhà → Ga → Cầu → Nhà, tài nguyên GL và
  vòng phát âm thanh giả lập. Đếm listener chọn lọc không phải chứng minh
  không rò bộ nhớ. Còn phải thử Firefox, Android tầm trung, Safari iPhone,
  iPad, desktop có bàn phím, VoiceOver, âm thanh thật và khóa máy.
- Thử mạng bằng `PILOT_COLD_RUNS=3 UNIVERSE_ONLY=1 python3 scripts/test-browser.py`.
  Hai lượt thử ở bản đầu P4 (afb52ef), Chromium 158 (360×640, DPR 3, GPU phần mềm, 10/2 Mbps,
  trễ 100 ms, không phông từ xa) ghi 413.687 byte nội dung cùng origin;
  5.659 / 7.138 / 6.659 ms và 3.132 / 3.012 / 3.245 ms từ mở đến chạm được
  La bàn. P75 theo hạng gần nhất là 7.138 ms và 3.245 ms; lượt đầu **vượt**
  mục tiêu 5 giây. Bao gồm chi phí tự động hóa trên máy chia sẻ; không phải
  kết quả máy thật. Đo lại 20 lần tải lạnh cả bản cũ và mới trên cùng Android,
  gồm mọi tài nguyên (≤2 MB nén). Cần ≥100 thao tác mỗi họ (p95 <100 ms đến
  phản hồi), 3 lượt di chuyển × 60 giây (≥30 fps) và vùng bấm 48×48 CSS px.
- Chỉ thử đồng bộ thật trên staging biệt lập có quyền, với dữ liệu giả.
  Diễn tập mã hóa với máy chủ giả không kiểm tra dịch vụ D1 thật. Chỉ quan
  sát bé sau khi gia đình đồng ý; phân biệt tìm nút, thao tác, hiểu toán,
  và làm lại hôm sau ở tình huống khác. Không tự thu dữ liệu sử dụng.

## Dừng và quay lui

Mất tiến độ, chấm sai, kẹt, lộ dữ liệu, quà trùng hoặc vượt ngân sách là lý
do **chưa mở rộng**. Dừng ghi ở lối bị lỗi, giữ nguyên bản gốc, sao lưu nếu
có thể. Mở lại `/` không có cờ trên cùng origin để dùng bản thường. Nếu
cần quay Worker, chỉ dùng bản đã kiểm tương thích đọc/ghi, không đưa v15
lên ghi đè v16. Kiểm lại đường thường, mở cờ lại, khôi phục JSON và Hộ Chiếu
trên mẫu giả. Ghi lỗi, phiên bản, thiết bị, bước lặp, bản sửa và kết quả
người khác kiểm lại. Không đổi mặc định trước khi duyệt. Đẩy lên `main` có
thể phát hành Worker thật; mở PR không phải quyền merge hay triển khai.
