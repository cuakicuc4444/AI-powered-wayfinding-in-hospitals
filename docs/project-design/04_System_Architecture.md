# Universal 3D Indoor–Outdoor Navigation — System Architecture & ADR v2.0
**30/12/2026 · Bản thiết kế high-level để mentor duyệt**

Cơ sở: sơ đồ tính năng, tài liệu "Giải pháp BIM GPS Asset", Brief v2.0 (02), SRS v2.0 (03).

## 1. Architecture style

Cloud-native, API-first, event-driven. Bắt đầu bằng **modular monolith** cho nghiệp vụ, **worker riêng** cho xử lý dữ liệu nặng. Chưa dùng microservices.

| Layer | Trách nhiệm |
|---|---|
| Presentation | App iOS/Android, web, Map Studio, Venue Console. |
| Application | API Gateway, identity, tenant context, điều phối use case. |
| Domain | Spatial model, routing, quy tắc định vị, phát hành. |
| Infrastructure | PostGIS, object storage, Redis, queue, adapter nhà cung cấp. |

Ba vấn đề tách riêng: **3D rendering** (vẽ), **positioning** (đang ở đâu), **routing** (đi lối nào).

**Đợt 4 tuần** chỉ dựng phần lõi: mobile web dạng PWA → một API ASP.NET Core → PostgreSQL + PostGIS, định vị bằng QR hoặc chọn tay. Các phần còn lại trong tài liệu này (app native, worker, Redis, queue, CDN, SDK định vị) là kiến trúc đích, làm sau.

## 2. C4 Level 1 — System context

```mermaid
flowchart LR
  U[Khách, nhân viên] -->|Tìm đích, vị trí| SYS[Navigation Platform]
  MC[Map Creator, Facility Manager] -->|Nhập, sửa, duyệt| SYS
  VO[Venue Owner] -->|Quản trị, báo cáo| SYS
  DEV[Developer] -->|API, SDK| SYS
  SYS --> OM[Nhà cung cấp bản đồ ngoài trời]
  SYS --> PP[Nhà cung cấp định vị]
  EXT[Booking, CRM, CMMS] -.-> SYS
```

## 3. C4 Level 2 — Container diagram

```mermaid
flowchart TD
  APP[App iOS/Android] --> GW[API Gateway + Identity + Tenant]
  WEB[Web và Map Studio] --> GW
  PARTNER[Partner app] --> GW
  GW --> CORE[ASP.NET Core modular monolith]
  CORE --> DB[(PostgreSQL + PostGIS)]
  CORE --> R[(Redis)]
  CORE --> Q[Queue]
  Q --> W[Workers: convert, validate, publish]
  W --> DB
  W --> OS[(Object Storage + CDN)]
  APP -->|tiles, 3D, gói ngoại tuyến| OS
  APP --> SDK[SDK định vị trên thiết bị]
```

## 4. C4 Level 3 — Components

| Component | Trách nhiệm | Yêu cầu |
|---|---|---|
| Consumer Navigation | Tìm kiếm, bản đồ, dẫn đường, phục hồi khi lạc. | NAV |
| Map Studio | Nhập, sửa hình học, graph, POI. | MAP-01–09 |
| Spatial Pipeline | Chuyển đổi BIM/CAD, chuẩn hóa tọa độ, tạo tiles. | MAP-01–08,13 |
| Map Registry | Phiên bản, chất lượng, quyền, phát hành. | MAP-10–12 |
| Navigation Engine | Tìm tuyến, thời gian, thang máy, hạn chế. | ROU |
| Positioning Gateway | Chuẩn hóa dữ liệu từ SDK và thiết bị. | POS |
| Venue Management | Chủ sở hữu, tòa nhà, tầng, cửa, POI. | VEN |
| Identity, Policy, Audit | Phân quyền, cách ly tenant, nhật ký. | SEC |
| Developer Platform | API, SDK, webhook, quota, billing. | DEV |
| Observability & Analytics | Lỗi tuyến, chất lượng định vị, số liệu tổng hợp. | ANA |

C4 Level 4 (phác thảo giao diện thay thế được):

```text
OutdoorMapProvider     → GoogleMapsProvider, MapLibreProvider
IndoorSpatialProvider  → Universal Spatial Model
PositioningProvider    → IndoorAtlasProvider, UwbProvider, SensorFusionProvider, VpsProvider, QrProvider
```

Adapter giảm phụ thuộc nhưng đổi nhà cung cấp vẫn tốn công: dữ liệu, giá và điều khoản khác nhau.

## 5. Data flow offline: tạo bản đồ

```mermaid
flowchart TD
  I[IFC, DWG/DXF, PDF, GIS, quét điện thoại] --> N[Chuẩn hóa đơn vị, tọa độ, cao độ, ID]
  N --> S[Spatial Model: phòng, cửa, hành lang, thang, vùng đi được]
  S --> T3[3D Tiles]
  S --> T2[2D Tiles]
  S --> G[Navigation Graph]
  T3 & T2 & G --> V[Kiểm tra tự động]
  V --> H[Người duyệt]
  H --> P[Phát hành phiên bản bất biến]
```

