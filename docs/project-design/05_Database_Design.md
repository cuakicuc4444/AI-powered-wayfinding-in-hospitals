# MediNav AI — Database Design & ERD v0.1
**25/12/2026 · Review draft · Logical/physical design proposal**

Dựa trên mindmap (01), Brief (02), SRS (03), Architecture (04). Mục tiêu: mentor duyệt thực thể, quan hệ, ownership và thiết kế lưu trữ. Chưa khóa SQL DDL/migration và chưa chạy trên PostgreSQL thực tế.

## 1. Mục đích và nguyên tắc

- PostgreSQL lưu thông tin bệnh viện, tầng, phòng/POI, node/edge, anchor, phiên bản, metadata khảo sát/AI, quản trị.
- File store nội bộ lưu ảnh/video được cấp phép, descriptors, COLMAP model, point cloud, mesh GLB, mặt bằng 2D, BIM nếu có. Không lưu file media lớn hoặc toàn bộ vector vào mỗi row POI.
- FAISS lưu chỉ mục global descriptor (8448 chiều); metadata ánh xạ vector ID với reference image ID. PostgreSQL là nguồn sự thật về phiên bản, quyền và identity; FAISS là index có thể tái tạo.
- Spatial Map khác với visual mesh và routing graph. Một point 3D không mặc nhiên là node đi được; một vector 8448 chiều đại diện một ảnh, không phải tọa độ XYZ.
- Không có bảng bắt buộc lưu ảnh/video/GPS của khách hoặc thông tin bệnh nhân. Session điều hướng tạm thời, có thể xử lý client, log chỉ chứa dữ liệu tổng hợp/khử định danh.

## 2. Entity Relationship Diagram (ERD)

Sơ đồ chia hai vùng để dễ review; các thực thể MAP_VERSION, FLOOR, ANCHOR và ASSET dùng chung. PK/FK chi tiết ở mục 3–4. Cardinality biểu thị thiết kế logic, các ràng buộc version và vai trò xem mục 5.

### 2.1. Bản đồ, graph, phiên bản và quản trị

```mermaid
erDiagram
  HOSPITAL ||--o{ BUILDING : contains
  BUILDING ||--o{ MAP_VERSION : versions
  BUILDING ||--o| BUILDING_RELEASE : active_pointer
  MAP_VERSION ||--o| BUILDING_RELEASE : selected
  MAP_VERSION ||--o{ FLOOR : includes
  MAP_VERSION ||--o{ ASSET : owns
  FLOOR ||--o{ ROUTE_NODE : contains
  FLOOR ||--o{ POI : contains
  ROUTE_NODE ||--o{ POI : entrance_for
  POI ||--o{ POI_ALIAS : named_by
  ROUTE_NODE ||--o{ ROUTE_EDGE : starts
  ROUTE_NODE ||--o{ ROUTE_EDGE : ends
  ROUTE_EDGE ||--o{ EDGE_RULE : restricted_by
  FLOOR ||--o{ ANCHOR : contains
  ROUTE_NODE ||--o{ ANCHOR : maps_to
  ANCHOR ||--o{ QR_MARKER : identifies
  ADMIN_USER ||--o{ USER_ROLE : granted
  ROLE ||--o{ USER_ROLE : assigned
  ADMIN_USER ||--o{ AUDIT_LOG : performs
  MAP_VERSION ||--o{ AUDIT_LOG : concerns
```

### 2.2. Khảo sát và dữ liệu định vị

```mermaid
erDiagram
  MAP_VERSION ||--o{ SURVEY_SESSION : scopes
  SURVEY_SESSION ||--o{ SOURCE_MEDIA : collects
  ASSET ||--o| SOURCE_MEDIA : stores
  SOURCE_MEDIA ||--o{ REFERENCE_IMAGE : produces
  ASSET ||--o{ REFERENCE_IMAGE : stores_frame
  FLOOR o|--o{ REFERENCE_IMAGE : location
  ANCHOR o|--o{ REFERENCE_IMAGE : optional_label
  MAP_VERSION ||--o{ DATASET_VERSION : datasets
  DATASET_VERSION ||--o{ DATASET_MEMBER : contains
  REFERENCE_IMAGE ||--o{ DATASET_MEMBER : split
  DATASET_VERSION ||--o{ VECTOR_INDEX : indexed
  MODEL_VERSION ||--o{ VECTOR_INDEX : global_model
  VECTOR_INDEX ||--o{ VECTOR_ENTRY : includes
  REFERENCE_IMAGE ||--o{ VECTOR_ENTRY : represents
  MAP_VERSION ||--o{ SPATIAL_MAP : spatial_artifact
  SPATIAL_MAP ||--o{ LANDMARK_3D : points
  LANDMARK_3D ||--o{ OBSERVATION_2D : observed
  REFERENCE_IMAGE ||--o{ OBSERVATION_2D : feature
  CAMERA_PROFILE o|--o{ REFERENCE_IMAGE : calibration
  REFERENCE_IMAGE ||--o| IMAGE_POSE : registered
  SPATIAL_MAP ||--o{ IMAGE_POSE : defines
```

