# Đối thủ và dự án tham khảo của MediNav AI

> **Cập nhật 30/12/2026:** dự án chuyển sang nền tảng 3D trong nhà và ngoài trời cho nhiều loại địa điểm, có app iOS/Android (xem [Brief](../../project-design/02_Project_Brief.md)). Thêm đối thủ tham chiếu theo tài liệu nguồn ở cuối trang.

Tra cứu ngày 24/12/2026. Số liệu của nhà cung cấp chưa được kiểm chứng độc lập.

## So sánh nhanh

| Tên | Định vị bằng | Chạy trên web iPhone | Bài học chính | Chi tiết |
|---|---|---|---|---|
| Xense AR (Bạch Mai) | Ảnh so với đám mây điểm 3D | Có (hãng công bố WebAR/App Clip) | Đối thủ trực tiếp ở Việt Nam | [xense-ar-deep-dive.md](../xense-ar-deep-dive.md) |
| Sunshine, VinUni Wayfinder | Ảnh (MegaLoc), GPS ngoài trời | Có | Không chắc thì hỏi lại, học từ lần người dùng sửa | [sunshine.md](sunshine.md) |
| GoodMaps | Camera, bản đồ quét LiDAR | Có web (hãng công bố), AR qua App Clip | Người khuyết tật là trọng tâm sản phẩm | [goodmaps.md](goodmaps.md) |
| MazeMap | Không tự định vị | Có | Link đường đi trong tin nhắn hẹn khám | [mazemap.md](mazemap.md) |
| MultiSet | Ảnh, dịch vụ đám mây | Chưa rõ, phải thử | Phương án thuê thay vì tự làm | [multiset.md](multiset.md) |
| EasyAR Mega | Ảnh, dịch vụ đám mây | Chỉ thấy mini program | Cách làm phổ biến ở Trung Quốc | [easyar.md](easyar.md) |
| StarTrack (mã tham khảo) | WiFi rồi ảnh (`hloc`) | Không, app Android | Cách ghép vị trí và hướng với mũi tên | [startrack.md](startrack.md) |

## Chỗ MediNav còn có thể khác

Đây là nhận định từ các trang đã đọc, nhóm cần quyết:

1. Đo trung thực: công bố tỉ lệ đúng, từ chối và nhận nhầm trên tập test riêng. Chưa thấy hãng nào ở bảng trên công bố đủ ba số cho bệnh viện.
2. Chạy trên trình duyệt iPhone lẫn Android, không cài app.
3. Dựng dữ liệu rẻ: ảnh và video điện thoại, không cần thiết bị quét riêng.
4. Tiếng Việt và người lớn tuổi: chữ to, ít thao tác, có lối hỏi nhân viên.

## Đối thủ tham chiếu bổ sung

Theo tài liệu "Giải pháp BIM GPS Asset" (ChatGPT soạn, 28/12/2026). **Nhóm chưa tự tra cứu hay kiểm chứng.**

| Tên | Vai trò | Ghi chú |
|---|---|---|
| Google Maps Platform | Bản đồ nền ngoài trời | Dữ liệu indoor không đầy đủ cho mọi tòa nhà |
| MapsIndoors | Đối thủ trực tiếp: bản đồ, dẫn đường indoor | Cần provider định vị riêng cho chấm xanh |
| ArcGIS Indoors | GIS, CAD/BIM, quản lý không gian | Hướng doanh nghiệp, campus, bệnh viện |
| IndoorAtlas | SDK định vị | Ứng viên thử đầu tiên; giá cần hỏi hãng |
| Immersal | Định vị ảnh (VPS) | Ứng viên so sánh |
