# Universal 3D Indoor–Outdoor Navigation — Database Design & ERD v2.0
**30/12/2026 · Review draft · Chưa chạy trên PostgreSQL thực tế**

## 1. Nguyên tắc

- PostgreSQL + PostGIS là nguồn sự thật về không gian, phiên bản và quyền.
- File BIM, mô hình 3D, tiles, ảnh quét nằm ở object storage; DB chỉ giữ metadata. Redis là cache, mất được.
- Mọi dữ liệu thuộc một tenant.
- ID nghiệp vụ tách khỏi ID phần tử trong file BIM.
- Hình học và navigation graph đều có phiên bản; bản đã phát hành là bất biến.

## 2. ERD

### 2.1. Không gian và bản đồ

```mermaid
erDiagram
  TENANT ||--o{ VENUE : owns
  VENUE ||--o{ BUILDING : contains
  VENUE ||--o{ MAP_VERSION : versions
  MAP_VERSION ||--o{ FLOOR : snapshot
  BUILDING ||--o{ FLOOR : has
  FLOOR ||--o{ SPACE : contains
  SPACE ||--o{ POI : has
  POI ||--o{ POI_ALIAS : named_by
  FLOOR ||--o{ DOOR : contains
  FLOOR ||--o{ NAV_NODE : contains
  NAV_NODE ||--o{ NAV_EDGE : source
  NAV_NODE ||--o{ NAV_EDGE : target
  FLOOR ||--o{ FLOOR_CONNECTOR : links
  FLOOR ||--o{ POSITIONING_ANCHOR : contains
```

### 2.2. Vận hành, quản trị, nền tảng

```mermaid
erDiagram
  TENANT ||--o{ APP_USER : has
  APP_USER ||--o{ ROLE_GRANT : receives
  VENUE o|--o{ ROLE_GRANT : scope
  APP_USER ||--o{ AUDIT_LOG : performs
  VENUE ||--o{ IMPORT_JOB : runs
  IMPORT_JOB ||--o{ ASSET : produces
  MAP_VERSION ||--o{ ASSET : publishes
  NAV_EDGE ||--o{ CLOSURE : blocked_by
  TENANT ||--o{ API_CLIENT : issues
  API_CLIENT ||--o{ WEBHOOK : subscribes
  VENUE ||--o{ POSITION_OBSERVATION : diagnoses
```

## 3. Data dictionary

Khóa `id` là UUID. Tọa độ cục bộ tính bằng mét; thời gian `timestamptz`.

| Bảng | Trường chính | Mục đích |
|---|---|---|
| tenant | id, name | Đơn vị sở hữu. |
| venue | id, tenant_id, name, location, active_version_id | Khuôn viên, địa điểm; con trỏ bản đang phát hành. |
| building | id, venue_id, name, geography, coordinate_frame_id, transform | Tòa nhà và phép đổi sang tọa độ địa lý. |
| map_version | id, venue_id, version, status, published_at, approved_by | draft → validated → approved → published → retired. |
| floor | id, map_version_id, building_id, level_index, name, elevation_m | Hỗ trợ hầm, lửng, cao độ không đều. |
| space | id, floor_id, space_type, geometry_3d, visibility | Phòng, hành lang, vùng đi được; visibility: public/private/sensitive. |
| poi | id, space_id, door_id, name, category, code, access_policy | Điểm đến; dẫn đến cửa. |
| poi_alias | id, poi_id, alias, lang | Tên gọi khác, đa ngôn ngữ. |
| door | id, floor_id, geometry, access_state | Cửa và trạng thái. |
| nav_node | id, floor_id, node_type, x_m, y_m, z_m | Điểm rẽ, cửa, đầu thang. |
| nav_edge | id, source_node_id, target_node_id, length_m, edge_type, bidirectional, accessible, width_m, slope, travel_time_s, status | Lối đi. |
| floor_connector | id, connector_type, from_floor_id, to_floor_id, edge_id | Thang máy, thang bộ, thang cuốn. |
| closure | id, edge_id, reason, valid_from, valid_until | Đóng tạm, không cần phát hành bản mới. |
| positioning_anchor | id, floor_id, anchor_type, position, provider_ref, public_token | QR, NFC, BLE, UWB, mốc VPS. |
| position_observation | id, venue_id, session_id, timestamp, position, accuracy, source | Chỉ để chẩn đoán khi có consent, có thời hạn xóa; không gắn danh tính. |
| app_user | id, tenant_id, identity_subject, state | Đăng nhập qua OIDC, không lưu mật khẩu. |
| role_grant | id, user_id, venue_id (rỗng = toàn tenant), role | Phân quyền theo địa điểm; giá trị role ở mục 3.1. |
| audit_log | id, actor_id, venue_id, action, entity_ref, created_at | Ai sửa gì, lúc nào. |
| import_job | id, venue_id, source_type, status, error_report | Pipeline nhập dữ liệu. |
| asset | id, map_version_id, import_job_id, kind, storage_key, sha256, sensitivity | Metadata file. |
| api_client | id, tenant_id, key_hash, quota, status | Truy cập API, không lưu key rõ. |
| webhook | id, api_client_id, event_type, url, secret_ref | Thông báo thay đổi. |

