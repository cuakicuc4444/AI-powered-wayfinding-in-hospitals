/* Nguồn vị trí dùng chung: app tự xác định, chỉ khi không được mới nhờ người dùng quét mã hoặc chọn tay.
   Một vị trí gồm { floor, certainty, accuracy } kèm `at` (tọa độ mặt bằng) hoặc `place` (mã nơi);
   floor là null khi chưa rõ tầng, certainty từ 0 đến 1.
   Trong app Android dùng IndoorAtlas. Trang web KHÔNG đo được vị trí trong nhà nên phải giả lập để trình diễn.
   Thử lúc không bắt được vị trí: mở M01b.html?locate=off, bật lại bằng ?locate=on. */
(function () {
  const METERS_PER_LAT = 110540;
  const METERS_PER_LON = 111320;
  const native = Boolean(window.cordova && typeof IA_API_KEY !== 'undefined');
  const FIND_MS = native ? 10000 : 2500;   // chờ chừng này mà chưa chắc thì mời quét mã
  const LIFT_MS = native ? 20000 : 6000;   // ở thang máy lâu hơn chừng này thì hiện nút bấm tay
  const RIDE_MS = 4000;                    // giả lập: thời gian đi thang máy

  const off = (() => {
    const asked = new URLSearchParams(window.location.search).get('locate');
    try {
      if (asked === 'off') sessionStorage.setItem('locate-off', '1');
      if (asked === 'on') sessionStorage.removeItem('locate-off');
      return sessionStorage.getItem('locate-off') === '1';
    } catch { return asked === 'off'; }
  })();

  // Đổi vĩ độ, kinh độ sang lưới mặt bằng. bearing là hướng la bàn của trục x trên bản đồ.
  function toPlan({ latitude, longitude }, { origin: [lat, lon], bearing }) {
    const east = (longitude - lon) * METERS_PER_LON * Math.cos((lat * Math.PI) / 180);
    const north = (latitude - lat) * METERS_PER_LAT;
    const turn = (bearing * Math.PI) / 180;
    return [east * Math.sin(turn) + north * Math.cos(turn), east * Math.cos(turn) - north * Math.sin(turn)];
  }

  // Mỗi trang chỉ mở IndoorAtlas một lần, nhiều chỗ cùng nghe
  const listeners = new Set();
  let started = false;
  function listen(onPosition) {
    listeners.add(onPosition);
    if (!started) {
      started = true;
      document.addEventListener('deviceready', () => {
        window.IndoorAtlas.initialize({ apiKey: IA_API_KEY }).watchPosition(({ coords, floorCertainty }) => {
          const position = {
            floor: coords.floor == null ? null : String(coords.floor),
            certainty: floorCertainty ?? coords.floorCertainty ?? 0,   // không báo độ chắc thì coi như không chắc
            // Chưa khai báo IA_MAP thì không biết đặt chấm ở đâu trên mặt bằng
            at: typeof IA_MAP === 'undefined' ? null : toPlan(coords, IA_MAP),
            accuracy: coords.accuracy,
          };
          listeners.forEach((listener) => listener(position));
        });
      });
    }
    return () => listeners.delete(onPosition);
  }

  function pretend(position, wait) {
    return (onPosition) => {
      if (off) return () => {};
      const timer = setTimeout(() => onPosition(position), wait);
      return () => clearTimeout(timer);
    };
  }

  const sure = ({ floor, certainty }) => floor !== null && certainty >= window.Here.FLOOR_SURE;

  // Nghe tới khi có vị trí đạt yêu cầu; quá `limit` thì gọi late một lần nhưng vẫn nghe tiếp. Trả về hàm dừng
  function until(watch, fits, limit, found, late) {
    let stop = () => {};
    let done = false;
    const timer = setTimeout(() => { if (!done) late(); }, limit);
    const end = () => { done = true; clearTimeout(timer); stop(); };
    stop = watch((position) => { if (!done && fits(position)) { end(); found(position); } });
    if (done) stop();
    return end;
  }

  window.Locator = {
    native,
    off,
    source: native ? 'sdk' : 'sim',
    label: native ? 'IndoorAtlas' : 'Giả lập',
    listen,

    // Tìm vị trí hiện tại để chỉ đường. Không được thì trả về null
    find() {
      return new Promise((resolve) => {
        const watch = native ? listen : pretend({ floor: '1', certainty: 1, place: '1-lobby' }, 1200);
        const end = until(watch, (position) => sure(position) && (position.at || position.place), FIND_MS, resolve, () => { end(); resolve(null); });
      });
    },

    // Lưu vị trí vừa tìm được làm điểm xuất phát
    keep: ({ floor, at, place }) => window.Here.save({ ...(place ? { place } : { floor, at }), source: window.Locator.source }),

    // Chờ tới khi nhận ra người dùng đã ở tầng `floor`. late: lâu quá chưa nhận ra
    onFloor(floor, found, late) {
      const watch = native ? listen : pretend({ floor, certainty: 1 }, RIDE_MS);
      return until(watch, (position) => sure(position) && position.floor === floor, LIFT_MS, found, late);
    },
  };
})();
