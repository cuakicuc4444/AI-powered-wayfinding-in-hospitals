# MediNav AI

**AI-powered Indoor Navigation for Hospitals**

MediNav AI là hệ thống chỉ đường trong bệnh viện trên nền tảng mobile-first web, kết hợp định vị dựa trên hình ảnh (Visual Localization), GPS, mô hình không gian 3D và thuật toán tìm đường.

Dự án hướng đến việc giúp bệnh nhân, người nhà, khách, nhân viên và thực tập sinh tìm đúng khoa, phòng hoặc khu vực chức năng mà không cần cài đặt ứng dụng.

> Trạng thái: đang nghiên cứu và thiết kế hệ thống, chờ duyệt kiến trúc. Đã có Proof of Concept nhận diện địa điểm; chưa hoàn thành sản phẩm chỉ đường thực tế.

## 1. Mục tiêu

- Hỗ trợ tìm kiếm khoa, phòng và các điểm đến trong bệnh viện.
- Xác định khu vực, tầng và vị trí của người dùng từ camera kết hợp thông tin GPS.
- Xây dựng bản đồ 2D/3D từ ảnh và video khảo sát; bổ sung BIM nếu có.
- Tính toán tuyến đường hợp lệ và cung cấp chỉ dẫn trực quan.
- Quản trị bản đồ, điểm đến, tuyến đường và dữ liệu định vị.
- Tối ưu chi phí triển khai, bảo mật dữ liệu và khả năng sử dụng trên điện thoại.

## 2. Core features

| Chức năng | Mô tả |
|---|---|
| Destination Search | Tìm khoa, phòng và tiện ích. |
| AI Visual Localization | Nhận diện vị trí thông qua ảnh/video và GPS hỗ trợ. |
| 3D Mapping | Tái tạo không gian từ dữ liệu khảo sát và hiển thị bản đồ. |
| Floor Detection | Xác minh tầng từ đặc trưng hình ảnh, OCR hoặc QR. |
| Indoor Routing | Tìm đường bằng A* trên graph đã được bệnh viện xác nhận. |
| Camera Navigation | Chỉ dẫn trên camera khi có đủ thông tin về hướng. |
| Admin Portal | Quản lý điểm đến, dữ liệu khảo sát, bản đồ và phiên bản. |
| Multi-venue Platform | Quản lý nhiều địa điểm, dữ liệu tách riêng. Giai đoạn 1 là bệnh viện. |
| Tap/Scan Positioning | Chạm thẻ NFC hoặc quét QR để mở web kèm mã vị trí và tầng. |

Các chức năng trên là phạm vi thiết kế, không phải danh sách tính năng đã hoàn thành.

### Phương án xác định tầng (chờ mentor chọn)

| Phương án | Chạy trên web | Ghi chú |
|---|---|---|
| A. Thẻ NFC kèm QR (đề xuất) | Có, điện thoại tự mở link | Rẻ, phải được phép dán thẻ. |
| B. Bluetooth beacon | Không trên iPhone | Tốn thiết bị, phải thay pin, cần app. |
| C. Wi-Fi | Trình duyệt không đọc được tín hiệu | Cần kết nối hệ thống mạng của địa điểm. |

Dự phòng cho mọi phương án: nhận diện ảnh, đọc biển số (OCR) và người dùng chọn tầng.

## 3. System overview

```mermaid
flowchart LR
    A[Mobile Web] --> B[FastAPI]
    B --> C[AI Localization Worker]
    B --> D[Routing Engine]
    B --> E[(PostgreSQL)]
    C --> F[(FAISS Index)]
    C --> G[Spatial Map]
    D --> E
    H[Survey Data Pipeline] --> F
    H --> G
```

### Visual Localization

Dữ liệu khảo sát được xử lý trước để tạo ảnh tham chiếu, vector đặc trưng và bản đồ không gian. Khi người dùng quét camera:

