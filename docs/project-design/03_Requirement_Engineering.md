# MediNav AI — Requirement Engineering / SRS v1.1
**25/12/2026 · Review draft · Không phải baseline đã duyệt**

## 1. Cơ sở và phân tích yêu cầu

Nguồn: mindmap người dùng 25/12/2026 (tài liệu 01); Project Brief v1.1 (02); SRS v1.0 ngày 24/12/2026 và trao đổi Hybrid VPS. Bảo toàn ID FR-01–24/NFR-01–11/UC-01–07/US-01–09 từ SRS v1.0; bổ sung ID mới cho GPS, video, spatial map, 3D và pose. Không khẳng định đã phỏng vấn bệnh viện.

- Đã xác nhận trong trao đổi: chủ đề chỉ đường bệnh viện, mobile web, 2–3 người/4 tuần, được khảo sát ảnh/video khu được phép, hướng dùng GPS kết hợp hình ảnh và dựng 3D từ khảo sát, BIM nếu có.
- Đề xuất để mentor duyệt: P0 pilot 1 tầng/khu 10–20 POI; mục tiêu quy mô 100–150 POI theo mindmap mới; P1 6-DoF và đa tầng trong pilot nếu đủ dữ liệu/thời gian; P2 tracking AR world-anchored, native và mở rộng.
- Thu thập yêu cầu còn lại: walkthrough bệnh viện, phỏng vấn đại diện/nhân viên, kiểm tra luồng khách, hỏi quy định tuyến riêng tư, điều kiện khảo sát, nhu cầu người hạn chế vận động. Ghi người xác nhận, ngày và biên bản.

| Stakeholder ID | Đối tượng | Nhu cầu |
|---|---|---|
| B01 | Bệnh nhân, người nhà, khách | Tìm khoa/phòng và nhận chỉ dẫn rõ, không đăng nhập. |
| B02 | Người cao tuổi, người hạn chế vận động | Giao diện dễ đọc, tuyến phù hợp nếu đã kiểm chứng, fallback. |
| B03 | Nhân viên, thực tập sinh | Tra cứu điểm đến, hiểu không gian nhanh. |
| B04 | Admin, surveyor, reviewer bệnh viện | Quản lý POI, graph, ảnh, bản đồ, dữ liệu AI, phiên bản. |
| B05 | Mentor, nhóm | Giải pháp có benchmark, chi phí hợp lý, demo đúng phạm vi. |

Cập nhật 28/12/2026 theo mindmap mới: định hướng nền tảng nhiều địa điểm, bệnh viện làm trước (FR-32, NFR-13, BR-13, US-13) và thẻ NFC kèm QR (FR-33, US-12). Phương án xác định tầng chờ mentor chọn (D08): A. NFC kèm QR (đề xuất); B. Bluetooth beacon (web iPhone không đọc được); C. Wi-Fi (trình duyệt không đọc được tín hiệu, cần hệ thống mạng của địa điểm).

## 2. Functional requirements (FR)

P0 = đề xuất bắt buộc pilot; P1 = thử nghiệm nếu đủ điều kiện; không phải trạng thái đã duyệt. AC là tiêu chí nghiệm thu; TC-xx kiểm AC của FR-xx. Tất cả test chưa chạy cho sản phẩm.

