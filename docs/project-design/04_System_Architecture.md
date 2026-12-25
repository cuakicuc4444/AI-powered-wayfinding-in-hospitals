# MediNav AI — System Architecture & ADR v0.1
**25/12/2026 · Bản thiết kế high-level để mentor duyệt**

Cơ sở: mindmap mới (01), Brief v1.1 (02), SRS v1.1 (03). Mục tiêu tài liệu là duyệt các layer, thành phần, ranh giới trách nhiệm và luồng dữ liệu. Chưa khóa API chi tiết, chưa lập trình sản phẩm.

## 1. Architecture style

Chọn **modular monolith, layered architecture (n-tier)** cho nhóm 2–3 người/4 tuần. Frontend React TypeScript, backend FastAPI, PostgreSQL. AI/GPU worker có thể chạy tiến trình riêng để không chặn API; không tách toàn bộ thành microservice. Offline data builder và online localization dùng cùng model/preprocessing version. Tất cả dựa trên dữ liệu khảo sát được cấp phép.

### Sơ đồ layer

```mermaid
flowchart TD
  subgraph L1[Layer 1 - Presentation]
    W[Mobile Web: Search, Camera, 2D/3D, Navigation]
    ADM[Admin Portal]
  end
  subgraph L2[Layer 2 - Interface and Application]
    API[FastAPI Controllers - input and auth]
    UC[Use cases and orchestration]
  end
  subgraph L3[Layer 3 - Domain]
    LOC[Localization: status and pose rules]
    MAP[Map and Catalog]
    RT[Routing: A* and route policy]
    REL[Version and release rules]
  end
  subgraph L4[Layer 4 - Data and Infrastructure]
    ADP[AI adapters: MegaLoc, SuperPoint, LightGlue, OCR, PnP]
    REPO[Repositories and index adapter]
    JOB[Survey and spatial data builder]
    DB[(PostgreSQL)]
    FS[(Private file store)]
    IDX[(FAISS index)]
    WORK[GPU worker]
  end
  W --> API
  ADM --> API
  API --> UC
  UC --> LOC
  UC --> MAP
  UC --> RT
  UC --> REL
  LOC -->|port| ADP
  MAP -->|port| REPO
  RT -->|port| REPO
  REL -->|port| REPO
  ADP --> WORK
  ADP --> IDX
  REPO --> DB
  REPO --> FS
  JOB --> DB
  JOB --> FS
  JOB --> IDX
```

| Layer | Trách nhiệm | Không làm |
|---|---|---|
| L1 Presentation | Quyền camera/geolocation, frame sampling, các trạng thái UI, map/3D viewer. | Không đọc DB/FAISS trực tiếp, không quyết định kết quả AI. |
| L2 Application | Validate input, phân quyền, điều phối use case, version pin, timeout. | Không để thuật toán phụ thuộc HTTP hoặc UI. |
| L3 Domain | Quy tắc origin, tầng/pose hợp lệ, graph/cost, publish và không đoán vị trí. | Không import FastAPI, ORM, GPU model. |
| L4 Infrastructure | Implement port bằng PostgreSQL, FAISS, model, filesystem, GPU worker, offline builder. | Không thay đổi quy tắc domain. |

Mũi tên giữa L3/L4 mô tả lời gọi qua interface (port); phụ thuộc mã nguồn adapter hướng vào interface domain/application, không ngược lại. UI/UX, API, DB cùng được dẫn xuất từ SRS, không để thiết kế UI chứa ERD/API như nhánh con.

## 2. C4 Level 1 — System context

```mermaid
flowchart LR
  VIS[Khách, bệnh nhân, nhân viên] -->|Tìm đích, camera, GPS| SYS[MediNav AI]
  ADM[Admin hoặc Surveyor] -->|Khảo sát, quản lý| SYS
  HOS[Reviewer bệnh viện] -->|Duyệt dữ liệu và tuyến| SYS
  SYS -->|Bản đồ, trạng thái, chỉ dẫn| VIS
  HOS -. cung cấp BIM/mặt bằng nếu có .-> SYS
```

