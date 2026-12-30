<!-- md-style -->
# Định vị bằng mô hình 3D

> **Cập nhật 30/12/2026:** dự án chuyển sang nền tảng 3D trong nhà và ngoài trời cho nhiều loại địa điểm, có app iOS/Android (xem [Brief](../project-design/02_Project_Brief.md)). Nội dung này áp dụng cho ứng viên VpsProvider. Giới hạn AR trên Safari chỉ còn đúng với bản web; app native dùng ARKit/ARCore.

> Làm được trên máy sẵn có bằng công cụ mã nguồn mở, nhưng trên web iPhone chỉ biết vị trí từng lần chụp, mũi tên không tự bám khi khách đi.

Tra cứu ngày 25/12/2026. Chưa chạy thử trên dữ liệu thật.

## 1. Cần quyết và cần nhớ

- **Đề xuất:** tự dựng bằng `hloc` + `COLMAP`, dùng **ALIKED hoặc DISK với LightGlue**, tìm ảnh bằng MegaLoc.
- **Tránh SuperPoint và SuperGlue** nếu sản phẩm có thể dùng thương mại: giấy phép chỉ cho nghiên cứu phi thương mại.
- **Giới hạn iPhone:** Safari không có WebXR nên không theo dõi được vị trí giữa hai lần chụp.
- **Rủi ro tầng:** MegaLoc có thể lấy ảnh từ tầng khác khi các tầng giống nhau. Xem [floor-detection-research.md](floor-detection-research.md).

## 2. Nó hoạt động thế nào

### 2.1. Dựng bản đồ (làm trước, một lần)

1. Quay video hành lang, cắt thành khung hình.
2. Tìm các điểm đặc trưng trên từng ảnh (ALIKED hoặc DISK).
3. Ghép điểm giữa các ảnh (LightGlue).
4. COLMAP tính vị trí máy của từng ảnh và một *đám mây điểm* (tập điểm 3D của toà nhà).
5. Đo một đoạn thật ngoài hiện trường để đổi bản đồ sang mét.
6. Vẽ đồ thị đường đi trong cùng hệ toạ độ.

### 2.2. Định vị (mỗi lần khách chụp)

1. MegaLoc tìm vài chục ảnh bản đồ giống nhất.
2. Ghép điểm giữa ảnh khách và các ảnh đó.
3. Mỗi điểm ghép được ứng với một điểm 3D, từ đó giải ra vị trí và hướng máy (bài toán *PnP*).
4. Số điểm khớp quá ít thì từ chối, không đoán.

## 3. Công cụ và giấy phép

