# Phụ lục — AI Research & Benchmark
**25/12/2026 · Bằng chứng kỹ thuật bước đầu, không phải kết quả nghiệm thu**

## 1. Hướng AI lựa chọn
Hybrid Visual Positioning System: GPS ưu tiên khu vực + OpenCV frame quality + MegaLoc (8448D) + FAISS Top-K + SuperPoint/LightGlue + RANSAC + PaddleOCR/multi-frame → anchor/floor; khi có Spatial Map metric, 2D–3D và intrinsics thì thử PnP-RANSAC để ước lượng 6-DoF. Ảnh/video khảo sát dựng map bằng COLMAP; dựng mesh để hiển thị, BIM bổ sung nếu có. A* trên graph an toàn.

| Bài toán | Top 1 ưu tiên | Thay thế |
|---|---|---|
| Frame extraction/quality | OpenCV | FFmpeg, Kornia |
| 3D reconstruction/SfM | COLMAP | OpenMVG/Meshroom |
| Global descriptor | MegaLoc | AnyLoc, CosPlace |
| Vector retrieval | FAISS | pgvector, Qdrant |
| Local feature | SuperPoint | SIFT, DISK, ALIKED |
| Feature matching | LightGlue | BFMatcher, SuperGlue |
| Geometric verification | RANSAC | USAC/MAGSAC++ |
| Floor signs | PaddleOCR | Tesseract, EasyOCR |
| Pose estimation | PnP-RANSAC | EPnP trong RANSAC + refine |
| Pipeline tham khảo | HLoc | PyCOLMAP + OpenCV tự ghép |
| Routing | A* | Dijkstra |

Lý do chọn: GPU sẵn có (cần xác nhận), khả năng tích hợp pipeline hierarchical localization, chi phí thấp và fallback. SIFT/ORB là baseline nhẹ. Không khẳng định Top 1 tốt nhất trên bệnh viện khi chưa có benchmark; cần kiểm giấy phép từng model/weight, version và nguồn dataset, đặc biệt SuperPoint.

## 2. Kết quả PoC v0.2 CPU — người dùng cung cấp
6 ảnh tham chiếu và 6 known query biến đổi tổng hợp từ demo, không có unknown.

| Method | Accuracy | Build time (s) | P50 (ms) | P95 (ms) |
|---|---:|---:|---:|---:|
| ORB | 100% (6/6) | 0.420 | 269.55 | 2053.665 |
| SIFT | 100% (6/6) | 0.317 | 247.365 | 299.8425 |
| MegaLoc | 0% (0/6) | 21.344 | 663.665 | 760.61 |
| Hybrid | 100% (6/6) | 7.076 | 1049.835 | 1242.1725 |

FAR chưa đo (unknown_n=0). Đây là smoke test dữ liệu tổng hợp, không chọn model chỉ từ kết quả này. PoC là discrete reference, không phải 6-DoF.

## 3. Kết quả MegaLoc GPU Google Colab — người dùng cung cấp

| Trường hợp | Cosine similarity | Thời gian trích xuất (ms) |
|---|---:|---:|
| Cùng ảnh | 1.0000 | 35.21 |
| Cùng địa điểm | 0.9478 | 37.76 |
| Khác địa điểm | 0.0113 | 40.72 |
| Mờ | 0.6505 | 42.68 |
| Thiếu sáng | 0.9033 | 40.27 |
| Che khuất | 0.8230 | 42.48 |

Vector shape [1, 8448]. Trung bình 39.85 ms qua 6 phép đo warm-up/đã khởi tạo model. Chỉ so ảnh mẫu, chưa có độ chính xác trên dataset bệnh viện; similarity không phải xác suất. Không so trực tiếp latency GPU descriptor-only với PoC CPU retrieval/verification end-to-end.

## 4. Kế hoạch kiểm chứng tiếp
| Test | Cần đo | Điều kiện |
|---|---|---|
| T1 Retrieval | Recall@K, FAR, coverage, nhầm tầng, p50/p95 | Ảnh nhiều góc/tầng giống, ánh sáng/mờ/che; reference/validation/test độc lập theo phiên. |
| T2 Reconstruction | Register rate, số landmark, reprojection error, mốc kiểm scale/alignment | Quay di chuyển có overlap/parallax; không dùng chỉ quay 360 tại một chỗ. |
| T3 Pose | Sai số mét/góc và pose success rate | Camera calibration, 2D–3D, ground truth độc lập, nhiều góc/tầng. |
| T4 End-to-end | Tìm đúng đích, độ trễ web/mobile kể cả mạng, lỗi quyền/unknown | Graph đã duyệt; GPS sai/denied, QR fallback, không lưu query. |

Không đủ bằng chứng thì trả unknown/ambiguous; không khóa tầng từ GPS; không giả 6-DoF. KPI đề xuất trong SRS, mentor duyệt lại sau test. Không đưa dữ liệu bệnh viện lên Colab nếu chưa có quyền.

## 5. Nguồn kỹ thuật tham khảo
- MegaLoc: https://github.com/gmberton/MegaLoc
- HLoc: https://github.com/cvg/Hierarchical-Localization
- LightGlue: https://github.com/cvg/LightGlue
- COLMAP: https://colmap.github.io/
- FAISS: https://github.com/facebookresearch/faiss
- OpenCV: https://docs.opencv.org/
- PaddleOCR: https://github.com/PaddlePaddle/PaddleOCR
- Nguồn nội bộ: MediNav AI Master Document 24/12/2026; PoC v0.1/v0.2; benchmark CPU/GPU người dùng cung cấp.

Các liên kết là nguồn đọc kỹ thuật; phụ lục không phải báo cáo xác minh giấy phép hay benchmark mới.