| ID | Ưu tiên | Yêu cầu | Acceptance criteria |
|---|---|---|---|
| FR-01 | P0 | Tìm POI theo tên/tên khác/khoa. | Trả đúng POI hợp lệ, không có kết quả báo rõ. |
| FR-02 | P0 | Hiển thị chi tiết POI/tầng/trạng thái. | Hiện đúng dữ liệu publish; đánh dấu điểm đóng. |
| FR-03 | P0 | Bản đồ 2D, vị trí, đường đi. | POI, origin, tuyến cùng tọa độ và phiên bản. |
| FR-04 | P0 | Xin quyền camera, lấy ảnh/frame; hỗ trợ upload ảnh. | Từ chối quyền vẫn dùng QR hoặc thủ công. |
| FR-05 | P0 | Định vị mốc/tầng bằng Hybrid VPS. | Trả matched + mốc/tầng đã xác minh hoặc unknown/ambiguous, không tự gán 6-DoF từ similarity. |
| FR-06 | P0 | Xử lý kết quả không chắc. | Quét thêm, xác nhận ứng viên hoặc fallback; không tự tính tuyến từ vị trí đoán. |
| FR-07 | P0 | QR vị trí ở mốc/thang máy theo quyền bệnh viện. | Mã phải hợp lệ và thuộc map hiện hành; mã sai bị từ chối. |
| FR-08 | P0 | Chọn mốc thủ công. | Origin được người dùng xác nhận, thuộc map hiện hành. |
| FR-09 | P0 | Tính đường trên graph bằng A*. | Không có cạnh cấm/đóng, đường tới entry node hợp lệ; không có tuyến báo rõ. |
| FR-10 | P0 | Chỉ dẫn theo chặng, độ dài, hướng rẽ. | Khoảng cách tính từ graph; khi không biết hướng dùng map/text. |
| FR-11 | P1 | Camera overlay khi biết hướng tin cậy. | Mất hướng phải ẩn mũi tên; không tuyên bố AR neo sàn. |
| FR-12 | P0 | Xác nhận từng chặng và đến nơi. | Chỉ tiến chặng sau xác nhận hoặc định vị hợp lệ. |
| FR-13 | P0 | Tính lại tuyến từ origin mới. | Không dùng origin cũ hoặc ghép map version khác. |
| FR-14 | P0 | Hỗ trợ/FAQ được bệnh viện duyệt. | Không có dữ liệu thì hướng dẫn hỏi nhân viên. |
| FR-15 | P0 | Đăng nhập và phân quyền admin. | Guest không truy cập endpoint ghi hoặc file riêng. |
| FR-16 | P0 | Quản lý POI, alias, trạng thái. | Thiếu dữ liệu, entry node sai version/tầng bị từ chối. |
| FR-17 | P0 | Quản lý node/edge/đường bị hạn chế. | Edge sai đầu mút, sai version, chiều dài không hợp lệ bị từ chối. |
| FR-18 | P0 | Nhập ảnh/video khảo sát, quyền và mốc. | Thiếu nguồn/quyền khảo sát không đưa vào tập publish. |
| FR-19 | P0 | Xử lý frame, gắn tọa độ/hướng nếu đo, trích embedding và index. | Version/model/preprocess và nguồn media truy vết được; frame lỗi bị loại. |
| FR-20 | P0 | Kiểm duyệt dữ liệu. | Ảnh nhạy cảm chưa xử lý không được publish. |
| FR-21 | P0 | Validate/approve/publish map, graph, AI index đồng bộ. | Bản lỗi không thay bản đang hoạt động. |
| FR-22 | P0 | Rollback phiên bản đã duyệt. | Map, graph, chỉ mục trở về cùng version; ghi audit. |
| FR-23 | P0 | Audit quản trị. | Có actor, action, version, thời gian; không chứa ảnh query. |
| FR-24 | P0 | Benchmark AI độc lập. | Báo mẫu số, coverage, FAR, nhầm tầng, p50/p95; không dùng frame gần trùng với ref. |
| FR-25 | P0 | Thu browser geolocation nếu được cấp quyền, dùng làm ưu tiên khu vực. | Quyền denied/GPS kém/mâu thuẫn không khóa truy vấn; tìm toàn vùng hoặc yêu cầu thêm bằng chứng. |
| FR-26 | P0 | Nhận nhiều frame, lọc mờ/thiếu sáng/trùng và tổng hợp bằng chứng. | Ảnh đơn vẫn được xử lý; không đủ frame thì báo quay lại; không lưu video query mặc định. |
| FR-27 | P0 | Xác minh ứng viên khác tầng (OCR, local feature, nhiều frame, lịch sử nếu có). | Nếu T1/T3 còn mơ hồ, trả ambiguous; QR/thủ công xác nhận, không suy diễn tầng. |
| FR-28 | P0* | Dựng 3D vùng mẫu và Spatial Map từ ảnh/video. | Có camera pose/landmark, mốc đo và báo sai số căn chỉnh; mesh hiển thị được. Không xuất metric pose nếu chưa căn chỉnh. |
| FR-29 | P0* | Hiển thị mô hình 3D vùng mẫu; BIM tùy dữ liệu. | GLB và graph cùng hệ tọa độ; nếu tải lỗi vẫn dùng 2D. |
| FR-30 | P1 | Ước lượng 6-DoF bằng 2D–3D + PnP-RANSAC. | Trả pose chỉ khi kiểm định đạt; lưu tọa độ camera mét, quy ước góc, floor và chất lượng; nếu fail chỉ trả mốc hoặc unknown. |
| FR-31 | P1 | Tính tuyến đa tầng qua connector đã duyệt. | Tầng đổi qua thang/cầu thang hợp lệ; không có connector thì no route. |
| FR-32 | P2 | Quản lý nhiều địa điểm (venue) trên cùng nền tảng. | Mỗi địa điểm có bản đồ, POI, dữ liệu AI và quyền riêng; không truy cập chéo dữ liệu. |
| FR-33 | P0 đề xuất | Chạm thẻ NFC (kèm QR) để mở web với mã vị trí. Mở rộng FR-07; chờ mentor chọn phương án (D08). | Mã hợp lệ cho đúng mốc và tầng; máy không có NFC dùng QR; mã sai bị từ chối. |

