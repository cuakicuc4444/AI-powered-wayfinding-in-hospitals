# Phụ lục — AI Research & Benchmark
**Cập nhật 30/12/2026 · Bằng chứng kỹ thuật bước đầu, không phải kết quả nghiệm thu**

## 1. Vai trò trong kiến trúc mới
Định vị bằng ảnh là **một ứng viên** cho `VpsProvider` sau Positioning Gateway, cạnh QR, BLE, UWB và SDK thương mại (IndoorAtlas thử trước). Chỉ đầu tư sâu khi số đo trên cùng tuyến thử cho thấy lợi thế.

Pipeline: OpenCV lọc khung hình → MegaLoc (8448D) → FAISS Top-K → ghép điểm đặc trưng + RANSAC → mốc và tầng; có bản đồ metric và thông số camera thì thử PnP-RANSAC cho 6-DoF.

| Bài toán | Ưu tiên | Thay thế |
|---|---|---|
| Frame extraction/quality | OpenCV | FFmpeg, Kornia |
| 3D reconstruction/SfM | COLMAP | OpenMVG/Meshroom |
| Global descriptor | MegaLoc | AnyLoc, CosPlace |
| Vector retrieval | FAISS | pgvector, Qdrant |
| Local feature | ALIKED hoặc DISK | SIFT |
| Feature matching | LightGlue | BFMatcher |
| Geometric verification | RANSAC | USAC/MAGSAC++ |
| Floor signs | PaddleOCR | Tesseract, EasyOCR |

SuperPoint đã dùng trong đề xuất cũ nhưng giấy phép chỉ cho nghiên cứu phi thương mại, không phù hợp sản phẩm thương mại.

## 2. Kết quả PoC v0.2 CPU — người dùng cung cấp
6 ảnh tham chiếu và 6 known query biến đổi tổng hợp từ demo, không có unknown.

| Method | Accuracy | Build time (s) | P50 (ms) | P95 (ms) |
|---|---:|---:|---:|---:|
| ORB | 100% (6/6) | 0.420 | 269.55 | 2053.665 |
| SIFT | 100% (6/6) | 0.317 | 247.365 | 299.8425 |
| MegaLoc | 0% (0/6) | 21.344 | 663.665 | 760.61 |
| Hybrid | 100% (6/6) | 7.076 | 1049.835 | 1242.1725 |

FAR chưa đo (unknown_n=0). Đây là smoke test dữ liệu tổng hợp, không chọn model từ kết quả này.

## 3. Kết quả MegaLoc GPU Google Colab — người dùng cung cấp

| Trường hợp | Cosine similarity | Thời gian trích xuất (ms) |
|---|---:|---:|
| Cùng ảnh | 1.0000 | 35.21 |
| Cùng địa điểm | 0.9478 | 37.76 |
| Khác địa điểm | 0.0113 | 40.72 |
| Mờ | 0.6505 | 42.68 |
| Thiếu sáng | 0.9033 | 40.27 |
| Che khuất | 0.8230 | 42.48 |

Vector shape [1, 8448]. Trung bình 39.85 ms qua 6 phép đo đã khởi tạo model. Chỉ so ảnh mẫu; similarity không phải xác suất.

## 4. Kế hoạch kiểm chứng tiếp

| Test | Cần đo | Điều kiện |
|---|---|---|
| T1 So provider | Đúng tầng, đúng phòng, sai số P50/P90/P95, thời gian phục hồi | IndoorAtlas và ít nhất một phương án khác, cùng tuyến, cùng thiết bị. |
| T2 Retrieval | Recall@K, FAR, coverage, nhầm tầng | Tách reference/validation/test theo phiên. |
| T3 Map pipeline | Nhập một IFC/CAD → 3D → graph → dùng trên điện thoại | So với mốc đo. |
| T4 End-to-end | GPS → indoor, đến đúng cửa, mất mạng | iPhone và nhiều mẫu Android. |

Không đủ bằng chứng thì trả unknown/ambiguous. Không đưa dữ liệu địa điểm lên dịch vụ ngoài khi chưa có quyền.

## 5. Nguồn kỹ thuật tham khảo
- MegaLoc: https://github.com/gmberton/MegaLoc
- HLoc: https://github.com/cvg/Hierarchical-Localization
- LightGlue: https://github.com/cvg/LightGlue
- COLMAP: https://colmap.github.io/
- FAISS: https://github.com/facebookresearch/faiss
- OpenCV: https://docs.opencv.org/
- PaddleOCR: https://github.com/PaddlePaddle/PaddleOCR
- Nguồn nội bộ: PoC v0.1/v0.2; benchmark CPU/GPU do người dùng cung cấp.
