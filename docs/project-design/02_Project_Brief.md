# Universal 3D Indoor–Outdoor Navigation — Project Brief v2.0
**Ngày:** 30/12/2026 · **Trạng thái:** Đề xuất review (chưa khóa baseline)  
**Đối tượng đọc:** Mentor, nhóm phát triển, đầu mối địa điểm pilot  
**Nguồn:** sơ đồ tính năng và tài liệu "Giải pháp BIM GPS Asset" (ChatGPT soạn, số liệu chưa kiểm chứng).

## 1. Vấn đề
Người đến một nơi mới (bệnh viện, sân bay, trung tâm thương mại, trường học, nhà máy) khó tìm đúng tầng, đúng phòng. GPS không đáng tin cậy trong nhà. Bản đồ ngoài trời phổ biến thiếu dữ liệu đường đi chi tiết bên trong phần lớn tòa nhà.

## 2. Giải pháp
Một nền tảng dẫn đường liền mạch từ ngoài đường đến đúng cửa phòng. Người dùng tìm đích, hệ thống biết họ đang ở đâu, chọn lối đi được và tính lại khi đi sai. Chủ địa điểm dùng Map Studio để biến BIM, CAD, PDF hoặc dữ liệu quét thành bản đồ điều hướng đã kiểm duyệt.

Ba quyết định kiến trúc:
1. Không tự xây bản đồ ngoài trời; dùng nhà cung cấp qua adapter. Tự sở hữu mô hình dữ liệu indoor, công cụ tạo bản đồ và định tuyến.
2. Không phụ thuộc một công nghệ định vị.
3. Mô hình 3D không phải dữ liệu điều hướng; đường đi nằm ở navigation graph.

## 3. Đối tượng và phạm vi

| ID | Persona | Role | Mục tiêu |
|---|---|---|---|
| PER-01 | Khách đến địa điểm (gồm bệnh nhân, người nhà) | R01 | Đến đúng phòng, quầy mà không phải hỏi đường. |
| PER-02 | Nhân viên | R02 | Tìm phòng họp, tiện ích, khu vực được phép vào. |
| PER-03 | Người cần lộ trình dễ tiếp cận | R01 hoặc R02 | Đường không bậc thang, chỉ dẫn bằng giọng nói, chữ lớn. |
| PER-04 | Quản lý cơ sở vật chất | R04 | Giữ bản đồ đúng hiện trạng. |
| PER-05 | Chuyên viên tạo bản đồ (BIM/GIS) | R03 | Chuyển dữ liệu thành bản đồ điều hướng. |
| PER-06 | Chủ địa điểm, quản trị tổ chức | R05 | Triển khai và quản lý nhiều địa điểm. |
| PER-07 | Nhà phát triển, đơn vị tích hợp | R07 | Gắn bản đồ, điều hướng vào ứng dụng sẵn có. |
| PER-08 | Người vận hành nền tảng | R06 | Giữ nền tảng chạy ổn định, quản lý tenant. |

Danh sách role và quyền: tài liệu 03, mục 1.1. Persona mô tả nhu cầu; role quyết định quyền. Người cần lộ trình tiếp cận không phải role riêng.

Thứ tự ưu tiên khi ra mắt: PER-06 → PER-05/04 → PER-01 → PER-07 → PER-02/03. PER-08 cần khi nền tảng có nhiều tenant.

## 4. Phân kỳ

| Đợt | Nội dung |
|---|---|
| P0 — MVP | Nhập bản đồ; quản lý tòa nhà, tầng, phòng, cửa; navigation graph và kiểm tra topology; tìm kiếm; định tuyến đa tầng; QR tái định vị; lối đóng tạm; Map Studio, phiên bản, phát hành; API cơ bản, tenant, phân quyền. |
| P1 — Scale | SDK định vị indoor, nhận tầng, độ tin cậy; tự động hóa BIM/CAD; dẫn đường ngoài trời–trong nhà liền mạch; ngoại tuyến, lộ trình tiếp cận, analytics; SDK đa nền tảng; tích hợp hệ thống doanh nghiệp. |
| P2 — Advanced | AI tạo bản đồ; AR và VPS; UWB; Digital Twin, marketplace, thu phí API; giám sát chất lượng tự động. |

