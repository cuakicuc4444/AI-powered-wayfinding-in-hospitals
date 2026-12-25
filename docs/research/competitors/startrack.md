<!-- md-style -->
# StarTrack (mã tham khảo)

> Đề tài sinh viên Trung Quốc cho thấy trọn luồng ảnh, vị trí và hướng, đường đi, mũi tên; phần máy chủ học được, phần AR phải làm khác.

[Repo](https://github.com/haoyuan-CV/StarTrack-ARIndoorNav), commit 10/10/2026. Đọc mã, không chạy. **!Không thấy giấy phép ở gốc repo, không chép mã.**

## 1. Luồng

| Bước | Họ làm |
|---|---|
| 1 | App gửi ảnh, danh sách sóng WiFi, tên đích và thông số camera |
| 2 | WiFi ước vị trí thô để giảm số ảnh cần so (khoảng 9.600 còn 110) |
| 3 | `hloc` tính vị trí và hướng máy |
| 4 | Tên đích được hiểu bằng CLIP (so chữ với ảnh) và tên gọi khác |
| 5 | Lấy mốc **gần nhất** làm điểm đầu, tìm đường ngắn nhất bằng `networkx` |
| 6 | App Android ghép toạ độ vào phiên AR rồi vẽ mũi tên |

## 2. Ba chỗ dễ vấp nếu làm theo

- **?Tỉ lệ thật:** bản đồ dựng từ ảnh không có đơn vị mét. Họ điền tay hệ số 4,45 trong mã. Nhóm phải đo một đoạn thật để lấy hệ số.
- **?Mốc gần nhất có thể ở bên kia tường,** vì họ chọn theo khoảng cách thẳng.
- **?Góc lệch:** mã có sẵn tuỳ chọn chỉ lấy góc xoay ngang và bù góc bằng tay, cho thấy đây là chỗ cần chỉnh.

Mã máy chủ còn có công tắc ghi đè vị trí bằng một giá trị demo cố định, mặc định tắt.

## 3. Áp dụng cho MediNav

- **+Dùng được:** đồ thị mốc dạng JSON có tên gọi khác; thu hẹp ảnh cần so trước khi định vị (thay WiFi bằng chọn khu hoặc QR).
- Không dùng được: quét WiFi và ARCore trong trình duyệt.

## 4. Số họ đo

Sai số trung bình 0,39 m; 94,88% đạt ngưỡng 1 m và 10 độ trên 820 ảnh, ở toà nhà của họ. Đây là ảnh ghép được với vị trí chuẩn, nên tỉ lệ 100% thành công họ nêu không đại diện cho ảnh người dùng chụp.
