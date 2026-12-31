# Demo IndoorAtlas (Android)

App thử nghiệm: hiện tầng, sai số và toạ độ do IndoorAtlas trả về.

## Chuẩn bị một lần

1. Cài [Android Studio](https://developer.android.com/studio), kèm Android SDK.
2. Cài JDK và đặt `JAVA_HOME`, `ANDROID_HOME` theo [yêu cầu của cordova-android](https://cordova.apache.org/docs/en/latest/guide/platforms/android/).
3. Cài Cordova: `npm install -g cordova`
4. Tạo tài khoản tại [app.indooratlas.com](https://app.indooratlas.com/apps), lấy API key.
5. Chép `www/js/api-keys.example.js` thành `www/js/api-keys.js` và điền key. File này không đưa lên git.
6. Tải mặt bằng lên IndoorAtlas và khảo sát bằng app MapCreator.
7. Trên điện thoại: bật "Gỡ lỗi USB" và cắm vào máy tính.

## Chạy

Trong thư mục `mobile/`. Trước mỗi lần build, chép giao diện từ `frontend/` vào app:

```powershell
node build-www.mjs
```

```powershell
cordova platform add android@^14.0.1
```

```powershell
cordova run android --device
```

## Đo thử

Đứng ở một điểm đã biết, bấm "Bắt đầu định vị", ghi lại: thời gian đến khi có vị trí, tầng, sai số.
