# DESIGN.md: giao diện MediNav AI

Bản đề xuất, chờ nhóm duyệt. Giá trị thật nằm trong [prototype/src/styles/tokens.css](prototype/src/styles/tokens.css); file này giải thích lý do.

## Ý tưởng

Người dùng nhìn qua lại giữa điện thoại và biển trên tường, thường đang vội và lo lắng. Vì vậy chỉ dẫn được trình bày như một tấm biển chỉ dẫn: nền xanh, chữ và viền trắng, mũi tên lớn. Đó là phần nổi bật duy nhất trên màn hình. Mọi thứ khác giữ yên tĩnh.

Không dùng xanh lá làm màu chính vì dễ lẫn với biển thoát hiểm.

## Màu

| Token | Giá trị | Dùng cho |
|---|---|---|
| `--sign` | `#12479b` | Tấm biển, nút chính, đường đi, điểm đến |
| `--sign-tint` | `#dce7f7` | Nền phòng đích, dòng đang chọn |
| `--ink` | `#14202b` | Chữ chính |
| `--ink-soft` | `#465563` | Chữ phụ |
| `--ground`, `--room` | `#edf0f2`, `#e3e8eb` | Nền ngoài tòa nhà, phòng |
| `--stop` | `#b3261e` | Chỉ cho lối đóng và lỗi |

Tương phản đã tính: chữ trắng trên biển 8,7:1; chữ phụ trên nền trắng 7,7:1; tuyến trên hành lang 8,7:1; viền nút 4,2:1. Trạng thái luôn có chữ hoặc biểu tượng đi kèm, không chỉ dựa vào màu.

## Chữ

Overpass, phát triển từ kiểu chữ biển báo đường bộ, có đủ dấu tiếng Việt, giấy phép OFL. Cỡ nhỏ nhất trong giao diện là 16px. Nhãn trên bản đồ là 13–15px. Câu chỉ dẫn chính là 26–34px.

## Ký hiệu bản đồ

Trang người dùng và trang quản trị dùng chung `FloorMap`, nên ký hiệu luôn giống nhau.

| Ký hiệu | Nghĩa |
|---|---|
| Vòng tròn viền đen | Nơi bắt đầu bước này, không phải vị trí trực tiếp |
| Nét liền có mũi tên | Đoạn đang đi |
| Nét chấm | Phần còn lại của tuyến trên tầng này |
| Phòng viền xanh, nền xanh nhạt | Điểm đến của bước hoặc của tuyến |
| Gạch chéo | Khu nhân viên |
| Vòng đỏ gạch ngang | Lối đang đóng |

Khi dẫn đường, bản đồ xoay để hướng đi luôn ở phía trên. Rẽ phải trên biển cũng là rẽ phải trên bản đồ. Chữ trên bản đồ luôn đứng thẳng.

## Câu chữ

- Nói hành động trước, rồi đến khoảng cách và mốc: "Rẽ phải. Đi khoảng 20 m đến nhà vệ sinh."
- Nút xác nhận gọi tên thứ người dùng nhìn thấy: "Đã tới thang máy", không phải "Tiếp theo".
- Khoảng cách từ 10 m làm tròn đến 5 m và luôn có chữ "khoảng".
- Tên tầng khớp với số trên nút thang máy.
- Lỗi nói chuyện gì xảy ra và làm gì tiếp, không xin lỗi, không đổ lỗi.

## Kích thước

Vùng chạm tối thiểu 44px. Bo góc 6px, riêng viền ngoài tấm biển 10px. Khoảng cách theo thang 4, 8, 12, 16, 24, 32px. Không dùng bóng đổ.

## Không dùng

Gradient, kính mờ, thẻ lồng thẻ, nhãn in hoa phía trên tiêu đề, số thứ tự trang trí, emoji, số liệu bịa, hiệu ứng trượt khi cuộn, chấm xanh giả vờ theo dõi vị trí.
