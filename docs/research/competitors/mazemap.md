<!-- md-style -->
# MazeMap

> Không cần AR vẫn có ích: bệnh viện gửi link đường đi ngay trong tin nhắn nhắc hẹn.

Công ty Na Uy, có triển khai ở bệnh viện St. Olavs (Trondheim).

## 1. Sản phẩm

| Phần | Nội dung |
|---|---|
| Bản đồ | Web, trong nhà và ngoài trời; khách tự sửa đường, đóng khu vực, tạo đường tạm khi thi công |
| Định vị | Không gắn công nghệ riêng; muốn có chấm xanh thì cần nhà cung cấp định vị khác |
| Link | Tham số trên URL mở sẵn điểm hoặc tuyến, dùng cho SMS, lời mời họp, QR, kiosk |
| Người khuyết tật | Đường không bậc (gói mua thêm); tự khai đạt một phần WCAG 2.2 AA |
| Giá | Theo diện tích, phải xin báo giá |

Nguồn: [URL API](https://www.mazemap.com/solutions/developer-apis), [định vị](https://www.mazemap.com/solutions/indoor-positioning), [sửa bản đồ](https://www.mazemap.com/our-maps/map-editor), [tiếp cận](https://www.mazemap.com/accessibility), [giá](https://www.mazemap.com/our-maps/pricing).

## 2. Con số ở St. Olavs

> Đừng đọc là "bản đồ làm giảm 31% lỡ hẹn".

- Tỉ lệ lỡ hẹn từ 2,9% (2014) còn 2,0% (2016), tức giảm khoảng 31% tương đối.
- **?Chính hãng viết** không thể quy hết cho chỉ đường, đây chỉ là một trong nhiều biện pháp.
- Trang khác của hãng ghi 35%, và tiền tiết kiệm lúc ghi euro lúc ghi USD.
- 22% lượt truy cập đến từ link trong SMS.

Nguồn: [bài 2018](https://www.mazemap.com/post/how-st-olavs-hospital-saves-over-1-5m-usd-yearly-with-the-help-of-mazemap).

## 3. Bài học cho MediNav

- **+Link mở sẵn điểm đến,** ví dụ `?den=xet-nghiem`. Công nhỏ, dùng được cho QR và tin nhắn.
- **+Công cụ đóng đường tạm** là nhu cầu thật (US-14).
- Bản đồ 2D phải dùng tốt khi không có định vị.