Cấu hình thương hiệu và dữ liệu analytics tổng hợp được thiết kế ở đợt P1.

### 3.1. Giá trị của role

| Mã | Giá trị lưu | Phạm vi |
|---|---|---|
| R01 | không lưu (không đăng nhập) | Công khai |
| R02 | employee | Venue |
| R03 | map_creator | Venue |
| R04 | facility_manager | Venue |
| R05 | enterprise_admin | Tenant |
| R06 | platform_operator | Toàn nền tảng |
| R07 | api_integrator | Tenant |

Một người có thể giữ nhiều role. R06 vượt ra ngoài tenant nên không cấp qua role_grant của tenant; cần cơ chế cấp riêng, chốt khi làm nền tảng nhiều tenant. API_CLIENT là khóa của ứng dụng tích hợp, khác với tài khoản người R07.

## 4. SQL tối giản (minh họa, chưa phải schema production)

```sql
CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE venue (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL,
    name TEXT NOT NULL,
    location GEOGRAPHY(POINT, 4326),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE building (
    id UUID PRIMARY KEY,
    venue_id UUID NOT NULL REFERENCES venue(id),
    name TEXT NOT NULL,
    coordinate_frame_id UUID NOT NULL
);

CREATE TABLE floor (
    id UUID PRIMARY KEY,
    building_id UUID NOT NULL REFERENCES building(id),
    level_index INTEGER NOT NULL,
    elevation_m DOUBLE PRECISION NOT NULL,
    UNIQUE (building_id, level_index)
);

CREATE TABLE nav_node (
    id UUID PRIMARY KEY,
    floor_id UUID NOT NULL REFERENCES floor(id),
    node_type TEXT NOT NULL,
    x_m DOUBLE PRECISION NOT NULL,
    y_m DOUBLE PRECISION NOT NULL,
    z_m DOUBLE PRECISION NOT NULL
);

CREATE TABLE nav_edge (
    id UUID PRIMARY KEY,
    source_node_id UUID NOT NULL REFERENCES nav_node(id),
    target_node_id UUID NOT NULL REFERENCES nav_node(id),
    length_m DOUBLE PRECISION NOT NULL CHECK (length_m > 0),
    edge_type TEXT NOT NULL,
    bidirectional BOOLEAN NOT NULL DEFAULT TRUE,
    accessible BOOLEAN NOT NULL DEFAULT TRUE,
    status TEXT NOT NULL DEFAULT 'active'
);

CREATE INDEX ix_venue_location ON venue USING GIST (location);
```

Ví dụ này chưa có `map_version`: khi làm thật, `floor` và các bảng con phải gắn phiên bản, và ràng buộc unique của `floor` thành `(map_version_id, building_id, level_index)`. `accessible` chỉ nên bật TRUE sau khi kiểm thực địa.

## 5. Hệ tọa độ
Ngoài trời dùng WGS84 (SRID 4326). Mỗi tòa nhà có hệ cục bộ 3D, đơn vị mét, Z hướng lên, kèm phép biến đổi sang tọa độ địa lý. Geometry phải khai báo SRID rõ ràng. Không lấy số tầng làm độ cao.

## 6. Lifecycle
Sửa trên bản nháp → kiểm topology → phê duyệt → đổi `venue.active_version_id` trong một transaction và ghi audit. Phiên dẫn đường đang chạy giữ đúng phiên bản của nó. Rollback đổi con trỏ về bản đã duyệt. Backup DB và object storage cùng nhau.

## 7. Cần duyệt trước khi viết migration
1. Phiên bản theo venue hay theo building.
2. Cách cách ly tenant (row-level security hay schema riêng).
3. Thời hạn lưu `position_observation`.
4. Mức ánh xạ với IFC và IndoorGML.

**Phê duyệt:** __________ · Ngày: __________
