# Bước 4 — Danh sách màn hình và sitemap

**30/12/2026 · Đã duyệt**

Dựa trên [03_User_flow.md](03_User_flow.md). Sitemap này chi tiết hơn [06_Information_Architecture.md](../project-design/06_Information_Architecture.md), cùng ba phần: app người dùng, console quản trị, cổng nhà phát triển.

Đường liền là màn làm trong đợt đầu, đường đứt là đợt sau.

## 1. Sitemap

### App người dùng (điện thoại)

```mermaid
flowchart TD
  M01["M01 Trang chủ"]
  M01 --> M02["M02 Chi tiết địa điểm"]
  M01 --> M03["M03 Xác định vị trí"]
  M01 --> M09["M09 Cài đặt, riêng tư"]
  M01 -.-> M10["M10 Đăng nhập nhân viên"]
  M02 --> M04["M04 Xem trước tuyến"]
  M02 -.-> M08["M08 Nhiều điểm đến"]
  M08 -.-> M04
  M04 --> M05["M05 Dẫn đường"]
  M05 --> M06["M06 Đã đến nơi"]
  M05 --> M03
  M05 -.-> M07["M07 AR"]
```

### Console quản trị (máy tính và điện thoại)

```mermaid
flowchart LR
  A01["A01 Đăng nhập"] --> MENU{{"Menu trái"}}
  MENU --> A02["A02 Nhập dữ liệu"] --> A03["A03 Sửa bản đồ"] --> A04["A04 Kiểm tra, phát hành"]
  MENU --> A05["A05 Lối đóng, giờ"]
  MENU --> A07["A07 Mã QR"]
  MENU -.-> A06["A06 Khảo sát"]
  MENU -.-> Q01["Q01 Cơ sở, tòa, tầng"]
  MENU -.-> Q02["Q02 Người dùng, quyền"]
  MENU -.-> Q03["Q03 Thương hiệu, tích hợp"]
  MENU -.-> Q04["Q04 Báo cáo"]
  MENU -.-> Q05["Q05 Audit log"]
  MENU -.-> K03["K03 Tenant, giám sát"]
  MENU -.-> X01["X01 Digital Twin"]
  MENU -.-> X02["X02 Theo dõi tài sản"]
```

### Cổng nhà phát triển

```mermaid
flowchart LR
  P["Đăng nhập"] -.-> K01["K01 API key, sandbox, tài liệu"]
  K01 -.-> K02["K02 Hạn mức, thanh toán"]
  K01 -.-> X03["X03 Marketplace"]
```

## 2. Màn hình 

"Trạng thái" là các biến thể của cùng một màn, phải vẽ đủ ở bước 5.

| Màn | Thành phần chính | Trạng thái | Đi tới |
|---|---|---|---|
| M01 Trang chủ | Ô tìm kiếm, nút tiện ích, bản đồ, chọn tầng, nút quét QR | Chưa biết vị trí; đã biết vị trí; đang tải; lỗi tải bản đồ | M02, M03, M09 |
| M02 Chi tiết địa điểm | Danh sách kết quả theo tầng; bảng trượt: tên, tầng, mã phòng, nút Chỉ đường | Danh sách; chi tiết; không tìm thấy | M01, M03, M04 |
| M03 Xác định vị trí | Khung quét QR, danh sách điểm mốc, xác nhận tầng | Đang quét; chọn tay; mã sai; chưa cho phép camera; xác nhận | M01, M04, M05 |
| M04 Xem trước tuyến | Đường trên bản đồ, quãng đường, thời gian, chỗ đổi tầng, nút Bắt đầu | Một tầng; nhiều tầng; không có đường | M01, M05 |
| M05 Dẫn đường | Bảng chỉ dẫn, bước kế, bản đồ, Tôi đã đến đây, Quét lại, Kết thúc, Hỏi nhân viên | Đi thẳng, rẽ; đổi tầng; lối bị đóng; đang tính lại; không có đường | M01, M03, M06 |
| M06 Đã đến nơi | Tên đích, số phòng cần đối chiếu, nút tìm nơi khác | Một trạng thái | M01 |
| M09 Cài đặt, riêng tư | Đồng ý lưu lịch sử, xóa lịch sử | Mặc định; hỏi xác nhận; đã xóa | M01 |
| A01 Đăng nhập | Tên, mật khẩu | Mặc định; sai thông tin | A02–A07 |
| A02 Nhập dữ liệu | Kéo thả file, đặt tỷ lệ, căn tầng | Trống; đang tải; file lỗi; đã nhập | A03 |
| A03 Sửa bản đồ | Bản đồ, thanh công cụ, bảng thuộc tính, chọn tầng | Trống; đang vẽ; chưa lưu; đã lưu | A04 |
| A04 Kiểm tra, phát hành | Danh sách lỗi, lịch sử phiên bản, Duyệt, Trả lại, Quay về | Có lỗi; đạt; đã phát hành; phát hành thất bại | A03 |
| A05 Lối đóng, giờ | Bản đồ, danh sách lối đang đóng, lý do, thời hạn | Chưa đóng lối nào; cảnh báo mất đường; đã đóng | — |
| A07 Mã QR | Chọn điểm mốc, tạo, in, vô hiệu | Chưa có mã; đã tạo; đã vô hiệu | — |

A05 trong đợt đầu chỉ làm lối đóng; giờ hoạt động để đợt sau.

## 3. Màn hình đợt sau

| Màn | Thành phần chính | Đi tới |
|---|---|---|
| M07 AR | Camera, mũi tên, nút về bản đồ | M05 |
| M08 Nhiều điểm đến | Danh sách điểm, kéo đổi thứ tự | M04 |
| M10 Đăng nhập nhân viên | Đăng nhập | M01 |
| A06 Khảo sát | Điểm đo, biên bản, phiên bản | — |
| Q01 Cơ sở, tòa, tầng | Cây tổ chức | Q02 |
| Q02 Người dùng, quyền | Danh sách người dùng, bảng quyền | — |
| Q03 Thương hiệu, tích hợp | Logo, màu, tên; kết nối hệ thống khác | — |
| Q04 Báo cáo | Số liệu, heatmap, tìm kiếm thất bại | Q05 |
| Q05 Audit log | Danh sách thao tác, bộ lọc | — |
| K01 Cổng nhà phát triển | API key, sandbox, tài liệu, webhook | K02 |
| K02 Thanh toán | Hạn mức, hóa đơn | — |
| K03 Tenant, giám sát | Danh sách tenant, tình trạng dịch vụ | — |
| X01–X03 | Màn ý tưởng | — |
