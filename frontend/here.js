/* Người dùng đang ở đâu, tầng mấy, và có đủ tin để chỉ đường chưa.
   Quy tắc theo POS-02 và luồng F1, F2, chuyển từ prototype/src/lib/location.ts (nhánh Hung).
   Vị trí chỉ lưu trên máy, không gửi đi. Một vị trí gồm { place, source, time } hoặc { floor, at, source, time }. */
(function () {
  const STALE_MS = 30 * 60 * 1000;   // quá chừng này thì không còn tin người dùng vẫn ở chỗ cũ
  const FLOOR_SURE = 0.7;            // TẠM: chưa có số liệu, phải đo thực địa rồi chỉnh

  const fresh = (fix, now) => (fix && now - fix.time < STALE_MS ? fix : null);

  /* Theo dõi tầng từ định vị liên tục. App tự đổi tầng khi đủ chắc, chỉ hỏi khi mãi vẫn không chắc.
     shown: tầng bản đồ đang theo · next: { floor, since, sure } tầng khác đang được báo, sure là lúc bắt đầu chắc
     asking: tầng đang chờ người dùng trả lời · refused: tầng vừa bị trả lời "không phải" */
  const SETTLE_MS = 3000;   // TẠM: chắc liên tục chừng này mới đổi tầng, tránh nhảy qua lại
  const ASK_MS = 8000;      // TẠM: không chắc suốt chừng này mới hỏi
  const startTracking = (floor = null) => ({ shown: floor, next: null, asking: null, refused: null });
  const follow = (floor) => startTracking(floor);

  function track(state, { floor, certainty, time }) {
    if (floor === null) return { ...state, next: null, asking: null };
    const refused = floor === state.refused ? floor : null;
    if (floor === state.shown || refused) return { ...state, next: null, asking: null, refused };
    const isSure = certainty >= FLOOR_SURE;
    if (isSure && state.shown === null) return follow(floor);   // chưa theo tầng nào thì không có gì để nhảy qua lại
    const before = state.next?.floor === floor ? state.next : { floor, since: time, sure: null };
    const next = { ...before, sure: isSure ? before.sure ?? time : null };
    if (isSure && time - next.sure >= SETTLE_MS) return follow(floor);
    const asking = state.asking === floor || (!isSure && time - next.since >= ASK_MS) ? floor : null;
    return { ...state, next, asking, refused };
  }

  const answer = (state, yes) => (yes ? follow(state.asking) : { ...state, next: null, asking: null, refused: state.asking });

  /* ---------- Lưu trên máy ---------- */
  const KEY = 'medinav-here';
  const get = (store, key) => { try { return JSON.parse(window[store].getItem(key)); } catch { return null; } };
  const put = (store, key, value) => {
    try {
      if (value === null) window[store].removeItem(key);
      else window[store].setItem(key, JSON.stringify(value));
      return true;
    } catch { return false; /* trình duyệt chặn lưu trữ */ }
  };

  // Bổ sung tên và tầng; bỏ vị trí trỏ tới nơi không còn trong danh mục
  function describe(fix) {
    if (!fix) return null;
    if (!fix.place) return Array.isArray(fix.at) ? { ...fix, name: 'Vị trí của bạn' } : null;
    const place = window.Places.byId(fix.place);
    return place ? { ...fix, name: place.name, floor: place.floor } : null;
  }

  const known = () => describe(fresh(get('localStorage', KEY), Date.now()));
  const save = (fix) => put('localStorage', KEY, { ...fix, time: Date.now() });
  const forget = () => put('localStorage', KEY, null);

  // Nơi vừa chọn tay, chờ người dùng bấm "Đúng". Mở thẳng màn xác nhận thì lấy sảnh làm mẫu
  const pick = (place, source) => put('sessionStorage', 'here-asking', { place, source });
  const asking = () => describe(get('sessionStorage', 'here-asking')) || describe({ place: '1-lobby', source: 'manual' });
  function confirm() {
    const { place, source } = asking();
    save({ place, source });
    put('sessionStorage', 'here-asking', null);
  }

  // Mã QR chứa liên kết …/M03e.html?here=<nơi>. Mã lạ hoặc trỏ tới nơi không có trong danh mục thì trả về null
  function readCode(text) {
    let url;
    try { url = new URL(text); } catch { return null; }
    if (!/^https?:$/.test(url.protocol) || !url.pathname.endsWith('/M03e.html')) return null;
    const place = window.Places.byId(url.searchParams.get('here'));
    return place && !['zone', 'floor'].includes(place.kind) ? place.id : null;
  }

  // Màn sẽ mở sau khi xác nhận xong vị trí
  const setAfter = (screen) => put('sessionStorage', 'here-after', screen);
  const after = () => get('sessionStorage', 'here-after') || 'M01b.html';

  window.Here = { STALE_MS, FLOOR_SURE, SETTLE_MS, ASK_MS, fresh, startTracking, track, answer, known, save, forget, pick, asking, confirm, readCode, setAfter, after };
  if (typeof document === 'undefined') return;   // chạy trong kiểm thử

  // Quét bằng ứng dụng Camera của máy thì mở thẳng M03e.html?here=… Mã dán cố định tại chỗ nên tin luôn, không hỏi lại
  if (/\/M03e\.html$/.test(window.location.pathname) && new URLSearchParams(window.location.search).has('here')) {
    const place = readCode(window.location.href);
    if (!place) { window.location.replace('M03c.html'); return; }
    if (save({ place, source: 'qr' })) { window.location.replace(after()); return; }
    pick(place, 'qr');   // không lưu được thì vẫn hiện nơi vừa quét
  }

  /* ---------- Nút và liên kết ---------- */
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a');
    if (!link) return;
    if (link.dataset.after) setAfter(link.dataset.after);
    if (link.dataset.pick && link.dataset.source === 'qr') {
      if (save({ place: link.dataset.pick, source: 'qr' })) link.href = after();
    } else if (link.dataset.pick) pick(link.dataset.pick, 'manual');
    if (link.hasAttribute('data-end-trip')) forget();   // đã đi khỏi chỗ xuất phát
    if (link.hasAttribute('data-here-confirm')) {
      link.href = after();
      confirm();
    }
    // F1: chưa biết vị trí thì để app tự tìm trước khi xem tuyến hoặc mở camera chỉ đường (scan.js). Không lưu được gì thì cho đi tiếp, tránh lặp mãi
    const screen = link.getAttribute('href');
    if (['M04b.html', 'M07a.html'].includes(screen) && !link.hasAttribute('data-here-confirm') && !known() && setAfter(screen)) {
      event.preventDefault();
      window.location.assign('M03a.html?auto=1');
    }
  }, true);

  /* ---------- Chữ trên màn hình ---------- */
  const SOURCE = { qr: 'Vị trí cập nhật từ mã QR', manual: 'Vị trí bạn đã chọn', sdk: 'Vị trí cập nhật từ IndoorAtlas', sim: 'Vị trí mô phỏng' };
  const set = (key, text) => document.querySelectorAll(`[data-here-text="${key}"]`).forEach((item) => { item.textContent = text; });
  const now = known();
  set('floor', now ? `Tầng ${now.floor}` : 'Chưa rõ tầng');
  set('name', now ? now.name : 'Bạn đang ở đâu?');
  set('source', now ? SOURCE[now.source] : 'Quét mã QR để chỉ đường từ chỗ bạn đứng');
  set('from', now ? `Từ: ${now.name} · Tầng ${now.floor}${now.source === 'sim' ? ' · mô phỏng' : ''}` : 'Chưa rõ vị trí, tạm tính từ Sảnh chính · Tầng 1');

  const next = asking();
  set('asking', `${next.name}, tầng ${next.floor}`);
  set('question', now && now.floor !== next.floor
    ? `Trước đó bạn ở tầng ${now.floor}. Bạn đã sang tầng ${next.floor} chưa?`
    : 'Đúng vị trí bạn đang đứng?');

  // "Gần bạn": chưa biết vị trí thì chỉ ghi tầng, không ghi quãng đường đoán
  const near = [...document.querySelectorAll('.near a[href*="?to="]')].map((link) => ({
    place: window.Places.byId(link.getAttribute('href').split('?to=')[1]), text: link.querySelector('.muted') }));
  near.forEach(({ place, text }) => { text.textContent = `Tầng ${place.floor}`; });
  document.getElementById('map')?.addEventListener('bim-ready', ({ detail }) => {
    if (!detail.known) return;
    near.forEach(({ place, text }) => {
      const { meters, minutes } = window.tripOf(window.planIndoorSteps(detail, detail.places.find((item) => item.id === place.id)));
      text.textContent = `${meters} m · ${minutes} phút`;
    });
  });
})();