*P0* = hướng dựng 3D đã xác nhận, mức chi tiết và yêu cầu demo trong 4 tuần chờ mentor duyệt. Nếu chỉ có point cloud hoặc căn chỉnh chưa đạt, báo đúng giới hạn, dùng 2D cho chỉ dẫn; không tính 6-DoF tuyệt đối.

Ngoài phạm vi baseline pilot: AR neo sàn liên tục, native, lịch khám/HIS, tiện ích quanh bệnh viện, giọng nói. Tuyến xe lăn chỉ bật khi đường/connector được xác minh thực tế và mentor đưa vào phạm vi.

## 3. Non-functional requirements (NFR)

Toàn bộ KPI là ngưỡng đề xuất, cần duyệt và đo.

| ID | Thuộc tính | Tiêu chí kiểm thử |
|---|---|---|
| NFR-01 | An toàn tuyến | 0 tuyến qua cạnh cấm trong bộ test và walkthrough; no route rõ ràng. |
| NFR-02 | Riêng tư | Không giữ ảnh/video query mặc định; kiểm tra log/file tạm sau xử lý, không gửi hình tới API công cộng. |
| NFR-03 | Bảo mật | HTTPS, RBAC trên server, kiểm file/giới hạn request; truy cập trái quyền trả 401/403. |
| NFR-04 | Độ trễ AI | P95 ≤5 giây end-to-end trên môi trường pilot; ≥50 query known độc lập, báo cold/warm và mạng/GPU. |
| NFR-05 | Độ chính xác AI | ≥90% đúng mốc/tầng trên known accepted; coverage ≥80%; FAR unknown ≤5% (≥20 unknown), báo accuracy toàn tập, nhầm tầng đã accept và tỷ lệ từ chối. |
| NFR-06 | Độ trễ routing | P95 ≤500 ms xử lý server, 100 request tuần tự trên graph pilot; báo số node/edge. |
| NFR-07 | Mobile | Chrome Android, Safari iOS trên thiết bị thật; fallback khi thiếu camera/quyền/sensor. |
| NFR-08 | Dễ sử dụng | Chữ rõ, nút chạm ~44 CSS px trở lên, không chỉ dựa vào màu. |
| NFR-09 | Khôi phục | Backup/restore DB + bản map/index tương thích; mục tiêu ≤60 phút. |
| NFR-10 | Chi phí | Không bắt buộc API inference trả phí; dùng GPU sẵn có khi phù hợp, ghi chi phí/cấu hình; CPU fallback benchmark riêng. |
| NFR-11 | Bảo trì | Version dữ liệu, model, index và API; test regression trước publish; không ghi dữ liệu nhạy cảm. |
| NFR-12 | Pose/3D (P1) | Đo sai số vị trí (m), góc (°), tỷ lệ pose hợp lệ trên mốc ground truth độc lập; đề xuất thử mục tiêu median ≤1,5 m và yaw ≤15°, chưa xác minh, mentor chốt. |
| NFR-13 | Mở rộng | Thêm địa điểm mới bằng dữ liệu và cấu hình, không sửa mã lõi; kiểm bằng hai bộ dữ liệu giả lập. |

Chỉ số AI: known accepted accuracy = số known nhận đúng / known được nhận; coverage = known được nhận / tổng known; known accuracy toàn tập = known nhận đúng / tổng known; FAR = unknown được nhận / tổng unknown; wrong-floor accepted rate = known được nhận sai tầng / tổng known được nhận. Nếu mẫu số 0: N/A. Similarity không phải xác suất.

## 4. Use case diagram và luồng

```mermaid
flowchart LR
  V([Visitor]) --> UC01([UC-01 Tìm đích])
  V --> UC02([UC-02 Xác định vị trí])
  V --> UC03([UC-03 Tính tuyến])
  V --> UC04([UC-04 Dẫn đường])
  A([Admin]) --> UC05([UC-05 Sửa bản đồ])
  S([Surveyor]) --> UC06([UC-06 Nhập và xử lý dữ liệu])
  R([Reviewer]) --> UC06
  R --> UC07([UC-07 Duyệt và phát hành])
  A --> UC07
  UC02 -. fallback .-> Q[QR hoặc chọn tay]
```