1. GPS hỗ trợ giới hạn vùng tìm kiếm, không quyết định tầng.
2. OpenCV lọc ảnh/khung hình kém chất lượng.
3. MegaLoc trích xuất vector 8448 chiều.
4. FAISS tìm các ứng viên tương đồng.
5. SuperPoint + LightGlue và RANSAC xác minh đặc trưng hình học; OCR hỗ trợ phân biệt tầng.
6. Trả vị trí mốc/tầng đã xác minh. Nếu có dữ liệu 2D–3D và thông số camera phù hợp, thử PnP-RANSAC để ước lượng pose 6-DoF.
7. Routing Engine tính đường đến đích. Nếu không đủ thông tin, hệ thống yêu cầu quét thêm hoặc sử dụng QR/chọn mốc thủ công.

## 4. Technology stack

| Thành phần | Công nghệ ưu tiên |
|---|---|
| Frontend | React, TypeScript, Three.js |
| Backend | Python, FastAPI |
| Database | PostgreSQL |
| Image Processing | OpenCV, FFmpeg |
| Image Retrieval | MegaLoc, FAISS |
| Local Feature Matching | SuperPoint, LightGlue, RANSAC |
| Floor Recognition | PaddleOCR, QR Code |
| Spatial Reconstruction | COLMAP, BIM (optional) |
| Pose Estimation | PnP-RANSAC |
| Routing | A* |
| Infrastructure | Docker, Git, CI, HTTPS |

Các công nghệ là lựa chọn thiết kế ưu tiên, cần xác nhận tính tương thích, giấy phép và benchmark trên dữ liệu bệnh viện trước khi chốt triển khai.

## 5. Project scope

- Nền tảng: mobile-first web.
- Nhân lực: 2–3 thành viên.
- Thời gian dự kiến: 4 tuần.
- Phạm vi mục tiêu: một tòa nhà hoặc một bệnh viện, khoảng 100–150 điểm đến.
- Pilot đề xuất: một tầng/khu với 10–20 điểm đến và mô hình 3D vùng mẫu.
- Định vị 6-DoF, đa tầng và AR liên tục được triển khai theo kết quả kiểm chứng và phạm vi mentor duyệt.
- Lộ trình mở rộng: bệnh viện trước, sau đó trung tâm thương mại, sân bay, trường học.
- Rủi ro chính: các tầng trông giống nhau; quyền quay tại bệnh viện; hành lang tối, chói hoặc có kính.

## 6. Documentation

Bộ tài liệu thiết kế được tổ chức dự kiến như sau:

```text
MediNav-AI/
├── README.md
└── docs/
    └── 01-project-design/
        ├── 01-master-mindmap.pdf
        ├── 02-project-brief.md
        ├── 03-requirement-engineering.md
        ├── 04-system-architecture.md
        ├── 05-database-design.md
        └── appendix/
            └── ai-research-and-benchmark.md
```

Các thư mục mã nguồn, hướng dẫn cài đặt, API và migration sẽ được bổ sung sau khi chốt thiết kế.

## 7. Development roadmap

- [x] Master Mindmap và Project Brief (bản dự thảo).
- [x] Requirement Engineering và SRS (bản dự thảo).
- [x] Visual Localization Proof of Concept trên CPU/GPU.
- [x] System Architecture và Database Design (bản dự thảo).
- [ ] Mentor review và chốt phạm vi.
- [ ] Khảo sát và xử lý dữ liệu bệnh viện.
- [ ] Kiểm chứng 3D reconstruction và pose estimation.
- [ ] API, UI/UX và triển khai hệ thống.
- [ ] Tích hợp, kiểm thử thực địa và bàn giao.

## 8. Privacy & safety

- Chỉ thu thập dữ liệu tại khu vực được bệnh viện cho phép.
- Không lưu ảnh/video camera người dùng theo mặc định.
- Chỉ sử dụng dữ liệu và tuyến đường được kiểm duyệt.
- Không tự đưa ra vị trí hoặc hướng dẫn khi độ tin cậy không đủ.
- Không sử dụng MediNav AI thay thế hướng dẫn cấp cứu hoặc thoát hiểm.

## 9. Team

MediNav AI Development Team — AI/Data Engineering, Backend/DevOps và Frontend.

---

**MediNav AI** — Indoor navigation made simpler.
