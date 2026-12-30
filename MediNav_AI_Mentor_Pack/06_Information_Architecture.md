# Universal 3D Indoor–Outdoor Navigation — Information Architecture

Sitemap đề xuất, chờ mentor duyệt. Ba sản phẩm: app người dùng, console quản trị, cổng nhà phát triển.

```mermaid
flowchart LR
  R[Navigation Platform] --> U[App người dùng]
  R --> Q[Map Studio và Venue Console]
  R --> D[Developer Portal]

  U --> U1[Tìm kiếm] --> U1a["Địa điểm, phòng, tiện ích<br/>Chia sẻ điểm đến"]
  U --> U2[Vị trí] --> U2a["Vị trí trực tiếp<br/>Quét QR<br/>Chọn tay, xác nhận tầng"]
  U --> U3[Dẫn đường] --> U3a["Bản đồ 2D/3D<br/>Từng bước, AR<br/>Lộ trình tiếp cận<br/>Nhiều điểm đến"]
  U --> U4[Cài đặt] --> U4a["Ngôn ngữ, đơn vị<br/>Bản đồ ngoại tuyến<br/>Quyền riêng tư"]

  Q --> Q1[Nhập dữ liệu] --> Q1a["BIM/IFC, CAD, PDF<br/>Quét điện thoại<br/>Khu ngoài tòa nhà"]
  Q --> Q2[Dựng bản đồ] --> Q2a["Sửa 2D/3D<br/>Căn tầng<br/>Đồ thị đường đi"]
  Q --> Q3[Phát hành] --> Q3a["Kiểm topology<br/>Phê duyệt<br/>Phiên bản, lịch sử"]
  Q --> Q4[Địa điểm] --> Q4a["Tòa nhà, tầng, POI<br/>Giờ mở, lối đóng<br/>Phân quyền, thương hiệu"]
  Q --> Q5[Analytics] --> Q5a["Đúng đích, đúng tầng<br/>Heatmap<br/>Chất lượng định vị"]

  D --> D1[API và SDK] --> D1a["Tài liệu, code mẫu<br/>Sandbox"]
  D --> D2[Tài khoản] --> D2a["API key, webhook<br/>Quota, billing"]
```
