<!-- md-style -->
# Chỉ đường trong bệnh viện: thế giới đã làm gì

> **Cập nhật 30/12/2026:** dự án chuyển sang nền tảng 3D trong nhà và ngoài trời cho nhiều loại địa điểm, có app iOS/Android (xem [Brief](../project-design/02_Project_Brief.md)). Mục đề xuất bên dưới viết cho phạm vi đợt đầu, chỉ web; số liệu khảo sát vẫn dùng được. Tên MediNav là tên cũ.

> Ý tưởng của MediNav đã có sản phẩm thật, kể cả ở Việt Nam, nên nhóm cần chọn điểm khác biệt trước khi làm tiếp.

**?Cần biết ngay:** theo blog của Xense AR, nền tảng của Viettel High Tech đã triển khai ở **Bệnh viện Bạch Mai**: quét QR, chạy trên web, định vị bằng camera, không cần cài app. Mô tả này gần trùng brief MediNav.

Tra cứu ngày 24/12/2026. Số liệu do nhà cung cấp tự công bố được ghi là "tự công bố" và chưa ai kiểm chứng độc lập.

## 1. Sản phẩm đã triển khai hoặc đang bán
> Các kết quả tìm được chủ yếu đến từ chính người bán.

| Nơi / sản phẩm | Cách làm | Kết quả công bố | Mức tin cậy |
|---|---|---|---|
| Bạch Mai, Việt Nam ([Xense AR](https://xensear.vn/blog/ar-navigation-trong-benh-vien-giai-phap-smart-navigation/)) | WebAR + định vị bằng ảnh, khoảng 100.000 m², khoảng 600 phòng khám | Sai số dưới 10 cm; thừa nhận kém ở hành lang tối hoặc chói | Tự công bố, không nêu cách đo |
| St. Olavs, Na Uy ([MazeMap](https://www.mazemap.com/case-studies-posts/stolavs-hospital-wayfinding)) | Bản đồ web, link gửi kèm tin nhắn hẹn khám, kiosk | Giảm 31% lượt lỡ hẹn trong 2 năm | Tự công bố, không nêu cách đo |
| Boston Children's, Mỹ ([bài báo](https://healthtechmagazine.net/article/2019/03/wayfinding-technology-makes-its-way-healthcare-campuses-perfcon)) | App MyWay từ 2012 | 65% người dùng nói trải nghiệm tốt hơn | Dẫn từ tài liệu nhà cung cấp |
| Nhật ([EYECAN](https://robo-hi.vn/en/news/eyecan-ar-navigation-trong-nha)) | Camera so với bản đồ 3D | Sai số 1–3 m | Tự công bố; chưa nêu bệnh viện nào dùng |
| Trung Quốc ([bài tổng hợp](https://www.sohu.com/a/1027746904_122531760)) | Mini app WeChat/Alipay, thường dùng Bluetooth beacon | Nêu tên vài bệnh viện lớn | Bài quảng bá, chưa kiểm được |
| Việt Nam ([VGM Map](https://www.vgm.ai/post/hospital-wayfinding-la-gi-giai-phap-dieu-huong-trong-nha-cho-benh-vien)) | QR, web, kiosk | Không có | Trang giới thiệu, không nêu nơi dùng |

## 2. Các cách định vị
> Không cách nào vừa rẻ, vừa chính xác, vừa không cần khảo sát.

| Cách | Cần gì | Ưu | Nhược |
|---|---|---|---|
| QR dán tại mốc | In và dán mã | Rẻ, gần như không nhầm | Chỉ biết vị trí lúc quét |
| Bluetooth beacon | Lắp thiết bị, thay pin | Theo dõi liên tục | Tốn lắp đặt và bảo trì |
| Từ trường, Wi-Fi ([IndoorAtlas](https://www.crowdconnected.com/blog/best-indoor-positioning-systems/)) | Khảo sát, thường cần app | Ít phần cứng | Web khó đọc cảm biến |
| So ảnh để nhận mốc (MediNav, Sunshine) | Quay ảnh tại từng mốc | Rẻ, chạy trên web | Hành lang giống nhau dễ nhầm |
| Định vị 6-DoF trên bản đồ 3D ([MultiSet](https://multiset.ai/visual-positioning-system), Immersal) | Quét 3D toàn khu | Biết cả hướng nhìn, vẽ được mũi tên AR | Công quét lớn; dịch vụ trả phí |

## 3. Nghiên cứu và mã nguồn mở
> Đã có nghiên cứu làm được, nhưng quy mô thử còn nhỏ.

| Công trình | Nội dung | Con số | Lưu ý |
|---|---|---|---|
| [UNav](https://arxiv.org/abs/2209.11336), NYU | Dẫn đường cho người khiếm thị bằng camera, không cần hạ tầng | Sai số dưới 1 m, thử ở môi trường bệnh viện | Mới đọc đoạn trích, chưa mở được bài |
| [Rahimi và cộng sự, 2025](https://arxiv.org/abs/2508.08120) | ResNet-50 nhận mốc, LLM đọc mặt bằng để chỉ đường | Nhận mốc 96%, chỉ dẫn đúng 75% | Một hành lang văn phòng |
| [OpenFLAME](https://arxiv.org/abs/2510.03915) | Ghép nhiều máy chủ định vị bằng ảnh, dùng hloc | Chưa đọc số | Phức tạp với đợt đầu |
| [MegaLoc](https://github.com/gmberton/MegaLoc) | Mô hình nhận diện nơi chốn, giấy phép MIT | | Nhóm đang thử |
| [VinUni Wayfinder](https://github.com/HoangHongNgo/K5-Day15-L3B-Sunshine) | Đội Sunshine, AI20K | Chưa có số đo định vị | Không khai báo giấy phép |

## 4. Xense AR ở Bệnh viện Bạch Mai
> Họ định vị bằng ảnh so với đám mây điểm 3D, nhưng không công bố cách quét riêng cho Bạch Mai.

Toàn bộ mục này là **?lời của bên bán**, chưa kiểm chứng độc lập. Bản đào sâu hơn, mới hơn: [xense-ar-deep-dive.md](xense-ar-deep-dive.md).

| Hạng mục | Họ công bố | Nguồn |
|---|---|---|
| Phạm vi | 100.000 m², khoảng 600 phòng khám; K1 8 tầng, K2 4 tầng, P 2 tầng, F 1 tầng | [Blog](https://xensear.vn/blog/ar-navigation-trong-benh-vien-giai-phap-smart-navigation/) |
| Người dùng | Quét QR, chạy WebAR trên trình duyệt, không cài app | Blog |
| Định vị | Camera so với *đám mây điểm* (tập điểm 3D của không gian), ra vị trí và hướng (6-DoF) | Blog, [trang VPS](https://www.xensear.vn/landing-page/vi/cong-nghe/vps) |
| Dựng bản đồ | Quay bằng điện thoại kèm dữ liệu cảm biến (6 lượt theo 6 hướng) hoặc camera 360 đi 0,5 m/s, mỗi đường ít nhất 2 lần; máy chủ của họ dựng *mesh* 3D rồi vẽ vùng đi được (NavMesh) | [Tài liệu 360](https://xensear.vn/docs/en/VPS/ScanGuide/VideoRecord/cam360record), [tải lên từ điện thoại](https://xensear.vn/docs/en/Studio/SpatialMap/CreateSpatialMap/VPS/Mobile) |
| Gói bản đồ | Miễn phí thì bản đồ công khai cho mọi người; riêng tư thì trả phí | [Tải lên từ điện thoại](https://xensear.vn/docs/en/Studio/SpatialMap/CreateSpatialMap/VPS/Mobile) |
| Thời gian quét | Dưới 2.000 m² mất khoảng 1 ngày (số chung, không phải Bạch Mai) | [Checklist](https://xensear.vn/blog/checklist-5-buoc-trien-khai-du-an-location-based-ar-chuan-xac-cho-doanh-nghiep/) |
| Đổi tầng | Nhận tầng, đồng bộ thang máy và thang cuốn; không nói cách làm | Blog |
| Mất hình 5–10 giây | Giữ lớp chỉ đường bằng cảm biến chuyển động | Checklist |
| Quản trị | Sửa điểm và lộ trình từ xa trên mặt bằng | Blog, [bài kiosk](https://xensear.vn/blog/kiosk-smart-navigation-chi-duong-thong-minh-spatial-ar/) |
| Xe lăn | Có tuỳ chọn tránh bậc, ưu tiên thang máy | Bài kiosk |
| Lưu trữ | Đám mây hoặc đặt tại đơn vị | Trang nền tảng |
| Điểm yếu họ thừa nhận | Hành lang tối, nắng chói, kính và gương | Blog, checklist |

**?Bổ sung:** [bài ngày 21/01](https://xensear.vn/blog/dieu-huong-tai-benh-vien-bach-mai/) ghi là _triển khai thử nghiệm_, mới số hoá một phần số tầng. Vẫn không tìm thấy chi phí, độ chính xác đo tại Bạch Mai hay thông báo từ phía bệnh viện.

**+Cách kiểm nhanh nhất:** đến Bạch Mai, tìm mã QR và dùng thử ở một hành lang tối, một lần đổi tầng và một phòng đóng cửa.

### 4.1. Đọc mã mẫu web chỉ đường của họ
> Ngay mẫu này cũng bắt người dùng tự chọn tầng.

Mã ở [GitLab](https://gitlab.com/educationxrmhmp-group/template-navigation-web), bản 06/07/2026, có giao diện mang tên Bạch Mai. **?Không có giấy phép**, chỉ đọc tham khảo. Có thể khác bản đang chạy thật.

- Luồng: chọn tầng 1–7 hoặc ngoài trời, chọn điểm đến, bấm Bắt đầu, rồi xem bản đồ 2D và số mét còn lại.
- Web chỉ là vỏ giao diện. Định vị và vẽ AR nằm trong bộ máy 3D riêng, không có trong mã.
- Tên file `HLOCTracking.html` gợi ý họ dùng *hloc* (bộ công cụ định vị bằng ảnh mã nguồn mở). Đây là suy luận.
- Mỗi điểm đến có cờ nhắc quét lại (`rescanWarning`) và biểu tượng thang cuốn.
- Ghi lại sự kiện dùng: điểm xuất phát, điểm đến, bỏ giữa chừng, tới nơi.
- Mẫu này không có tuỳ chọn xe lăn.

## 5. Đề xuất cho MediNav
> Đừng cạnh tranh về tính năng; hãy làm một bản rẻ, mở và đo được.

Xense đã công bố quét từ video, tuyến xe lăn và cài đặt tại đơn vị, nên ba điểm này **không còn là khác biệt**.

1. **+Không cần đám mây điểm 3D:** chỉ vài ảnh mỗi mốc, chạy trên máy CPU sẵn có, không phí dịch vụ.
2. **+Đo trung thực:** tập test quay riêng, báo cả tỷ lệ từ chối và nhận nhầm. Các trang đã đọc không nêu cách đo.
3. **+Dùng QR làm gốc,** so sánh QR với định vị bằng ảnh trong báo cáo.
4. **?Chưa nên làm trong đợt đầu:** mô hình 3D, mũi tên neo sàn, beacon.

Câu nên hỏi mentor: Bạch Mai đã có giải pháp của Viettel, vậy MediNav cần khác ở đâu?

## 6. Chỗ chưa tra được
> Đây là lượt khảo sát nhanh, chưa phải tổng quan đầy đủ.

- Chưa thử trực tiếp sản phẩm ở Bạch Mai; chưa dùng thử cổng Portal vì cần tài khoản.
- Chưa có số liệu về Gozio, Pointr, chức năng trong nhà của Apple và Google, hay NavCog ở Nhật.
- Không thấy nghiên cứu bình duyệt độc lập nào đo hiệu quả của chỉ đường bằng QR.
- Chưa có báo giá của các dịch vụ trả phí.