## 3. Data dictionary — bản đồ và định tuyến
Mỗi bảng có khóa `id` UUID nếu không ghi khóa khác. Các trường tọa độ và góc kiểu double precision; thời gian `timestamptz`. FK bắt buộc trừ khi ghi optional. Các danh mục check/enum và trigger cụ thể triển khai ở bước SQL. Bảng nội dung theo map version có khóa ghép hỗ trợ kiểm tra cross-version.

| Bảng | Trường chính | Trách nhiệm |
|---|---|---|
| hospital | id, name | Cơ sở bệnh viện. |
| building | id, hospital_id FK, code, name | Tòa nhà; code duy nhất trong hospital. |
| map_version | id, building_id FK, version_no, state, coordinate_frame, georef_transform optional, created_at, approved_by optional, approved_at optional, manifest_asset_id optional | Snapshot draft/validated/approved/retired. Coordinate frame, transform và manifest immutable sau approve. |
| building_release | building_id PK/FK, map_version_id FK, activated_at | Active pointer duy nhất mỗi building; atomic publish/rollback. |
| floor | id, map_version_id FK, code, name, sort_order, elevation_m, upper_boundary_m, floorplan_asset_id optional, mesh_asset_id optional | Mỗi tầng có cao độ kết hợp ranh giới/polygon nếu cần; cùng version. |
| route_node | id, map_version_id FK, floor_id FK, x_m, y_m, z_m, kind, is_enabled | Điểm có thể đi/đứng, junction, entry, elevator/stair. |
| route_edge | id, map_version_id FK, from_node_id FK, to_node_id FK, length_m, kind, polyline optional, is_enabled | Cạnh có hướng; hai chiều lưu hai cạnh; connector là loại riêng. |
| edge_rule | id, edge_id FK, rule_type, rule_value, valid_from optional, valid_until optional | Loại khu cấm/đóng, profile/accessibility đã xác minh. Rule không tự cấp quyền công cộng. |
| poi | id, map_version_id FK, floor_id FK, entry_node_id FK, code, name, category, description optional, status | Khoa, phòng, tiện ích; entry node mới là đích routing. |
| poi_alias | id, poi_id FK, alias, normalized_alias | Tên khác/từ khóa, không trộn vào cột danh sách. |
| anchor | id, map_version_id FK, floor_id FK, node_id FK, code, label, x_m, y_m, z_m, heading_deg optional | Mốc định vị rời rạc; heading là nhãn đo được hoặc null. |
| qr_marker | id, anchor_id FK, public_token, state | QR không chứa dữ liệu nhạy cảm; token duy nhất, vô hiệu hóa khi cần. |
| asset | id, map_version_id FK, kind, storage_key, mime_type, bytes, sha256, sensitivity, review_status | Metadata file, không chứa signed URL cố định. File store private; API chỉ phục vụ whitelist asset đã duyệt. |

## 4. Data dictionary — khảo sát, AI, quyền và audit

