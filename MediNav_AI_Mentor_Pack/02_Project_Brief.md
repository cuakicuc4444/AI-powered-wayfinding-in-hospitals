# MediNav AI — Project Brief v1.1
**Ngày:** 25/12/2026 · **Trạng thái:** Đề xuất review (chưa khóa baseline)  
**Đối tượng đọc:** Mentor, nhóm phát triển và đầu mối bệnh viện

## 1. Vấn đề
Bệnh viện có nhiều tầng, hành lang và phòng chức năng. Khách, bệnh nhân và nhân viên mới thường mất thời gian tìm khoa/phòng hoặc hỏi đường. GPS trong nhà không đủ tin cậy để xác định vị trí cụ thể và tầng. Mục tiêu dự án là cung cấp chỉ dẫn dễ sử dụng trên điện thoại, giảm thời gian tìm đường và số lần hỏi nhân viên.

## 2. Giải pháp
MediNav AI là mobile-first web, không yêu cầu cài ứng dụng. Người dùng quét QR mở web, tìm điểm đến, cấp quyền vị trí/camera (tùy chọn) và quét môi trường xung quanh. Hệ thống kết hợp GPS làm thông tin khu vực ưu tiên, AI nhận diện hình ảnh, xác minh đặc trưng hình học và bản đồ không gian để tìm vị trí. Sau đó A* tính đường trên graph được bệnh viện duyệt; web hiển thị bản đồ và chỉ dẫn theo chặng. Khi AI không chắc, người dùng quét lại, quét QR vị trí hoặc chọn mốc thủ công.

Định hướng dài hạn là nền tảng chỉ đường trong nhà: giai đoạn 1 cho bệnh viện, sau đó trung tâm thương mại, sân bay, trường học.

## 3. Đối tượng và phạm vi

| Hạng mục | Định hướng |
|---|---|
| Người dùng | Bệnh nhân, người nhà, khách, nhân viên, thực tập sinh; quản trị viên quản lý dữ liệu; đầu mối bệnh viện duyệt tuyến. |
| Mục tiêu quy mô theo mindmap mới | Một tòa nhà thuộc bệnh viện hoặc một bệnh viện, khoảng 100–150 điểm đến. Chưa có danh sách POI và chưa cam kết toàn bộ trong tháng đầu. |
| Pilot đề xuất trong 4 tuần (P0) | Một tầng/khu, 10–20 POI; bắt buộc đủ luồng tìm đích, định vị mốc/tầng bằng camera, QR/thủ công, tuyến an toàn, map 2D, chỉ dẫn và admin tối thiểu. Dựng mô hình 3D khảo sát cho vùng mẫu và demo hiển thị, cần xác nhận mức chi tiết. |
| P1 — thử nghiệm kỹ thuật | Định vị 6-DoF trên vùng mẫu; nhiều tầng, OCR phân biệt tầng, tuyến xe lăn đã xác minh, camera overlay khi xác định hướng. OCR hỗ trợ P0 nếu cần phân tầng. |
| P2 — mở rộng | 100–150 POI nếu vượt phạm vi pilot; tracking liên tục/VIO/SLAM, AR neo trong thế giới thực, native mobile, nhiều cơ sở, giọng nói và tích hợp dịch vụ. |
| Nguồn lực | 2–3 người trong 1 tháng; ưu tiên GPU sẵn có cho AI/dựng 3D, CPU làm phương án dự phòng. Không API AI trả phí bắt buộc. |
| Dữ liệu | Được phép chụp/quay tại khu vực cho phép; quy định lưu, xử lý, thời hạn lưu và phát hành cần được bệnh viện xác nhận riêng. |

3D reconstruction từ ảnh/video khảo sát là hướng đã được người phụ trách dự án xác nhận lại; BIM chỉ là dữ liệu bổ sung nếu được cung cấp. Không yêu cầu train model từ đầu. Không coi bản đồ dựng lại là BIM đầy đủ tự động.

## 4. Điểm khác biệt và giá trị
Các giải pháp tham khảo: Xense AR, GoodMaps, MazeMap. Không khẳng định công nghệ chưa từng tồn tại. Giá trị đề xuất là định vị sử dụng dữ liệu khảo sát riêng, thiết bị phổ thông, website không cài app, tối ưu chi phí và tuyến đi theo quy tắc nội bộ bệnh viện. Tính khác biệt và mức chi phí cần được kiểm chứng khi pilot.

