# Vũ trụ Hạt Mầm · P1 — Ga Tàu Gió

**Phạm vi:** một chuyến tàu thử nghiệm trong đảo 3D, mở bằng `/?pilot=ga-gio`. Đây là tiêu chí nghiệm thu, không phải báo cáo đã vượt kiểm thử. Không thay trang mặc định, không phát hành lên tên miền chính.

**Câu hỏi cần kiểm chứng:** Bé có thể làm phép cộng có nhớ bằng cách xếp hàng lên tàu, tự sửa khi thiếu hàng và hiểu vì sao thêm được một chục, mà không rời đảo không?

## 1. Việc của bé

Bài 19, kỹ năng `add1` trong [nội dung lớp 2](../dist/content.js): cộng số có hai chữ số với số có một chữ số, có nhớ. Một thùng lẻ là **một đơn vị**. Một bó gồm đúng **mười thùng**. Thay đổi cách xếp không làm thay đổi số thùng.

| Cảnh | Thao tác của bé | Điều cần thấy hoặc nghe |
|---|---|---|
| Đến ga | Chọn chuyến hàng tại Ga Tàu Gió. | “Toa có 47 thùng. Giúp mình chở thêm 8 thùng ở bến nhé!” Trên toa có 4 bó và 7 thùng lẻ, ở bến có 8 thùng. |
| Xếp hàng | Chạm một thùng hoặc dùng nút xếp hàng tương đương. | Một thùng rời bến, thêm đúng một thùng trên toa. Bé phân biệt được thùng chưa chuyển, thùng lẻ và bó chục, kể cả khi tắt màu hoặc âm thanh. |
| Gom bó | Khi có ít nhất 10 thùng lẻ, bé chọn gom. | Đúng 10 thùng lẻ đổi thành 1 bó ngay trên toa. Số thùng ở bến không đổi. “Mười thùng thành một bó. Số thùng vẫn vậy!” |
| Cho tàu đi | Xếp nốt hàng nếu còn. Khi đã gom và bến trống, bé thổi còi. | Tín hiệu khởi hành và cờ ga xuất hiện sau khi lưu thành công. “5 bó là 50 thùng. Thêm 5 thùng lẻ là 55. Vậy 47 + 8 = 55.” |
| Trở lại đảo | Rời ga khi đang làm hoặc đã xong. | Hành trình và công trình cũ còn nguyên. Khi quay lại, bé thấy đúng phần việc còn dở hoặc cờ của chuyến đã hoàn thành. |

Lời trên là mẫu, có thể rút ngắn. Mỗi thời điểm chỉ làm nổi bật một việc chính, nhưng **không ép một cách giải**. Không cho sẵn tổng đích để bé đếm nút, không yêu cầu nhập lại đáp án vào phiếu. Khi che phần chữ, người quan sát vẫn nhận ra hàng đi từ bến lên toa, mười thùng thành một bó và chuyến tàu đã sẵn sàng. Giữ cảnh 3D phía sau một bảng trắc nghiệm không đạt yêu cầu này.

## 2. Hợp đồng toán học

Hai đường giải tiêu biểu:

- **Bù cho tròn chục:** chuyển 3 thùng, được 4 bó và 10 lẻ. Gom thành 5 bó; còn 5 thùng ở bến. Xếp tiếp: `47 + 3 = 50`, `50 + 5 = 55`.
- **Gom sau cùng:** chuyển cả 8, được 4 bó và 15 lẻ. Đổi 10 lẻ thành 1 bó, còn 5 lẻ. Kết quả cũng là 5 bó và 5 lẻ.

Cho phép gom sau lần chuyển thứ **3, 4, 5, 6, 7 hoặc 8**. Không tự gom ở lần thứ 3. Câu “hễ vượt 10 thì sai” là không đúng vì số thùng lẻ có thể tạm thời là 11–15.

Trạng thái thử phiên bản 1 gồm `steps`, `assisted` và `complete`. Mỗi phần tử của `steps` là mã thùng 0…7 không trùng nhau, hoặc chuỗi `bundle` xuất hiện tối đa một lần sau ít nhất ba thùng. Có tối đa chín bước. Lùi bỏ bước cuối; gợi ý không phải bước xếp hàng. Khi `complete` đã được ghi hợp lệ thì mở lại chỉ để xem, không lùi hoặc chơi lại lấy cờ.

Gọi `m = moved` là số thùng đã chuyển và `b = bundled ? 1 : 0` cho biết đã gom bó mới hay chưa. Các đại lượng dưới đây là quy tắc suy ra từ trạng thái, không phải nhiều bộ đếm độc lập:

