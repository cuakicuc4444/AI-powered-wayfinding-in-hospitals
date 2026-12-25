<!-- md-style -->
# Sunshine: VinUni Wayfinder

> Bài gần MediNav nhất: web app, chụp ảnh để biết đang ở đâu, không chắc thì hỏi lại, nhưng chưa có số đo độ chính xác.

[Repo công khai](https://github.com/HoangHongNgo/K5-Day15-L3B-Sunshine), đọc mã bản 28/11/2026. [Trang chạy thử](https://vinuni-wayfinder.vercel.app/). **!Không thấy giấy phép**, chỉ học cách làm.

## 1. Cách định vị

1. Quay video 10–15 giây tại mỗi điểm, xoay nhiều hướng. Máy chủ cắt khoảng 40 khung rõ nét rồi xoá video.
2. Mỗi khung thành một vector bằng *MegaLoc* (mô hình nhận diện nơi chốn, 8.448 chiều).
3. Ảnh người dùng được so với kho vector, 10 ảnh giống nhất bỏ phiếu cho điểm.
4. Độ tin cậy cao thì tự nhận, vừa thì cho chọn trong 3 điểm, thấp thì xin thêm ảnh thứ hai. Không xin ảnh thứ ba.
5. Người dùng sửa sai thì vector đó được thêm vào kho, tính trọng số gấp 3.

## 2. Đáng học

- **+Ba mức tin cậy** thay cho đúng hoặc sai. Khớp với US-03 của nhóm.
- **+Đã có mã đọc la bàn** cho cả iPhone và Android, cùng bộ đếm bước. Đây là chỗ để thử phần hướng của US-08.
- Ảnh gốc người dùng không được lưu.
- Đồ thị đường có cửa, ngã rẽ, thang máy, cầu thang; khuôn viên ngoài trời lấy từ OpenStreetMap.

## 3. Điểm yếu

| Điểm yếu | Căn cứ |
|---|---|
| Chưa có số đo định vị | Data card ghi 240 vector, "chưa quay đủ", "chưa có số đo độ chính xác" |
| Con số 19/20 không phải độ chính xác định vị | Đó là bộ câu hỏi thử bản dòng lệnh trên bản đồ giả lập, và còn là điểm đề xuất |
| **?Học từ lần sửa có thể bị làm hỏng** | Trong đoạn mã đã đọc, `/api/correct` chỉ kiểm mã ảnh và mã điểm, không có bước duyệt |
| Làm mờ khuôn mặt chưa cài | Data card ghi "dự kiến" |

## 4. MediNav nên làm khác

- Lần sửa của người dùng phải qua người duyệt rồi mới vào kho.
- Tách video dùng làm kho và video dùng để đo ngay từ đầu.
