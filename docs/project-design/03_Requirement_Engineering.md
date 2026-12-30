# Universal 3D Indoor–Outdoor Navigation — Requirement Engineering / SRS v2.0
**30/12/2026 · Review draft · Không phải baseline đã duyệt**

## 1. Cơ sở

Nguồn: sơ đồ tính năng (8 nhóm), tài liệu "Giải pháp BIM GPS Asset" (ChatGPT soạn) và SRS v1.1. Bản v2.0 đánh lại mã yêu cầu theo tài liệu nguồn (NAV, POS, MAP) và bổ sung mã cho các nhóm còn lại; mã FR/US cũ không còn dùng. Chưa phỏng vấn khách hàng hay địa điểm nào.

| Stakeholder | Persona (tài liệu 02) | Nhu cầu chính |
|---|---|---|
| B01 Người dùng cuối | PER-01, 02, 03 | Tìm đúng đích, chỉ dẫn rõ, riêng tư. |
| B02 Vận hành bản đồ | PER-04, 05 | Tạo và giữ bản đồ đúng. |
| B03 Khách hàng doanh nghiệp | PER-06 | Quản lý địa điểm, phân quyền, báo cáo. |
| B04 Nhà phát triển | PER-07 | API, SDK ổn định. |
| B05 Mentor, nhóm | — | Phạm vi khả thi, có số đo. |

### 1.1. User role model (draft)

Tên và nhóm role theo sơ đồ "User Role Model (Draft)". Cột quyền và use case là đề xuất, chờ duyệt.

| Nhóm | Role | Đăng nhập | Quyền chính | Use case |
|---|---|---|---|---|
| Navigation Users | R01 Guest / Visitor — Khách vãng lai | Không | Tìm đích, định vị, dẫn đường ở khu công cộng. | UC-01–04 |
| Navigation Users | R02 Employee / Staff — Nhân viên | Có | Như R01, thêm khu nội bộ được phép. | UC-01–04 |
| Management Users | R03 Map Creator — Chuyên viên tạo bản đồ | Có | Nhập dữ liệu, dựng và sửa bản đồ nháp. | UC-05 |
| Management Users | R04 Facility Manager — Quản lý cơ sở vật chất | Có | Sửa POI, đóng lối, duyệt và phát hành. | UC-06, 07 |
| Management Users | R05 Enterprise Admin — Quản trị tổ chức | Có | Người dùng, phân quyền, cấu hình, báo cáo trong tenant; duyệt và phát hành bản đồ. | UC-07, 08 |
| Technical Users | R06 Platform Operator — Vận hành nền tảng | Có | Tạo và khóa tenant, giám sát hệ thống; không mặc định đọc dữ liệu riêng của tenant. | Chưa có use case |
| Technical Users | R07 API / SDK Integrator — Nhà tích hợp (mở rộng) | Có | API key, sandbox, gọi API trong phạm vi được cấp. | UC-09 |

Người dựng bản đồ (R03) và người phát hành (R04 hoặc R05) tách nhau để có bước duyệt chéo.

#### Ma trận phân quyền (đề xuất)

**X** xem · **T** thêm · **S** sửa · **Xó** xóa · **D** duyệt, phát hành · — không có quyền

| Dữ liệu / chức năng | R01 | R02 | R03 | R04 | R05 | R06 | R07 |
|---|---|---|---|---|---|---|---|
| Bản đồ công khai đã phát hành, tìm đích, dẫn đường | X | X | X | X | X | — | X |
| Khu nội bộ đã phát hành | — | X | X | X | X | — | — |
| Dữ liệu nhập và file nguồn (BIM, CAD, ảnh quét) | — | — | X T S Xó | X | X | — | — |
| Bản đồ nháp: hình học, nút, cạnh | — | — | X T S Xó | X | X | — | — |
| POI, phòng, tên gọi khác (trên bản nháp) | — | — | X T S Xó | X T S Xó | X | — | — |
| Lối đóng tạm, giờ hoạt động | — | — | X | X T S Xó | X | — | — |
| Phiên bản bản đồ: phê duyệt, phát hành, rollback | — | — | X | X D | X D | — | — |
| Tòa nhà, cơ sở | — | — | X | X S | X T S Xó | — | — |
| Người dùng và phân quyền trong tenant | — | — | — | — | X T S Xó | — | — |
| Cấu hình, thương hiệu | — | — | — | — | X T S | — | — |
| Báo cáo analytics | — | — | — | X | X | — | — |
| Audit log | — | — | — | X | X | — | — |
| Tenant: tạo, khóa | — | — | — | — | — | X T S | — |
| Giám sát hệ thống (log kỹ thuật, sức khỏe dịch vụ) | — | — | — | — | — | X | — |
| API key, webhook | — | — | — | — | X T S Xó | — | X T S Xó |

