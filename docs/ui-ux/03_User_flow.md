# Bước 3 — User flow

**30/12/2026 · Đã duyệt**

Mã màn hình theo [01_Tinh_nang_va_man_hinh.md](01_Tinh_nang_va_man_hinh.md). Ô chữ nhật là màn hình hoặc hành động, ô thoi là chỗ rẽ nhánh.

| Luồng | Việc | Role | Đợt |
|---|---|---|---|
| F1 | Tìm đích và xem tuyến | Mọi role đi đường | Đ1 |
| F2 | Xác định vị trí | Mọi role đi đường | Đ1 |
| F3 | Đi theo chỉ dẫn | Mọi role đi đường | Đ1 |
| F4 | Dựng và phát hành bản đồ | R03, R04, R05 | Đ1 |
| F5 | Đóng lối tạm | R04, R05 | Đ1 |
| F6 | Tạo mã QR | R03, R04 | Đ1 |
| F7 | Quyền riêng tư | Mọi role đi đường | Đ1 |
| F8 | Tính năng đi đường đợt sau | Mọi role đi đường, R02 | Sau |
| F9 | Quản trị, nhà phát triển, vận hành | R04–R07 | Sau |

## F1. Tìm đích và xem tuyến

```mermaid
flowchart TD
  S([Mở link hoặc quét QR]) --> M01["M01 Trang chủ"]
  M01 -->|gõ tên, mã phòng hoặc bấm nút tiện ích| K{"Có kết quả?"}
  K -->|không| N["M02 Báo không tìm thấy, gợi ý từ khác, hỏi nhân viên"]
  N --> M01
  K -->|có| M02["M02 Chi tiết địa điểm"]
  M02 -->|bấm Chỉ đường| V{"Đã biết vị trí?"}
  V -->|chưa| F2["F2 Xác định vị trí"]
  V -->|rồi| R{"Có đường đi?"}
  F2 --> R
  R -->|không| E["M04 Báo không có đường, nêu lý do, hỏi nhân viên"]
  E --> M01
  R -->|có| M04["M04 Xem trước tuyến: quãng đường, thời gian, chỗ đổi tầng"]
  M04 -->|bấm Bắt đầu| F3["F3 Đi theo chỉ dẫn"]
```

## F2. Xác định vị trí

```mermaid
flowchart TD
  A["M03 Xác định vị trí"] --> C{"Chọn cách nào?"}
  C -->|quét QR| P{"Cho phép camera?"}
  P -->|không| H["Hướng dẫn bật quyền hoặc chọn tay"]
  H --> T["Chọn điểm mốc"]
  P -->|có| Q{"Mã hợp lệ?"}
  Q -->|không| W["Báo mã sai, quét lại hoặc chọn tay"]
  W --> C
  Q -->|có| X["Xác nhận vị trí và tầng"]
  C -->|chọn tay| T
  T --> X
  X -->|sai| C
  X -->|đúng| D([Đã biết vị trí])
```

## F3. Đi theo chỉ dẫn

```mermaid
flowchart TD
  M05["M05 Một bước chỉ dẫn"] --> C{"Người dùng làm gì?"}
  C -->|bấm Tôi đã đến đây| L{"Còn bước nào?"}
  L -->|còn| M05
  L -->|hết| M06["M06 Đã đến nơi, đối chiếu số phòng trên cửa"]
  C -->|quét lại hoặc chọn lại vị trí| F2["F2 Xác định vị trí"]
  F2 --> R["Tính lại đường"]
  C -->|lối phía trước bị đóng| B["Thông báo lối đóng"]
  B --> R
  R --> K{"Có đường khác?"}
  K -->|có| M05
  K -->|không| E["Báo không có đường, hỏi nhân viên"]
  C -->|bấm Kết thúc| M01["M01 Trang chủ"]
  M06 --> M01
```

## F4. Dựng và phát hành bản đồ

```mermaid
flowchart TD
  A01["A01 Đăng nhập"] --> A02["A02 Nhập PDF hoặc ảnh mặt bằng"]
  A02 --> S["Đặt tỷ lệ bằng mốc đo, căn các tầng"]
  S --> A03["A03 Vẽ phòng, cửa, POI, nút và cạnh"]
  A03 --> A04{"A04 Kiểm tra topology đạt?"}
  A04 -->|không| L["Danh sách lỗi, bấm để tới chỗ lỗi"]
  L --> A03
  A04 -->|đạt| D{"Người duyệt đồng ý?"}
  D -->|không, kèm lý do| A03
  D -->|đồng ý| P["Phát hành phiên bản mới"]
  P --> K{"Phát hiện sai sau khi phát hành?"}
  K -->|có| RB["Quay về phiên bản trước"]
  K -->|không| Z([Người dùng thấy bản mới])
  RB --> Z
```

