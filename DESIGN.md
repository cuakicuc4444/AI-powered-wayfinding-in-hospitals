# DESIGN.md: giao diện MediNav AI

Bản đề xuất, chờ nhóm duyệt. Giá trị thật nằm trong [prototype/src/styles/tokens.css](prototype/src/styles/tokens.css); file này giải thích lý do.

## Ý tưởng

Người dùng giơ điện thoại và đi, thường đang vội và lo lắng. Hình camera là màn hình chính; chỉ dẫn nằm ngay trên hình, trông như biển chỉ dẫn thật: nền xanh, chữ và viền trắng, mũi tên lớn. Đó là phần nổi bật duy nhất. Mọi thứ khác giữ yên tĩnh và tránh che hình.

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

## Lớp chỉ đường trên hình camera

| Thành phần | Quy tắc |
|---|---|
| Mũi tên trên sàn | Xanh viền trắng, đứng yên trên sàn, hiện khoảng 12 m phía trước, bị tường che như vật thật |
| Biển đứng | Ở chỗ rẽ, thang và cửa phòng đích; hiện từ 16 m. Cỡ trên màn hình gần như không đổi để xa vẫn đọc được, gần không che cửa |
| Dải chỉ dẫn trên cùng | Một việc duy nhất và số mét còn lại. Báo trước chỗ rẽ 9 m |
| Quay sai hướng | Dải chỉ dẫn đổi thành "Quay sang trái", thêm mũi tên ở mép hình. Không để hai lệnh khác nhau cùng lúc |
| Bản đồ nhỏ | Góc dưới trái, hướng nhìn ở phía trên, chạm để phóng to |

Bước tự chuyển theo vị trí; người dùng không phải bấm khi đang đi. Không dùng hộp thoại che hình trong lúc đi.

Khi không còn chắc về vị trí thì ẩn mũi tên, đổi dấu vị trí thành vòng nét đứt và ghi "Vị trí gần đúng". Không vẽ mũi tên theo vị trí đoán.

## Ký hiệu bản đồ

Trang người dùng và trang quản trị dùng chung `FloorMap`, nên ký hiệu luôn giống nhau.

| Ký hiệu | Nghĩa |
|---|---|
| Mũi tên xanh | Vị trí và hướng nhìn, khi camera đang định vị được |
| Vòng xám nét đứt | Vị trí gần đúng |
| Vòng tròn viền đen | Nơi bắt đầu, dùng ở các trang không có camera |
| Nét chấm (nét liền trên bản đồ nhỏ) | Đường đi trên tầng này |
| Phòng viền xanh, nền xanh nhạt | Điểm đến của bước hoặc của tuyến |
| Gạch chéo | Khu nhân viên |
| Vòng đỏ gạch ngang | Lối đang đóng |

Khi dẫn đường, bản đồ xoay để hướng đi luôn ở phía trên. Rẽ phải trên biển cũng là rẽ phải trên bản đồ. Chữ trên bản đồ luôn đứng thẳng.

## Trang quản trị

Cùng màu, chữ và ký hiệu bản đồ với trang của khách, để người quản trị nhìn thấy đúng thứ khách thấy. Bản đồ chiếm phần lớn màn hình; bảng bên phải chỉ nói về thứ đang chọn.

- Màu đỏ chỉ dành cho lối đóng, lỗi và việc xóa. Vì vậy "Đóng ngay" là nút đỏ, "Phát hành cho khách" là nút xanh.
- Nói hậu quả trước khi bấm: đóng lối này thì khách không tới được nơi nào, nơi nào phải đi xa hơn.
- Lỗi nào cũng có nút "Sửa" dẫn tới đúng chỗ trên bản đồ.
- Không làm trang tổng quan với các ô số liệu, vì chưa có số liệu thật.

## Câu chữ

- Nói hành động trước, rồi đến mốc và khoảng cách: "Rẽ phải, ở nhà vệ sinh, 8 m".
- Nút gọi tên việc người dùng vừa làm: "Tôi đã đến tầng 2", không phải "Tiếp theo".
- Khoảng cách từ 10 m làm tròn đến 5 m.
- Tên tầng khớp với số trên nút thang máy.
- Lỗi nói chuyện gì xảy ra và làm gì tiếp, không xin lỗi, không đổ lỗi.

## Kích thước

Vùng chạm tối thiểu 44px. Bo góc 6px, riêng viền ngoài tấm biển 10px. Khoảng cách theo thang 4, 8, 12, 16, 24, 32px. Không dùng bóng đổ. Khi người dùng phóng chữ lớn, mũi tên và số mét lên một hàng để câu chỉ dẫn dùng trọn bề ngang.

## Không dùng

Gradient, kính mờ, thẻ lồng thẻ, nhãn in hoa phía trên tiêu đề, số thứ tự trang trí, emoji, số liệu bịa, hiệu ứng trượt khi cuộn, khung điện thoại giả.