Quy tắc đi kèm:

- Quyền của R02–R05 chỉ có hiệu lực trong địa điểm hoặc tenant được cấp.
- R07 chỉ quản lý key của mình, trong quota R05 cấp; chỉ đọc dữ liệu công khai, muốn đọc thêm phải được cấp riêng.
- Bản đã phát hành và audit log không sửa, không xóa được.
- Mọi người dùng, gồm cả khách, được xóa lịch sử vị trí của chính mình.
- Máy chủ kiểm quyền ở từng API; ẩn nút trên giao diện là chưa đủ.

**Đợt 4 tuần:** chỉ có R01 và một tài khoản quản trị được cấp R03, R04, R05; vì một người giữ cả ba nên chưa có duyệt chéo.

## 2. Functional requirements

Ưu tiên P0 (MVP), P1, P2 theo tài liệu 02. Chưa test nào được chạy.

### 2.1. Điều hướng người dùng (NAV)

| ID | Ưu tiên | Yêu cầu | Acceptance criteria |
|---|---|---|---|
| NAV-01 | P0 | Tìm địa điểm: thành phố, địa chỉ, tòa nhà, phòng, POI. | Tìm theo tên, loại, tầng, mã phòng; không có kết quả thì báo rõ. |
| NAV-02 | P1 | Dẫn đường ngoài trời. | Từ vị trí hiện tại đến đúng cổng vào. |
| NAV-03 | P1 | Chuyển tiếp ngoài trời–trong nhà. | Không phải đổi ứng dụng hay web. |
| NAV-04 | P0 | Dẫn đường qua nhiều tầng. | Đổi tầng chỉ qua connector đã duyệt. |
| NAV-05 | P0 | Dẫn đến đúng cửa phòng. | Đích là cửa, không phải tâm phòng. |
| NAV-06 | P1 | Vị trí trực tiếp: chấm xanh, hướng, độ tin cậy. | Độ tin cậy thấp thì vòng bất định rộng ra. |
| NAV-07 | P0 | Tính lại đường khi đi sai hoặc lối đóng. | Tuyến mới dùng cùng map version. |
| NAV-08 | P1 | Lộ trình dễ tiếp cận. | Chỉ dùng cạnh đã xác minh cho xe lăn. |
| NAV-09 | P0 | Chỉ dẫn từng bước: chữ, giọng nói, hình. | Đúng khoảng cách và hướng rẽ theo graph. |
| NAV-10 | P2 | Mũi tên AR trên camera. | Mất hướng thì ẩn mũi tên. |
| NAV-11 | P1 | Dẫn đường ngoại tuyến. | Chạy được bằng bản đồ đã tải. |
| NAV-12 | P2 | Hành trình nhiều điểm đến. | Đi đúng thứ tự người dùng chọn. |
| NAV-13 | P0 | Tìm tiện ích trong nhà. | Nhà vệ sinh, thang máy, lối ra, quầy. |
| NAV-14 | P1 | Chia sẻ điểm đến hoặc hành trình. | Mở link ra đúng đích. |
| NAV-15 | P1 | Đa ngôn ngữ và đơn vị đo. | Đổi được mét/miles. |

### 2.2. Định vị trong nhà (POS)