| Đại lượng | Quy tắc |
|---|---|
| Giới hạn | `m` nguyên từ 0 đến 8; nếu `b = 1` thì `m ≥ 3`. |
| Bến, số bó trên toa, số lẻ trên toa | `8 − m`, `4 + b`, `7 + m − 10b`. |
| Bảo toàn | `10 × số bó + số lẻ = 47 + m`; tổng số thùng ở bến và trên toa luôn bằng 55. |
| Đang xếp (`loading`) | Còn hàng ở bến **hoặc** chưa gom. Có 55 thùng ở toa nhưng còn 15 lẻ vẫn chưa xếp gọn. |
| Sẵn sàng (`ready`) | `m = 8`, `b = 1`, chưa khởi hành. Không thưởng ở bước này. |
| Đã đi (`complete`) | Chỉ từ `ready` khi thổi còi và lưu thành công. Không cho một lần bấm lặp tạo thêm chuyến hay thưởng. |

Không lấy số khung hình, va chạm đồ họa, thứ tự thùng giống nhau hoặc tốc độ thao tác làm đáp án. Thứ tự quan trọng khi **lùi**: xếp 3 → gom → xếp 1 → lùi phải còn 5 bó, 0 lẻ, 5 ở bến; lùi nữa phải trở lại 4 bó, 10 lẻ, 5 ở bến. Hai biến `m` và `b` không ghi được thời điểm gom. Vì vậy phải giữ thứ tự trong `steps` qua cả lần tải lại.

## 3. Trợ giúp và bằng chứng học

- **Gom sớm:** giữ nguyên hàng, chỉ ra khoảng còn thiếu: “Đủ mười thùng lẻ chưa nhỉ?” **Còi sớm:** nếu còn hàng, chỉ về bến; nếu bến trống nhưng chưa gom, chỉ vào hàng lẻ. Không phạt, không xóa lượt, không tự giải nốt.
- **Gợi ý theo tình huống:** trước khi đủ 10, cho bé nhìn các chỗ trống; khi đã đủ, gợi ý đổi 10 lẻ thành 1 bó; sau khi gom, nhắc xem lại bến. Ví dụ ở đầu lượt: “Có 7 thùng lẻ. Con thử đếm xem còn thiếu mấy thùng để đủ 10?” Không hiện thẳng 55.
- **Phân biệt trợ giúp:** mở/xem cảnh, đọc lại đề, dùng bàn phím, lùi hoặc chạm hụt không phải lời giải. Khi bé dùng gợi ý toán, `assisted` được giữ cho cả lượt, kể cả sau khi lùi, rời ga hay tải lại. Có trợ giúp vẫn được kết thúc câu chuyện; không ghi là tự làm.
- **Không suy diễn:** hoàn tất một tình huống cố định không chứng minh đã thành thạo Bài 19. Cờ chỉ là dấu đã chở hàng, không phải điểm chính khóa. Không tự gán điểm, sao, pin, quà, tiến độ ngày hay kết quả cho các nhiệm vụ `wind-station-1…4` [đang có](../dist/exploration-catalog.js).

## 4. Tích hợp và bảo vệ dữ liệu

1. Chỉ bật đường thử khi có đúng cờ. Dùng điểm `clock` trên đảo làm Ga Tàu Gió; khi không bật cờ, điểm này giữ chức năng cũ. Mở, làm, lùi, gợi ý, thổi còi và đóng tại chỗ. Không đi qua luồng `openStudy` / `page='study'` hay gọi `shell` để thay đảo trong [ứng dụng](../dist/app.js). Giữ cùng canvas và ngữ cảnh WebGL suốt một lượt bình thường. Nếu camera chuyển gần toa, trả lại khung nhìn khi rời. Không để một chạm vừa xếp hàng vừa đặt khối xây.
2. Trạng thái thử tách khỏi hồ sơ học, phiên đang làm, bản dựng và Hộ chiếu cũ. Không tự ghi đè `vuontoan-v1`, đổi phiên bản hồ sơ hay gọi API đồng bộ mới. Chỉ lưu dữ liệu cần để tiếp tục và nhận cờ; không ghi tên, giọng, hình bé hay số liệu theo dõi.
3. Với mỗi bước, kiểm tra tính hợp lệ → lưu → mới công bố trạng thái mới. Nếu hết chỗ hoặc không có quyền ghi, không báo đã lưu, không phát cờ giả; giữ mốc đã lưu, cho thử lại hoặc rời. Không để tab cũ hạ trạng thái đã hoàn thành. Dữ liệu thử hỏng không làm hỏng đảo hoặc tạo cờ. Nếu cờ chỉ lưu cục bộ, không hứa đồng bộ sang máy khác.
4. Trạng thái được chốt bằng dữ liệu, không chờ hoạt ảnh kết thúc. Giảm chuyển động vẫn thấy trước/sau. Mất WebGL thì giữ mốc gần nhất, không tự chấm đúng hay chuyển sang bài học. Phục hồi cảnh hoặc vào lại ga để tiếp tục. Tải lại trang có thể tạo canvas mới; mở/đóng nhiệm vụ thông thường thì không.
5. Thao tác không bắt buộc kéo thả. Có điều khiển chạm, Tab và Enter/Space, tiêu điểm rõ, tên nút và mô tả số bó/lẻ/bến bằng văn bản. Mục tiêu thiết kế vùng chạm 48 × 48 CSS px. Nút rời ga luôn tìm được. Khi đổi hướng hoặc kích thước, nhãn và đích chạm vẫn theo toa, không che hàng.

