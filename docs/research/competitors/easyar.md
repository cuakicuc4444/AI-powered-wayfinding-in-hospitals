<!-- md-style -->
# EasyAR Mega

> Đại diện cách làm ở Trung Quốc: quét bằng camera 360, định vị trên đám mây, dẫn đường AR trong mini program.

Số liệu là **?lời hãng**. Bối cảnh chung: [china-wayfinding-research.md](../china-wayfinding-research.md).

## 1. Quy trình

1. Quét bằng GoPro Max (khu nhỏ dùng điện thoại, tối đa 15 phút).
2. Đám mây ghép ảnh với cảm biến, dựng bản đồ 3D.
3. Điện thoại gửi ảnh, nhận vị trí và hướng, sau đó tự bám chuyển động.
4. Sửa nhỏ thì quét bổ sung đè lên bản đồ cũ, tối đa 10 lần mỗi khối; đổi lớn thì quét lại.

Nguồn: [tài liệu](https://www.easyar.com/doc/zh-cn/develop/mega/intro.html), [quét bổ sung](https://www.easyar.com/doc/zh-cn/mega/scene-update/incremental-acquisition.html).

## 2. Trải nghiệm ở bệnh viện

- Vào bằng QR, menu WeChat, hoặc nhảy thẳng từ bước đăng ký khám.
- Mũi tên và người dẫn ảo trên hình camera, giọng nói báo khoảng cách, tự tính lại khi lệch.
- Lên thang cuốn thì nhắc không nhìn điện thoại, chạm để đi tiếp.

Nguồn: [trang bệnh viện](https://www.easyar.cn/cases/10078/). Trang này nói "bảy tỉnh" nhưng chỉ kể năm.

## 3. Bài học cho MediNav

- **+Nhắc an toàn** khi đi thang, và bắt xác nhận trước khi đi tiếp.
- **+Quy trình cập nhật bản đồ** phải có từ đầu, vì bệnh viện hay sửa chữa.
- Không phù hợp để dùng trực tiếp: chưa thấy chạy trên web thường, không công bố giá.