Bệnh viện không cần cung cấp HIS để MVP chạy. Quyền lưu dữ liệu nội bộ phải được xác định; không gửi camera query ra dịch vụ AI công khai.

## 3. C4 Level 2 — Container diagram

```mermaid
flowchart LR
  U[Browser mobile] -->|HTTPS| WEB[React TS Web]
  A[Admin browser] -->|HTTPS| WEB
  WEB -->|JSON and frames| API[FastAPI modular monolith]
  API -->|SQL| DB[(PostgreSQL)]
  API -->|approved assets| FILE[(Private file store)]
  API -->|bounded inference request| AI[AI GPU worker]
  AI -->|read index| F[(FAISS versioned index)]
  AI -->|reference and landmarks| FILE
  TOOL[Offline survey and COLMAP builder] --> FILE
  TOOL --> F
  TOOL -->|draft metadata| DB
```

- Worker là tiến trình điều phối một hoặc nhiều model trên GPU; API có timeout, giới hạn số job đồng thời và queue hữu hạn. Không cấp cho worker quyền publish.
- Data builder nội bộ chạy offline, kết quả draft. Không chạy COLMAP trên request người dùng.
- API đọc version đã publish; worker nạp index/cache theo version, tải trước khi chuyển active.
- TypeScript/Three.js nhận asset GLB tối ưu từ API hoặc static endpoint có whitelist; dữ liệu khảo sát raw không bao giờ public.

## 4. C4 Level 3 — Components
| Component | Trách nhiệm | FR |
|---|---|---|
| Catalog | Tìm tên, alias, chi tiết khoa/phòng và hỗ trợ. | 01,02,14 |
| Localization | Quality, GPS prior, retrieval, verification, floor fusion, confidence/unknown. | 04–08,25–27 |
| Pose Estimation | 2D–3D pairing, PnP-RANSAC, pose conversion, validation (P1). | 30 |
| Map/3D | Floor/map asset, graph/POI alignment, 2D/Three.js. | 03,28,29 |
| Routing | A*, route policy, connector, no-route, reroute. | 09,10,13,31 |
| Navigation | UI theo chặng, trạng thái hướng và overlay. | 11,12 |
| Survey & AI worker | Ingest, lọc/duyệt, SfM, embedding, index, benchmark. | 18–20,24,28 |
| Admin/Release | RBAC, CRUD, validator, approval, publish/rollback, audit. | 15–17,21–23 |
| Infrastructure | DB adapter, private files, worker health, metrics, backup. | NFR-02,03,04,09–11 |

C4 Level 4 (class-level phác thảo, chưa khóa code):
- `LocalizationProvider.localize(query, map_version) -> LocalizationResult`
- `FeatureExtractor.embed(frame) -> Descriptor`; `VectorIndex.search(descriptor, prior, k) -> Candidate[]`
- `LocalMatcher.match(frame, reference) -> Correspondences`; `PoseEstimator.estimate(matches3D, intrinsics) -> PoseResult`
- `RouteSolver.solve(graph, origin, destination, policy) -> RouteResult`
- `GraphRepository.load(version)`, `MapRepository.active(building_id)`, `VersionPublisher.publish(draft)`.
- Strategy cho localizer/route solver; Adapter cho model; Repository cho DB; dependency inversion để thay thế SIFT hoặc GPU worker mà không đổi domain.

## 5. Data flow offline: tạo dữ liệu bệnh viện

```mermaid
flowchart TD
  A[Khảo sát ảnh/video có quyền, nhiều góc và độ chồng lấn] --> B[Keyframes: OpenCV/FFmpeg, lọc chất lượng, duyệt riêng tư]
  B --> C[COLMAP SfM: camera poses + sparse points]
  C --> D[Căn chỉnh metric bằng mốc đo và hệ trục bệnh viện]
  D --> E[Spatial Map: 3D landmark + ảnh quan sát + pose]
  D --> F[Dense reconstruction/mesh nếu khả thi, tối ưu GLB]
  B --> G[MegaLoc global descriptors + local descriptors]
  G --> H[FAISS index + reference ID mapping]
  E --> I[Versioned draft bundle]
  F --> I
  H --> I
  J[POI + graph đo/duyệt thủ công] --> I
  BIM[BIM tùy điều kiện] -->|align, semantic IDs| D
  I --> K[Benchmark, validate, hospital review]
  K --> L[Publish atomically]
```

