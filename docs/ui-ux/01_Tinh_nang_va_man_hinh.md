# Bước 1 — Tính năng, role và màn hình

**30/12/2026 · Đã duyệt, gồm 3 đề xuất ở mục 3**

Nguồn: [03_Requirement_Engineering.md](../project-design/03_Requirement_Engineering.md) (72 yêu cầu, ma trận phân quyền, phạm vi mục 5.1).

**Role:** R01 Khách · R02 Nhân viên · R03 Tạo bản đồ · R04 Quản lý cơ sở · R05 Quản trị tổ chức · R06 Vận hành nền tảng · R07 Nhà tích hợp. "Mọi role đi đường" = R01–R05 và R07.

**Đợt:** **Đ1** làm trong đợt đầu · **Đ1\*** chỉ làm một phần · **Sau** để đợt sau.

## 1. Danh sách màn hình

Tên và số màn hình là dự kiến; bước 4 mới chốt.

| Mã | Màn hình | Thiết bị | Role | Đợt |
|---|---|---|---|---|
| M01 | Trang chủ và tìm kiếm | Điện thoại | Mọi role đi đường | Đ1 |
| M02 | Kết quả và chi tiết địa điểm | Điện thoại | Mọi role đi đường | Đ1 |
| M03 | Xác định vị trí (quét QR, chọn tay) | Điện thoại | Mọi role đi đường | Đ1 |
| M04 | Xem trước tuyến | Điện thoại | Mọi role đi đường | Đ1 |
| M05 | Dẫn đường từng bước | Điện thoại | Mọi role đi đường | Đ1 |
| M06 | Đã đến nơi | Điện thoại | Mọi role đi đường | Đ1 |
| M07 | Chế độ AR | Điện thoại | Mọi role đi đường | Sau |
| M08 | Hành trình nhiều điểm | Điện thoại | Mọi role đi đường | Sau |
| M09 | Cài đặt và quyền riêng tư | Điện thoại | Mọi role đi đường | Đ1\* |
| M10 | Đăng nhập nhân viên | Điện thoại | R02 | Sau |
| A01 | Đăng nhập quản trị | Máy tính, điện thoại | R03–R06 | Đ1 |
| A02 | Nhập dữ liệu bản đồ | Máy tính, điện thoại | R03 | Đ1\* |
| A03 | Sửa bản đồ và đồ thị đường đi | Máy tính, điện thoại | R03, R04 (POI) | Đ1\* |
| A04 | Kiểm tra, duyệt, phát hành | Máy tính, điện thoại | R03 (kiểm), R04, R05 (duyệt) | Đ1\* |
| A05 | Lối đóng tạm và giờ hoạt động | Máy tính, điện thoại | R04, R05 | Đ1\* |
| A06 | Khảo sát và hiệu chuẩn | Máy tính, điện thoại | R03 | Sau |
| A07 | Quản lý mã QR (đề xuất) | Máy tính, điện thoại | R03, R04 | Đ1 |
| Q01 | Cơ sở, tòa nhà, tầng | Máy tính, điện thoại | R05 | Sau |
| Q02 | Người dùng và phân quyền | Máy tính, điện thoại | R05 | Sau |
| Q03 | Thương hiệu và tích hợp | Máy tính, điện thoại | R05 | Sau |
| Q04 | Báo cáo | Máy tính, điện thoại | R04, R05 | Sau |
| Q05 | Audit log | Máy tính, điện thoại | R04, R05 | Sau |
| K01 | Cổng nhà phát triển | Máy tính, điện thoại | R05, R07 | Sau |
| K02 | Thanh toán API | Máy tính, điện thoại | R05, R07 | Sau |
| K03 | Quản lý tenant và giám sát | Máy tính, điện thoại | R06 | Sau |
| X01 | Digital Twin | Máy tính, điện thoại | R04, R05 | Sau |
| X02 | Theo dõi tài sản | Máy tính, điện thoại | R04, R05 | Sau |
| X03 | Partner Marketplace | Máy tính, điện thoại | R05, R07 | Sau |

