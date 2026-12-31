<!-- md-style -->
# Xense AR (Viettel High Tech): đào sâu

> **Cập nhật 30/12/2026:** dự án chuyển sang nền tảng 3D trong nhà và ngoài trời cho nhiều loại địa điểm, có app iOS/Android (xem [Brief](../project-design/02_Project_Brief.md)). Dữ liệu khảo sát giữ nguyên, dùng làm tham chiếu đối thủ.

> Xense có sản phẩm thật (cổng quản lý, công cụ quét, SDK, app trên hai chợ ứng dụng), nhưng **?các con số ấn tượng trong blog phần lớn không có bằng chứng đi kèm**. Ở Bạch Mai, chính họ có bài ghi là _triển khai thử nghiệm_.

Khảo sát ngày 24/12/2026, chỉ dùng nguồn công khai, chưa dùng thử sản phẩm.

## 1. Bệnh viện Bạch Mai
> Hai bộ số liệu của chính họ không khớp nhau.

| Hạng mục | [Bài 21/01](https://xensear.vn/blog/dieu-huong-tai-benh-vien-bach-mai/) | [Bài 04/06](https://xensear.vn/blog/ar-navigation-trong-benh-vien-giai-phap-smart-navigation/) và bài 25/03 |
|---|---|---|
| Trạng thái | **?triển khai thử nghiệm** | "dự án triển khai thực tế" |
| Toà K1 | 7 trên 10 tầng | 8 tầng |
| Toà K2 | 3 trên 4 tầng | 4 tầng |
| Toà F | 1 trên 6 tầng | 1 tầng |
| Toà P | 2 trên 6 tầng | 2 tầng |
| Quy mô | 4 toà và ngoại cảnh | 100.000 m², 600 phòng khám |

Chi tiết khác họ nêu:

- Các toà nối với nhau qua mặt sàn tầng 1.
- Có bản đồ 2,5D hiện vị trí người dùng, chuyển qua lại với chế độ AR.
- Toàn bộ không gian được ghép thành một khối (block) dữ liệu thống nhất.
- Bài 04/06 nói bệnh nhân xem được đường đến phòng **bác sĩ chỉ định**. Không có tài liệu nào mô tả việc nối với phần mềm bệnh viện.

### 1.1. Con số 92%

[Một bài tổng quan AR/VR y tế ngày 21/01](https://xensear.vn/blog/thuc-te-tang-cuong-va-thuc-te-ao-trong-y-te/) ghi: 92% người dùng tìm được đích không cần hỏi đường, thời gian di chuyển giảm 35%, câu hỏi ở quầy lễ tân giảm 60%.

**?Không nên trích ba số này.** Bài không nói đo khi nào, bao nhiêu người, đo thế nào. Cùng ngày, bài riêng về Bạch Mai lại nói mới thử nghiệm. Tôi không tìm thấy báo chí, phía bệnh viện hay người dùng nào xác nhận.

## 2. Bài báo khoa học
> Đây là nguồn kỹ thuật đáng tin nhất, và nó nói ít hơn blog rất nhiều.

[Multi-model fusion and re-ranking for spatial image retrieval](https://ijirss.com/index.php/ijirss/article/download/11168/2704/18939), IJIRSS 9(1) 2026, trang 83-90, bốn tác giả thuộc Viettel High Tech.

**Cách làm:**

1. Chạy ba mô hình nhận diện địa điểm có sẵn: **MegaLoc**, SALAD, CliqueMining.
2. Dùng chung 7 khối đầu của mạng nền DINOv2 để đỡ tính toán.
3. Mỗi mô hình lấy 10 ảnh giống nhất theo độ tương đồng cosine.
4. Chuẩn hoá điểm theo phân bố rồi cộng có trọng số, lấy ảnh cao điểm nhất. Không huấn luyện thêm.

Trích kết quả tỉ lệ đúng ngay ảnh đầu tiên (R@1, %):

| Bộ dữ liệu | MegaLoc một mình | Gộp ba (0,2 / 0,3 / 0,5) |
|---|---|---|
| Tokyo247 | 97,1 | 97,8 |
| Pitts30k | 94,0 | 94,2 |
| MSLS | 90,9 | 92,0 |
| Nordland | 94,2 | 97,0 |
| AmsterTime | 63,0 | 63,9 (SALAD một mình đạt 85,2) |

**+Đọc ra được:** gộp mô hình chỉ hơn MegaLoc khoảng 0,2 đến 3 điểm phần trăm.

**?Giới hạn:** dữ liệu toàn là bộ công khai ngoài trời, tính đúng khi lệch dưới 25 m. Bài không có dữ liệu trong nhà, không đo thời gian chạy, không tính vị trí 6 bậc tự do. Bài cũng không nói sản phẩm Xense đang chạy đúng cách này.

### 2.1. Blog nói thêm những gì

Blog gắn các số sau với bài báo. Tôi tìm trong toàn văn và **không có số nào**:

| Blog nói | Trong bài báo |
|---|---|
| Sai số dưới 10 cm | không có |
| Độ trễ dưới 50 ms | không đo |
| So khớp nhanh hơn 2,5 lần | không có |
| Gói gửi lên dưới 15 KB | không có |

Độ trễ còn tự mâu thuẫn: [tài liệu VPS](https://xensear.vn/docs/en/VPS/introduction) ghi **dưới 1 giây**, blog ghi dưới 50 ms. Diện tích tối đa cũng vậy: tài liệu ghi 100.000 m², có bài ghi 500.000 m².

## 3. Họ dựng bản đồ thế nào
> Quét rất công phu: điện thoại cho khu nhỏ, máy quay 360 độ cho khu lớn.

Nguồn: [quay bằng điện thoại](https://xensear.vn/docs/en/VPS/ScanGuide/VideoRecord/mobilerecord), [tổng quan](https://xensear.vn/docs/en/VPS/ScanGuide/VideoRecord/overview).

| Cách | Dùng cho | Yêu cầu chính |
|---|---|---|
| App Spatial Scanner | dưới 100 m² (một trang khác ghi dưới 25 m²) | quay và dựng ngay trên app |
| Điện thoại | khu nhỏ | mỗi tuyến quay **6 lần** theo 6 hướng, iPhone 12 trở lên, 1080p 60 khung hình/giây |
| Máy 360 (Insta360) | khu lớn hơn 1.000 m² | 5.6K, cao hơn đầu khoảng 30 cm, mỗi tuyến quay ít nhất 2 lần và khép vòng |

- Đi chậm khoảng 0,5 m/s, cách vật khoảng 2 m.
- Cần thêm dữ liệu hiệu chỉnh quay bằng app Xense ToolBox (30 đến 60 giây); quay 360 độ thì cần cả quỹ đạo di chuyển.
- Tải lên cổng, máy chủ tự dựng lưới 3D và đám mây điểm.
- Ngưỡng diện tích giữa các trang không thống nhất (100 m² hay 1.000 m² cho điện thoại).

**!Lưu ý dữ liệu:** bản đồ miễn phí trên cổng là **công khai cho mọi người**. Bản riêng tư phải trả phí. Đã chuyển sang công khai thì không đảo ngược được. Đừng đưa video không gian nội bộ lên đó.

## 4. Chỉ đường
> Đường đi tính trên NavMesh (lưới vùng đi được), nối tầng bằng liên kết đặt tay.

- Dựng NavMesh từ mô hình 3D bằng Unity hoặc [công cụ web](https://xensear.vn/docs/en/Studio/NavmeshEditor/WebNavMeshEditor).
- Cầu thang, thang máy là liên kết nối hai vùng lưới, tạo thủ công.
- Người quản trị đặt ghim cho từng điểm đến, kèm tầng và nhóm.
- Người dùng chọn **ưu tiên cầu thang hoặc thang máy**. Đây là cách phục vụ người khó đi cầu thang, dù không gọi tên chế độ xe lăn.
- Nhãn phòng chỉ hiện trong app khi bản đồ được nhập theo dạng 2,5D.

### 4.1. Hành trình người dùng

Theo [tài liệu App Clip](https://xensear.vn/docs/en/Studio/Experience/Appclip):

1. Quét mã QR tại địa điểm.
2. Lần đầu chạy ngay trên web. Trên iPhone, từ lần sau có thể mở bằng App Clip (bản app thu nhỏ, không cần cài).
3. Cho quyền camera, lia chậm quanh không gian.
4. Hiện "vị trí đã được xác nhận" rồi mới hiện nội dung AR.

Máy cần hỗ trợ ARCore hoặc ARKit, có mạng ổn định vì định vị chạy trên máy chủ.

Ngoài ra có [giải pháp kiosk](https://xensear.vn/blog/kiosk-smart-navigation-chi-duong-thong-minh-spatial-ar/): tra đường trên màn hình lớn, quét QR để mang lộ trình sang điện thoại.

## 5. Sản phẩm và người dùng

| Hạng mục | Số liệu ngày 24/12/2026 |
|---|---|
| [App iOS](https://apps.apple.com/vn/app/xense-ar/id6478848345) | 4,5 sao, 17 lượt chấm |
| [App Android](https://play.google.com/store/apps/details?id=com.viettel.mhmp.ARWorld) | 3,9 sao, 7 đánh giá, hơn 1.000 lượt tải |
| Gói dùng thử API | 30 ngày, tối đa 5 truy vấn/giây |
| Gói trả phí | không công bố giá |

- Mô tả app tập trung vào trung tâm thương mại, không nhắc bệnh viện.
- Đánh giá có chữ rất ít, có một bản 1 sao chê giật trên iPhone 13 (06/2024).
- **?Lượt tải thấp không chứng minh Bạch Mai vắng người dùng**, vì đường vào chính là web và App Clip.

Dự án khác họ công bố:

| Nơi | Quy mô họ nêu |
|---|---|
| AEON Mall Long Biên | 120.000 m², 4 tầng, 145 cửa hàng |
| Lotte Mall Tây Hồ | 50.000 m², 5 tầng |
| Khu di tích Phủ Chủ tịch | 40.000 m², 25 bài thuyết minh |
| Lễ hội pháo hoa Đà Nẵng 2025 | 600.000 m² ngoài trời |
| Bảo tàng Quảng Ninh | khoảng 24.000 m² |

Từ tháng 10 đến 12/2026, blog chuyển nhiều sang huấn luyện quân sự bằng kính thực tế hỗn hợp.

## 6. Manh mối kỹ thuật (suy đoán)

| Dấu hiệu | Có thể là | Độ chắc |
|---|---|---|
| Bài báo dùng MegaLoc, SALAD, CliqueMining | bước tìm ảnh trong VPS | vừa |
| [Bài ONNX/TensorRT](https://xensear.vn/blog/ho-tro-day-du-dynamic-shape-cho-deformable-conv2d/) nêu ALIKED làm ví dụ | họ chạy mô hình trên GPU máy chủ, có thể dùng ALIKED để tìm điểm đặc trưng | thấp |
| Mã mẫu trỏ tới trang `HLOCTracking.html` | pipeline kiểu hloc | thấp |

## 7. Điều nhóm MediNav lấy được

- **+MegaLoc là lựa chọn có cơ sở:** nhóm Viettel cũng lấy nó làm thành phần chính (trọng số 0,5).
- Gộp nhiều mô hình chưa đáng làm trong đợt đầu, vì lợi thêm ít.
- Nên có bước người dùng thấy rõ "đã xác nhận vị trí" và lựa chọn ưu tiên thang máy.
- Khi trình bày, công bố số đo của mình kèm cỡ mẫu và cách đo. Đây là chỗ Xense đang để trống.

## 8. Chưa kiểm chứng được

- **Facebook:** [trang của họ](https://www.facebook.com/people/Xense-AR-First-Real-World-Metaverse-in-Vietnam/61560502044169/) chưa được đọc. Điều khoản Meta cấm thu thập tự động khi chưa được phép, nên chưa quét tự động. Cần người đọc tay và chụp lại các bài đáng chú ý.
- **YouTube:** đường dẫn kênh trên trang của họ trả về lỗi 404.
- **Thực địa:** chưa biết hiện ở Bạch Mai còn mã QR và còn chạy không. Đến quét thử là cách kiểm chứng tốt nhất.
- **Phạm vi đọc:** 55 bài và trang blog được rà bằng cách lọc câu chứa dữ kiện, các bài trọng điểm đọc nguyên văn. Cây tài liệu khoảng 100 trang, chỉ đọc các trang về quét, chỉ đường, giấy phép và web.