COLMAP SfM cung cấp điểm 3D và pose tương đối, không tự tạo BIM, graph đi được hay thang đo mét. Cần quay vừa đi (parallax), nhiều góc, đủ overlap; chỉ xoay một chỗ không đủ tái tạo chiều sâu. Dense reconstruction/mesh là bước bổ sung, tùy GPU. Căn chỉnh các tầng vào một hệ tọa độ chung bằng mốc đo dư thừa và kiểm sai số tại mốc không dùng fit. Nếu có BIM, dùng nó làm lớp bổ sung semantic/hình học, không thay thế khảo sát thị giác.

### Output contract ở mức dữ liệu
- reference image ID ↔ image URI, floor, anchor (nếu có), camera pose, intrinsics, split.
- embedding float32 8448 chiều chuẩn hóa, model/preprocess hash; FAISS vector ID ↔ reference ID; local descriptors được lưu theo asset.
- spatial landmarks XYZ (m sau alignment) ↔ observation (reference ID, pixel u/v, descriptor/keypoint index), quality.
- model mesh GLB và mặt bằng 2D, metadata đơn vị/trục/transform; graph node/edge đã xác minh; nguồn BIM tùy chọn.
- Bundle immutable chứa manifest checksum, map version, index version, model version và coordinate frame. Dữ liệu test tách riêng, không đưa vào index publish.

## 6. Data flow online: định vị và tìm tuyến

```mermaid
sequenceDiagram
  participant U as Visitor
  participant W as Web
  participant A as FastAPI
  participant V as AI worker
  participant D as Map/Graph repository
  U->>W: Chọn POI và cấp quyền (nếu có)
  W->>A: Lấy map version và POI
  W->>A: Frames + GPS accuracy + map version
  A->>V: Localize trên index phiên bản đã nạp
  V->>V: FQA, MegaLoc, FAISS Top-K
  V->>V: SuperPoint + LightGlue + RANSAC
  V->>V: OCR/multi-frame; PnP nếu đủ 2D–3D
  V-->>A: matched/ambiguous/unknown [pose optional]
  alt Không đủ bằng chứng
    A-->>W: Yêu cầu quét thêm hoặc QR/chọn mốc
    U->>W: Xác nhận vị trí
  else Đủ bằng chứng
    A-->>W: Mốc/tầng, pose nếu đã kiểm chứng
  end
  W->>A: Request route từ origin đã xác nhận tới POI
  A->>D: Load graph đúng version
  A->>A: Loại cạnh cấm, tìm đường A*
  A-->>W: Route và hướng dẫn hoặc no_route
  W-->>U: Hiển thị map, từng chặng
```

- GPS browser gồm lat/lon/accuracy; chuyển vào vùng bệnh viện nếu có georeference. Không hard filter; dữ liệu thiếu/sai hoặc kết quả mơ hồ thì mở rộng vùng tìm kiếm.
- FQA lấy một số frame tốt, đủ khác biệt; giữ max bytes/frame count, timeout. MegaLoc trả vector, Top-K theo cosine với vector chuẩn hóa. Rank score không phải confidence xác suất.
- Local features + RANSAC xác minh điểm; không mặc định hình học đúng là tầng đúng. Tổng hợp OCR biển tầng/phòng (đối chiếu catalog), multi-frame, lịch sử nếu có. Nếu T1/T3 vẫn không phân biệt được, hỏi lại.
- P1 metric pose: dùng điểm ảnh 2D và landmark 3D tương ứng, K/distortion; solvePnPRansac trả world-to-camera R,t; camera center = -Rᵀt; camera-to-world Rᵀ sau đổi trục. Giữ quaternion nội bộ, Euler chỉ để hiển thị (độ, quy ước yaw/pitch/roll phải thống nhất); kiểm inliers, reprojection, độ phân bố và floor range. Thiếu intrinsics/scale/landmark → pose null.
- A* nhận origin đã xác nhận, snap vào node/edge hợp lệ cùng tầng, đích là entry node. Loại cạnh cấm/đóng trước tìm tuyến. Heuristic Euclid (m) chỉ dùng khi cost không nhỏ hơn khoảng cách; nếu cost không đảm bảo, h=0 (Dijkstra). Không tự nối qua tường hoặc qua tầng.
- Camera hướng dẫn dạng overlay nếu hướng đã biết; không cam kết liên tục world-locked AR. Quét lại mốc để cập nhật; VIO/SLAM là roadmap.

