# Luồng và màn hình

Phạm vi theo mục 5.1 của [Requirement Engineering](../project-design/03_Requirement_Engineering.md): 2 tầng, 10–20 điểm đến, định vị bằng QR hoặc chọn tay.

> Mã G (khách) và A (quản trị) là cách đánh số tạm, chưa đối chiếu được với mindmap có các mã này.

## Luồng của khách

```mermaid
flowchart TD
  WEB([Mở web]) --> G1[G1 Tìm kiếm]
  QR([Quét QR trên tường]) -->|đã biết vị trí| G1
  LINK([Link có sẵn điểm đến]) --> G3
  G1 --> G2[G2 Kết quả]
  G2 --> G3[G3 Chi tiết điểm đến]
  G3 -->|chưa biết vị trí| G4[G4 Bạn đang ở đâu]
  G3 -->|đã quét QR| G5[G5 Xem trước tuyến]
  G4 --> G5
  G5 --> G6[G6 Dẫn đường]
  G6 -->|bị lạc| G4
  G6 --> END([Đến nơi])
```

| Mã | Màn hình | Người dùng cần làm được | Yêu cầu |
|---|---|---|---|
| G1 | Tìm kiếm | Gõ tên hoặc mã phòng; chọn nhanh tiện ích | NAV-01, NAV-13 |
| G2 | Kết quả | Phân biệt được các nơi trùng tên nhờ tầng và mã | NAV-01 |
| G3 | Chi tiết điểm đến | Biết đúng nơi cần đến rồi bấm chỉ đường | NAV-05 |
| G4 | Bạn đang ở đâu | Quét QR hoặc chọn nơi đang đứng | POS-06, POS-09 |
| G5 | Xem trước tuyến | Biết xa bao nhiêu, có đổi tầng không | ROU-01, ROU-06 |
| G6 | Dẫn đường | Biết việc cần làm ngay lúc này | NAV-04, NAV-07, NAV-09 |

Quyền riêng tư (SEC-05): xin đồng ý trước khi lưu vị trí trên máy, và xóa được bất cứ lúc nào.

### Khi có lỗi

| Tình huống | Lối đi tiếp |
|---|---|
| Không có kết quả | Gợi ý từ khác, xem tất cả điểm đến |
| QR không thuộc bệnh viện | Quét lại hoặc chọn tay |
| Từ chối camera | Chọn tay |
| Không có đường | Đến quầy hướng dẫn, chọn nơi khác |
| Lối bị đóng khi đang đi | Xem tuyến mới từ mốc gần nhất |

## Luồng của quản trị

```mermaid
flowchart LR
  A1[A1 Đăng nhập] --> A2[A2 Nhập mặt bằng]
  A2 --> A3[A3 Sửa bản đồ, điểm đến]
  A3 --> A5[A5 Kiểm tra, phát hành]
  A1 --> A4[A4 Đóng lối tạm]
  A4 -->|hiệu lực ngay| K([Tuyến của khách])
  A5 -->|sau khi phát hành| K
```

| Mã | Màn hình | Yêu cầu |
|---|---|---|
| A1 | Đăng nhập (mô phỏng) | VEN |
| A2 | Nhập mặt bằng, đặt tỷ lệ, căn tầng (mô phỏng) | MAP-03, MAP-07 |
| A3 | Sửa bản đồ và điểm đến | MAP-05, MAP-08, VEN-02 |
| A4 | Đóng lối tạm | VEN-04, ROU-02 |
| A5 | Kiểm tra kết nối, phát hành, quay lại bản trước | MAP-09, MAP-10, MAP-12 |

## Vì sao không có chấm vị trí trực tiếp

Đợt này chỉ biết vị trí tại lúc quét mã hoặc chọn tay. Vẽ chấm di chuyển sẽ khiến người dùng tin vào thứ hệ thống không biết (BR-02). Vì vậy người dùng tự xác nhận từng mốc, và có nút "Bị lạc" để đặt lại vị trí.
