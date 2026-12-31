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

## 8. Google Indoor Maps

> Google Maps có tự nhận tầng, nhưng app bên ngoài không lấy được số tầng đó.

Tra cứu ngày 31/12/2026. Chưa chạy thử.

### 8.1. Google đã làm gì, theo thời gian

| Năm | Việc | Nguồn |
|---|---|---|
| 2011 | Ra mắt bản đồ trong nhà, được giới thiệu là tự đổi sang tầng người dùng đang đứng | [CDRInfo](https://www.cdrinfo.com/d7/content/google-maps-goes-indoors), [ABC30](https://abc30.com/archive/8436674/) (báo đưa lại) |
| 2019 | Google nói với FCC (Mỹ) đang làm độ cao và **vị trí tầng** chính xác cho cuộc gọi khẩn cấp | [Order FCC 2020](https://docs.fcc.gov/public/attachments/DOC-365168A1.pdf), chú thích 51 |
| 02/2020 | Google nói đã **chuyển đáng kể nguồn lực khỏi việc làm nhãn tầng** vì quy định FCC 2019 chỉ đòi độ cao | Cùng tài liệu, chú thích 174 |
| 2020 | Thử nghiệm: Android ELS đạt sai số độ cao ±3 m ở hơn một nửa số cuộc gọi | Cùng tài liệu (dẫn lời CTIA; báo cáo gốc được giữ kín) |
| 2021 | Indoor Live View: chỉ đường AR qua camera trong sân bay, ga, trung tâm thương mại | [Blog Google](https://blog.google/intl/en-africa/company-news/technology/redefining-what-map-can-be-with-new/) |
| 2022 | Thử nghiệm: công nghệ của Google **và** Apple được báo cáo đạt ±3 m ở ít nhất 80% cuộc gọi | [FCC 25-22](https://docs.fcc.gov/public/attachments/FCC-25-22A1.pdf), chú thích 76 |
| 2025 | FCC vẫn đang hỏi ý kiến về việc ước lượng số tầng | [FCC 25-22](https://docs.fcc.gov/public/attachments/FCC-25-22A1.pdf) |

- **±3 m gần bằng một tầng,** nên đạt chuẩn này chưa chắc đúng tầng (suy luận).
- Chưa thấy công bố nào sau 2020 của Google về nhãn tầng.
- Indoor Live View: chưa xác nhận hiện còn chạy không, có ở Việt Nam không.

### 8.2. Bằng cách nào

| Cách | Mô tả | Nguồn |
|---|---|---|
| Áp suất | Hiệu chỉnh cảm biến theo áp suất từ dịch vụ thời tiết; lấy tầng lúc vào từ GPS và bản đồ địa hình; cộng độ lệch riêng của toà nhà, tính từ số đo của nhiều máy | [Bằng sáng chế Google US9983002](https://patents.google.com/patent/US9983002) |
| Wi-Fi | Bộ phát ở các tầng khác nhau cho biết máy đang ở tầng nào | [Bằng sáng chế Google US8320939](https://patents.google.com/patent/US8320939) |
| Kết hợp | Android ELS gộp GPS, trạm di động, Wi-Fi và cảm biến máy | [android.com](https://www.android.com/safety/emergency-help/emergency-location-service/how-it-works/) |
| Camera | Đối chiếu ảnh với dữ liệu Street View | Blog 2021 ở trên |

Bằng sáng chế cho biết Google đã nghĩ ra cách làm, không chứng minh sản phẩm đang chạy đúng như vậy.

### 8.3. Dùng được gì cho nhóm

| Việc | App Android | App iOS | Web |
|---|---|---|---|
| Lấy số tầng từ Google | Không thấy API | Không thấy API | Không thấy API |
| Đọc cảm biến áp suất | Được | Được | Không |
| Quét Wi-Fi xung quanh | Được, có giới hạn | Không quét tự do (hiểu biết nền) | Không |

- [`Location` của Android](https://developer.android.com/reference/android/location/Location) không có trường tầng, chỉ có độ cao và sai số độ cao.
- [`getActiveLevelIndex()`](https://developers.google.com/android/reference/com/google/android/gms/maps/model/IndoorBuilding) là tầng đang active trên bản đồ, không phải vị trí khách.
- Đưa sơ đồ lên Google: [trang đối tác](https://www.google.com/maps/about/partners/indoormaps/) không nêu cách nộp hay có còn nhận mới. Sơ đồ đưa lên sẽ công khai, cần bệnh viện đồng ý.
- [Bài hướng dẫn định vị trong nhà của Google](https://developers.google.com/maps/architecture/outdoor-to-indoor-navigation-with-oriient-and-gmp) dùng SDK của hãng khác (Oriient), không phải sản phẩm Google Maps Platform.
- Việt Nam có trong [danh sách nước hỗ trợ](https://support.google.com/product-documentation/answer/1685827?hl=en). Chưa kiểm bệnh viện nào đã có sơ đồ.

### 8.4. Kết luận

- Không dựa vào Google để biết tầng. QR và xác nhận của người dùng vẫn là nguồn chắc nhất.
- Google Maps dùng cho chỉ đường ngoài trời đến cổng bệnh viện.
- App native nên thử áp suất để theo dõi **đổi tầng** sau khi đã biết tầng xuất phát từ QR. Cảm biến không tự cho biết đang ở tầng mấy.
- Trên web, đo thử một lần ở tầng cao, trong phòng kín (iPhone, 31/12/2026): trình duyệt báo sai số độ cao ±111,5 m, không dùng được để xác định tầng. Mới một máy, một chỗ.
- Cần đo tiếp: áp suất trên app (ví dụ bằng phyphox) khi đi qua vài tầng, rồi quay lại tầng đầu để xem độ trôi.
