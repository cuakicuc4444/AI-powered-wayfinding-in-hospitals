# MediNav AI — UI/UX Workspace (v25)

Bản xuất mã nguồn HTML/CSS/JavaScript và tài nguyên của giao diện web phiên bản 25.
Không thay đổi logic hoặc giao diện so với bản đã triển khai.

## Chạy trên Windows
1. Giải nén ZIP.
2. Mở thư mục chứa file này bằng VS Code hoặc PowerShell.
3. Chạy `py -m http.server 8000 --bind 127.0.0.1 --directory dist` (hoặc thay `py` bằng `python`).
4. Mở http://localhost:8000/welcome.html (trang giới thiệu), sau đó vào Đăng nhập.
   - http://localhost:8000/login.html — tài khoản demo và khách.
   - http://localhost:8000/navigate.html — tìm đường cho người dùng.
   - http://localhost:8000/positioning.html?mode=tech — minh họa định vị.
5. Dừng server bằng Ctrl+C.

Có thể chạy START_WINDOWS.bat thay cho bước 3. Không mở file HTML bằng file:// vì mã nguồn dùng ES modules. Không cần npm hoặc pip để chạy server tĩnh; cần Python 3 đã cài.

## Giới hạn
- Đây là prototype UI/UX, không phải bản backend/AI định vị thật.
- Tài khoản, dữ liệu công trình, GPS, camera và các adapter SDK phục vụ mô phỏng.
- Đăng nhập và phân quyền demo trong trình duyệt không thay thế xác thực hoặc phân quyền server.
- IndoorAtlas, MapsIndoors, ARCore chưa kết nối SDK thật.
- Không chạy kiểm thử khi xuất ZIP theo yêu cầu người dùng.
- File tài nguyên ảnh và thông tin ghi công nằm trong dist/assets/.
- Cấu hình riêng của Site hosting được bỏ khỏi bản chạy local.