Sơ đồ trên thể hiện quan hệ actor–use case (không phải UML có ký pháp include/extend đầy đủ).

| UC | Actor | Tiền điều kiện | Luồng chính / ngoại lệ | Hậu điều kiện |
|---|---|---|---|---|
| UC-01 | Visitor | Catalog publish | Tìm → chọn đích; không thấy → đổi từ khóa/hỏi nhân viên. | POI được chọn. |
| UC-02 | Visitor | Map + index publish; GPS/camera tùy quyền | GPS ưu tiên → frame → Top-K → verify/floor → xác nhận; nếu ambiguous/unknown/denied: QR/tay. | Origin hợp lệ hoặc chưa xác định. |
| UC-03 | Visitor | Origin + POI cùng map | Lọc graph → A* → map/chặng; no route → hỏi nhân viên. | Tuyến hoặc lỗi rõ ràng. |
| UC-04 | Visitor | Tuyến hợp lệ | Xem chỉ dẫn, xác nhận chặng, tới đích; mất hướng → 2D/text; đổi origin → reroute. | Đến nơi/dừng. |
| UC-05 | Admin | Được xác thực | Sửa POI/graph → kiểm tra → draft. | Draft hợp lệ. |
| UC-06 | Surveyor/Reviewer | Vùng/quyền khảo sát | Nhập media → lọc/duyệt → reconstruct, index, benchmark; sai quyền → cách ly/xóa. | Dữ liệu draft có nguồn gốc. |
| UC-07 | Reviewer/Admin | Draft hợp lệ | Review → publish atomic → audit; lỗi → giữ bản cũ; rollback. | Bản active duy nhất/cơ sở tòa nhà. |

## 5. User stories (INVEST)

Các story độc lập về giá trị, nhỏ để chia task, AC tham chiếu bảng FR; còn ước lượng và thương lượng sau khi biết data/thiết bị.

| ID | User story | AC | Dependency |
|---|---|---|---|
| US-01 | Là khách, tôi muốn tìm khoa/phòng để chọn đích đúng. | FR-01,02,14 | Catalog |
| US-02 | Là khách, tôi muốn quét môi trường để biết mình ở mốc/tầng nào. | FR-04,05,06,25,26,27 | Map/index |
| US-03 | Là khách không dùng camera, tôi muốn xác nhận mốc từ QR hoặc map. | FR-07,08 | Anchor/QR |
| US-04 | Là khách, tôi muốn xem đường được phép đi. | FR-03,09,10; FR-31 nếu đa tầng | Graph |
| US-05 | Là khách, tôi muốn biết chặng tiếp theo và cập nhật khi đi sai. | FR-11(P1),12,13 | Route |
| US-06 | Là admin, tôi muốn chỉnh POI và graph có phân quyền. | FR-15–17 | DB/RBAC |
| US-07 | Là surveyor, tôi muốn nhập và xử lý media hợp lệ để xây dữ liệu. | FR-18–20,28 | Khảo sát |
| US-08 | Là reviewer, tôi muốn publish/rollback bản đã duyệt. | FR-21–23 | Bundle |
| US-09 | Là nhóm AI, tôi muốn so sánh phương pháp trên bộ test độc lập. | FR-24 | Dataset |
| US-10 | Là khách, tôi muốn xem 3D vùng mẫu để hình dung đường đi. | FR-29 | 3D assets |
| US-11 | Là khách, tôi muốn có pose chính xác hơn khi đủ dữ liệu. | FR-30(P1) | Spatial map + intrinsics |
| US-12 | Là bệnh nhân, tôi muốn chạm thẻ NFC hoặc quét QR để hệ thống biết ngay tầng tôi đang đứng. | FR-07,33 | Thẻ được phép dán |
| US-13 | Là quản trị viên, tôi muốn thêm một địa điểm mới để dùng nền tảng cho nơi khác. | FR-32(P2) | Venue |

## 6. Business rules

