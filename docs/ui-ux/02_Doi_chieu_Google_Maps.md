# Bước 2 — Đối chiếu với Google Maps

**30/12/2026 · Đã duyệt**

Mã màn hình theo [01_Tinh_nang_va_man_hinh.md](01_Tinh_nang_va_man_hinh.md). Phần mô tả Google Maps viết theo hiểu biết chung, **chưa kiểm tra lại trên ứng dụng hiện tại**; giao diện của Google có thể khác theo phiên bản và khu vực.

Chỉ mượn cách bố trí và thao tác. Không dùng logo, biểu tượng, bảng màu nhận diện hay dữ liệu bản đồ của Google.

## 1. Quy tắc chung

| Quy tắc | Chi tiết |
|---|---|
| Bản đồ là nền | Bản đồ chiếm toàn màn hình; ô tìm kiếm, nút và bảng thông tin nổi lên trên. |
| Thao tác một tay | Nút chính nằm ở nửa dưới; vùng chạm từ 44 px. |
| Không chỉ dựa vào màu | Trạng thái luôn có chữ hoặc biểu tượng đi kèm. |
| Khách dùng ngay | Không bắt đăng nhập, không bắt cài. |
| Luôn có lối thoát | Mọi màn dẫn đường có "Chọn lại vị trí" và "Hỏi nhân viên". |

## 2. Màn hình điện thoại

| Màn | Mượn từ Google Maps | Đổi cho phù hợp | Đợt đầu |
|---|---|---|---|
| M01 Trang chủ | Ô tìm kiếm trên cùng, hàng nút lọc nhanh bên dưới | Nút lọc là nhà vệ sinh, thang máy, lối ra, quầy; thêm nút quét QR; chọn tầng cạnh bản đồ | Có |
| M02 Chi tiết địa điểm | Bảng trượt từ dưới lên, nút "Chỉ đường" nổi bật | Ghi tầng, khu, mã phòng; bỏ đánh giá, ảnh người dùng, quảng cáo | Có |
| M03 Xác định vị trí | Nút "vị trí của tôi" | Không có GPS trong nhà: quét QR hoặc chọn điểm mốc và xác nhận tầng | Có |
| M04 Xem trước tuyến | Đường tô đậm, thời gian và quãng đường, nút "Bắt đầu" | Chia tuyến theo tầng, ghi rõ chỗ đổi tầng bằng thang nào; không có phương tiện đi lại | Có |
| M05 Dẫn đường | Bảng chỉ dẫn lớn trên cùng, bước kế tiếp, thời gian còn lại | **Chấm xanh không tự di chuyển**; người dùng bấm "Tôi đã đến đây" hoặc "Quét lại vị trí" | Có |
| M06 Đã đến nơi | Màn thông báo đến đích | Nhắc đối chiếu số phòng trên cửa; nút tìm nơi khác | Có |
| M07 AR | Chế độ Live View chỉ hướng trên camera | Mất hướng thì ẩn mũi tên, quay về bản đồ 2D | Không |
| M08 Nhiều điểm đến | Thêm điểm dừng, kéo để đổi thứ tự | Điểm đến có thể khác tầng, khác tòa | Không |
| M09 Cài đặt | Ngôn ngữ, đơn vị đo, bản đồ tải về, xóa lịch sử | Thêm đồng ý dùng vị trí và chọn đường cho xe lăn | Một phần |
| M10 Đăng nhập nhân viên | Đăng nhập không bắt buộc, đặt ở góc trên | Đăng nhập để thấy khu nội bộ | Không |

### Trạng thái định vị liên tục (đợt sau)

| Tính năng | Mượn | Đổi |
|---|---|---|
| Vị trí trực tiếp | Chấm xanh, hình quạt chỉ hướng, vòng bất định | Vòng bất định kèm câu chữ "Vị trí chưa chắc chắn" |
| Tầng | Cột chọn tầng cạnh bản đồ | Không chắc tầng thì hỏi, không tự đổi |
| Tính lại đường | Tự đổi tuyến khi đi sai | Đợt đầu: chỉ tính lại khi người dùng quét mã, chọn lại vị trí hoặc có lối đóng |

## 3. Màn hình máy tính

Map Studio không có phần tương ứng trong Google Maps cho người đi đường, nên chỉ mượn bố cục chung.

| Màn | Mượn được | Tự thiết kế |
|---|---|---|
| A01 Đăng nhập | Mẫu đăng nhập quen thuộc | — |
| A02 Nhập dữ liệu | — | Kéo thả file, đặt tỷ lệ bằng 2 điểm, căn tầng |
| A03 Sửa bản đồ | Bản đồ lớn ở giữa, bảng bên trái (kiểu My Maps) | Thanh công cụ vẽ nút, cạnh, POI |
| A04 Kiểm tra, phát hành | — | Danh sách lỗi, bấm vào thì bản đồ nhảy đến chỗ lỗi; lịch sử phiên bản |
| A05 Lối đóng, giờ | Cách sửa giờ mở cửa trong hồ sơ doanh nghiệp | Bấm vào lối trên bản đồ để đóng, có thời hạn |
| A06 Khảo sát | — | Danh sách điểm đo và kết quả |
| A07 Mã QR | — | Chọn điểm trên bản đồ, tạo mã, in hàng loạt |
| Q01–Q03 Quản trị | Trang quản lý địa điểm doanh nghiệp | Cây tổ chức, bảng phân quyền, thương hiệu |
| Q04–Q05 Báo cáo, log | Thẻ số liệu và biểu đồ | Từ khóa tìm thất bại, lịch sử thao tác |
| K01–K02 Nhà phát triển | Trang quản lý API key, hạn mức, thanh toán (kiểu Google Maps Platform) | Sandbox, webhook |
| K03 Tenant, giám sát | — | Danh sách tenant, tình trạng dịch vụ |
| X01–X03 Mở rộng | — | Mỗi mục một màn ý tưởng |

## 4. Không mượn

| Tính năng Google Maps | Lý do |
|---|---|
| Đánh giá, ảnh đóng góp, quảng cáo | Không có trong yêu cầu; không phù hợp bệnh viện |
| Giao thông, phương tiện công cộng, vệ tinh, Street View | Không dùng trong nhà |
| Chia sẻ vị trí trực tiếp theo thời gian thực | Yêu cầu chỉ có chia sẻ điểm đến (NAV-14) |
| Lưu địa điểm yêu thích | Không có trong yêu cầu |
