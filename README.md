# Vườn Toán

SPA tiếng Việt cho bé học Toán 2 cả năm. 84 bài, gồm 36 bài theo mục lục Kết nối tri thức tập 1 và 48 bài bổ sung; tiến độ lưu tại trình duyệt. Triển khai bằng Worker ESM, mở app trực tiếp không cần mật khẩu đăng nhập. Mã Hộ Chiếu vẫn bảo vệ bản sao tiến độ riêng của bé.

## Vũ trụ lớp 2 (bản thử, mặc định tắt)

Sau khi chạy `npm start`, mở [La bàn](http://localhost:4173/?pilot=vu-tru) → **Khám phá 10 vùng** để ghé từng bến, hoặc chọn học kỳ I/II để học ngay trên đảo. Bản thử có **75 bài trên 14 bảng**; đây không phải 84 bài của hồ sơ cũ. Nhật ký và xưởng thử chỉ lưu riêng trên máy, không theo Hộ Chiếu. [Hướng dẫn thử, sao lưu, kiểm tra và quay lui](docs/universe-p4.md).

## Phát triển và kiểm tra

- `npm start`: trong môi trường portable, xem giao diện tại http://localhost:4173 (máy chủ tĩnh không có các API sao lưu/bưu thiếp).
- `npm run build`: tạo Worker chứa các tài nguyên từ `dist/` tại `build/server/index.js`.
- `npm test`: kiểm tra câu hỏi, hoạt động trực quan, tiến độ, truy cập trực tiếp và xác thực Hộ Chiếu; chạy build trước.
- `python tests/browser.py`: kiểm tra 60 mẫu tương tác bằng chạm, buổi học, các cấp sân chơi, đảo/xưởng, lưu/tiếp tục, sửa sai, sao lưu và bố cục ở iPad dọc/ngang cùng điện thoại. Cần máy chủ đang chạy, Python Playwright và Chromium.
- `python scripts/package-worker.py`: đóng gói `.openai/hosting.json` và `dist/server/index.js` tại gốc archive. Không đóng gói các tài nguyên học thành static public assets.

Đẩy đúng source commit trước khi save/deploy bằng Sites. Không cần secrets đăng nhập để mở app. Không ghi thông tin bí mật vào Git.

## Học tập

Ví dụ → 8 nhiệm vụ luyện tập (hai lượt 4) → 5 câu kiểm tra. Khởi động hằng ngày thêm 3 câu ôn. Mười họ hoạt động, mỗi họ 6 mẫu: khay chục, tia số, cửa hàng kg/l, hình học, đồng hồ/lịch, ghép số đến 1.000, cộng trừ đổi hàng, nhân chia theo nhóm, ví tiền Việt Nam và đồng hồ 15 phút. Luyện tự do ưu tiên 6 hoạt động chạm; bài học vẫn giữ nhịp 6 câu chọn + 2 hoạt động phù hợp chủ đề. Không lặp nguyên câu trong lượt và ưu tiên tránh 20 câu gần đây cùng kỹ năng.

Luyện tập sai lần đầu: gợi ý và thử lại; sai lần hai: lời giải từng bước, hoạt động trực quan có nút làm mẫu, tiếp đến một câu tương tự không tính điểm tự làm. Kiểm tra chấm câu đầu tiên, không mở gợi ý, đạt >=4/5 là đạt lượt thử tài; trạng thái kỹ năng cần bằng chứng qua nhiều ngày. 3 sao luyện tập, 5 sao kiểm tra chỉ tặng một lần mỗi bài; không mất sao khi nghỉ.

Mục lục đối chiếu: https://vietjack.com/toan-2-ket-noi/index.jsp . Sách nhà xuất bản: https://hanhtrangso.nxbgd.vn/sach-dien-tu/toan-2-tap-mot-10727 . Chưa xác minh sửa đổi riêng năm 2026–2027. Nội dung và hình tự biên soạn, không phải sản phẩm chính thức của nhà xuất bản.

## Dữ liệu và tương thích

Giữ khóa `vuontoan-v1`, hiện dùng schema 16. Chuyển từ v1–v15 giữ sao, kết quả, ngày học, sổ kỹ năng, đảo/xưởng và phiên hợp lệ đang dở. Đảo v4/v5 cùng phiên nhiệm vụ đảo cũ được chép vào `legacyIsland` (chỉ tải xuống làm kỷ niệm); đảo đang chơi luôn bắt đầu lại với ba thế giới trống và `rulesVersion: 2`. Không quy đổi vật liệu, nhiệm vụ hay đồ chơi cũ thành quyền mở mới. Nhập tệp chỉ tiếp tục phiên hợp lệ từ v14 trở lên hoặc phiên học kỳ đủ điều kiện; không nhập liên kết đồng bộ của thiết bị cũ.

Ghi bản cập nhật và bản kỷ niệm cùng một lần `localStorage.setItem`, không xóa bản cũ trước. Nếu không lưu được, chặn chơi với màn hình tải bản sao gốc/thử lưu lại; các sự kiện ẩn trang không ghi đè bản cũ. Nhập sao lưu cũng chỉ thay trạng thái trong RAM sau khi lưu thành công.

Sao lưu thiết bị chéo là tính năng chủ động trong Góc phụ huynh: Hộ Chiếu 130 bit sinh tại máy, tách khóa bằng HKDF và mã hóa AES-GCM trước khi gửi; máy chủ chỉ giữ ciphertext, verifier và ba revision gần nhất. Mã Hộ Chiếu thô không được gửi hoặc lưu trên máy chủ. Bưu thiếp đảo là bản chỉ đọc, không có tên/lời nhắn tự do và tự hết hạn sau 30 ngày. Ứng dụng không quảng cáo hay yêu cầu thông tin cá nhân. Không cam kết offline; kiểm thử Chromium mô phỏng iPad không thay thế thử trên Safari iPad vật lý.

## Đảo phát minh kỳ quặc

Ba thế giới riêng 24×24×10, 24 loại vật liệu, tám màu sơn và 12 đồ trang trí mở bằng toán. Loại đã mở được dùng không giới hạn. Bàn xây SVG nhìn chéo hỗ trợ chọn tầng, đặt/xóa/sơn/sao chép, xoay đồ vật, kéo góc nhìn, phóng/thu và xoay camera 90°. Chạm ô để xem trước, rồi bấm nút đặt; kéo không đặt nhầm khối. Có 30 bước hoàn tác/làm lại trong phiên, xác nhận khi xóa thế giới, xuất ảnh PNG và bản sao JSON.

Học kỳ I có 36 mốc theo Toán 2 Kết nối tri thức, tập 1. Mỗi lượt gồm ba dạng câu hỏi. Tự đúng ít nhất 2/3 câu giúp bé đạt mốc của bài. Hoàn thành ba bài trong một nhóm sẽ mở phần thưởng nhiệm vụ tương ứng. Câu đã hiển thị được ghi theo hồ sơ, kể cả khi trả lời sai hoặc thoát giữa lượt. Khi một dạng hết câu mới, bé có thể chọn ôn lại dạng đó để đạt mốc. Các dạng còn lại vẫn ưu tiên câu mới.

Cát, cát đỏ và sỏi rơi xuống khi mất điểm đỡ. Chạm hai khối nước và dung nham vào nhau để tạo đá núi lửa. Dùng công cụ Chọn trên TNT rồi bấm Kích nổ để phá các khối xây chung mặt. Bé có thể hoàn tác cả lần nổ và các khối rơi trong một bước.

| Nhiệm vụ | Phần thưởng |
|---|---|
| 1 | Cỏ, lá, rêu, đất phủ tuyết, cây, hoa và tám màu sơn |
| 2 | Bến bóng bay |
| 3 | Gỗ, ván sồi, ván bạch dương, kính, cửa, cửa sổ |
| 4 | Máy phun cầu vồng |
| 5 | Đất, cát, cát đỏ, đất sét, hàng rào, cờ |
| 6 | Nấm âm nhạc |
| 7 | Đá, sỏi, đá cuội, đá sa thạch, bàn, ghế |
| 8 | Cặp cổng |
| 9 | Gạch, quặng than, quặng sắt, TNT, đèn, biển hình |
| 10 | Bệ nhún |
| 11 | Nước, dung nham, đá núi lửa, đá phát sáng, đám mây, hộp quà |
| 12 | Robot làm bánh |

`buildAccess` suy ra `{materials, decor, toys}` từ chuỗi nhiệm vụ đạt thuộc luật hiện tại. `editWorld`, `undoEdit`, `redoEdit` đều nhận quyền này và từ chối công trình có vật liệu bị khóa trước khi thay dữ liệu. Không còn số dư khối trong đảo mới. `recordMission` yêu cầu phiên có đúng mã luật và trả `{passed, newRewards}`. Phiên nhiệm vụ cũ không được tiếp tục cấp thưởng.

Chạm hai đồ chơi để nối một đường có hướng. Mỗi món có một đầu ra; xóa một món dọn các liên kết tới/từ món đó. Cổng được đặt/xóa thành cặp nguyên tử và chạy tiếp từ cửa ra. Chạy thử duyệt mỗi món tối đa một lần, dừng khi gặp vòng hoặc hết đường, không sửa công trình. Rời màn hình hoặc ẩn tab dừng hiệu ứng/âm thanh. Mặc định tắt âm, hỗ trợ prefers-reduced-motion. Tối đa 24 đồ chơi (mỗi đầu cổng tính một món), 256 đồ vật cả trang trí mỗi thế giới.

24 lời mời sáng tạo không có đáp án bắt buộc; ba gợi ý mỗi ngày được chọn ổn định theo ngày địa phương. Bé xem được mọi phần thưởng, nhưng phải mở khối đầu tiên bằng nhiệm vụ 1 trước khi xây. Dữ liệu lưu sau thao tác; nếu hết bộ nhớ, giữ bản dựng trong RAM và đưa nút xuất tiến độ trực tiếp. Nhập sao lưu v1–v7 giới hạn 2 MB; bản kỷ niệm đi cùng bản sao v6 và không được đưa vào bàn xây.

`npm test` gồm kiểm thử logic, chuyển dữ liệu, xác thực bản sao, chuỗi đồ chơi và DOM/event qua LinkeDOM (không kiểm tra bố cục trình duyệt). Các kiểm thử Playwright có thể dùng `BASE_URL` để trỏ tới máy chủ đã được môi trường cho phép; không tự khởi động máy chủ. Khi môi trường Sites managed thiếu công cụ browser/preview, bỏ qua browser QA và ghi rõ giới hạn; không thay thế bằng máy chủ riêng.

## Truy cập app

Worker trả app và tài nguyên trực tiếp, không yêu cầu mật khẩu hoặc cookie. Phản hồi gửi `no-store`. Đường dẫn `/login` và `/logout` cũ chuyển về trang chủ và xóa cookie cũ. API ghi yêu cầu cùng origin; bản sao mã hóa vẫn cần mã Hộ Chiếu riêng. Việc bỏ cổng đăng nhập không thay đổi tiến độ trên thiết bị. API ghi có hạn mức D1 dùng chung (300 lần/giờ toàn dịch vụ, 30 lần/10 phút mỗi IP) và ngân sách dữ liệu 64 MiB, tính cả lịch sử. Khi chạm hạn mức, app vẫn mở và cho xuất tiến độ trên máy. Chi tiết trong [hướng dẫn phát hành](docs/stability-release.md#public-api-abuse-controls).

## Hành trình phá đảo — phiên bản dữ liệu 3

`dist/quests.js` bổ sung 6 thế giới (5 hoạt động trực quan và Thám tử con số), mỗi thế giới 3 cấp độ × 4 chặng = 72 chặng. Mỗi chặng có 6 nhiệm vụ chia thành 2 lượt 3; dữ kiện sinh mới theo giới hạn cấp độ. Một lượt đi hết bản đồ có 432 vị trí nhiệm vụ, không phải 432 câu cố định. Không lặp nguyên câu trong chặng; ưu tiên tránh 20 câu gần đây của cùng kỹ năng. 36 bài ban đầu và chế độ luyện tự do vẫn có sẵn, cùng 48 bài bổ sung.

Mỗi chặng nhận 1 sao khi hoàn thành, 2 sao khi tự làm đúng 4–5 câu và 3 sao khi đúng 6 câu. Chỉ mở chặng tiếp theo khi tất cả chặng trước cùng thế giới đạt ít nhất 4/6. Gợi ý, thử lại hoặc câu chữa lỗi không được tính là tự làm đúng. Sao chặng tính theo thành tích tốt nhất, không cộng lặp khi tải lại/chơi lại. Hoàn thành 12 chặng nhận huy hiệu thế giới. Điểm chặng không thay đổi điểm kiểm tra bài học.

## Phân cấp câu hỏi và chạm chọn

Mọi câu hỏi toán đều trả lời bằng chạm, không dùng ô nhập số. Cấp 1 (Khởi đầu) có 3 đáp án, cấp 2–3 có 4; câu nhị phân giữ 2. Các hoạt động khay chục/đếm cạnh cũng dùng nút chọn số. Sân chơi có 4 câu chọn + 2 hoạt động mỗi chặng, riêng Thám tử là 6 câu chọn. Cấp 1 nhận biết/tính trực tiếp; cấp 2 vận dụng một bước; cấp 3 mới có số bị che, quy luật, nhiều bước, đo từ vạch khác 0 và thời gian trôi qua. Ba vùng đảo tương ứng ba mức. Bài học/kiểm tra và luyện tự do dùng kiến thức cơ bản theo đúng chủ đề bài.

question-policy.js quản lý lựa chọn, learning-session.js chuyển câu nhập số cũ sang chọn và đơn giản hóa câu chưa làm vượt cấp. Câu đã chấm, điểm, vật liệu, sao và mã chặng giữ nguyên. policyVersion trên câu hỏi bảo đảm chỉ chuyển một lần; schema lưu trữ hiện là 16.


## Chữ to mặc định

Toàn ứng dụng dùng thang chữ chung trong `dist/style.css`: nội dung 20px, nhãn tối thiểu 18px, tiêu đề thẻ 24px, câu hỏi 26–28px, đáp án 32px và tiêu đề trang 32–36px. Cổng vào dùng cùng mức chữ, giữ nguyên xác thực. Các cỡ chữ nhỏ trong quy tắc cũ và breakpoint đã chuyển sang biến CSS; không có tùy chọn cần bật.

Bảng chọn khối chuyển xuống dưới bàn xây ở màn hình ≤1440px. Công cụ, tab và thẻ tự xuống dòng; nhãn và hướng dẫn camera ở ngoài SVG. Lịch và hình toán giữ kích thước chữ, cuộn bên trong khi thiếu chỗ. Thanh điều hướng dùng tên ngắn kèm tên đầy đủ cho trình đọc màn hình; ResizeObserver chừa khoảng cuối trang theo chiều cao thanh thực tế, kể cả khi phóng to chữ. Thang chữ này dùng xuyên suốt cả nhiệm vụ và các màn hình mở khóa.


## Xưởng máy kỳ quặc — dữ liệu phiên bản 7

Tab Xưởng máy trong đảo điều khiển trực tiếp đồ chơi đã mở và đặt trên đảo. Mỗi đảo giữ một chương trình, tối đa 12 thẻ tính cả thẻ con: Bật đồ chơi, Chờ, Lặp, Lặp phép nhân/chia và Chuỗi nối theo dây trên đảo. Không lồng vòng lặp; bộ mô phỏng giới hạn 32 bước sau mở rộng và yêu cầu ít nhất một bước Bật. Chạm để thêm/sửa, lên/xuống để đổi thứ tự; 30 bước hoàn tác/làm lại thẻ trong phiên. Chương trình có vật đã xóa được giữ để sửa, nhưng không được chạy.

Tự trả lời đúng ngay 3 câu, không gợi ý và không phải câu sửa sai, nhận 1 pin. Bài học, ôn tập, kiểm tra, sân chơi và nhiệm vụ đảo cùng đóng góp; một bài ghép đôi hoặc thao tác tương tác hoàn chỉnh chỉ tính một câu. `pinCredited` của câu hiện tại được lưu cùng đáp án, pin và số dư, ngăn nhận trùng khi chạm lại/tải lại. Điểm hoặc câu đã chấm trước cập nhật không chuyển thành pin. Mỗi câu mới đặt lại dấu nhận thưởng; phần dư 0–2 được giữ qua các buổi học.

Xem trước miễn phí hiển thị thứ tự và số lần bật từng đồ chơi. Chạy phép màu dùng 1 pin. `startRun` kiểm tra chương trình rồi tạo bản chụp thế giới và chương trình; ứng dụng chỉ bắt đầu hoạt cảnh sau khi lưu thành công cả khoản trừ pin và lượt chạy. Mỗi bước lưu vị trí trước khi hiển thị. Tạm dừng, đi từng bước hoặc tiếp tục sau tải lại không trừ thêm; rời màn hình/ẩn tab tự tạm dừng. Kết thúc lượt dở yêu cầu xác nhận, không hoàn pin. Mô phỏng dùng bản chụp, không sửa công trình hoặc cấu hình máy, không chạy theo đường nối cũ.

30 đơn đặt máy gồm 24 đơn cổ điển và 6 đơn yêu cầu dùng Lặp phép nhân/chia. Chấm chuỗi bước Bật bỏ qua thẻ Chờ nhưng kiểm tra đúng loại phép lặp ở đơn toán. Thiếu máy đã mở thì hướng dẫn đặt máy; máy chưa mở dẫn tới nhiệm vụ đảo tiếp theo. Chỉ đơn hoàn thành lần đầu tăng bộ sưu tập. Mốc 1/3/6/10/15/24 đơn mở sáu màn kết thúc; hiệu ứng không cấp quyền xây mới.

`workshop.js` là logic thuần: kiểm tra chương trình, mô phỏng, chấm đơn, nạp pin và chuyển trạng thái lượt. `workshop-ui.js` phụ trách thẻ, sân khấu, âm thanh và thời gian chạy. `state.workshop` gồm pins, remainder, programs/orders theo ba world ID, completed, effect và run. V6 lên V7 giữ nguyên đảo mới, bản kỷ niệm và phiên học; thêm xưởng trống với 0 pin. V1–V5 vẫn đi qua chuyển đổi đảo riêng. Sao lưu V7 giữ lượt đã trả pin và cho tiếp tục ở trạng thái tạm dừng; kiểm tra toàn bộ bản chụp, quyền mở, chương trình và vị trí bước trước khi nhập.

Chữ/nút theo thang lớn hiện có; iPad và điện thoại đặt sân khấu phía trên thẻ. Âm thanh theo nút chung, giảm chuyển động dùng trạng thái tĩnh, sau khoảng 15 phút tương tác hiện nhắc nghỉ và nút lưu. Kiểm thử logic/DOM bao gồm cả 30 đơn, sáu hiệu ứng, dữ liệu cũ, mọi nguồn câu học, pin, lưu thất bại, tiếp tục lượt, giới hạn lặp, tham chiếu bị xóa và bảo toàn công trình. Kiểm thử DOM không thay thế kiểm tra bố cục Safari/iPad.


## Rà soát cả năm — phiên bản dữ liệu 8

- `dist/grade2-catalog.js`: 48 bài tự biên soạn bổ sung. `grade2-questions.js`: 144 nhánh bài tập có dữ kiện biến đổi, cùng 4 nhánh hình học củng cố. Tổng 84 bài; 57 kỹ năng cốt lõi và 12 kỹ năng mở rộng trong bản đồ (loại các bài ôn tổng hợp và bài trùng kỹ năng).
- `dist/curriculum.js`: chuyến khám phá 6 câu, ưu tiên tối đa hai kỹ năng đang yếu, một kỹ năng đến hạn ôn và tối đa một kỹ năng chưa thử; mỗi chuyến tối đa ba kỹ năng. Mức 1 tối đa 3 đáp án, mức 2–3 tối đa 4; bài ô bí mật, hai dấu tính và mở rộng tối thiểu mức 3.
- `curriculum-ui.js`: bản đồ cả năm, lọc kỹ năng cần ôn/chưa khám phá/mở rộng và lọc chủ đề. Có lối vào từ trang chủ, bản đồ, sân chơi và góc phụ huynh. Lượt 6 câu cũng nạp pin theo quy tắc cũ, không tự mở vật liệu đảo.
- `learning.skills` giữ tối đa 10 mẫu gần đây mỗi kỹ năng. Lần trả lời đầu mới được ghi, sai hoặc dùng gợi ý không thành tự đúng; câu sửa sai không ghi. Không ghi trùng cùng đề, đáp án và dữ kiện trong cùng ngày khi mẫu còn trong cửa sổ. “Vững qua ôn lại” cần >=8 mẫu, >=80% tự đúng, ít nhất 2 ngày có câu tự đúng; đây không phải chứng nhận thành thạo mọi dạng đề.
- Migration v7 → v8 giữ nguyên kết quả, sao, đảo, xưởng, ví pin và phiên đang dở; chỉ thêm sổ kỹ năng trống. Sao lưu chấp nhận các bài 1–84 và xác thực sổ kỹ năng. Không lấy dữ liệu cũ để tự hoàn thành mảng mới.
- [Ma trận kiến thức, tài liệu đối chiếu và giới hạn thực hành](docs/grade2-coverage.md).
- Kiểm thử thêm: 12.960 câu được sinh với hạt giống cố định; kiểm tra đáp án toán học, lựa chọn, giới hạn nhớ/đổi một lượt, cấp độ, bộ luyện không lặp; mô hình tiến độ và tương tác DOM của bài mới, chơi 6 câu, tải lại và sao lưu. DOM không thay thế kiểm tra bố cục Safari/iPad. Môi trường managed hiện không có `cua_repl.js`, nên không chạy trình duyệt theo quy định Sites.


## Deploy Cloudflare Workers

- Worker: `vuon-toan`, account `ndung-trn`.
- URL: https://vuon-toan.ndung-trn.workers.dev
- Cấu hình deploy qua REST API: `cloudflare.deploy.json`; entrypoint build là `build/server/index.js` (số assets được báo khi build, truy cập trực tiếp).
- Không cần `SITE_PASSWORD` hoặc `SESSION_SECRET`; các secret cũ được giữ nguyên khi deploy nhưng không còn được sử dụng.
- Logs bật; traces lấy mẫu 10%; preview URL tắt.

### Tự động phát hành khi merge vào main

Đặt secret `CLOUDFLARE_API_TOKEN` trong GitHub → Settings → Secrets and variables → Actions của repo. Token cần quyền cập nhật Worker `vuon-toan` và truy vấn D1 để script kiểm tra schema trên account trong `cloudflare.deploy.json`.

Khi một PR được merge, sự kiện push trên `main` chạy build và kiểm thử Node, Chromium, WebKit. Job `Deploy Cloudflare Worker` tải artifact `worker-<commit SHA>` đã kiểm thử và phát hành lên Worker hiện có. Các lượt PR chỉ chạy CI. Xem kết quả trong Actions → Build and test. Nếu deploy lỗi do token hoặc cấu hình, sửa nguyên nhân rồi chọn **Re-run failed jobs** cho commit hiện tại của `main`.

### Deploy thủ công Worker đã setup

Cung cấp `CLOUDFLARE_API_TOKEN` qua secret store của shell/CI, giới hạn quyền Workers Scripts Edit trên đúng account trong config. Chạy:

```sh
npm ci
npm run deploy:cloudflare
```

Lệnh build, chạy tests rồi upload qua Cloudflare API; bảo toàn secret và D1 binding hiện có. Script dừng nếu Worker chưa tồn tại, chưa bind D1 tên `VUON_DB` hoặc thiếu bảng sao lưu/bưu thiếp. Cần áp dụng `migrations/0001_vaults.sql` và `migrations/0003_public_api_limits.sql` trước khi phát hành. Script kiểm tra bảng hạn mức và các trigger tính dung lượng.

Sau deploy, kiểm tra app mở trực tiếp trong cửa sổ ẩn danh, trả lời một câu, reload/resume, đảo/xưởng và Hộ Chiếu. Đổi hostname không tự chuyển localStorage; nếu có tiến độ trên site cũ, xuất bản sao ở đó rồi nhập trên URL mới.

Các bug đã review vẫn theo dõi ở issues #1–#6; cấu hình deploy này không sửa các bug đó.

### Bản sửa độ ổn định

Xem [quy trình kiểm thử và phát hành](docs/stability-release.md). Migration `0002_login_attempts.sql` là lịch sử của cổng đăng nhập đã bỏ; không còn cần cho bản mới. Chạy toàn bộ browser suite bằng `python3 scripts/test-browser.py`; script tự quản lý server local. Khi mở nhiều tab, chỉ một tab giữ quyền sửa tiến độ; các tab còn lại có thể tải bản nháp và mở lại sau khi đóng tab đang học.
