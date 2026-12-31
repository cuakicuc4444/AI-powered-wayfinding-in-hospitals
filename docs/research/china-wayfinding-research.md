<!-- md-style -->
# Chỉ đường trong bệnh viện ở Trung Quốc

> **Cập nhật 30/12/2026:** dự án chuyển sang nền tảng 3D trong nhà và ngoài trời cho nhiều loại địa điểm, có app iOS/Android (xem [Brief](../project-design/02_Project_Brief.md)). Dữ liệu khảo sát giữ nguyên; các đề xuất viết theo phạm vi web cũ.

> Tra cứu ngày 24/12/2026 trên web công khai, hai đợt. Chưa tìm được số đo độc lập nào về độ chính xác.

## 1. Kết luận cho MediNav

> Nhiều bệnh viện đã làm, nhưng số liệu hiệu quả công bố không khả quan, nên nhóm phải cần có phương pháp đo để có thể đạt được hiệu quả.

- Hai cách làm chính: **đèn hiệu Bluetooth trên bản đồ** (phổ biến từ trước) và **định vị bằng camera kèm mũi tên AR** (các bài 2025–2026).
- Người bệnh thường vào bằng mini program trong WeChat hoặc Alipay, hay nút dẫn đường gắn sẵn trong phiếu đăng ký khám.
- **Đề xuất:** giữ hướng camera. Tuần đầu làm thử định vị ra vị trí và hướng (`hloc` hoặc `xrlocalization`) trên một hành lang.
- **Đề xuất:** dán mã QR mở app ở cửa vào, chữ to, chọn đích ít chạm, có lối "hỏi nhân viên".
- **Lưu ý:** đèn hiệu Bluetooth khó dùng cho web app trên iPhone (hiểu biết nền: Safari không hỗ trợ Web Bluetooth).
- **Sửa so với bản đầu:** mũi tên không bắt buộc cần định vị bằng ảnh. Hệ thống Bluetooth lấy hướng từ la bàn và con quay của máy. Định vị bằng ảnh cho hướng gắn đúng với khung hình hơn, còn la bàn trong web có đủ dùng không thì phải thử.

## 2. Một gói thầu đang mua dẫn đường AR

> Bệnh viện Nhi Thượng Hải, cơ sở Bắc Kinh Tây, công bố lần 3 ngày 01/09/2026. Đây là nguồn cụ thể nhất tìm được.

| Mục | Yêu cầu |
|---|---|
| Phủ sóng | Mọi khoa ngoại trú, khu công cộng (hành lang, thang cuốn, thang máy, vệ sinh, phòng mẹ và bé), trạm điều dưỡng nội trú, lối ngoài trời giữa các toà |
| Định vị | Đám mây, chính xác cỡ cm, phản hồi dưới 1 giây |
| Dẫn đường | AR 6 bậc tự do trong mini program, mọi loại máy, đi liên tầng, tự tính lại khi lệch, tiếp tục khi bị ngắt |
| Giao diện | Tìm theo từ khoá, giọng nói toàn trình, nhân vật ảo, nối với hệ thống bệnh viện (HIS). Bản đồ 2D là tuỳ chọn |
| Quản trị | Công cụ vẽ mạng đường có trọng số, đặt điểm đến (một điểm nhiều vị trí), mô phỏng tuyến, thống kê |
| Bản đồ | Cập nhật từng phần khi công trình thay đổi |
| Hợp đồng | Triển khai trong 3 tháng, bảo trì 3 năm, trả 30% rồi 60% rồi 10% |

- Hồ sơ không ghi ngân sách, không nêu cách đo "cỡ cm" khi nghiệm thu, và phần kỹ thuật không có yêu cầu cho người khuyết tật.
- MediNav trong đợt đầu không nhắm mức này. Dùng bảng này để thấy phần quản trị (mạng đường, điểm đến) là yêu cầu thật, không phải việc phụ.

