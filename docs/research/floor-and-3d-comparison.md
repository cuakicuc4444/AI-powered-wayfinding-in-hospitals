<!-- md-style -->
# Xác định tầng và dựng 3D: đối thủ làm gì, MediNav nên làm gì

> **Cập nhật 30/12/2026:** dự án chuyển sang nền tảng 3D trong nhà và ngoài trời cho nhiều loại địa điểm, có app iOS/Android (xem [Brief](../project-design/02_Project_Brief.md)). Ràng buộc "chỉ web" không còn áp dụng. Hướng mới lấy BIM/CAD làm nguồn chính, quét điện thoại để đối chiếu, và thử SDK định vị trước.

> Đề xuất: tự quay bằng điện thoại, dựng mỗi tầng một bản đồ 3D, và để tầng đến từ mã QR hoặc lời khách trước, từ ảnh sau.

Tra cứu ngày 25/12/2026. Chưa chạy thử. Số liệu và mô tả của nhà cung cấp chưa được kiểm chứng.

## 1. Đề xuất cho MediNav

Ràng buộc: chỉ web, camera mở liên tục, khách không bấm chụp mà có thể nói, chưa có dữ liệu.

### 1.1. Dựng 3D

| Việc | Đề xuất |
|---|---|
| Phạm vi đầu tiên | Hai hành lang giống nhau ở hai tầng, tại nơi được phép quay (chưa cần bệnh viện) |
| Thu dữ liệu | Điện thoại, vừa đi vừa quay, cả hai chiều; quay riêng một video khác để đo |
| Công cụ | `hloc` + `COLMAP`, ALIKED hoặc DISK với LightGlue, MegaLoc để tìm ảnh |
| Cách chia | Mỗi tầng một bản đồ, có đo một đoạn thật để đổi sang mét |
| Thuê ngoài | Chỉ dùng MultiSet để so sánh trên ảnh không nhạy cảm |

Chi tiết công cụ và giấy phép: [3d-localization-research.md](3d-localization-research.md).

### 1.2. Xác định tầng

Thứ tự ưu tiên, khách không phải bấm chụp:

1. Mã QR ở cửa thang lọt vào khung hình thì app tự đọc (Safari cần thư viện JavaScript, theo hiểu biết nền, chưa kiểm).
2. Khách nói "tôi ở tầng ba", app nhắc lại để xác nhận.
3. Nhiều khung hình liên tiếp cùng khớp một tầng, và cách xa điểm số của tầng khác.
4. Đã biết tầng thì chỉ tìm trong bản đồ tầng đó, và chỉ đổi tầng sau khi đi thang.
5. Không chắc thì hỏi bằng giọng nói, không tự đoán.

**Chưa rõ:** nhận giọng nói tiếng Việt trên Safari iPhone có đủ ổn định không. Phải thử, hoặc gửi âm thanh về máy chủ.

### 1.3. Việc làm tiếp

| Thứ tự | Việc | Xong khi |
|---|---|---|
| 1 | Chọn nơi được phép quay | Có địa điểm và người cho phép |
| 2 | Quay dữ liệu dựng bản đồ và dữ liệu đo | Có 10-20 điểm chuẩn đã đo bằng thước |
| 3 | Dựng hai bản đồ, chạy đo | Có tỉ lệ đúng, từ chối, nhầm tầng |
| 4 | Xin mentor toà và khu ở bệnh viện | Biết toà nào, ai duyệt cho quay |

## 2. Đối thủ xác định tầng và dựng 3D thế nào

> Phần lớn nơi không công bố cách xác định tầng; MultiSet nói rõ nhất và để bên gọi tự cung cấp tầng.

| Tên | Biết tầng bằng gì | Dựng 3D bằng gì | Độ rõ về tầng |
|---|---|---|---|
| MultiSet | Ứng dụng gửi gợi ý: chọn tầng, QR hoặc đèn hiệu | Điện thoại, máy quét laser, video 360 | Có tài liệu |
| Sunshine | Ảnh khớp điểm nào thì lấy tầng của điểm đó (suy từ thiết kế) | Không dựng 3D; video 10–15 giây mỗi điểm | Đọc một phần mã |
| StarTrack | Phần WiFi ghi rõ không phán đoán tầng | `hloc` từ ảnh | Chưa thấy cách xác định |
| Xense AR | Chưa thấy nêu; bản đồ ghép một khối nên có thể lấy từ độ cao của vị trí (suy đoán) | Điện thoại hoặc máy quay 360, máy chủ dựng lưới và đám mây điểm | Không rõ |
| GoodMaps | Chưa thấy nêu | Quét LiDAR | Không rõ |
| EasyAR Mega | Chưa thấy nêu | Camera 360 hoặc điện thoại, dựng trên đám mây | Không rõ |
| Hệ Bluetooth ở Trung Quốc | Đèn hiệu gắn theo tầng (hiểu biết nền) | Định vị không cần 3D | Suy luận |
| MazeMap | Không tự định vị | Bản đồ, không định vị bằng 3D | Không áp dụng |

Nguồn: hồ sơ trong [competitors/](competitors/README.md), [xense-ar-deep-dive.md](xense-ar-deep-dive.md), [china-wayfinding-research.md](china-wayfinding-research.md).

### 2.1. Điều rút ra từ MultiSet

Theo tài liệu [hintFloorHeight](https://docs.multiset.ai/basics/localization/hint-floor-height) và [localization](https://docs.multiset.ai/fundamentals/localization) (đọc qua tóm tắt tìm kiếm):

- Có tham số giới hạn việc tìm trong một dải độ cao, vì các tầng có thể trông giống nhau.
- Có tham số giới hạn theo bản đồ, dùng khi đã biết tầng từ bộ chọn tầng, mã QR hoặc đèn hiệu Bluetooth.

**Ý nghĩa:** một hãng bán định vị bằng ảnh cũng tính đến việc lấy tầng từ nguồn khác. Đề xuất ở mục 1.2 đi cùng hướng này.

### 2.2. Điều rút ra về dựng 3D

- Các hãng quét bằng điện thoại, camera 360 hoặc LiDAR tại chính toà nhà đó.
- Xense yêu cầu quay mỗi tuyến 6 lần bằng điện thoại. Nhóm nên bắt đầu với hai chiều, đo, rồi mới quay thêm.
- Bản đồ miễn phí trên cổng Xense là công khai, nên **không tải video không gian nội bộ lên**.

## 3. Chưa biết

- Cách GoodMaps, EasyAR và Xense xác định tầng. Muốn biết phải hỏi hãng hoặc đến dùng thử ở nơi đã triển khai.
- Tỉ lệ nhầm tầng của MegaLoc trên hành lang bệnh viện thật.
- Sunshine đã có ảnh cho tầng 3 và 4 của toà C hay chưa (chưa kiểm).

Cách đo và ngưỡng đạt: [floor-detection-research.md](floor-detection-research.md).
