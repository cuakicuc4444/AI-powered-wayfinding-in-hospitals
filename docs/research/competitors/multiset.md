<!-- md-style -->
# MultiSet

> Dịch vụ định vị bằng ảnh cho thuê, có thể thử miễn phí 30 ngày để so với hướng tự làm.

Số liệu là **?lời hãng**.

## 1. Cách dùng

- Quét trước bằng điện thoại, máy quét laser hoặc video 360. Điện thoại không có LiDAR hợp khu dưới khoảng 460 m² (5.000 ft²).
- Gọi `POST /v1/vps/map/query` với một ảnh và thông số camera, nhận vị trí, hướng và độ tin cậy.
- Hãng nói một ảnh mất 1,5–2,5 giây qua đám mây.

Nguồn: [ví dụ truy vấn](https://multiset.ai/visual-localization).

## 2. iPhone

- SDK web theo chuẩn WebXR chỉ chạy trên Android có ARCore. Hãng hướng iPhone sang App Clip hoặc app.
- **?Chưa rõ:** gửi một ảnh chụp từ Safari qua REST có được không. Về kỹ thuật có thể được, nhưng không trang nào xác nhận.

Nguồn: [thiết bị](https://multiset.ai/phones-tablets-browsers).

## 3. Giá và dữ liệu

| Phần | Nội dung |
|---|---|
| Dùng thử | 30 ngày, đủ tính năng, 5 bản đồ |
| Trả phí | Chỉ có gói doanh nghiệp, không công bố giá; có giảm giá cho đại học |
| Nơi lưu | Mặc định ở Bắc Mỹ; đặt tại chỗ thuộc gói doanh nghiệp |
| Ảnh truy vấn | Gói doanh nghiệp xoá sau mỗi lần gọi, trừ khi bật lưu ảnh |

Nguồn: [giá](https://multiset.ai/pricing), [bảo mật](https://multiset.ai/security).

## 4. Có nên dùng

- Được: làm mốc so sánh với `hloc` tự chạy, trên **ảnh khu vực công cộng không nhạy cảm**, ví dụ hành lang trường.
- **!Không gửi ảnh bệnh viện** lên dịch vụ này khi chưa được cho phép, vì ảnh ra khỏi Việt Nam.
- Tài liệu đầy đủ chỉ mở sau khi đăng ký thử.
