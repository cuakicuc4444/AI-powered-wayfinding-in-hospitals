# Prototype giao diện

Bản đi thử của MediNav AI: chọn nơi đến, quét không gian, đi theo mũi tên trên hình camera.

Hình camera là hành lang 3D mô phỏng, chưa phải AR thật. Bệnh viện, phòng và khoảng cách đều là dữ liệu minh họa. Chưa có máy chủ, chưa có trang quản trị.

```bash
npm install
npm run dev     # http://127.0.0.1:3134
npm test        # tìm đường, chỉ dẫn, mô phỏng người đi
npm run build
```

## Cách đi thử

1. Mở trang, chọn nơi đến, bấm "Bắt đầu" rồi "Bật camera".
2. Giữ nút "Giữ để đi" hoặc phím ↑. Kéo trên hình hoặc dùng ← → để nhìn quanh.
3. Bảng "Điều khiển mô phỏng" có các tình huống: đi sai đường, mất vị trí, quá tối, đóng lối, từ chối camera. Bảng này không thuộc ứng dụng.

Giả lập quét mã QR: mở `/?tai=thang-may-1`. Vào thẳng một tuyến: `/di?tai=kham-nhi&den=nha-thuoc`. Các mã nằm trong `src/data/hospital.ts`.

## Mã nguồn

| Thư mục | Nội dung |
|---|---|
| `src/lib` | Tìm đường, biến vị trí thành chỉ dẫn, tìm kiếm. Không phụ thuộc giao diện |
| `src/ar/simulator.ts` | Người đi giả lập. Sản phẩm thật thay file này bằng bộ định vị |
| `src/ar/scene.ts` | Hành lang 3D và mũi tên, dựng từ cùng dữ liệu với bản đồ |
| `src/guest` | Các màn hình của khách |

Quy tắc giao diện: [DESIGN.md](../DESIGN.md). Luồng: [docs/ui-ux/01](../docs/ui-ux/01-luong-va-man-hinh.md). Kịch bản dùng thử: [docs/ui-ux/02](../docs/ui-ux/02-kich-ban-dung-thu.md).
