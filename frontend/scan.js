/* Quét mã QR ở màn M03a bằng bộ đọc mã có sẵn của trình duyệt. Hình camera chỉ xử lý trên máy, không lưu, không gửi đi.
   Trình duyệt không có bộ đọc (iPhone, Chrome trên Windows) thì mời dùng ứng dụng Camera của máy: mã chứa liên kết mở thẳng M03e. */
(async function () {
  const EVERY = 200;   // ms giữa hai lần đọc
  const video = document.querySelector('.scan video');
  const status = document.querySelector('.scan p');
  const go = (screen) => window.location.replace(screen);

  const formats = await window.BarcodeDetector?.getSupportedFormats().catch(() => []) ?? [];
  if (!formats.includes('qr_code')) {
    status.textContent = 'Trình duyệt này chưa đọc được mã. Hãy mở ứng dụng Camera của máy để quét, hoặc chọn vị trí bằng tay.';
    return;
  }

  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
  } catch {
    go('M03d.html');
    return;
  }
  const stop = () => stream.getTracks().forEach((track) => track.stop());
  window.addEventListener('pagehide', stop);
  // Bấm Quay lại mà trình duyệt lấy trang từ bộ nhớ đệm thì camera đã tắt, phải mở lại
  window.addEventListener('pageshow', (event) => { if (event.persisted) window.location.reload(); });

  video.srcObject = stream;
  video.hidden = false;
  await video.play().catch(() => {});
  status.textContent = 'Đưa mã QR vào giữa khung';

  const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
  async function look() {
    // Khung hình chưa sẵn sàng thì detect báo lỗi, lần sau đọc lại
    const [code] = await detector.detect(video).catch(() => []);
    if (!code) { setTimeout(look, EVERY); return; }
    stop();
    const place = window.Here.readCode(code.rawValue);
    if (place) window.Here.pick(place, 'qr');
    go(place ? 'M03e.html' : 'M03c.html');
  }
  look();
})();