## 2. Ghép yêu cầu với màn hình

Dấu — nghĩa là không có màn hình riêng.

### Điều hướng (NAV)

| ID | Tính năng | Màn hình | Đợt |
|---|---|---|---|
| NAV-01 | Tìm địa điểm, phòng, POI | M01, M02 | Đ1 |
| NAV-02 | Dẫn đường ngoài trời | M04, M05 | Sau |
| NAV-03 | Chuyển tiếp ngoài trời vào trong nhà | M05 | Sau |
| NAV-04 | Dẫn đường nhiều tầng | M04, M05 | Đ1 |
| NAV-05 | Dẫn đến đúng cửa phòng | M05, M06 | Đ1 |
| NAV-06 | Chấm xanh, hướng, độ tin cậy | M05 | Sau |
| NAV-07 | Tính lại đường | M05 | Đ1\* (người dùng tự kích hoạt) |
| NAV-08 | Lộ trình cho xe lăn | M04, M09 | Sau |
| NAV-09 | Chỉ dẫn từng bước | M05 | Đ1\* (chữ và hình, chưa có giọng nói) |
| NAV-10 | Mũi tên AR | M07 | Sau |
| NAV-11 | Dẫn đường ngoại tuyến | M05, M09 | Sau |
| NAV-12 | Nhiều điểm đến | M08 | Sau |
| NAV-13 | Tìm tiện ích | M01 | Đ1 |
| NAV-14 | Chia sẻ điểm đến | M02, M04 | Sau |
| NAV-15 | Đa ngôn ngữ, đơn vị đo | M09 | Sau |

### Định vị (POS)

| ID | Tính năng | Màn hình | Đợt |
|---|---|---|---|
| POS-01 | Kết hợp nhiều nguồn tín hiệu | — (chạy ngầm) | Sau |
| POS-02 | Nhận biết tầng | M05 (hỏi xác nhận tầng) | Sau |
| POS-03 | Nhận biết phòng, khu | M05 | Sau |
| POS-04 | Sensor fusion | — (chạy ngầm) | Sau |
| POS-05 | Map matching | — (chạy ngầm) | Sau |
| POS-06 | Quét QR hoặc chạm NFC | M03 | Đ1\* (chỉ QR) |
| POS-07 | Ước lượng độ tin cậy | M05 (vòng bất định) | Sau |
| POS-08 | Mất tín hiệu, sai tầng | M05 (thông báo) | Sau |
| POS-09 | Positioning adapter | — (kiến trúc) | Đ1 |
| POS-10 | Khảo sát, hiệu chuẩn | A06 | Sau |

### Map Studio (MAP)

| ID | Tính năng | Màn hình | Đợt |
|---|---|---|---|
| MAP-01 | Nhập BIM/IFC | A02 | Sau |
| MAP-02 | Nhập CAD | A02 | Sau |
| MAP-03 | Nhập PDF, ảnh mặt bằng | A02 | Đ1 |
| MAP-04 | Quét bằng điện thoại | A02 | Sau |
| MAP-05 | Sửa bản đồ 2D/3D | A03 | Đ1\* (2D) |
| MAP-06 | Trích xuất phòng, cửa | A03 | Sau |
| MAP-07 | Căn chỉnh tầng | A02 | Đ1 |
| MAP-08 | Tạo đồ thị đường đi | A03 | Đ1 |
| MAP-09 | Kiểm tra topology | A04 | Đ1 |
| MAP-10 | Phiên bản bản đồ | A04 | Đ1 |
| MAP-11 | Kiểm duyệt, phê duyệt | A04 | Đ1\* (chưa duyệt nhiều người) |
| MAP-12 | Phát hành, rollback | A04 | Đ1 |
| MAP-13 | Dữ liệu ngoài tòa nhà | A03 | Sau |

### Định tuyến (ROU)

