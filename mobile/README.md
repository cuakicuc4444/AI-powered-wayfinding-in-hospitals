# MediNav trên Android

Bọc giao diện web ở `../app` thành app Android và thêm định vị IndoorAtlas.

## Cần có

- Node.js, JDK 17, Gradle 8.14.2 và Android SDK (platform 36, build-tools 36.0.0).
- `build.ps1` tìm chúng ở `D:\Android\jdk-17`, `D:\Android\gradle-8.14.2` và `D:\Android\Sdk`. Để chỗ khác thì thêm `-Tools <thư mục>`.

## Build

1. Chép `www/js/api-keys.example.js` thành `www/js/api-keys.js` rồi điền khóa API IndoorAtlas của mình.
2. Chạy `powershell -ExecutionPolicy Bypass -File build.ps1`. Thêm `-Install` để cài luôn lên điện thoại đang cắm cáp.

File APK có chứa khóa API, đừng chia sẻ ra ngoài nhóm. Git đã bỏ qua `api-keys.js` và các thư mục sinh ra khi build.

## Màn đo định vị

App mở vào màn này trước. Màn hiện tầng, độ chắc, sai số, tọa độ trên mặt bằng (mét, gốc ở góc trên bên trái ảnh), và cho ghi các điểm kiểm tra.

Nhật ký chỉ nằm trên điện thoại. Để lấy ra: cắm cáp, mở `chrome://inspect` trên máy tính, chọn MediNav, rồi chạy `copy(localStorage.getItem('medinav-log'))`.
