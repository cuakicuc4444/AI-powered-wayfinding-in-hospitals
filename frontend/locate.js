/* Mở app mà thiết bị chưa bật định vị thì yêu cầu bật. Bản mẫu chỉ xin quyền, không lưu hay gửi tọa độ.
   Người dùng vẫn đi tiếp được bằng cách quét QR hoặc chọn vị trí bằng tay. */
(function () {
  const skipped = () => { try { return sessionStorage.getItem('noLocation') === '1'; } catch { return false; } };
  const skip = () => { try { sessionStorage.setItem('noLocation', '1'); } catch { /* trình duyệt chặn lưu trữ */ } };
  if (skipped()) return;

  const HELP = {
    ask: 'Ứng dụng cần vị trí của bạn để biết bạn đang ở đâu và chỉ đường từ đó.',
    1: 'Bạn đang chặn quyền vị trí. Bấm biểu tượng ổ khóa cạnh thanh địa chỉ, cho phép “Vị trí”, rồi bấm Thử lại.',
    2: 'Thiết bị đang tắt định vị. Hãy bật Vị trí (GPS) trong cài đặt máy, rồi bấm Thử lại.',
    3: 'Chưa lấy được vị trí. Kiểm tra định vị đã bật chưa, ra chỗ thoáng hơn rồi bấm Thử lại.',
    none: 'Trình duyệt này không hỗ trợ định vị.',
    embedded: 'Trang đang chạy trong khung xem thử không cho dùng định vị. Hãy bấm “Tiếp tục không định vị”.',
  };

  const style = document.createElement('style');
  style.textContent = `.locate-gate { position: fixed; inset: 0; z-index: 60; display: flex; align-items: center; justify-content: center; padding: 24px; background: rgba(20,30,30,.6); font-family: Nunito, system-ui, sans-serif; }
    .locate-gate div { max-width: 340px; padding: 24px; border-radius: 24px; background: #fff; color: #1f2d2b; text-align: center; }
    .locate-gate svg { width: 56px; height: 56px; fill: none; stroke: #0f6e66; stroke-width: 2; stroke-linecap: round; }
    .locate-gate h1 { margin: 10px 0; font-size: 22px; }
    .locate-gate p { margin: 0 0 16px; font-size: 15px; font-weight: 600; line-height: 1.5; }
    .locate-gate button { display: block; width: 100%; min-height: 48px; margin-top: 8px; border: 1px solid #cfdfd9; border-radius: 16px; background: #fff; color: #1f2d2b; font: 800 15px Nunito, system-ui, sans-serif; cursor: pointer; }
    .locate-gate button[data-locate="on"] { border: 0; background: #0f6e66; color: #fff; }`;

  const gate = document.createElement('div');
  gate.className = 'locate-gate';
  gate.setAttribute('role', 'alertdialog');
  gate.setAttribute('aria-label', 'Bật định vị');
  gate.innerHTML = `<div><svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="8"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4"/></svg>
    <h1>Bật định vị</h1><p role="status"></p>
    <button type="button" data-locate="on">Bật định vị</button>
    <button type="button" data-locate="skip">Tiếp tục không định vị</button></div>`;
  const message = gate.querySelector('p');
  const allow = gate.querySelector('[data-locate="on"]');

  function open(code) {
    // Trang bị nhúng trong trang khác thì quyền thường bị khóa, người dùng không tự mở được
    const reason = code === 1 && window.self !== window.top ? 'embedded' : code;
    message.textContent = HELP[reason];
    allow.textContent = reason === 'ask' ? 'Bật định vị' : 'Thử lại';
    allow.disabled = false;
    allow.hidden = reason === 'none' || reason === 'embedded';
    if (!gate.isConnected) { document.head.appendChild(style); document.body.appendChild(gate); }
  }

  function request() {
    navigator.geolocation.getCurrentPosition(() => gate.remove(), (error) => open(error.code), { timeout: 10000, maximumAge: 60000 });
  }

  gate.addEventListener('click', (event) => {
    event.stopPropagation();
    const action = event.target.closest('[data-locate]')?.dataset.locate;
    if (action === 'skip') { skip(); gate.remove(); }
    if (action === 'on') {
      allow.disabled = true;
      allow.textContent = 'Đang lấy vị trí…';
      request();
    }
  });

  async function check() {
    if (!navigator.geolocation) { open('none'); return; }
    let state = 'prompt';
    try { state = (await navigator.permissions.query({ name: 'geolocation' })).state; } catch { /* trình duyệt không cho hỏi trước */ }
    // Đã cho phép thì vẫn thử lấy vị trí, vì máy có thể đang tắt GPS
    if (state === 'granted') request();
    else open(state === 'denied' ? 1 : 'ask');
  }
  check();
})();
