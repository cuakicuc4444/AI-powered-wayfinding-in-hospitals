# Bước 6 — Design system

**30/12/2026 · Đã chọn phong cách B "Y tế dịu mắt"**

Bản so sánh 3 phong cách: [trang "3 phong cách"](https://claude.ai/artifact/L94Bqh4K1UTMqhWKSEbXmJ#page-styles).

## Màu

| Tên | Mã | Dùng cho |
|---|---|---|
| primary | `#0f6e66` | Nút chính, đường đi, chấm vị trí, bảng chỉ dẫn |
| on-primary | `#ffffff` | Chữ trên nền primary |
| soft | `#dcefea` | Mục đang chọn, phòng đích, nút phụ nổi bật |
| surface | `#fbf9f4` | Nền bảng trượt, nền trang |
| card | `#ffffff` | Thẻ, ô nhập, nút thường |
| map | `#e7f0ec` | Nền bản đồ |
| room | `#fdfcf8` | Mặt phòng |
| border | `#cfdfd9` | Viền |
| ink | `#1f2d2b` | Chữ chính |
| muted | `#475a56` | Chữ phụ |
| warning | `#9a3412` | Lối đóng |

## Chữ

Phông **Nunito** (Google Fonts, có tiếng Việt).

| Cấp | Cỡ / độ đậm |
|---|---|
| Chỉ dẫn đang đi | 26 px / 700 |
| Số liệu lớn (thời gian) | 32 px / 700 |
| Tiêu đề màn | 18–24 px / 700 |
| Nội dung, nút | 15–16 px / 500–700 |
| Chú thích | 13–14 px / 600 |

## Thành phần

| Thành phần | Quy cách |
|---|---|
| Nút | Cao tối thiểu 48 px, bo 16 px; nút chính nền primary |
| Ô nhập | Cao 48 px, bo 16 px, viền border |
| Thẻ, bảng trượt | Bo 24 px, không đổ bóng, viền border |
| Biểu tượng | Nét 2 px, đầu tròn, 20–24 px |
| Khoảng cách | Bội số của 4 px; lề màn điện thoại 16 px |

## Bản đồ

- Mặc định **3D** (nhìn nghiêng, phòng dựng khối), có nút chuyển 2D/3D.
- Đổi tầng: xếp tầng trên phía trên tầng dưới, nối bằng đường đứt nét qua thang máy.
- Phòng đích tô soft, viền primary.
- Trạng thái không chỉ dựa vào màu: luôn kèm chữ.
