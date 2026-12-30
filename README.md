# Universal 3D Indoor–Outdoor Navigation Platform

*(Tên dự án trước đây: MediNav AI)*

Nền tảng điều hướng giúp người dùng đi từ ngoài đường đến đúng tòa nhà, đúng tầng, đúng cửa phòng, kể cả ở nơi chưa từng đến. Địa điểm được hỗ trợ gồm bệnh viện, sân bay, trung tâm thương mại, trường đại học, nhà máy và khuôn viên. Bệnh viện là một loại địa điểm, không còn là phạm vi duy nhất.

> Trạng thái: đang nghiên cứu và thiết kế, chờ duyệt. Đã có Proof of Concept nhận diện địa điểm bằng ảnh; chưa có sản phẩm chỉ đường chạy thực tế.

**Nguồn gốc của bộ tài liệu:** [sơ đồ tính năng](docs/images/medinav-ai-mindmap.jpg) và tài liệu "Giải pháp BIM GPS Asset" (28/12/2026, nội dung do ChatGPT soạn). Số liệu giá, độ chính xác và khả năng của nhà cung cấp trong đó **chưa được kiểm chứng**.

## 1. Bốn năng lực cốt lõi

| Năng lực | Nội dung |
|---|---|
| Map Anywhere | Tạo, nhập, cập nhật và quản lý bản đồ tòa nhà. |
| Locate Anywhere | Xác định vị trí, tầng và mức độ tin cậy. |
| Navigate Anywhere | Tính lộ trình ngoài trời, trong nhà và xuyên tầng. |
| Platform Anywhere | SDK, API cho chủ địa điểm, doanh nghiệp và đối tác. |

## 2. Nhóm tính năng

| # | Nhóm | Ví dụ |
|---|---|---|
| 1 | Điều hướng người dùng | Tìm địa điểm, dẫn đường liền mạch, từng bước, AR, ngoại tuyến, quyền riêng tư |
| 2 | Định vị trong nhà | Kết hợp nhiều nguồn, nhận biết tầng và phòng, quét QR, độ tin cậy |
| 3 | Map Studio | Nhập BIM, CAD, PDF, dữ liệu quét; dựng, kiểm duyệt, phát hành bản đồ |
| 4 | Định tuyến | Đa tầng, đa tòa nhà, hạn chế và đóng tạm, chi phí tuyến |
| 5 | Quản lý địa điểm | Tenant, tòa nhà, POI, phân quyền, tích hợp |
| 6 | Năng lực mở rộng | AI tạo bản đồ, Digital Twin, theo dõi tài sản, lộ trình khẩn cấp |
| 7 | Analytics | Đúng đích, đúng tầng, sai số P50/P90/P95, heatmap |
| 8 | Developer Platform | API, SDK, webhook, quota, billing, sandbox |

Đây là phạm vi thiết kế, không phải tính năng đã hoàn thành. Chi tiết và mức ưu tiên: [Requirement Engineering](docs/project-design/03_Requirement_Engineering.md).

## 3. Tổng quan hệ thống

```mermaid
flowchart TD
    C[App iOS/Android, Web, Map Studio, Partner API] --> G[API Gateway và Identity]
    G --> M[Map Platform]
    G --> N[Navigation Engine]
    G --> P[Positioning Gateway]
    G --> V[Venue và POI]
    M & N & P & V --> D[(PostgreSQL + PostGIS)]
    M --> Q[Queue và Workers]
    Q --> S[(Object Storage + CDN)]
    P --> X[GNSS, BLE, Wi-Fi, UWB, VPS]
```

## 4. Công nghệ đề xuất

| Thành phần | Công nghệ |
|---|---|
| Backend | .NET 10, ASP.NET Core, OpenAPI; modular monolith và worker riêng |
| Dữ liệu | PostgreSQL + PostGIS, Redis, Object Storage + CDN |
| Xử lý BIM | Python, IfcOpenShell |
| Web | React, TypeScript (Map Studio) |
| Bản đồ | MapLibre GL JS; CesiumJS khi cần 3D quy mô lớn; Google Maps qua adapter |
| Mobile | React Native, kèm Swift/Kotlin cho BLE, cảm biến, AR |
| Định vị | QR/NFC, IndoorAtlas (thử trước), BLE, UWB, VPS |
| Hạ tầng | Azure (Container Apps hoặc AKS), Azure Monitor |

Cần xác nhận giấy phép, giá, và yêu cầu nơi đặt dữ liệu của từng địa điểm trước khi chốt.

## 5. Tài liệu

```text
docs/
├── images/medinav-ai-mindmap.jpg      Sơ đồ tính năng (bản gốc)
├── project-design/
│   ├── 02_Project_Brief.md
│   ├── 03_Requirement_Engineering.md
│   ├── 04_System_Architecture.md
│   ├── 05_Database_Design.md
│   ├── 06_Information_Architecture.md
│   └── Appendix/AI_Research_and_Benchmark.md
└── research/                          Nghiên cứu nền và đối thủ
```

`01_Master_Mindmap.pdf` là mindmap cũ (phạm vi bệnh viện), giữ để tham khảo. `MediNav_AI_Mentor_Pack/` là bản sao của `docs/project-design/`.

## 6. Lộ trình

**Nguồn lực:** 2–3 người, 4 tuần. Phạm vi: một khu, 2 tầng, 10–20 điểm đến, mobile web dạng PWA cho iOS và Android.

- [x] Nghiên cứu đối thủ, định vị, xác định tầng.
- [x] Proof of Concept nhận diện địa điểm bằng ảnh trên CPU/GPU.
- [x] Bản dự thảo tài liệu thiết kế.
- [ ] Tuần 1: chốt phạm vi, địa điểm, data model, khung API và web.
- [ ] Tuần 2: bản đồ, POI, navigation graph.
- [ ] Tuần 3: tìm kiếm, định tuyến, chỉ dẫn, QR.
- [ ] Tuần 4: kiểm thử thực địa, demo, bàn giao.

Các phần còn lại (app native, BIM/CAD, SDK định vị, 3D/AR, nền tảng nhiều địa điểm) làm sau đợt này, chưa lên lịch.

## 7. Quyền riêng tư và an toàn

- Người dùng đồng ý trước khi dùng vị trí; tắt chia sẻ và xóa lịch sử được.
- Không lưu lịch sử hành trình định danh và ảnh camera theo mặc định.
- Độ tin cậy thấp thì hiện vùng bất định, hỏi lại hoặc yêu cầu quét QR.
- Không thay thế chỉ dẫn thoát hiểm hoặc cấp cứu đã được phê duyệt.