| ID | Ưu tiên | Yêu cầu | Acceptance criteria |
|---|---|---|---|
| POS-01 | P1 | Kết hợp GNSS, Wi-Fi, BLE, UWB, camera, cảm biến. | Mỗi kết quả ghi nguồn. |
| POS-02 | P1 | Nhận biết tầng. | Không chắc thì không tự đổi tầng. |
| POS-03 | P1 | Nhận biết phòng hoặc khu. | Chỉ đủ tin ở mức hành lang thì không khẳng định phòng. |
| POS-04 | P1 | Sensor fusion. | So được với từng nguồn đơn trên cùng tuyến. |
| POS-05 | P1 | Map matching. | Không đặt vị trí xuyên tường. |
| POS-06 | P0 | Quét QR (hoặc chạm NFC) tái định vị. | Mã hợp lệ cho đúng mốc và tầng; mã sai bị từ chối. |
| POS-07 | P1 | Ước lượng độ tin cậy. | Trả sai số ước lượng kèm vị trí. |
| POS-08 | P1 | Phát hiện mất tín hiệu, sai tầng. | Báo người dùng và đề nghị cách khôi phục. |
| POS-09 | P0 | Positioning adapter độc lập nhà cung cấp. | Đổi provider không sửa navigation engine. |
| POS-10 | P1 | Hiệu chuẩn, khảo sát từng địa điểm. | Lưu biên bản và phiên bản. |

### 2.3. Map Studio (MAP)

| ID | Ưu tiên | Yêu cầu | Acceptance criteria |
|---|---|---|---|
| MAP-01 | P0 | Nhập BIM/IFC. | Giữ file và metadata gốc. |
| MAP-02 | P0 | Nhập CAD DWG/DXF. | Đúng đơn vị và tọa độ. |
| MAP-03 | P0 | Nhập PDF, mặt bằng ảnh. | Căn tỷ lệ bằng mốc đo. |
| MAP-04 | P1 | Quét bằng điện thoại. | Dùng để đối chiếu; người quản trị xác nhận. |
| MAP-05 | P0 | Sửa bản đồ 2D/3D. | Vẽ, sửa, gắn nhãn. |
| MAP-06 | P1 | Trích xuất phòng, cửa. | Có bước người kiểm. |
| MAP-07 | P0 | Căn chỉnh tầng. | Cùng hệ tọa độ, đúng cao độ. |
| MAP-08 | P0 | Tạo navigation graph. | Nút, cạnh, kết nối; tách khỏi hình học. |
| MAP-09 | P0 | Kiểm tra topology. | Phát hiện cửa không nối, đường đứt. |
| MAP-10 | P0 | Phiên bản bản đồ. | Sửa tạo bản mới, bản cũ giữ nguyên. |
| MAP-11 | P0 | Kiểm duyệt, phê duyệt. | Chưa duyệt thì không phát hành. |
| MAP-12 | P0 | Phát hành bản đồ. | Atomic, rollback được. |
| MAP-13 | P1 | Dữ liệu ngoài tòa nhà. | Đường nội bộ, cổng, bãi xe. |

### 2.4. Định tuyến (ROU)

| ID | Ưu tiên | Yêu cầu | Acceptance criteria |
|---|---|---|---|
| ROU-01 | P0 | Tìm đường trên đồ thị có trọng số, đa tầng. | A*; Dijkstra khi không có heuristic phù hợp. |
| ROU-02 | P0 | Đường một chiều, khu cấm, đóng tạm. | Không có tuyến qua cạnh bị cấm. |
| ROU-03 | P0 | Chi phí theo thời gian, tiếp cận, rủi ro, quy tắc. | Không chỉ theo khoảng cách. |
| ROU-04 | P1 | Đa tòa nhà, ngoài trời vào trong. | Hierarchical routing qua cổng chuyển tiếp. |
| ROU-05 | P1 | Cập nhật theo trạng thái thang máy. | Thang hỏng thì đổi tuyến. |
| ROU-06 | P0 | Ước tính quãng đường, thời gian. | Hiển thị trước khi đi. |

### 2.5. Quản lý địa điểm (VEN)

| ID | Ưu tiên | Yêu cầu |
|---|---|---|
| VEN-01 | P0 | Quản lý tenant, cơ sở, tòa nhà, tầng. |
| VEN-02 | P0 | Quản lý POI, phòng, cửa, khu vực, tên gọi khác. |
| VEN-03 | P0 | Phân quyền theo tổ chức, địa điểm, vai trò. |
| VEN-04 | P0 | Lối đóng tạm. |
| VEN-05 | P1 | Thương hiệu, giao diện theo khách hàng. |
| VEN-06 | P1 | Tích hợp booking, CRM, CMMS, visitor management. |
| VEN-07 | P1 | Giờ hoạt động. |