## 5. Ma trận nghiệm thu độc lập

Dùng dữ liệu giả lập. Đánh dấu từng ca **đạt / lỗi / chưa chạy**, ghi trình duyệt và bằng chứng. Không ghi “đã kiểm thử iPhone” chỉ vì đã dùng kích thước màn hình mô phỏng.

| Mã | Cách thử | Điều kiện đạt |
|---|---|---|
| G01 | So sánh `/`, cờ sai, `/?pilot=ga-gio` với hồ sơ mới và hồ sơ có đảo, phiên học, quà. | Chỉ đường thử có nhiệm vụ mới. Không sửa phiên hay mất công trình, không mở khóa nhiệm vụ cũ. |
| G02 | Lưu tham chiếu canvas, mở ga, xếp, lùi, xin giúp, đóng, mở lại. | Cùng canvas đang gắn vào trang; vật đổi trên cảnh, không trang học, không phát sinh thao tác xây. |
| G03 | Sáu lượt riêng, gom lần lượt ở mốc 3…8. | Ngay sau gom, số lẻ lần lượt là 0…5, bến còn 5…0. Cả sáu đều có thể về 5 bó, 5 lẻ và bến trống. |
| G04 | Gom ở mốc 0 và 2, gom hai lần, bấm còi sớm, xếp thùng thứ 9. | Chặn thao tác không hợp lệ, không âm, không tăng hàng, không thưởng, vẫn sửa được. |
| G05 | So sánh “xếp 3, gom, xếp 1” với “xếp 4, gom”; tải lại rồi lùi. | Cùng trạng thái trước lùi, khác sau lùi: lần lượt 5 bó + 0 lẻ và 4 bó + 11 lẻ. |
| G06 | Xin gợi ý, lùi, rời ga, mở lại, tải lại, hoàn tất; đối chiếu lượt không xin giúp. | Dấu trợ giúp không mất và không phát sinh chỉ vì mở giao diện. Không cộng thành thạo cho lượt nào. |
| G07 | Tải lại trước còi, nhấn còi nhanh nhiều lần, tải lại sau còi, thử tiếp từ tab cũ. | Trước còi chưa có cờ; sau còi đúng một cờ duy nhất, không lùi mất kết quả hoặc nhân quà. |
| G08 | Giả lập từ chối lưu ở bước xếp và lúc thổi còi; thử dữ liệu sai kiểu, sai giới hạn. | Không công bố tiến độ chưa lưu, không nhận thưởng sai, hồ sơ cũ an toàn, còn lối thoát. |
| G09 | Chơi bằng chạm và chỉ bàn phím; dọc 390 × 844, ngang 844 × 390, máy tính; thử giảm chuyển động. | Xếp, gom, lùi, gợi ý, còi và rời ga dùng được; không cần âm thanh hay kéo chính xác. |
| G10 | Ẩn tab, đổi hướng, mất WebGL khi đang gom, khôi phục rồi đi tiếp. | Không thêm/bớt thùng ngoài thao tác đã lưu. Không treo, không mất đảo, không tự hoàn thành. |

**Trước khi mở rộng:** quan sát có sự đồng ý của gia đình trên thiết bị thật. Hỏi “Bó mới ở đâu ra?” thay vì đọc đáp án cho bé. Một ngày khác, thử ở bối cảnh mới, chẳng hạn 36 đèn thêm 7 đèn. Tách việc không tìm thấy nút khỏi việc chưa hiểu đổi chục. Chỉ sau khi kiểm chứng mới nhân cơ chế sang các số khác, vùng khác và tích hợp phần thưởng thật. Bản P1 chưa phải toàn bộ vũ trụ hoặc toàn bộ chương trình lớp 2.
