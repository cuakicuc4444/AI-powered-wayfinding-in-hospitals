# Thiết kế UI/UX

**30/12/2026 · Kế hoạch, chưa bắt đầu dựng**

Folder này chứa tài liệu và hình thiết kế giao diện. Code giao diện không đặt ở đây.

Cách bố trí và thao tác tham khảo Google Maps; không dùng logo, biểu tượng hay dữ liệu bản đồ của Google. Danh sách tính năng lấy từ [03_Requirement_Engineering.md](../project-design/03_Requirement_Engineering.md).

## Các bước

| Bước | Làm gì | Kết quả | Trạng thái |
|---|---|---|---|
| 1. Chốt tính năng | Lọc những tính năng có màn hình, gắn với role R01–R07 | [Bảng tính năng, role, màn hình](01_Tinh_nang_va_man_hinh.md) | Đã duyệt |
| 2. Tham khảo Google Maps | Đối chiếu từng tính năng: mượn gì, đổi gì cho phù hợp trong nhà | [Bảng đối chiếu](02_Doi_chieu_Google_Maps.md) | Đã duyệt |
| 3. Vẽ user flow | Vẽ đường đi cho từng việc, gồm cả khi lỗi | [Sơ đồ luồng](03_User_flow.md) | Đã duyệt |
| 4. Lập danh sách màn hình | Gom luồng thành màn hình, chỉ rõ màn nào dẫn tới màn nào | [Danh sách màn hình, sitemap](04_Sitemap.md) | Đã duyệt |
| 5. Vẽ wireframe | Phác bố cục đen trắng | [Wireframe mọi màn hình](https://claude.ai/artifact/L94Bqh4K1UTMqhWKSEbXmJ) | Đã duyệt |
| 6. Làm design system | Chọn màu, chữ, nút, biểu tượng; làm 2–3 phong cách | [3 phong cách trên 4 màn](https://claude.ai/artifact/L94Bqh4K1UTMqhWKSEbXmJ#page-styles) và [design system](05_Design_system.md) | Đã chọn B |
| 7. Dựng UI | Hoàn thiện mọi màn hình theo phong cách đã chọn | [Bộ giao diện chính thức](https://claude.ai/artifact/L94Bqh4K1UTMqhWKSEbXmJ#page-ui-app) | Đã duyệt |
| 8. Làm prototype | Nối các màn hình để bấm thử | [Người đi đường](https://claude.ai/artifact/L94Bqh4K1UTMqhWKSEbXmJ#play-U-Main), [Quản trị](https://claude.ai/artifact/L94Bqh4K1UTMqhWKSEbXmJ#play-U-A01a) | Đã duyệt |
| 9. Thử với người dùng | Nhờ vài người làm thử, ghi chỗ họ lúng túng | [Kịch bản](06_Kich_ban_thu.md), [phiếu ghi chép](07_Phieu_ghi_chep.md) | Chờ thử |
| 10. Sửa và bàn giao | Sửa, ghi kích thước và màu cho người lập trình | Bộ bàn giao cho frontend | Chưa làm |

## Nhóm màn hình

| Nhóm | Thiết bị | Tính năng |
|---|---|---|
| Người đi đường | Điện thoại | Tìm địa điểm và tiện ích, dẫn đường ngoài trời vào trong nhà, nhiều tầng, từng bước, nhiều điểm đến, chia sẻ, AR, ngoại tuyến, lộ trình cho xe lăn, đa ngôn ngữ |
| Định vị | Điện thoại | Chấm xanh và độ tin cậy, chọn tầng, quét QR/NFC, mất tín hiệu |
| Map Studio | Máy tính, điện thoại | Nhập BIM/CAD/PDF/ảnh, sửa 2D/3D, đồ thị đường đi, kiểm tra, duyệt, phát hành |
| Quản lý địa điểm | Máy tính, điện thoại | Tòa nhà, tầng, POI, đóng lối, giờ hoạt động, phân quyền, thương hiệu, báo cáo |
| Kỹ thuật | Máy tính, điện thoại | API key, sandbox, tài liệu cho nhà tích hợp; quản lý tenant cho R06 |

## Phạm vi

- Thiết kế đầy đủ tính năng; mỗi màn hình gắn nhãn **đợt đầu** hoặc **đợt sau** theo mục 5.1 của tài liệu yêu cầu.
- R06 chưa có use case, nên màn hình của role này là đề xuất, cần duyệt.