| Bảng | Trường chính | Trách nhiệm |
|---|---|---|
| survey_session | id, map_version_id FK, collected_by FK admin_user, permission_ref, area_description, captured_at, retention_until optional | Truy vết lần khảo sát và quyền xử lý. |
| source_media | id, survey_session_id FK, asset_id FK unique, type, capture_time, review_status | File video/ảnh nguồn; retention theo quyền. |
| reference_image | id, map_version_id FK, source_media_id FK, asset_id FK, floor_id optional FK, anchor_id optional FK, camera_profile_id optional FK, frame_timestamp_ms optional, quality_score optional, review_status | Frame được chọn; floor bắt buộc với known/reference, null nếu unknown ngoài phạm vi; không giả pose/hướng khi thiếu. |
| camera_profile | id, model_label, image_width, image_height, fx, fy, cx, cy, distortion_params, calibration_source | Intrinsics theo độ phân giải/lens; profile tham chiếu có thể đo hoặc ước lượng, lưu nguồn và chất lượng. |
| image_pose | reference_image_id PK/FK, spatial_map_id FK, camera_x, camera_y, camera_z, qx, qy, qz, qw, reprojection_error_px optional, pose_quality | Pose camera-to-map (m); chỉ có khi register/alignment đạt. Quaternion chuẩn hóa. |
| dataset_version | id, map_version_id FK, version_no, manifest_asset_id FK, state | Manifest và split đóng băng phục vụ benchmark/index. |
| dataset_member | dataset_version_id + reference_image_id PK/FK, split | reference/validation/test/unknown; mỗi ảnh chỉ một split trong mỗi dataset. Tách độc lập theo survey session. |
| model_version | id, model_name, version_label, weights_sha256, preprocess_version, dimension optional, license_review_state | Metadata global/local/OCR model; MegaLoc 8448 cho cấu hình hiện tại. |
| vector_index | id, dataset_version_id FK, model_version_id FK, index_asset_id FK, manifest_asset_id FK, dimension, metric, entry_count, state | FAISS artifact và manifest ánh xạ. |
| vector_entry | vector_index_id + vector_id PK, reference_image_id FK, embedding_asset_id optional FK | ID 64-bit index → ảnh; unique(index_id, reference_id). Embedding cache có thể tái tạo. |
| spatial_map | id, map_version_id FK, model_asset_id FK, feature_asset_id optional FK, transform_to_map, metric_valid, calibration_report_asset_id optional FK | COLMAP model, transform, chất lượng; sparse landmarks cần có. |
| landmark_3d (logical) | spatial_map_id + point_id PK, x_m, y_m, z_m, quality | Điểm không gian vật lý, không phải route node. Có thể lưu dạng file đã version thay vì row DB. |
| observation_2d (logical) | spatial_map_id + point_id FK, reference_image_id FK, keypoint_index, u_px, v_px; PK(spatial_map_id,reference_image_id,keypoint_index) | Ánh xạ điểm 2D–3D cho PnP. Có thể lưu trong COLMAP/HDF5 artifact. |
| admin_user | id, username unique, password_hash/identity_subject, state | Không lưu mật khẩu rõ. |
| role | id, code unique | admin, surveyor, reviewer (vai trò có thể kiêm). |
| user_role | user_id + role_id PK/FK | Quan hệ nhiều-nhiều. |
| audit_log | id, actor_id FK, map_version_id FK, action, entity_ref, created_at, redacted_details | Audit thay đổi, không log ảnh hoặc vị trí khách. |

**Quyết định vật lý ưu tiên cho MVP:** lưu ảnh/mesh/descriptor/index và landmark/observation khối lượng lớn trong file COLMAP/HDF5 riêng, truy xuất theo manifest ID. ERD thể hiện quan hệ logic LANDMARK_3D/OBSERVATION_2D; không buộc tạo hàng triệu row PostgreSQL. Các pose và metadata tần suất thấp lưu PostgreSQL; query raw được xử lý tạm và xóa. Nếu cần truy vấn không gian quy mô lớn, cân nhắc PostGIS; chưa bắt buộc. Không dùng pgvector song song FAISS nếu không có lý do.

## 5. Constraints, coordinate convention và lập chỉ mục

- PK/FK/NOT NULL/CHECK/UNIQUE: `(building_id, version_no)`; `(map_version_id, floor.code)`; `(map_version_id, poi.code)`; `(map_version_id, anchor.code)`; `(poi_id, normalized_alias)`.
- Các child có FK ghép `(map_version_id, parent_id)` tới candidate key của parent tương ứng. Với POI/anchor, entry/node phải cùng version và floor; với edge, hai đầu phải cùng version, khác floor chỉ khi kind là connector và đã xác minh. Dùng CHECK/constraint trigger/validation publish cho các quy tắc nhiều bảng.
- `length_m > 0`, hai đầu edge khác nhau, tọa độ hữu hạn; floor upper_boundary > elevation. Không ép các tầng có geometry giống nhau là cùng POI.
- asset FK phải cùng map version; approval không cho dùng media chưa được duyệt, split test/unknown không có trong FAISS publish; vector index dimension và preprocessing phải tương thích model. Kiểm số entry, checksum, ID mapping, 2D–3D correspondence hợp lệ trước publish. File logical landmark/observation được kiểm bằng validator thay vì FK vật lý.
- `building_release` tham chiếu version cùng building và đã approved, update transaction. Không xóa version active hoặc đang được pin bởi phiên điều hướng; rollback chỉ tới version đã duyệt tương thích.
- Index B-tree theo (map_version_id, floor_id), FK và trạng thái, unique token QR, POI alias normalized. Tìm tiếng Việt không dấu có thể dùng normalized text + pg_trgm nếu cần. FAISS cosine qua inner product trên vector đã normalize; prototype ưu tiên IndexFlatIP (exact), benchmark trước ANN.