Đợt đầu một tài khoản quản trị vừa dựng vừa duyệt. Phát hành lỗi thì bản cũ được giữ nguyên.

## F5. Đóng lối tạm

```mermaid
flowchart TD
  A05["A05 Bản đồ đang phát hành"] --> C["Chọn lối trên bản đồ"]
  C --> T["Nhập lý do và thời hạn"]
  T --> W{"Đóng lối này làm nơi nào mất đường tới?"}
  W -->|có| X["Cảnh báo, liệt kê nơi bị ảnh hưởng"]
  X -->|hủy| A05
  X -->|vẫn đóng| Y["Đóng lối, hiệu lực ngay, ghi log"]
  W -->|không| Y
  Y --> M["Mở lại khi hết hạn hoặc bấm Mở lối"]
```

Đóng lối không tạo phiên bản bản đồ mới. Sửa POI thì tạo bản nháp và đi qua F4.

## F6. Tạo mã QR

```mermaid
flowchart TD
  A07["A07 Quản lý mã QR"] --> C["Chọn điểm mốc trên bản đồ đã phát hành"]
  C --> G["Tạo mã"]
  G --> P["In, ghi tên điểm và tầng dưới mã"]
  P --> D["Dán tại chỗ và quét thử"]
  D --> K{"Ra đúng điểm, đúng tầng?"}
  K -->|không| C
  K -->|có| Z([Đưa vào sử dụng])
  A07 --> V["Vô hiệu mã hỏng hoặc dán sai"]
```

## F7. Quyền riêng tư

```mermaid
flowchart TD
  M01["M01 Trang chủ"] --> M09["M09 Cài đặt và quyền riêng tư"]
  M09 --> C["Đồng ý hoặc từ chối lưu lịch sử vị trí"]
  M09 --> X["Xóa lịch sử vị trí"]
  X --> Y{"Xác nhận xóa?"}
  Y -->|hủy| M09
  Y -->|xóa| Z["Báo đã xóa"]
```

Từ chối lưu lịch sử thì vẫn tìm và chỉ đường được.

## F8. Tính năng đi đường đợt sau

```mermaid
flowchart TD
  M01["M01 Trang chủ"] --> N["M10 Nhân viên đăng nhập, thấy thêm khu nội bộ"]
  M01 --> M02["M02 Chi tiết địa điểm"]
  M02 --> S["Chia sẻ điểm đến bằng link"]
  M02 --> M08["M08 Thêm nhiều điểm, sắp thứ tự"]
  M08 --> M04["M04 Xem trước tuyến, chọn đường cho xe lăn"]
  M02 --> M04
  M04 --> O["M05 Đi ngoài trời đến đúng cổng"]
  O --> I["Vào nhà, chuyển sang bản đồ trong nhà"]
  I --> LIVE["M05 Vị trí trực tiếp, tự tính lại khi đi sai"]
  LIVE --> AR["M07 Bật AR"]
  AR -->|mất hướng| LIVE
  LIVE --> LOST["Mất tín hiệu hoặc không chắc tầng: hỏi lại hoặc quét QR"]
  LIVE --> OFF["Mất mạng: dùng bản đồ đã tải"]
```

## F9. Quản trị, nhà phát triển, vận hành

```mermaid
flowchart LR
  R05([R05]) --> Q01["Q01 Cơ sở, tòa nhà, tầng"] --> Q02["Q02 Người dùng, phân quyền"] --> Q03["Q03 Thương hiệu, tích hợp"]
  R04([R04, R05]) --> Q04["Q04 Báo cáo"] --> Q05["Q05 Audit log"]
  R07([R07]) --> K01["K01 Xin API key, thử sandbox, tích hợp"] --> K02["K02 Hạn mức, thanh toán"]
  R06([R06]) --> K03["K03 Tạo, khóa tenant, giám sát"]
```

Các màn A06 và X01–X03 chưa có luồng vì tính năng còn chưa đủ chi tiết.