Nguồn: [thông báo](http://www.shchildren.com.cn/contents/641/12044.html), [hồ sơ mời thầu (.doc)](https://www.shchildren.com.cn/uploadfiles/oaftp/2026090117300971796257924.doc).

**Gói cũ hơn:** Bệnh viện Trung Sơn số 7 (Thâm Quyến, 2019) khảo sát hệ thống Bluetooth cho 24.305 m², sai số trung bình 1-3 m, không yêu cầu AR. [Thông báo](https://www.sysush.com/content/48967e82-ff23-4c14-9901-ecd10d973aa8)

**Giá:** kết quả tìm kiếm nêu hai gói dẫn đường năm 2023 khoảng 210.000 và 400.000 tệ. Tôi không mở được trang gốc ([Dư Hàng](https://www.yuhang.gov.cn/art/2023/6/1/art_1229374049_59045386.html), [Chu Khẩu](http://zkszyy.com/index/article/id/3172.htm)).

## 3. Bệnh viện đã triển khai

| Bệnh viện | Thời điểm | Cách làm theo nguồn | Nguồn |
|---|---|---|---|
| Tỉnh Giang Tô về Đông y | 2019 | Đèn hiệu iBeacon, bản đồ 3D, WeChat và app bệnh viện | [bài báo](https://cs.china-cmd.org/zgylsb/CN/10.3969/j.issn.1674-1633.2021.11.026) |
| Nhân Tế, cơ sở Đông (Thượng Hải) | 2023 | AR tìm phòng khám trong Alipay, kèm nhắc xếp hàng | [Sina](https://city.sina.cn/finance/2023-08-05/detail-imzfcerz8093288.d.html) |
| Cổ Lâu (Nam Kinh) | không ghi | Dẫn đường trong mini program Alipay, hãng EasyAR tự nhận đầu tiên cả nước | [EasyAR](https://www.sightp.com/case/147.html) |
| Trung tâm Y khoa Nhi (Thượng Hải) | 01/2025 | Giơ điện thoại quét để định vị, gấu trúc ảo dẫn đường | [澎湃](https://m.thepaper.cn/newsDetail_forward_29962291) |
| Nhân dân số 4 (Thẩm Dương) | 01/2025 | Mini program WeChat, camera hiện cột mốc ảo | [Ủy ban y tế](https://wjw.shenyang.gov.cn/xwzx/mtbd/202502/t20250214_4809934.html) |
| Nhân dân số 1 (Thường Châu) | 05/2025 | Bấm "dẫn đường" trên phiếu đăng ký khám, không nói công nghệ | [量子位](https://www.qbitai.com/2025/05/288690.html) |
| Đại học Y Quế Lâm số 1 | 07/2025 | Quét mã QR trong viện, chọn thang máy, thang bộ hoặc lối không rào cản | [Quế Lâm Nhật báo](https://epaper.guilinlife.com/glrbpc/glrb/20250730/Articel04008NR.htm) |

## 4. Bằng chứng hiệu quả

> Con số "tìm đường nhanh hơn hơn một nửa" có thật trên giấy nhưng phép so sánh không công bằng.

### 4.1. Nghiên cứu ở Giang Tô

| Giờ | Trước khi có dẫn đường | Dùng dẫn đường |
|---|---|---|
| Cao điểm | 513 giây | 199 giây |
| Bình thường | 383 giây | 175 giây |

Mỗi ô 500 người bệnh từ 40 tuổi trở xuống.

- **Hai nhóm đo khác nhau:** nhóm cũ tính từ lúc đăng ký khám đến lúc báo có mặt ở phòng khám. Nhóm mới chỉ tính thời gian bật chức năng dẫn đường.
- Hai nhóm cách nhau một năm (06/2019 và 06/2020), và nhóm mới chỉ gồm người chịu dùng app.
- **Kết luận:** đừng trích con số này làm bằng chứng. Khi MediNav đo, hai nhóm phải cùng điểm đầu, điểm cuối.

### 4.2. Nguồn khác

- Một [báo cáo triển khai trên JMIR](https://pmc.ncbi.nlm.nih.gov/articles/PMC12396732/) (2025) có dẫn đường WiFi và Bluetooth trong một gói cải tiến ngoại trú. Thời gian chờ giảm vài phút, nhưng không tách được phần do dẫn đường.
- Báo Bắc Kinh 2019: ít người biết, không biết dùng, người bệnh vẫn hỏi nhân viên. [中新网](https://www.chinanews.com.cn/sh/2019/06-27/8876365.shtml)
- Phóng sự 2023: chữ trên bản đồ nhỏ, không có giọng nói, khó cho người già. [Sina](https://finance.sina.cn/2023-10-26/detail-imzsmqyi7843579.d.html)
- Phóng viên thử ở bệnh viện Nhân Tế năm 2023 thấy sóng yếu trong thang máy, ra ngoài mới định vị nhanh. [Sina](https://city.sina.cn/finance/2023-08-05/detail-imzfcerz8093288.d.html)

## 5. Cách làm

### 5.1. Camera (VPS), ví dụ EasyAR Mega

> Quét toà nhà trước bằng camera 360, sau đó điện thoại gửi ảnh lên và nhận lại vị trí kèm hướng.

1. Quét khu vực bằng camera GoPro Max (khu nhỏ dùng điện thoại được, tối đa 15 phút).
2. Đám mây dựng bản đồ 3D.
3. Điện thoại gửi ảnh, nhận lại vị trí và hướng nhìn.
4. Giữa hai lần định vị, điện thoại tự bám chuyển động.

- Hãng nói chính xác cỡ cm, dưới 1 giây, một camera quét hơn 100.000 m² trong 2 giờ. Không có điều kiện đo.
- **Hạn chế:** tường trắng lớn hoặc che camera lâu làm mất bám, đi lâu thì trôi.
- Trang đã đọc không công bố giá, và chỉ mô tả mini program, chưa thấy định vị trên web thường.

Nguồn: [trang bệnh viện](https://www.easyar.cn/cases/10078/), [tài liệu Mega](https://www.easyar.com/doc/zh-cn/develop/mega/intro.html), [phần WeChat](https://www.easyar.com/doc/zh-cn/develop/wechat/mega/tracker.html).

### 5.2. Đèn hiệu Bluetooth

> Gắn thiết bị phát sóng trong toà nhà, ghép với cảm biến điện thoại để biết vị trí và hướng.

- Bài báo Giang Tô ghép iBeacon, dấu vân tay sóng và đếm bước (la bàn, con quay cho hướng), có chế độ đường cho xe lăn.
- Hãng tự nhận sai số 1-3 m: [云里物里](https://www.minewtech.com/case/hospital-navigation-and-positioning), [国卫医信](https://med-infosys.com/h-col-133.html) (hơn 50 bệnh viện).
- Phải mua, gắn và thay pin thiết bị.

## 6. Mã nguồn mở

| Repo | Là gì | Giấy phép | Dùng cho MediNav |
|---|---|---|---|
| [StarTrack](https://github.com/haoyuan-CV/StarTrack-ARIndoorNav) | Đề tài sinh viên: ảnh ra vị trí, đồ thị đường, mũi tên AR trên Android | Không thấy ở gốc repo | Học luồng xử lý, không chép mã |
| [xrlocalization](https://github.com/openxrlab/xrlocalization) | Bộ công cụ và máy chủ định vị bằng ảnh, cập nhật cuối 04/2025 | Apache-2.0 (thư viện phụ có giấy phép riêng) | Ứng viên chạy thử bên cạnh `hloc` |
| [indoor-map-examples](https://github.com/BRTMap/indoor-map-examples) | Mẫu bản đồ và dẫn đường của một hãng, cần token của hãng | Không thấy | Xem giao diện tìm kiếm, chọn tuyến |

StarTrack tự đo sai số trung bình 0,39 m trên 820 ảnh ở toà nhà của họ. Số ảnh này chỉ gồm ảnh ghép được với vị trí chuẩn, và quét WiFi (bước thu hẹp ảnh của họ) thì trình duyệt không làm được.

## 7. Chưa làm được

- Video người bệnh dùng thật ở bệnh viện Trung Quốc: không tìm ra.
- Tỉ lệ người dùng: không tìm ra.
- Giá của EasyAR và các hãng Bluetooth.
- Tìm trực tiếp trên Baidu, CNKI, WeChat: công cụ tra cứu đã dùng không làm được. Người đọc tiếng Trung có tài khoản sẽ tìm thêm được.
- Tencent, Baidu, SenseTime: chưa thấy bằng chứng rõ về AR bằng camera trong bệnh viện. Điều đó không có nghĩa họ không làm.
