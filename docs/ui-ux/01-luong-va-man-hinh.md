# Luồng và màn hình

Khách bật camera, giơ điện thoại và đi. Đi đến đâu, chỉ dẫn hiện trên hình đến đó.

> Hướng này khác mục 5.1 của [Requirement Engineering](../project-design/03_Requirement_Engineering.md): ở đó định vị bằng QR là chính, còn chỉ đường AR (NAV-10) xếp P2. **Nhóm cần chốt và sửa lại cho khớp.**
>
> Mã G (khách) và A (quản trị) là cách đánh số tạm, chưa đối chiếu được với mindmap có các mã này.

## Luồng của khách

```mermaid
flowchart TD
  WEB([Mở ứng dụng]) --> G1[G1, G2 Tìm nơi đến]
  QR([Quét QR trên tường]) -->|đã biết vị trí| G1
  G1 --> G3[G3, G5 Xem nơi đến và tuyến]
  G3 --> G4[G4 Bật camera, quét không gian]
  G4 --> G6[G6 Chỉ đường trên hình camera]
  G6 <--> MAP[Bản đồ lớn]
  G6 -->|đổi tầng| LIFT[Vào thang, bấm số tầng]
  LIFT -->|ra khỏi thang, xác nhận tầng| G6
  G4 -->|không có camera| STEPS[Bản đồ và các bước]
  G6 --> END([Đến nơi])
```

| Mã | Màn hình | Người dùng cần làm được | Yêu cầu |
|---|---|---|---|
| G1, G2 | Tìm nơi đến | Gõ tên, số phòng hoặc từ gần nghĩa, không cần dấu; phân biệt được các nơi trùng tên | NAV-01, NAV-13 |
| G3, G5 | Xem nơi đến và tuyến | Biết đúng nơi, xa bao nhiêu, có đổi tầng không | NAV-05, ROU-01, ROU-06 |
| G4 | Quét không gian | Hiểu vì sao cần camera trước khi được hỏi quyền; biết mình đã được định vị | POS-06, POS-09 |
| G6 | Chỉ đường trên hình camera | Đi theo mũi tên mà không phải bấm gì | NAV-04, NAV-07, NAV-09, NAV-10 |

Quyền riêng tư (SEC-05): hình camera chỉ dùng để xác định vị trí, không lưu lại. Màn hình xin quyền nói rõ điều này, nên sản phẩm thật phải làm đúng như vậy.

### Khi có sự cố

| Tình huống | Màn hình hiện | Lối đi tiếp |
|---|---|---|
| Từ chối camera hoặc máy không hỗ trợ | Bản đồ và các bước | Bật lại camera |
| Lia quá nhanh | "Lia chậm lại" | Tự hết |
| Quá tối | "Hình quá tối" | Tự hết khi hình sáng lại |
| Mất vị trí | Ẩn mũi tên, giữ chỉ dẫn gần nhất | Lia máy để quét lại |
| Đi lệch | "Bạn đã đi lệch" | Tự đổi đường |
| Lối phía trước vừa đóng | "Lối phía trước vừa đóng" | Tự đổi đường |
| Không còn đường | "Chưa có đường" | Đến quầy hướng dẫn, chọn nơi khác |
| Không tìm thấy nơi cần đến | Gợi ý thử số phòng | Đến quầy hướng dẫn |
| Mã QR không có trong bản đồ | Báo mã không dùng được | Vẫn tìm được nơi đến |

## Luồng của quản trị

```mermaid
flowchart LR
  A1[A1 Đăng nhập] --> A4[A4 Lối đóng]
  A1 --> A3[A3 Sửa bản đồ]
  A2[A2 Nhập mặt bằng] -->|ảnh nền để vẽ theo| A3
  A3 -->|bản nháp| A5[A5 Kiểm tra, phát hành]
  A5 -->|còn lỗi| A3
  A4 -->|hiệu lực ngay| K([Khách])
  A5 -->|sau khi phát hành| K
```

| Mã | Màn hình | Người quản trị cần làm được | Yêu cầu |
|---|---|---|---|
| A1 | Đăng nhập (mô phỏng) | Vào bằng tài khoản bệnh viện, không tạo mật khẩu riêng | VEN |
| A2 | Nhập mặt bằng | Đặt ảnh đúng tỷ lệ bằng một khoảng cách đã đo; các tầng khớp nhau qua cửa thang máy | MAP-03, MAP-07 |
| A3 | Sửa bản đồ | Vẽ và sửa phòng, cửa, lối đi; đặt mốc cho ngã rẽ; hoàn tác | MAP-05, MAP-08, VEN-02 |
| A4 | Lối đóng | Đóng một lối trong vài giây, biết trước nơi nào mất đường | VEN-04, ROU-02 |
| A5 | Phát hành | Đọc thay đổi, sửa hết lỗi, phát hành, quay lại bản cũ, xem nhật ký | MAP-09, MAP-10, MAP-12 |

Trang mở đầu là Lối đóng, vì đó là việc gấp và hay làm nhất.

### Quy tắc

- Lối đóng có hiệu lực ngay và nằm ngoài phiên bản bản đồ. Phát hành bản mới thì lối đang đóng vẫn đóng (BR-03).
- Mọi thay đổi khác nằm trong bản nháp. Khách không thấy cho đến khi phát hành.
- Còn lỗi thì không phát hành được: phòng không có đường tới, cửa không mở ra lối đi, lối đi xuyên phòng, phòng chồng nhau, trùng số phòng, phòng chưa đặt tên. Ngã rẽ chưa có mốc chỉ là lời nhắc.
- Khách đang đi dở giữ bản đồ lúc bắt đầu, nhưng vẫn tránh lối vừa đóng.
- Đợt này một tài khoản vừa sửa vừa phát hành, nên chưa có duyệt chéo.

## Điều prototype chưa chứng minh

Trang quản trị lưu dữ liệu trong trình duyệt, chưa có máy chủ, chưa kiểm tra quyền và chưa đọc được PDF, CAD hay BIM. Phòng chỉ là hình chữ nhật, lối đi chỉ nằm ngang hoặc dọc, và chưa thêm được tầng.

Hình camera trong prototype là hành lang 3D mô phỏng, vị trí lúc nào cũng chính xác. Prototype chỉ trả lời câu hỏi "người dùng có hiểu và đi theo được không". Chưa trả lời: định vị bằng camera có đủ chính xác trong bệnh viện đông người không, máy yếu có chạy mượt không, đi 5 phút tốn bao nhiêu pin.

Safari trên iPhone chưa hỗ trợ WebXR. Chạy AR thật trên iPhone cần ứng dụng, App Clip hoặc bộ AR trả phí; PWA thuần không đủ.