| ID | Tính năng | Màn hình | Đợt |
|---|---|---|---|
| ROU-01 | Tìm đường đa tầng | M04 | Đ1 |
| ROU-02 | Đường một chiều, khu cấm, đóng tạm | M04 (báo không có đường), A03, A05 | Đ1 |
| ROU-03 | Chi phí theo thời gian, tiếp cận, rủi ro | M04 (chọn kiểu đường) | Sau |
| ROU-04 | Đa tòa nhà | M04 | Sau |
| ROU-05 | Theo trạng thái thang máy | M04, M05 | Sau |
| ROU-06 | Ước tính quãng đường, thời gian | M04 | Đ1 |

### Quản lý địa điểm (VEN)

| ID | Tính năng | Màn hình | Đợt |
|---|---|---|---|
| VEN-01 | Tenant, cơ sở, tòa nhà, tầng | Q01, K03 | Sau |
| VEN-02 | POI, phòng, cửa, tên gọi khác | A03 | Đ1 |
| VEN-03 | Phân quyền | Q02 | Sau |
| VEN-04 | Lối đóng tạm | A05 | Đ1 |
| VEN-05 | Thương hiệu theo khách hàng | Q03 | Sau |
| VEN-06 | Tích hợp hệ thống khác | Q03 | Sau |
| VEN-07 | Giờ hoạt động | A05, M02 | Sau |

### Nhà phát triển, phân tích, bảo mật (DEV, ANA, SEC)

| ID | Tính năng | Màn hình | Đợt |
|---|---|---|---|
| DEV-01 | Search, Routing, Map Data API | K01 | Sau (Đ1 chỉ có API nội bộ, không có màn hình) |
| DEV-02 | SDK | K01 (tải về, hướng dẫn) | Sau |
| DEV-03 | Positioning SDK, webhook | K01 | Sau |
| DEV-04 | API key, OAuth, quota | K01 | Sau |
| DEV-05 | Sandbox, tài liệu, code mẫu | K01 | Sau |
| DEV-06 | Thu phí API | K02 | Sau |
| ANA-01 | Tỷ lệ đúng đích, sai số | Q04 | Sau |
| ANA-02 | Heatmap, tìm kiếm thất bại | Q04 | Sau |
| ANA-03 | Phát hiện bản đồ lỗi | Q04 | Sau |
| SEC-01 | Cách ly tenant, phân quyền | Q02 | Sau |
| SEC-02 | Mã hóa, secrets | — (hạ tầng) | Đ1 |
| SEC-03 | Audit log | Q05 | Sau |
| SEC-04 | Phân loại bản đồ công khai, riêng tư | A04 | Sau |
| SEC-05 | Consent, xóa lịch sử vị trí | M09 | Đ1 |

### Mở rộng (EXT)

| ID | Tính năng | Màn hình | Đợt |
|---|---|---|---|
| EXT-01 | AI tạo bản đồ | A02 | Sau |
| EXT-02 | Tìm bằng ngôn ngữ tự nhiên | M01 | Sau |
| EXT-03 | Dẫn đường theo ngữ cảnh | M05 | Sau |
| EXT-04 | Digital Twin | X01 | Sau |
| EXT-05 | Theo dõi tài sản | X02 | Sau |
| EXT-06 | Lộ trình khẩn cấp đã xác minh | M04 | Sau |
| EXT-07 | Partner Marketplace | X03 | Sau |

## 3. Đã quyết định

| # | Vấn đề | Quyết định |
|---|---|---|
| 1 | Chưa có yêu cầu nào cho việc tạo và in mã QR, dù POS-06 cần mã | Thêm màn hình A07 và một yêu cầu mới |
| 2 | R06 chưa có use case; giám sát hệ thống chưa có mã yêu cầu | Giữ K03 ở mức đề xuất |
| 3 | X01–X03 còn quá mơ hồ để thiết kế chi tiết | Mỗi mục một màn hình ý tưởng, làm sau cùng |
