# Prototype giao diện

Bản đi thử của MediNav AI: chọn nơi đến, quét không gian, đi theo mũi tên trên hình camera.

Hình camera là hành lang 3D mô phỏng, chưa phải AR thật. Bệnh viện, phòng và khoảng cách đều là dữ liệu minh họa. Chưa có máy chủ: dữ liệu lưu trong trình duyệt.

```bash
npm install
npm run dev     # http://127.0.0.1:3134
npm test        # tìm đường, chỉ dẫn, sửa bản đồ, phát hành
npm run build
npm run build:artifact   # gom thành một file dist-artifact/index.html để đưa lên Claude Artifact
```

## Cách đi thử

1. Mở trang, chọn nơi đến, bấm "Bắt đầu" rồi "Bật camera".
2. Giữ nút "Giữ để đi" hoặc phím ↑. Kéo trên hình hoặc dùng ← → để nhìn quanh.
3. Bảng "Điều khiển mô phỏng" có các tình huống: đi sai đường, mất vị trí, quá tối, đóng lối, từ chối camera. Bảng này không thuộc ứng dụng.

Giả lập quét mã QR: mở `/?tai=thang-may-1`. Vào thẳng một tuyến: `/di?tai=kham-nhi&den=nha-thuoc`. Các mã nằm trong `src/data/hospital.ts`.

## Xác định tầng

- Quét mã QR thì tin ngay.
- Không có mã: mở `/vi-tri`, gõ số phòng hoặc chọn tầng, rồi xác nhận.
- Hai nguồn lệch tầng thì hỏi lại. Tầng đã biết hết hiệu lực sau 30 phút hoặc khi vào thang.
- Ra khỏi thang: xác nhận tầng, hoặc bấm "Tôi đang ở tầng khác".

Luật ở `src/lib/location.ts`. Chưa có cảm biến và nhận diện ảnh; vị trí chỉ lưu trong trình duyệt.

## Trang quản trị

Mở `/quan-tri`. Để thấy hai bên nối với nhau, mở hai tab trên cùng trình duyệt:

1. Tab khách: bắt đầu đi từ cửa chính đến Nội soi.
2. Tab quản trị: vào Lối đóng, bấm hành lang giữa rồi "Đóng ngay". Tab khách đổi đường ngay.
3. Vào Sửa bản đồ, vẽ một phòng, phát hành, rồi tìm phòng đó ở tab khách.

"Đặt lại dữ liệu mẫu" ở cuối trang xóa mọi thay đổi.

## Mã nguồn

| Thư mục | Nội dung |
|---|---|
| `src/lib` | Tìm đường, biến vị trí thành chỉ dẫn, tìm kiếm. Không phụ thuộc giao diện |
| `src/ar/simulator.ts` | Người đi giả lập. Sản phẩm thật thay file này bằng bộ định vị |
| `src/ar/scene.ts` | Hành lang 3D và mũi tên, dựng từ cùng dữ liệu với bản đồ |
| `src/lib/store.ts` | Dữ liệu chung của khách và quản trị. Sản phẩm thật thay file này bằng API |
| `src/lib/edit.ts`, `check.ts` | Sửa bản đồ, kiểm tra trước khi phát hành |
| `src/guest`, `src/admin` | Các màn hình của khách và của quản trị |

Quy tắc giao diện: [DESIGN.md](../DESIGN.md). Luồng: [docs/ui-ux/01](../docs/ui-ux/01-luong-va-man-hinh.md). Kịch bản dùng thử: [docs/ui-ux/02](../docs/ui-ux/02-kich-ban-dung-thu.md).
