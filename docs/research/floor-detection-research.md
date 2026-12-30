<!-- md-style -->
# Xác định tầng của người dùng

> **Cập nhật 30/12/2026:** dự án chuyển sang nền tảng 3D trong nhà và ngoài trời cho nhiều loại địa điểm, có app iOS/Android (xem [Brief](../project-design/02_Project_Brief.md)). Giới hạn cảm biến bên dưới là của **trình duyệt**. App native đọc được thêm (áp suất; BLE), nên bảng ưu tiên nguồn tầng cần xét lại. QR và xác nhận của người dùng vẫn giữ.

> Trên web không có cảm biến nào cho biết tầng, nên tầng phải đến từ mã QR, từ ảnh, hoặc từ chính khách.

Tra cứu ngày 25/12/2026.

## 1. Đề xuất

Dùng nhiều tín hiệu, tín hiệu chắc hơn được ưu tiên:

| Thứ tự | Nguồn | Khi nào dùng | Độ tin |
|---|---|---|---|
| 1 | QR ở cửa thang và lối vào mỗi tầng | Khách quét | Chắc nhất |
| 2 | Ảnh định vị, có kiểm chênh lệch giữa các tầng | Khách chụp | Phải đo |
| 3 | Khách chọn hoặc xác nhận tầng | Khi 2 không rõ | Tốt, tuỳ khách |
| 4 | Nhớ tầng theo tuyến đang đi | Sau khi app bảo lên tầng 3, mặc định là tầng 3 nhưng vẫn xác nhận | Gợi ý |
| 5 | Gia tốc kế phát hiện đi thang máy | Để sau, thử nghiệm | Thấp |

## 2. Vì sao không dùng cảm biến

| Cách | Trên web | Ghi chú |
|---|---|---|
| Cảm biến áp suất | **Không đọc được** | Chỉ app cài trên máy. Áp suất còn đổi theo thời tiết, cần điểm tham chiếu |
| [Độ cao GPS](https://developer.mozilla.org/en-US/docs/Web/API/GeolocationCoordinates/altitude) | Có thể trả về rỗng | Trong nhà không đủ chính xác để phân tầng (hiểu biết nền) |
| WiFi | Trình duyệt không quét được | StarTrack và nhiều nghiên cứu dùng trên app Android |
| Đèn hiệu Bluetooth | Safari iPhone không đọc được (hiểu biết nền) | Cách của nhiều bệnh viện Trung Quốc qua mini program |
| [Gia tốc kế](https://developer.mozilla.org/en-US/docs/Web/API/DeviceMotionEvent) | Đọc được, cần HTTPS và xin quyền | Chỉ suy ra độ cao thay đổi, không ra số tầng |

Ngay cả app cài trên máy có áp suất cũng không đạt 100%. Theo tóm tắt tìm kiếm (chưa mở được bài gốc), một [khảo sát](https://dl.acm.org/doi/full/10.1145/3678878) nêu phương pháp ghép cảm biến đạt khoảng 99% trong một thử nghiệm và 86% khi đổi ba loại điện thoại.

### 2.1. Gia tốc kế trong thang máy

Ý tưởng: tích phân gia tốc hai lần để ra quãng đường lên xuống, chia cho chiều cao tầng.

- **Sai số cộng dồn nhanh,** nên phải biết lúc nào thang đứng yên để chỉnh lại.
- Có mã tham khảo: [ElevatorVerticalDist](https://github.com/uriyaca23/ElevatorVerticalDist). Phần đã đọc không nêu sai số trung bình khi chỉ dùng gia tốc kế, không nêu giấy phép.
- Khách đi thang bộ thì cách này không dùng được, và app phải đang mở.

## 3. Định vị bằng ảnh và chuyện nhầm tầng

> Đây là rủi ro đã được ghi nhận trong nghiên cứu, không phải lo xa.

- [ImLoc](https://arxiv.org/html/2601.04185) cho biết MegaLoc có thể lấy ảnh từ **sai tầng** vì cấu trúc lặp lại, và bước ghép điểm sau đó thường cũng không phân biệt được.
- [LaMAR](https://arxiv.org/html/2210.10770): ảnh đơn thường hỏng khi bản đồ có chi tiết lặp; chuỗi ảnh và tín hiệu radio giúp được.

### 3.1. Cách giảm nhầm

1. **Mỗi tầng một bản đồ riêng.** So ảnh khách với từng tầng, so điểm số hai tầng cao nhất.
2. **Chênh lệch nhỏ thì hỏi,** không tự chọn.
3. **Đã biết tầng** (QR, khách chọn) thì chỉ tìm trong tầng đó. Nhanh hơn và ít nhầm hơn.
4. **Chụp thêm ảnh thứ hai** ở hướng khác, hoặc hướng dẫn khách quay về biển tên gần nhất.
5. **Đọc biển số tầng, tên khoa** bằng OCR nếu có trong khung hình (đề xuất, chưa thử).
6. Khi dựng bản đồ, cố ý chụp những thứ khác nhau giữa các tầng.

## 4. Thiết kế đề xuất

### 4.1. Dữ liệu

- Mỗi mốc, điểm đến và mã QR có trường `floor`.
- Mỗi cạnh đổi tầng ghi loại: thang máy, thang cuốn, thang bộ; có đi được xe lăn không.

### 4.2. Luồng

1. Quét QR, biết tầng ngay.
2. Không có QR thì chụp ảnh; hiện "Bạn đang ở tầng 3, gần khoa Nội?" để xác nhận.
3. Tuyến đổi tầng thì dừng ở cửa thang, nhắc "Lên tầng 4".
4. Đến nơi, khách bấm xác nhận hoặc quét QR cửa thang. Chưa xác nhận thì không chỉ tiếp.

## 5. Đo thế nào

| Chỉ số | Ý nghĩa |
|---|---|
| Tỉ lệ nhận sai tầng mà không hỏi lại | Lỗi nặng nhất, mục tiêu gần 0 |
| Tỉ lệ phải hỏi khách | Cao quá thì khách phiền |
| Tỉ lệ đúng tầng theo từng tầng | Tìm tầng nào dễ nhầm |

Đo trên ảnh chụp riêng, có cả cặp vị trí giống hệt nhau ở hai tầng.

## 6. Cần sửa trong tài liệu nhóm

SRS để đi nhiều tầng ở P1. Nếu toà demo có 4 tầng thì **xác định tầng** (QR, chọn tầng, xác nhận) nên lên P0, còn chỉ đường liên tầng có thể giữ P1.

## 7. Chưa biết

- Toà nhà demo là toà nào, các tầng giống nhau tới mức nào.
- Có được dán mã QR ở bệnh viện không.
- Tỉ lệ nhầm tầng của MegaLoc trên dữ liệu của nhóm.
