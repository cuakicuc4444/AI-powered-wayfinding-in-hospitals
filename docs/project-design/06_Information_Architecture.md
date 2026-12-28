# MediNav AI — Information Architecture

Sitemap đề xuất, chờ mentor duyệt. Cấu trúc 4 cấp: Website → khu vực → màn hình → chức năng.

```mermaid
flowchart TD
  R[MediNav Website] --> U[Người dùng]
  R --> Q[Quản trị]

  U --> TC[Trang chủ] --> TC1["Chọn địa điểm<br/>Ô tìm kiếm<br/>Đổi cỡ chữ"]
  U --> DD[Điểm đến] --> DD1["Kết quả tìm kiếm<br/>Danh mục khoa, tầng<br/>Thông tin điểm đến"]
  U --> VT[Xác định vị trí] --> VT1["Chạm NFC / quét QR<br/>Quay video<br/>Chọn tay<br/>Xác nhận tầng"]
  U --> DN[Dẫn đường] --> DN1["Bản đồ 2D<br/>Chỉ dẫn từng chặng<br/>Mũi tên camera<br/>Tính lại đường<br/>Đã đến nơi"]
  U --> HT[Hỗ trợ] --> HT1["Câu hỏi thường gặp<br/>Liên hệ nhân viên"]

  Q --> DNH[Đăng nhập] --> DNH1["Phân quyền"]
  Q --> DM[Địa điểm, khoa phòng] --> DM1["Thêm, sửa, ẩn<br/>Tên gọi khác"]
  Q --> BD[Bản đồ, đường đi] --> BD1["Node, edge<br/>Khu vực cấm<br/>Mã NFC, QR"]
  Q --> KS[Dữ liệu khảo sát] --> KS1["Tải ảnh, video<br/>Lọc, gắn nhãn<br/>Tạo chỉ mục"]
  Q --> PH[Phát hành] --> PH1["Duyệt<br/>Khôi phục<br/>Lịch sử thao tác"]
```