Nguyên tắc: giữ file nguồn; lỗi có thể đưa người vào khu cấm phải được người xác nhận. IFC mô tả công trình, IndoorGML mô tả không gian điều hướng, hai chuẩn bổ sung nhau. Quét camera không tự tạo ra bản đồ điều hướng hoàn chỉnh; tự dựng toàn bộ từ video là R&D riêng.

## 6. Data flow online

### 6.1. Positioning

```mermaid
flowchart TD
  A[GNSS, Wi-Fi, BLE] --> F[Sensor Fusion + Map Matching]
  B[IMU, Barometer] --> F
  C[UWB, VPS] --> F
  D[QR, chọn tay] --> F
  F --> O[Vị trí, tầng, hướng, độ bất định]
  O --> S[Tiếp tục / định vị lại / hỏi người dùng / tính lại]
```

Hợp nhất bằng Kalman filter hoặc phương pháp xác suất. BLE RSSI không phải phép đo khoảng cách chính xác; UWB cần anchor và thiết bị tương thích; VPS cần đủ đặc trưng và ánh sáng. **Cần kiểm:** iOS không cho ứng dụng quét Wi-Fi, nên khả năng dùng Wi-Fi trên iPhone bị hạn chế.

Nhận diện ảnh đã thử trong dự án (MegaLoc, FAISS, LightGlue, PnP; xem phụ lục) là ứng viên cho `VpsProvider`, không phải lõi bắt buộc.

### 6.2. Routing

Đồ thị có trọng số `G = (V, E)`, chi phí cạnh:

`C(e) = t(e) + P_access(e) + P_risk(e) + P_restriction(e)`

1. Snap điểm đầu, đích vào graph.
2. Lọc cạnh theo quyền, giờ hoạt động, khả năng tiếp cận.
3. A*; Dijkstra khi không có heuristic phù hợp (heuristic không được lớn hơn chi phí thật).
4. Xử lý chuyển tầng, thời gian chờ, trạng thái thang máy.
5. Sinh chỉ dẫn tại các nút quyết định.
6. Lệch tuyến đủ lâu hoặc lối đóng thì tính lại.

Nhiều tòa nhà: tìm tuyến cấp khuôn viên/ngoài trời trước, rồi trong từng tòa, nối bằng cổng chuyển tiếp.

### 6.3. State diagram

```mermaid
stateDiagram-v2
  [*] --> SelectDestination
  SelectDestination --> Locating
  Locating --> NeedConfirmation: độ tin cậy thấp
  NeedConfirmation --> OriginConfirmed: QR/chọn tay
  Locating --> OriginConfirmed: đủ tin
  OriginConfirmed --> Routing
  Routing --> Navigating
  Routing --> SelectDestination: không có đường
  Navigating --> Locating: mất vị trí
  Navigating --> Routing: đi sai/lối đóng
  Navigating --> Arrived
  Arrived --> [*]
```

## 7. Technology decisions (ADR)

| ADR | Chọn | Lý do, phương án dự phòng |
|---|---|---|
| 01 | Modular monolith + worker | Ít vận hành; tách dịch vụ khi thật cần. |
| 02 | .NET 10, ASP.NET Core, OpenAPI | Theo tài liệu nguồn; thay FastAPI của v0.1. |
| 03 | PostgreSQL + PostGIS, Redis | Nguồn sự thật không gian. |
| 04 | Python + IfcOpenShell | Nhập IFC; giấy phép LGPL cần rà soát. |
| 05 | React/TS cho web; React Native + Swift/Kotlin | Web khó đọc BLE, cảm biến; AR cần native. |
| 06 | MapLibre; CesiumJS khi cần | Google Maps qua adapter. |
| 07 | Sở hữu spatial model và graph | Không khóa vào vendor. |
| 08 | Thử SDK định vị (IndoorAtlas) trước | Tự xây khi có lợi thế được chứng minh. |
| 09 | A* tự triển khai; đánh giá pgRouting | Kiểm soát chi phí cạnh. |
| 10 | Phiên bản bất biến, rollback | Không trộn graph giữa các bản. |
| 11 | Azure: Container Apps hoặc AKS, Blob + CDN | Cần chốt nếu địa điểm yêu cầu đặt tại chỗ. |

Nếu cần định vị ảnh tự làm, dùng ALIKED hoặc DISK với LightGlue; tránh SuperPoint vì giấy phép phi thương mại.

## 8. Bảo mật và chất lượng
OIDC/OAuth 2.0, token ngắn hạn, phân quyền theo vai trò và tenant. Tách Public Map API (bản đồ công khai) và Private Venue API (khu hạn chế). TLS, mã hóa lưu trữ, quản lý secrets, audit log, thời hạn lưu dữ liệu, quét mã độc file tải lên, bảo vệ chuỗi cung ứng phần mềm. CI, unit, integration, E2E, kiểm thử thực địa.

## 9. Gate kiến trúc
Duyệt layer, ranh giới component, adapter, hệ tọa độ, nơi đặt dữ liệu, giấy phép. Sau đó chốt API contract, ERD, wireframe và backlog.

**Phê duyệt:** __________ · Ngày: __________