### Hệ tọa độ
Dùng hệ cục bộ tay phải, đơn vị mét: X,Y nằm trên mặt bằng, Z hướng lên; gốc và yaw 0° theo trục bệnh viện được ghi trong coordinate_frame. Quy ước yaw = góc quay từ +Y về +X khi nhìn từ trên, pitch dương khi ngẩng, roll dương theo chiều quay camera được quy định trong contract chi tiết; quaternion camera-to-map là chuẩn lưu trữ, Euler chỉ trình bày. Three.js Y-up có transform ví dụ (x,y,z) → (x,z,-y). GPS WGS84 cần transform riêng từ mốc GPS đã đo để dùng coarse prior; không suy ra tầng trực tiếp từ GPS altitude. Đây là thay đổi so với quy ước Y-up trong master cũ và cần mentor duyệt.

COLMAP map ban đầu scale tùy ý; trước metric localization phải fit similarity transform (scale, R, t) từ mốc đo không thẳng hàng, dùng mốc kiểm độc lập và ghi residual. Các tầng, mesh, BIM, node/edge, anchor và pose phải nằm trong cùng hệ tọa độ hoặc có transform đã kiểm định. Floor detection từ tầng ứng viên/biển/pose và ranh giới tầng; Z camera không phải cao độ mặt sàn.

## 6. Ví dụ dữ liệu và truy vấn

Ví dụ minh họa không phải dữ liệu bệnh viện thật:
- `F03` (tầng 3) có cao độ sàn 4 m, ranh trên 7 m; `POI_305` có entry node `N305` ở (16,22,4).
- `A_LIFT_3` là mốc thang tầng 3 tại (14,20,4), liên kết node công cộng; ảnh `IMG_001` có camera pose (14.2,20.1,5.6) và `floor_id=F03`.
- FAISS trả vector_id=42 → reference_image_id=IMG_001 → floor/anchor; khi 2D–3D hợp lệ có thể trả camera pose, nếu không chỉ trả mốc/tầng.
- A* dùng origin phù hợp trên graph, destination=N305, không dùng camera Z như Z của sàn.

| Use case | Đọc/ghi bảng hoặc artifact |
|---|---|
| Tìm điểm đến | building_release → floor/poi/poi_alias (FR-01,02) |
| Định vị | vector_index → vector_entry → reference_image/floor/anchor; spatial_map/observation nếu PnP (FR-05,27,30) |
| Route | poi.entry_node, origin anchor, route_node/edge/edge_rule (FR-09,31) |
| Dựng mô hình | survey_session/source_media/reference_image → spatial_map/asset/image_pose (FR-18–20,28,29) |
| Quản trị | admin_user/role/user_role/audit_log; draft map_version (FR-15–23) |
| Phát hành | kiểm manifest → building_release update, audit, reload/index pin (FR-21,22) |

## 7. Normalization, denormalization và lifecycle
Thiết kế quan hệ theo 3NF ở metadata: tách alias, rule, role, membership và version. Version là một ranh giới snapshot có chủ ý; khi tạo bản mới, copy metadata hoặc tham chiếu blob immutable qua manifest có kiểm checksum. Không tạo lại raw video không cần thiết.

Denormalize để đọc nhanh: bundle JSON/GLB đồ thị và danh mục publish, compiled graph adjacency, FAISS index/candidate metadata cache. Bản publish chỉ là snapshot tạo từ draft đã duyệt; PostgreSQL vẫn quản lý version. Cache không dùng để sửa nguồn sự thật.

Lifecycle: draft → validate → approved → active pointer → retired (khi đủ điều kiện). Publish: chuẩn bị file checksum/worker cache, kiểm DB constraints, transaction cập nhật pointer + audit, pin version cho mỗi request. Nếu file chuẩn bị lỗi không đổi pointer. Rollback đổi pointer lại bundle tương thích. Backup PostgreSQL + files + index + manifest; kiểm khôi phục. Retention raw/media theo bệnh viện; xóa dữ liệu nhạy cảm chưa được phép; không ghi query media. Kiểm tra version đang phụ thuộc trước xóa asset, rebuild index và invalidate bundle nếu cần.

## 8. Các quyết định cần duyệt trước SQL
1. ERD, cardinality, phiên bản snapshot, folder/file store và phân quyền.
2. Hệ tọa độ Z-up, gốc, định hướng, mốc đo, cách georeference.
3. FAISS và metadata PostgreSQL; lưu điểm/observation dạng file cho MVP.
4. Phạm vi pilot/đích 100–150, nguồn POI, đường đi và người duyệt.
5. Quy tắc lưu dữ liệu, backup và retention.

Sau duyệt: SQL schema PostgreSQL, migrations, seed giả lập, tests FK/cross-version/edge policy, benchmark index/SQL, API schema. Tài liệu này chưa phải schema đã chạy.

**Phê duyệt:** __________ · Ngày: __________