| ID | Quy tắc |
|---|---|
| BR-01 | Chỉ tuyến công cộng đã xác minh; không tự cấp quyền vào khu hạn chế. |
| BR-02 | Cạnh đóng/cấm phải loại trước tính đường; không có tuyến không bịa. |
| BR-03 | Không chắc tầng/vị trí/hướng thì hỏi lại hoặc fallback; GPS chỉ ưu tiên; không giả pose. |
| BR-04 | Origin, floor, POI, node/edge, map, dataset, index phải tương thích version và hệ tọa độ. |
| BR-05 | Khảo sát đúng khu vực/quyền; không quay bệnh nhân/hồ sơ; không lưu query mặc định. |
| BR-06 | Admin/Reviewer phân quyền, audit; chỉ publish dữ liệu được duyệt. |
| BR-07 | Không tuyên bố tuyến xe lăn phù hợp khi chưa kiểm tra. |
| BR-08 | Không thay hướng dẫn cấp cứu/thoát hiểm, ưu tiên biển báo/nhân viên. |
| BR-09 | Tách reference/validation/test theo phiên khảo sát; không chỉnh ngưỡng trên test cuối. |
| BR-10 | Guest không cần đăng nhập; chỉ thông tin hỗ trợ đã xác minh. |
| BR-11 | Không tự suy ra tầng bằng GPS hoặc so sánh global vector; không dùng độ tương đồng như xác suất. |
| BR-12 | 3D metric phải căn chỉnh và kiểm tra mốc đo; version lỗi không publish. |
| BR-13 | Dữ liệu, quyền và phiên bản của mỗi địa điểm tách riêng. |

## 7. Requirement Traceability Matrix (RTM)

TC-xx ứng với từng FR-xx; TN-xx ứng với NFR-xx; tham chiếu AC ở mục 2–3. Trạng thái tất cả: Not run. Module tương ứng trong tài liệu 04.

| FR / TC | Stakeholder / BR | Use case / story | Module |
|---|---|---|---|
| 01,02,14 | B01/B02/B03; BR-10 | UC-01/US-01 | Catalog |
| 04–06,25–27 | B01/B03; BR-03/05/11 | UC-02/US-02 | Localization |
| 07,08 | B02; BR-03/04 | UC-02/US-03 | Localization/Map |
| 03,09,10,31 | B01/B02; BR-01/02/04/07 | UC-03/US-04 | Map/Routing |
| 11–13 | B01; BR-03/04/08 | UC-04/US-05 | Navigation/Routing |
| 15–17 | B04; BR-01/04/06 | UC-05/US-06 | Admin/Routing |
| 18–20,28 | B04/B05; BR-05/09/12 | UC-06/US-07 | Survey & AI worker |
| 21–23 | B04; BR-04/06/12 | UC-07/US-08 | Admin/Release |
| 24 | B05; BR-09 | UC-06/US-09 | Benchmark |
| 29 | B01/B05; BR-04/12 | UC-03/US-10 | Map/3D |
| 30 | B01/B05; BR-03/11/12 | UC-02/US-11 | Pose Estimation |
| 32 | B04/B05; BR-13 | UC-05/US-13 | Admin/Catalog |
| 33 | B01/B02; BR-03/04 | UC-02/US-12 | Localization/Map |

| NFR / TN | FR liên quan | BR |
|---|---|---|
| 01 | 09–11,31 | 01,02,03,07,08 |
| 02 | 04,18,20,23,25,26 | 05 |
| 03 | 15–23 | 06 |
| 04–05 | 05,06,24–27 | 03,09,11 |
| 06 | 09,13,31 | 02 |
| 07–08 | 01,03,04,07,08,10,11,29 | 03,07,10 |
| 09 | 21,22 | 04,06 |
| 10–11 | 19,21–24,28 | 04,05,06 |
| 12 | 28–30 | 03,12 |
| 13 | 32 | 13 |

## 8. Validation và quyết định cần duyệt
Gate R0: D01–D08 (tài liệu 02) xác nhận. Sau khi baseline được duyệt: G1 khảo sát mẫu, HTTPS, benchmark; G2 map/graph/QR; G3 tích hợp; G4 test độc lập, kiểm privacy, xác minh tuyến thực địa. Test mơ hồ T1/T3, camera/GPS denied, ảnh ngoài vùng, mờ, che, graph đứt, cạnh cấm, quyền admin, version drift và rollback. Không mở pilot công khai nếu còn lỗi an toàn.

Change control: CR-ID, lý do, FR/NFR/DB/API/test ảnh hưởng, chi phí/rủi ro, reviewer, quyết định. Giữ lịch sử bản cũ. Mentor và bệnh viện duyệt, nhóm xác nhận trách nhiệm.

**Phê duyệt:** Mentor __________ · Đại diện bệnh viện __________ · Nhóm __________ · Ngày __________