### 2.6. Developer Platform (DEV), Analytics (ANA), bảo mật (SEC), mở rộng (EXT)

| ID | Ưu tiên | Yêu cầu |
|---|---|---|
| DEV-01 | P0 | Search, Routing, Map Data API theo quyền. |
| DEV-02 | P1 | Maps và Navigation SDK: web, iOS, Android, React Native. |
| DEV-03 | P1 | Positioning Adapter SDK, webhook. |
| DEV-04 | P1 | API key, OAuth 2.0, quota. |
| DEV-05 | P1 | Sandbox, tài liệu, code mẫu. |
| DEV-06 | P2 | Billing, thu phí API. |
| ANA-01 | P1 | Tỷ lệ đúng đích, đúng tầng, tuyến sai; sai số P50/P90/P95. |
| ANA-02 | P1 | Heatmap, tìm kiếm thất bại, thời gian hoàn thành, mức sử dụng. |
| ANA-03 | P2 | Phát hiện bản đồ lỗi, lỗi thời, vùng hay mất định vị. |
| SEC-01 | P0 | Cách ly tenant, RBAC/ABAC. |
| SEC-02 | P0 | Mã hóa khi truyền và lưu; quản lý secrets. |
| SEC-03 | P0 | Audit log và lịch sử sửa bản đồ. |
| SEC-04 | P0 | Phân loại bản đồ công khai, riêng tư, nhạy cảm. |
| SEC-05 | P0 | Consent, tắt chia sẻ, xóa lịch sử vị trí. |
| EXT-01 | P2 | AI tạo bản đồ từ BIM/CAD/PDF. |
| EXT-02 | P2 | Tìm kiếm ngôn ngữ tự nhiên. |
| EXT-03 | P2 | Dẫn đường theo ngữ cảnh. |
| EXT-04 | P2 | Digital Twin. |
| EXT-05 | P2 | Theo dõi tài sản trong nhà. |
| EXT-06 | P2 | Lộ trình khẩn cấp đã được đơn vị vận hành xác minh. |
| EXT-07 | P2 | Partner Marketplace. |

## 3. Non-functional requirements

Ngưỡng là đề xuất, chưa đo.

| ID | Thuộc tính | Tiêu chí |
|---|---|---|
| NFR-01 | An toàn tuyến | 0 tuyến qua tường, cửa hạn chế, cạnh cấm. |
| NFR-02 | Tìm đường | ≥ 99% có đường hợp lệ trên dữ liệu đã xác nhận. |
| NFR-03 | Chỉ dẫn | ≥ 95% đúng bước rẽ. |
| NFR-04 | Độ trễ | API tìm đường p95 ≤ 500 ms; tải tuyến trên thiết bị ≤ 2 giây. |
| NFR-05 | Định vị | Đo theo từng môi trường; ≤ 1 m tại vùng có hạ tầng precision. |
| NFR-06 | Riêng tư | Không lưu hành trình định danh và ảnh camera theo mặc định. |
| NFR-07 | Bảo mật | OIDC/OAuth 2.0, token ngắn hạn, TLS, quét mã độc file tải lên, threat modeling. |
| NFR-08 | Tương thích | Thử trên iPhone và nhiều mẫu Android, kể cả mất mạng. |
| NFR-09 | Khả dụng | Giọng nói, chữ lớn, tương phản cao; không chỉ dựa vào màu. |
| NFR-10 | Mở rộng | Thêm địa điểm bằng dữ liệu và cấu hình, không sửa mã lõi. |
| NFR-11 | Truy vết | Version bản đồ, graph, model, API; kiểm hồi quy trước phát hành. |
| NFR-12 | PWA | Thêm được vào màn hình chính trên iPhone (Safari) và Android (Chrome), mở toàn màn hình, có biểu tượng; không cài vẫn dùng đủ chức năng trong trình duyệt. |

Nếu dùng nhận diện ảnh làm một provider VPS, giữ thêm ngưỡng từ bản v1.1: đúng ≥ 90% trên ảnh được chấp nhận, coverage ≥ 80%, chấp nhận nhầm ≤ 5%, P95 ≤ 5 giây.

## 4. Use case

