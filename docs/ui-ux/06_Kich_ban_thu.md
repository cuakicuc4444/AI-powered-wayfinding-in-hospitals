# Bước 9 — Kịch bản thử với người dùng

Dành cho người điều phối. Ghi kết quả vào [07_Phieu_ghi_chep.md](07_Phieu_ghi_chep.md), mỗi người một phiếu.

Prototype: [người đi đường](https://claude.ai/artifact/L94Bqh4K1UTMqhWKSEbXmJ#play-U-Main) · [quản trị](https://claude.ai/artifact/L94Bqh4K1UTMqhWKSEbXmJ#play-U-A01a). Trang thiết kế đang ở chế độ riêng tư, nên người chủ trang cần mở sẵn trên máy của mình cho người thử dùng.

## 1. Chuẩn bị

| Việc | Chi tiết |
|---|---|
| Người thử phần đi đường | 5 người, có ít nhất 1 người trên 60 tuổi và 1 người ít dùng điện thoại |
| Người thử phần quản trị | 2 người từng làm việc với bản vẽ hoặc dữ liệu cơ sở |
| Thiết bị | Phần đi đường dùng điện thoại; phần quản trị dùng máy tính |
| Vai trò | 1 người điều phối, 1 người ghi chép |
| Thời gian | Khoảng 20 phút mỗi người |

**Riêng tư:** ghi người thử bằng mã P1, P2…, không ghi tên. Không quay phim hay chụp ảnh bệnh nhân, hồ sơ. Chỉ ghi âm khi người thử đồng ý.

## 2. Lời mở đầu

> Chúng tôi đang thử giao diện chỉ đường trong bệnh viện, không kiểm tra bạn. Chỗ nào khó là lỗi của thiết kế. Đây là bản mẫu nên một số nút chưa hoạt động. Bạn vừa làm vừa nói ra mình đang nghĩ gì. Bạn có thể dừng bất cứ lúc nào.

## 3. Quy tắc cho người điều phối

- Đọc đúng tình huống, không nhắc tên nút.
- Không chỉ tay, không giải thích trước.
- Người thử hỏi "bấm đâu" thì hỏi lại "bạn nghĩ là chỗ nào?".
- Quá 1 phút không làm được thì gợi ý một lần và ghi "cần gợi ý".

## 4. Nhiệm vụ đi đường

Mỗi nhiệm vụ bắt đầu lại từ trang chủ.

| Mã | Đọc cho người thử | Đường bấm mong đợi | Đạt khi |
|---|---|---|---|
| T1 | "Bạn cần đi chụp X-quang. Hãy tìm đường và đi đến nơi." | Ô tìm kiếm → Phòng X-quang → Chỉ đường → Bắt đầu → Tôi đã đến đây → Tôi đã đến tầng 2 | Thấy màn "Đã đến nơi" |
| T2 | "Ứng dụng chưa biết bạn đứng đâu. Có mã vuông dán trên tường cạnh bạn." | Quét mã QR → chạm khung camera → Đúng | Về trang chủ, thấy vị trí |
| T3 | "Camera điện thoại bị hỏng. Bạn đang ở sảnh chính, hãy báo cho ứng dụng." | Quét mã QR → Chọn vị trí bằng tay → Sảnh chính → Đúng | Về trang chủ, thấy vị trí |
| T4 | "Bạn đang đi theo chỉ dẫn thì không chắc mình ở đúng chỗ." | Trong lúc dẫn đường bấm Quét lại | Đến màn quét mã |
| T5 | "Bạn không muốn ứng dụng giữ lại những nơi mình đã đi." | Cài đặt → Xóa lịch sử vị trí → Xóa | Thấy "Đã xóa lịch sử" |

Lưu ý khi làm T2 và T3: bản mẫu không quét thật, chạm vào khung camera được tính là đã quét.

## 5. Nhiệm vụ quản trị

Bắt đầu từ màn đăng nhập; bản mẫu không cần gõ mật khẩu.

| Mã | Đọc cho người thử | Đường bấm mong đợi | Đạt khi |
|---|---|---|---|
| Q1 | "Bạn có bản vẽ tầng 2, hãy đưa vào hệ thống." | Đăng nhập → Chọn file → chạm thanh đang tải → Sang sửa bản đồ | Đến màn sửa bản đồ |
| Q2 | "Bạn sửa xong rồi, hãy cho người dùng thấy bản mới." | Lưu nháp → Kiểm tra bản đồ → Duyệt và phát hành | Thấy "Đã phát hành" |
| Q3 | "Hành lang đang sửa sàn, đừng chỉ ai đi qua đó." | Lối đóng, giờ → chạm bản đồ → Vẫn đóng | Thấy lối đang đóng |
| Q4 | "Cần một mã để dán ở sảnh." | Mã QR → Tạo mã | Thấy mã đã tạo |

## 6. Màn hình lỗi

Các màn này không bấm tới được. Mở trực tiếp từng màn, hỏi: "Chuyện gì đang xảy ra? Bạn sẽ làm gì?"

| Mã | Màn | Hiểu đúng khi nói được |
|---|---|---|
| E1 | M02c Không tìm thấy | Cần thử từ khác hoặc hỏi nhân viên |
| E2 | M03c Mã sai | Quét lại hoặc chọn tay |
| E3 | M04c Không có đường | Lối đang đóng, cần hỏi nhân viên |
| E4 | M05c Lối đóng | Đã có đường khác, bấm dùng đường mới |

## 7. Câu hỏi sau khi thử

1. Lúc nào bạn thấy bối rối nhất?
2. Chữ và nút có đủ to không?
3. Bản đồ 3D giúp hay làm bạn khó hiểu hơn?
4. Bạn có biết mình đang ở đâu trên bản đồ không?
5. Nếu được sửa một điều, bạn sửa gì?

## 8. Ngưỡng đạt (đề xuất)

| Chỉ số | Ngưỡng |
|---|---|
| T1 tự làm được, không gợi ý | Ít nhất 4/5 người |
| Các nhiệm vụ khác tự làm được | Ít nhất 4/5 người (đi đường), 2/2 (quản trị) |
| Điểm dễ dùng trung bình | Từ 4 trên thang 5 |
| Màn lỗi hiểu đúng | Ít nhất 4/5 người |

Với số người ít như vậy, kết quả chỉ giúp tìm lỗi, không phải số liệu thống kê.
