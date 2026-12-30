# Prototype giao diện

Bản bấm thử của MediNav AI. Bệnh viện, phòng và khoảng cách đều là dữ liệu minh họa. Chưa có máy chủ.

```bash
npm install
npm run dev     # http://127.0.0.1:3134
npm test        # kiểm tra tìm đường
npm run build
```

Quy tắc giao diện: [DESIGN.md](../DESIGN.md). Luồng và màn hình: [docs/ui-ux](../docs/ui-ux/01-luong-va-man-hinh.md).

Hiện có màn hình dẫn đường (G6) để duyệt phong cách. Thử tuyến khác bằng cách đổi `tai` và `den` trên địa chỉ, ví dụ `/di?tai=kham-nhi&den=nha-thuoc`. Các mã nằm trong `src/data/hospital.ts`.