## 5. Giải pháp cốt lõi
- Offline: video/ảnh khảo sát hai chiều và nhiều góc → OpenCV/FFmpeg lọc frame → COLMAP tái tạo điểm 3D và camera pose → căn chỉnh theo mốc đo (mét) → mesh nhẹ GLB phục vụ web; BIM nếu có cùng hệ tọa độ.
- Offline: MegaLoc tạo embedding 8448 chiều, FAISS lập chỉ mục; ảnh, đặc trưng cục bộ và landmark 3D gắn phiên bản bản đồ, vị trí, hướng và tầng.
- Online: GPS (ưu tiên mềm) + frames chất lượng → MegaLoc → FAISS Top-K → SuperPoint + LightGlue (SIFT dự phòng) → RANSAC, OCR khi cần → vị trí rời rạc; PnP-RANSAC cho 6-DoF nếu có 2D–3D tương ứng, camera intrinsics và kiểm định đạt.
- Điều hướng: A* trên graph có hướng, lọc cạnh cấm/đóng, hiện bản đồ và hướng dẫn; không tự suy diễn hướng hoặc tầng khi thiếu bằng chứng.

Các model là ứng viên ưu tiên, không phải kết luận tốt nhất sau benchmark; cần xác nhận giấy phép mã nguồn/trọng số và điều kiện sử dụng nội bộ/thương mại trước khi triển khai.

## 6. Kết quả mong đợi và chỉ số nghiệm thu đề xuất
- Người dùng có thể mở web, tìm POI, định vị hoặc dùng fallback, nhận đường công cộng tới đúng cửa đích.
- Có mô hình 3D vùng mẫu, bản đồ graph, bộ dữ liệu được phép sử dụng, source code và báo cáo benchmark.
- Định vị mốc đúng ≥90% trên truy vấn known được chấp nhận; coverage ≥80%; FAR unknown ≤5%; báo thêm nhầm tầng, accuracy toàn tập và số mẫu.
- P95 định vị end-to-end ≤5 giây, routing server ≤500 ms trên phạm vi pilot; không để đường đi qua cạnh bị cấm trong test và walkthrough.
- Đo thời gian tìm đích/số lần hỏi đường trước và sau trong pilot; chưa có baseline thực địa.
- 6-DoF là bài kiểm chứng riêng (sai số mét/góc), không đánh đồng với nhận diện mốc. Ngưỡng và quy mô do mentor duyệt.

## 7. Kế hoạch 4 tuần

| Tuần | Đầu ra dự kiến |
|---|---|
| 1 | Duyệt hồ sơ 5 tài liệu, phạm vi và quyền dữ liệu. Khảo sát 5–10 mốc, benchmark AI/GPU và thử HTTPS camera. |
| 2 | Khảo sát vùng pilot, spatial map mẫu, graph/POI, FAISS index, bản đồ 2D và mô hình 3D mẫu. |
| 3 | Tích hợp camera–AI–route trên mobile; QR/manual; admin tối thiểu; thử 6-DoF nếu đủ dữ liệu. |
| 4 | Test độc lập, test sai tầng/unknown, walkthrough, privacy review, demo và bàn giao. |

Phân vai đề xuất: AI/Data (khảo sát, model, mapping), Backend/DevOps (DB, routing, API, bảo mật), Frontend (web, camera, map/3D). Nếu chỉ 2 người, gộp Backend + Frontend và giảm tính năng P1.

## 8. Cần mentor và bệnh viện xác nhận
D01 phạm vi pilot và 100–150 POI; D02 quyền dữ liệu, đường được phép, người duyệt; D03 KPI; D04 GPU/cấu hình/giấy phép AI; D05 máy chủ/mạng; D06 mức 3D, 6-DoF và đa tầng cần demo; D07 quyền quản trị và publish; D08 phương án xác định tầng: NFC kèm QR (đề xuất), Bluetooth beacon hoặc Wi-Fi.

Không dùng cho chẩn đoán, điều phối cấp cứu hoặc thoát hiểm; không pilot rộng khi chưa xác minh tuyến và quyền dữ liệu.

**Nguồn nội bộ:** ảnh mindmap người dùng 25/12/2026; Project Brief v1.0 và SRS v1.0 ngày 24/12/2026; kết quả PoC CPU và thử MegaLoc GPU do người dùng cung cấp; trao đổi thiết kế Hybrid VPS. Các thay đổi cần được duyệt trước khi khóa baseline.