```mermaid
flowchart LR
  V([Người dùng]) --> UC01([UC-01 Tìm đích])
  V --> UC02([UC-02 Xác định vị trí])
  V --> UC03([UC-03 Tính tuyến])
  V --> UC04([UC-04 Dẫn đường])
  C([Map Creator]) --> UC05([UC-05 Dựng bản đồ])
  F([Facility Manager]) --> UC06([UC-06 Cập nhật vận hành])
  C --> UC07([UC-07 Duyệt và phát hành])
  F --> UC07
  O --> UC07
  O([Venue Owner]) --> UC08([UC-08 Quản trị địa điểm và báo cáo])
  D([Developer]) --> UC09([UC-09 Tích hợp API/SDK])
```

| UC | Luồng chính / ngoại lệ |
|---|---|
| UC-01 | Tìm → chọn đích; không thấy → gợi ý từ khác. |
| UC-02 | QR hoặc provider định vị → vị trí, tầng, độ tin cậy; thấp → hỏi xác nhận. |
| UC-03 | Lọc cạnh theo quyền, giờ, tiếp cận → A*; không có đường → báo rõ. |
| UC-04 | Chỉ dẫn từng bước; đi sai hoặc lối đóng → tính lại. |
| UC-05 | Nhập dữ liệu → chuẩn hóa → trích xuất → tạo graph → kiểm topology. |
| UC-06 | Đóng lối tạm → hiệu lực ngay, không tạo phiên bản mới. Sửa POI → bản nháp mới, qua UC-07. |
| UC-07 | Kiểm tra → phê duyệt → phát hành; lỗi → giữ bản cũ. |
| UC-08 | Quản lý người dùng, cấu hình, xem analytics. |
| UC-09 | Lấy API key → thử sandbox → tích hợp. |

## 5. User stories (INVEST)

| ID | UC | User story | Ưu tiên | AC | Dependency |
|---|---|---|---|---|---|
| US-01 | UC-01 | Là khách, tôi muốn tìm theo tên hoặc mã phòng để chọn đúng đích. | P0 | NAV-01,13 | Catalog |
| US-02 | UC-02 | Là khách, tôi muốn quét QR để biết ngay mình ở đâu, tầng nào. | P0 | POS-06 | Mã được phép dán |
| US-03 | UC-02 | Là khách, tôi muốn biết độ tin cậy của vị trí để không bị chỉ sai. | P1 | NAV-06, POS-07,08 | Provider |
| US-04 | UC-03 | Là khách, tôi muốn đường qua nhiều tầng đến đúng cửa phòng. | P0 | NAV-04,05, ROU-01 | Graph |
| US-05 | UC-03 | Là người dùng xe lăn, tôi muốn đường không bậc thang để tự đi được. | P1 | NAV-08, ROU-03 | Khảo sát thực địa |
| US-06 | UC-04 | Là khách, tôi muốn được tính lại đường khi đi sai. | P0 | NAV-07,09 | Route |
| US-07 | UC-05 | Là chuyên viên bản đồ, tôi muốn nhập BIM/CAD để không phải vẽ lại từ đầu. | P0 | MAP-01,02,08 | File nguồn |
| US-08 | UC-06 | Là quản lý cơ sở, tôi muốn đóng một lối để không ai bị chỉ vào đó. | P0 | VEN-04, ROU-02 | Graph |
| US-09 | UC-07 | Là người duyệt, tôi muốn duyệt bản mới trước khi phát hành. | P0 | MAP-09,11,12 | Validator |
| US-10 | UC-08 | Là chủ địa điểm, tôi muốn phân quyền theo địa điểm để dữ liệu không lẫn nhau. | P0 | VEN-01,03, SEC-01 | Identity |
| US-11 | UC-08 | Là chủ địa điểm, tôi muốn xem từ khóa tìm thất bại để bổ sung bản đồ. | P1 | ANA-02 | Sự kiện ẩn danh |
| US-12 | UC-09 | Là nhà phát triển, tôi muốn gọi Routing API để gắn chỉ đường vào app của tôi. | P0 | DEV-01 | API key |

### 5.1. Phạm vi đợt 4 tuần (2–3 người)

Ưu tiên P0 trong mục 2 là mức MVP của sản phẩm. Đợt 4 tuần chỉ làm phần sau, ở quy mô một khu, 2 tầng, 10–20 điểm đến, một tenant.

