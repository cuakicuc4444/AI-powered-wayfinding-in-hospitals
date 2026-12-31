/* Quét mã QR ở màn M03a bằng bộ đọc mã có sẵn của trình duyệt. Hình camera chỉ xử lý trên máy, không lưu, không gửi đi.
   Trình duyệt không có bộ đọc (iPhone, Chrome trên Windows) thì mời dùng ứng dụng Camera của máy: mã chứa liên kết mở thẳng M03e. */
(async function () {
  // Tới đây vì chưa biết vị trí (here.js): app tự tìm trước, không được mới mời quét mã hoặc chọn tay
  if (new URLSearchParams(window.location.search).has('auto')) {
    const [title, hint, choices] = [document.querySelector('.scan h1'), document.querySelector('.viewfinder p'), document.querySelectorAll('.scan > a')];
    const scanTitle = title.textContent;
    title.textContent = 'Tìm vị trí của bạn';
    hint.textContent = 'Đang tự xác định vị trí…';
    choices.forEach((link) => { link.hidden = true; });
    const found = await window.Locator.find();
    if (found) {
      window.Locator.keep(found);
      window.location.replace(window.Here.after());
      return;
    }
    title.textContent = scanTitle;
    hint.textContent = 'Đang mở camera…';
    document.querySelector('.viewfinder').insertAdjacentHTML('beforebegin', '<p class="scan-why" role="status">Chưa tự xác định được vị trí. Hãy quét mã QR gần nhất.</p>');
    choices.forEach((link) => { link.hidden = false; });
  }

  const EVERY = 200;   // ms giữa hai lần đọc
  const video = document.querySelector('.scan video');
  const status = document.querySelector('.viewfinder p');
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
    // Mã dán cố định tại chỗ nên tin luôn, không hỏi lại
    if (place) window.Here.save({ place, source: 'qr' });
    go(place ? window.Here.after() : 'M03c.html');
  }
  look();
})();