### State diagram — Navigation session

```mermaid
stateDiagram-v2
  [*] --> SelectDestination
  SelectDestination --> Locating
  Locating --> NeedConfirmation: ambiguous/unknown/denied
  NeedConfirmation --> Locating: rescan
  NeedConfirmation --> OriginConfirmed: valid QR/manual
  Locating --> OriginConfirmed: accepted
  OriginConfirmed --> Routing
  Routing --> Navigating: route found
  Routing --> NeedConfirmation: no route / origin invalid
  Navigating --> Locating: lost/relocalize
  Navigating --> Routing: confirmed new origin
  Navigating --> Arrived: destination confirmed
  Arrived --> [*]
```

Nếu no route do graph đứt/đích đóng, UI phải giải thích không có tuyến và cho đổi đích hoặc hỏi nhân viên; không liên tục định vị lại vô ích.

## 7. Technology decisions (ADR tóm tắt)
| ADR | Chọn ưu tiên | Lý do và phương án dự phòng |
|---|---|---|
| ADR-01 | Modular monolith + worker | Ít vận hành; microservices chưa cần. |
| ADR-02 | React/TS + Three.js | Mobile-first; 2D SVG fallback, web native để sau. |
| ADR-03 | FastAPI + PostgreSQL | Python AI integration, dữ liệu quan hệ có version; không bắt dùng nhiều DB. |
| ADR-04 | MegaLoc + FAISS | Retrieval GPU, index local; SIFT/ORB baseline, pgvector nếu có nhu cầu SQL vector. |
| ADR-05 | SuperPoint + LightGlue | Ưu tiên GPU/HLoc integration; DISK/ALIKED hoặc SIFT + BFMatcher dự phòng; kiểm license code/weights. |
| ADR-06 | COLMAP + GLB + optional BIM | SfM landmark và pose; mesh cần bước bổ sung; BIM nếu viện cấp, không tự tạo BIM. |
| ADR-07 | PaddleOCR + multi-frame + QR | Giải quyết nhầm tầng; OCR sai/không thấy biển → ambiguous. |
| ADR-08 | PnP-RANSAC | 6-DoF P1 nếu có map metric/intrinsics; discrete anchor là baseline. |
| ADR-09 | A* + graph policy | Đường được xác minh, Dijkstra khi h=0. |
| ADR-10 | Versioned bundle, private data | Atomic active pointer, rollback, không lưu query mặc định; không trộn map/index. |

Tất cả tên công nghệ là lựa chọn ưu tiên thiết kế; xác nhận benchmark, bản quyền mã/trọng số/dataset, phụ thuộc OS/GPU và cấu hình trước khi chốt production.

## 8. Hạ tầng và quality
On-premises hoặc VM được bệnh viện duyệt. HTTPS cho camera và geolocation; giới hạn upload, rate limit, auth/RBAC server cho admin. Private file store + DB, backup đồng bộ, checksum index; log không ảnh query, không thông tin bệnh nhân. CI lint/typecheck/unit, integration, E2E và field test. Chưa cần Kubernetes/cloud managed. Colab dùng dữ liệu demo công khai hoặc đã được phép đưa ra môi trường đó.

## 9. Gate kiến trúc
Mentor review 4 layer, C4 context/container/component, trách nhiệm, input/output, offline/online, phạm vi 3D/pose, hệ tọa độ, rủi ro tracking, giấy phép và hạ tầng. Sau duyệt tài liệu 05, mới chốt API/OpenAPI, UI wireframe, schema SQL/migration và backlog.

**Phê duyệt:** __________ · Ngày: __________