Tài liệu nguồn có hai cách xếp khác nhau cho dẫn đường liền mạch và ngoại tuyến; bảng này theo bản phân kỳ sau cùng.

## 5. Điểm khác biệt
Đối thủ tham chiếu: Google Maps Platform, MapsIndoors, ArcGIS Indoors, IndoorAtlas, cùng Xense AR, GoodMaps, MazeMap. Hướng khác biệt đề xuất: quy trình biến tòa nhà bất kỳ thành bản đồ đã kiểm tra; một giao diện chung cho nhiều nguồn định vị; dẫn đường nhất quán xuyên tòa nhà, khuôn viên và đường phố. Đây là giả thuyết cần kiểm chứng, không khẳng định chưa ai làm.

## 6. Chỉ số nghiệm thu đề xuất (MVP)

| Chỉ số | Mục tiêu |
|---|---|
| Tìm được đường hợp lệ trên dữ liệu đã xác nhận | ≥ 99% |
| Đúng bước rẽ trên tuyến đã kiểm thử | ≥ 95% |
| API tìm đường, p95 | ≤ 500 ms |
| Tải tuyến từ dữ liệu có sẵn trên thiết bị | ≤ 2 giây |
| Sai số định vị không thêm hạ tầng | Đo riêng theo từng môi trường |
| Sai số khi có hạ tầng chính xác cao | ≤ 1 m tại vùng đã kiểm chứng |

Không cam kết dưới 1 m trên mọi tòa nhà.

## 7. Kinh doanh
B2B2C kết hợp nền tảng API: Venue SaaS, Navigation API/SDK, Mapping-as-a-Service, gói định vị chính xác cao. Không công bố phủ sóng địa điểm chưa có bản đồ xác minh.

## 8. Kế hoạch 4 tuần (2–3 người)

**Phạm vi đợt này:** một khu trong một tòa nhà, 2 tầng, 10–20 điểm đến, chạy trên mobile web dạng PWA (iOS và Android, thêm được vào màn hình chính, không bắt buộc cài). Danh sách yêu cầu ở mục 5.1 của tài liệu 03.

| Tuần | Đầu ra |
|---|---|
| 1 | Duyệt phạm vi và công nghệ; chọn địa điểm, xin quyền khảo sát; chốt data model; dựng khung API và web. |
| 2 | Nhập mặt bằng PDF/ảnh, căn tầng, tạo POI và navigation graph; công cụ sửa và kiểm topology tối thiểu. |
| 3 | Tìm kiếm, định tuyến 2 tầng, chỉ dẫn từng bước, QR định vị, phát hành bản đồ; thêm web app manifest và biểu tượng PWA. |
| 4 | Kiểm thử thực địa, sửa lỗi, kiểm quyền riêng tư, demo và bàn giao. |

Phân vai đề xuất: Backend/dữ liệu (DB, routing, API), Frontend (web, bản đồ), khảo sát và kiểm thử. Nếu chỉ 2 người, gộp khảo sát vào hai vai còn lại.

**Để sau đợt này (chưa lên lịch):** app iOS/Android, nhập BIM/CAD, SDK định vị, 3D và AR, dẫn đường ngoài trời, nhiều tenant, Developer Platform, analytics, pilot thương mại và mở rộng.

## 9. Cần xác nhận
- D01 Phạm vi đợt 4 tuần ở mục 8 (nguồn lực đã chốt: 2–3 người, 4 tuần).
- D02 Địa điểm pilot, quyền khảo sát, người duyệt tuyến.
- D03 Ngưỡng KPI.
- D04 Công nghệ: .NET/Azure theo tài liệu nguồn, thay cho Python/FastAPI của bản cũ; nhóm đã quen công nghệ nào.
- D05 Nơi đặt dữ liệu: cloud hay tại chỗ (bệnh viện có thể không cho đưa ra ngoài).
- D06 SDK định vị thử ở đợt sau và ngân sách license, thiết bị.