| Công cụ | Vai trò | Giấy phép | Dùng thương mại |
|---|---|---|---|
| [hloc](https://github.com/cvg/Hierarchical-Localization) | Khung nối các bước, có sẵn MegaLoc | Apache-2.0 | Được |
| [LightGlue](https://github.com/cvg/LightGlue) | Ghép điểm | Apache-2.0 | Được |
| ALIKED / DISK | Tìm điểm đặc trưng | BSD-3 / Apache-2.0 | Được |
| [SuperPoint](https://github.com/magicleap/SuperPointPretrainedNetwork/blob/master/LICENSE), [SuperGlue](https://github.com/magicleap/SuperGluePretrainedNetwork/blob/master/LICENSE) | Tìm và ghép điểm | Chỉ nghiên cứu phi thương mại | **Không** |
| [MASt3R](https://github.com/naver/mast3r) | Mô hình dựng 3D đời mới | CC BY-NC-SA 4.0 | **Không** |
| [VGGT](https://github.com/facebookresearch/vggt) | Mô hình dựng 3D đời mới | Chỉ bản `VGGT-1B-Commercial`, phải xin | Có điều kiện |

Giấy phép các thư viện phụ cần kiểm lại trước khi phát hành.

**Phương án thuê:** [MultiSet](competitors/multiset.md) hoặc [EasyAR](competitors/easyar.md). Ảnh bệnh viện sẽ ra máy chủ bên ngoài.

## 4. Độ chính xác trông đợi

| Bài đo | Kết quả ảnh điện thoại đơn | Ghi chú |
|---|---|---|
| [LaMAR](https://arxiv.org/html/2210.10770), toà văn phòng nhiều tầng | Ban ngày khoảng 67% trong 10 cm, 75% trong 1 m; ban đêm 30% và 45% | Lấy từ bản tóm tắt bảng số |
| [ImLoc](https://arxiv.org/html/2601.04185), trung bình ba khu LaMAR | `hloc` SuperPoint: khoảng 62% trong 10 cm, 77% trong 1 m | Chạy trên RTX 4090 |

- Đây là các khu khó, hàng chục nghìn m², **không phải bệnh viện**. Một hành lang nhỏ thường dễ hơn, nhưng phải đo mới biết.
- **Đừng hứa cỡ cm.** Bài đo công khai cho thấy cứ khoảng 4 ảnh thì 1 ảnh sai quá 1 m ở khu khó.
- Ghép nhiều khung liên tiếp và tín hiệu radio giúp tăng kết quả (LaMAR). Web làm được phần nhiều khung.

## 5. Máy tính

- Máy dùng để thử có **RTX 3050 8 GB**. LightGlue đạt 150 cặp ảnh mỗi giây với 1.024 điểm trên RTX 3080, nên máy này chậm hơn nhưng dùng được.
- Định vị chạy ở máy chủ, điện thoại chỉ gửi ảnh.
- Thời gian trả lời thật phải đo; mục tiêu trong SRS là 5 giây (P95).

## 6. Hai điểm vướng của web

### 6.1. Thông số camera

`hloc` cần biết tiêu cự của máy chụp. Khung hình lấy từ camera trong trình duyệt không kèm thông tin này.

Cách xử lý để thử (hiểu biết nền, chưa kiểm): để thư viện ước tiêu cự khi giải pose, hoặc hiệu chỉnh một lần cho vài dòng máy phổ biến.

### 6.2. Mũi tên AR

> Có 3D cũng chưa đủ để mũi tên bám hành lang trên iPhone web.

| Cách | Trải nghiệm | Độ khó |
|---|---|---|
| Đứng lại, chụp, vẽ mũi tên đúng hướng tại chỗ; đi thì xem bản đồ 2D | Ổn định | Vừa |
| Dùng con quay giữ mũi tên khi xoay máy, chụp lại sau mỗi đoạn | Đúng khi đứng xoay, sai dần khi đi | Vừa |
| Tự theo dõi chuyển động bằng ảnh trong trình duyệt | Bám được nhưng phức tạp | Cao |
| App riêng dùng ARKit, ARCore | Bám tốt | Phải bỏ yêu cầu web |

**Đề xuất:** làm dòng đầu cho MVP.

## 7. Quay dữ liệu

Theo [hướng dẫn COLMAP](https://colmap.github.io/tutorial.html):

- Vừa đi vừa quay, không đứng một chỗ xoay máy.
- Các ảnh chồng lấn nhiều, mỗi vật xuất hiện ít nhất trong 3 ảnh.
- Ánh sáng đều, tránh ngược sáng và mặt bóng.
- Tường trắng trơn thì khó; biển chỉ dẫn, áp phích giúp ích.
- Giảm số khung khi lấy từ video.
- Đi cả hai chiều hành lang (đề xuất), vì ảnh bản đồ chỉ nhìn một chiều thì khó khớp chiều ngược lại.

## 8. Thử nghiệm nên làm trước

1. Chọn **hai hành lang giống nhau ở hai tầng** của một toà được phép quay.
2. Quay video dựng bản đồ. Quay riêng video hoặc ảnh để đo, khác giờ.
3. Dán 10–20 điểm chuẩn dưới sàn, đo toạ độ bằng thước.
4. Dựng bản đồ bằng `hloc` (ALIKED + LightGlue).
5. Đo: tỉ lệ định vị được, sai số mét, tỉ lệ nhầm tầng, tỉ lệ từ chối, thời gian mỗi ảnh.

| Đi tiếp khi (theo NFR trong SRS) | Ngưỡng |
|---|---|
| Đúng trên số ảnh được chấp nhận | từ 90% |
| Tỉ lệ ảnh được chấp nhận | từ 80% |
| Chấp nhận nhầm | tối đa 5% |
| Thời gian P95 | tối đa 5 giây |

Không đạt thì giữ nhận diện mốc và QR, chỉ dùng 3D để biết hướng ở những nơi đạt.
