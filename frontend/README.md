# Frontend

Giao diện tĩnh xuất từ bộ thiết kế phong cách B ([design system](../docs/ui-ux/05_Design_system.md)). Đây là bản chính của nhóm từ 31/12/2026. Đã có tìm kiếm, quét QR và chỉ đường trên bản đồ mẫu; chấm vị trí lúc dẫn đường vẫn là mô phỏng.

## Bản đồ 3D

Bốn màn `M01a`, `M01b`, `M04b`, `M05a` dùng bản đồ 3D thật ([map3d.js](map3d.js), [app.css](app.css)): kéo để xoay, cuộn để phóng to, đổi 2D/3D. Tòa nhà mẫu có 6 tầng (B1, 1–5), thang bộ, giếng thang máy, trần bật tắt bằng nút "Trần", chế độ "Tòa" xem cả tòa kèm mái. Có thể mở thẳng một chế độ, ví dụ `screens/M01b.html#building,ceiling`. Thư viện Three.js tải từ mạng. Các màn khác vẫn dùng hình vẽ tĩnh.

## Ngoài trời

`screens/outdoor.html`: tìm kiếm có lịch sử (lưu trên máy), chi tiết địa điểm, chỉ đường theo phương tiện, đi từng chặng và chuyển vào bản đồ trong nhà.

- Bản đồ: MapLibre, dữ liệu OpenStreetMap qua OpenFreeMap (cần mạng).
- Đường đi: tính sẵn bằng OSRM giữa các điểm mẫu, lưu ở `outdoor-data.js`. Điểm xuất phát giả định là Hồ Gươm, không dùng vị trí thật.
- Xe máy là ước tính từ tuyến ô tô; xe buýt là dữ liệu mẫu; chưa có giao thông thực tế.

## Cách xem

- Mở [index.html](index.html) bằng trình duyệt, hoặc
- trong VS Code, cài tiện ích Live Preview hay Microsoft Edge Tools rồi mở xem trước `index.html`.

Cần mạng để tải phông Nunito. Màn điện thoại cỡ 390×844, màn máy tính cỡ 1280×800, chưa co giãn theo cửa sổ.

## Cấu trúc

| Đường dẫn | Nội dung |
|---|---|
| `index.html` | Mục lục |
| `preview.css` | Khung xem trước |
| `screens/` | Mỗi file một màn hình hoặc một trạng thái; mã theo [sitemap](../docs/ui-ux/04_Sitemap.md) |

## Màn quản trị trên điện thoại

`admin.css` làm các màn A, Q, K, X tự co theo cửa sổ. Từ 900 px trở xuống: menu trái thành thanh ngang, các khối xếp từ trên xuống.

## Nút bấm trong bản mẫu

`ui.js` cho các nút phản hồi: đổi lựa chọn, lọc danh sách theo tầng, hiện thông báo giả lập. Không lưu hay gửi dữ liệu thật.

## Mô hình BIM

Mọi bản đồ trong nhà dùng `bim.js` + `bim-data.js`: phòng khám mẫu, tầng 3–6 sao từ tầng 2 cho đủ 6 tầng.
Tên phòng và thang máy là dữ liệu gán thêm. Đường đi tính bằng A* trên lưới mặt bằng. `map3d.js` (mô hình khối cũ) không còn màn nào dùng.

Nguồn: BSI (2020) "Medical-Dental Test Files," buildingSMART International, CC BY 4.0,
https://github.com/buildingsmart-community/Community-Sample-Test-Files
Đã thay đổi: chỉ lấy phần kiến trúc, chuyển từ IFC sang lưới tam giác, làm tròn đến cm,
sao tầng 2 thành tầng 3–6, gán lại tên phòng và thêm thang máy.

## Vị trí người dùng

`here.js` giữ nơi người dùng đã xác nhận (chỉ lưu trên máy, hết hiệu lực sau 30 phút hoặc khi vào thang máy) và quy tắc đổi tầng:

- Định vị không chắc tầng, hoặc lệch với tầng đã xác nhận, thì hỏi người dùng chứ không tự đổi (POS-02). Ngưỡng `FLOOR_SURE` là tạm, phải đo thực địa.
- Chưa biết vị trí mà bấm "Chỉ đường" thì mở M03 trước (luồng F1).
- Tuyến, quãng đường và các bước đều tính từ nơi đã xác nhận, đi được cả lên lẫn xuống tầng.

### Mã QR

Mỗi mã chứa liên kết `https://<địa chỉ web>/screens/M03e.html?here=<mã nơi>`, ví dụ `?here=1-lift` (mã nơi lấy trong `places.js`). Mã lạ thì mở M03c. Quét xong vẫn hỏi xác nhận.

- Trong app (`scan.js`): dùng `BarcodeDetector` của trình duyệt, có trên Chrome Android. Camera cần HTTPS hoặc localhost.
- iPhone và máy tính Windows không có bộ đọc này: quét bằng ứng dụng Camera của máy, liên kết mở thẳng màn xác nhận.

Kiểm thử: `node --test tests/frontend/here.test.mjs`.

## AR và Toàn cảnh

- Chế độ camera (`ar.js`): nút camera vàng trên bản đồ (M01, M04b, M05 và ngoài đường). Cần Chrome hoặc Edge, qua HTTPS hoặc localhost.
  - Trong nhà (M07a, `ar-indoor.js`): mũi tên trên sàn và bảng báo rẽ vẽ thẳng lên hình camera. Không bật camera thì thấy hành lang 3D của tòa nhà, nhìn từ mắt người đi. Đi thang máy thì dừng lại, chờ người dùng bấm "Tôi đã đến tầng…".
  - Ngoài đường (`outdoor-drive.js`): cảnh 3D nhìn từ sau lưng, camera thật nằm trong khung nhỏ ở góc.
  - Bước đi tự chạy để mô phỏng. Mũi tên chưa bám theo vị trí, hướng máy hay mặt sàn thật. Camera chỉ bật khi người dùng cho phép, hình không được lưu hay gửi đi.
- Toàn cảnh: nút "Toàn cảnh" trên bản đồ trong viện và ngoài đường. Chạm vào bản đồ để dừng xoay.

## Đăng nhập và vai trò

`index.html` là màn mở đầu (khách, đăng nhập, đăng ký); mục lục chuyển sang `muc-luc.html`. `auth.js` giữ phiên trong trình duyệt và chặn màn theo ma trận phân quyền.
Đây chỉ là trình diễn: không lưu và không kiểm mật khẩu, ai cũng đổi được vai trò. Hệ thống thật phải xác thực và kiểm quyền trên máy chủ.
