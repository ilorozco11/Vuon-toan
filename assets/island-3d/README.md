# Vườn Toán • Bộ mô hình Đảo của bé

48 mô hình gốc, tự dựng bằng hình học trong `dist/island-assets.js`. Không dùng ảnh, phông chữ, mô hình tải ngoài hay kết nối mạng. Có thêm ba tư thế của Thỏ Bông. Các tên phụ chỉ cùng mô hình, không được tính là mô hình mới.

## Dùng nhanh

- **Blender:** File → Import → glTF 2.0 → chọn `dao-cua-be.glb` để xem tiểu cảnh mẫu, hoặc chọn tệp riêng trong `models/`. Bật Material Preview để thấy màu. Tiểu cảnh chỉ để trình bày, không phải ảnh chụp màn chơi.
- **Three.js / Godot:** nhập GLB với vật liệu mặc định có màu đỉnh (`COLOR_0`). Nếu thay vật liệu, giữ hỗ trợ vertex colors. Dùng ánh sáng môi trường và một đèn hướng để thấy rõ các mặt.
- **Game Vườn Toán:** không phải tải GLB. WebGL đọc trực tiếp các mặt từ module JS; máy không có WebGL vẫn vào Hôm nay để học; đảo chỉ chơi ở chế độ 3D.
- **Xuất lại bộ GLB:** chạy `node scripts/export-island-assets.mjs ban-xuat-moi` từ thư mục gốc có `package.json` cấu hình ES modules. Dùng Node.js 20+; không cần npm install. Đích phải là thư mục chưa tồn tại. Lệnh xuất 51 mô hình tĩnh, một tiểu cảnh và manifest, không dựng ảnh PNG.

## Hệ tọa độ

Một đơn vị là một ô. Tâm đặt ở chân vật, trục Y hướng lên, mặt trước nhìn theo +Z. Kích thước `dimensions` trong `manifest.json` lần lượt là **ngang, cao, sâu** trước khi xoay và thu phóng. Thỏ cao 1,422 ô; nhà rộng 1,861 ô; hải đăng cao 2,347 ô. Các mô hình lớn nên chừa khoảng trống quanh điểm đặt. Không dùng hộp bao để tự động khóa ô lưu của bé.

```js
import { islandAsset, ISLAND_ASSETS, ISLAND_ASSET_ALIASES } from './dist/island-assets.js';

const tree = islandAsset('tree', { variant: 2 });
const house = islandAsset('house');
const toy = islandAsset('robot', { paint: 3 });
for (const {vertices, color} of tree) {
  // Tam giác của mặt lồi: [0, i - 1, i], i = 2 .. vertices.length - 1.
}
```

Các mặt xếp ngược chiều kim đồng hồ khi nhìn từ ngoài, màu hex sRGB. Mô hình lưu đệm chỉ đọc; không chỉnh mảng hoặc điểm tại chỗ. `variant` từ 0 đến 3 đổi màu hoặc hình dáng nếu có. Với Thỏ: 0 đứng, 1 và 2 bước trái/phải, 3 chớp mắt. Tệp tư thế là từng mesh tĩnh, không phải rig xương. `paint` từ 1 đến 7 tô lại bề mặt chính của đồ đã đặt theo bảng màu của trò chơi, 0 giữ màu gốc. Tên không hợp lệ trả về mảng rỗng.

## Danh mục

| Nhóm | Tên mô hình |
| --- | --- |
| Nhân vật và bạn đồng hành | bunny, turtle |
| Cây cỏ và vật liệu cảnh quan | tree, pine, bush, flower, carrot, mushroom, rock, crystal, grass, sand, path, cloud, patch |
| Điểm đến và công trình | house, farm, workshop, market, bridge, gate, clock, lighthouse, windmill, fair |
| Hướng dẫn và phần thưởng | star, quest, flag, lamp, sign, chest, gift, jar |
| Nội thất, đồ xây | fence, crate, door, window, table, chair, mailbox |
| Di chuyển và khám phá | boat, train, telescope |
| Đồ chơi | balloon, rainbow, portal, spring, robot; nấm dùng chung mushroom |

`manifest.json` ghi số mặt, số tam giác, kích thước từng mô hình và 20 tên phụ cho điểm đến, quà, đồ chơi và bến cảng. Màu và hiệu ứng trên web có thể khác trình xem GLB vì cách chiếu sáng. Những hình trang trí như mắt, má và mặt đồng hồ là chi tiết phẳng cho kết xuất thời gian thực, không phải khối kín để in 3D.