| Nhóm | Làm trong 4 tuần | P0 để sau |
|---|---|---|
| NAV | 01, 04, 05, 07, 09 (chữ và hình), 13 | Giọng nói của NAV-09 |
| POS | 06 (QR), 09 (interface, một provider QR/chọn tay) | — |
| MAP | 03, 05 (2D), 07, 08, 09, 10, 12 | 01, 02, 3D của MAP-05, quy trình duyệt nhiều người của MAP-11 |
| ROU | 01, 02, 06 | 03 (chỉ tính theo thời gian, khoảng cách) |
| VEN | 02, 04, đăng nhập quản trị | 01, 03 đầy đủ |
| DEV | API nội bộ cho web | API cho bên thứ ba (DEV-01) |
| SEC | 02 (HTTPS, secrets), 05 | 01, 03, 04 đầy đủ |

**PWA (NFR-12):** làm trong đợt này, gồm web app manifest, biểu tượng và chế độ mở toàn màn hình. Link từ mã QR mở trong trình duyệt, không mở bản đã thêm vào màn hình chính, nên mọi luồng phải chạy được trong trình duyệt. Dẫn đường ngoại tuyến (NAV-11) chưa làm.

**Tính lại đường (NAV-07) trong đợt này:** chỉ định vị bằng QR hoặc chọn tay nên không tự phát hiện đi sai. Đường được tính lại khi người dùng quét mã khác, chọn lại vị trí, hoặc khi có lối đóng. Tự phát hiện đi sai làm cùng định vị liên tục ở đợt sau.

User story trong đợt: US-01, 02, 04, 06, 08 và US-09 ở mức tối thiểu.

## 6. Business rules

| ID | Quy tắc |
|---|---|
| BR-01 | Không hướng dẫn xuyên tường hoặc qua cửa bị hạn chế. |
| BR-02 | Không chắc vị trí, tầng thì hiện vùng bất định và hỏi lại; không giả chấm xanh. |
| BR-03 | Chỉ dùng bản đồ đã phê duyệt; bản phát hành là bất biến. Lối đóng tạm là dữ liệu vận hành nằm ngoài phiên bản, có hiệu lực ngay và được ghi audit. |
| BR-04 | AI không tự quyết tuyến chưa được xác nhận. |
| BR-05 | Không quảng cáo là hệ thống an toàn sinh mạng hoặc thay chỉ dẫn thoát hiểm. |
| BR-06 | Khảo sát đúng khu vực được phép; ở bệnh viện không quay bệnh nhân, hồ sơ. |
| BR-07 | Tuân thủ điều khoản của nhà cung cấp bản đồ, không lưu dữ liệu trái phép. |
| BR-08 | Dữ liệu, quyền, phiên bản mỗi tenant tách riêng. |
| BR-09 | Công bố rõ địa điểm nào đã xác minh, hỗ trợ định vị indoor hay không. |

## 7. Traceability

| Yêu cầu | Stakeholder | UC / US | Module (tài liệu 04) |
|---|---|---|---|
| NAV | B01 | UC-01,03,04 / US-01,04,05,06 | Consumer Navigation |
| POS | B01 | UC-02 / US-02,03 | Positioning Gateway |
| MAP | B02 | UC-05,07 / US-07,09 | Map Studio, Spatial Pipeline, Map Registry |
| ROU | B01 | UC-03 / US-04,05,08 | Navigation Engine |
| VEN | B03 | UC-06,08 / US-08,10 | Venue Management |
| DEV | B04 | UC-09 / US-12 | API Gateway, SDK |
| ANA | B03 | UC-08 / US-11 | Observability & Analytics |
| SEC | B03, B05 | UC-07,08 / US-10 | Identity, Policy, Audit |
| EXT | B03 | Chưa có story | Đợt P2 |

## 8. Validation và quyết định cần duyệt
Cần xác nhận D01–D06 (tài liệu 02). POC định vị phải chứng minh: đúng tầng sau thang máy/cầu thang; đến đúng cửa phòng; sai số và tỷ lệ đúng tầng/phòng; chạy trên iPhone và Android khi mất mạng; thời gian phục hồi khi mất vị trí.

**Phê duyệt:** Mentor __________ · Đại diện địa điểm __________ · Nhóm __________ · Ngày __________
