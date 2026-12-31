/* Định vị cho màn bản đồ. Mỗi provider có watch(onPosition); vị trí gồm { floor, certainty, at, accuracy };
   floor là null khi chưa rõ tầng, certainty từ 0 đến 1. Không chắc tầng thì hỏi, không tự đổi (POS-02, here.js).
   Trong app Android dùng IndoorAtlas; trên web không có SDK nên đi giả lập để trình diễn. */
(function () {
  const METERS_PER_LAT = 110540;
  const METERS_PER_LON = 111320;

  // Đổi vĩ độ, kinh độ sang lưới mặt bằng. bearing là hướng la bàn của trục x trên bản đồ.
  function toPlan({ latitude, longitude }, { origin: [lat, lon], bearing }) {
    const east = (longitude - lon) * METERS_PER_LON * Math.cos((lat * Math.PI) / 180);
    const north = (latitude - lat) * METERS_PER_LAT;
    const turn = (bearing * Math.PI) / 180;
    return [east * Math.sin(turn) + north * Math.cos(turn), east * Math.cos(turn) - north * Math.sin(turn)];
  }

  const indoorAtlas = () => ({
    source: 'IndoorAtlas',
    watch(onPosition) {
      document.addEventListener('deviceready', () => {
        window.IndoorAtlas.initialize({ apiKey: IA_API_KEY }).watchPosition(({ coords, floorCertainty }) => onPosition({
          floor: coords.floor == null ? null : String(coords.floor),
          certainty: floorCertainty ?? coords.floorCertainty ?? 0,   // không báo độ chắc thì coi như không chắc
          // Chưa khai báo IA_MAP thì không biết đặt chấm ở đâu trên mặt bằng
          at: typeof IA_MAP === 'undefined' ? null : toPlan(coords, IA_MAP),
          accuracy: coords.accuracy,
        }));
      });
    },
  });

  // Đi từ sảnh tới thang máy ở tầng 1, lên tầng 2 rồi đi ngược lại, lặp mãi
  const simulated = ({ findPath, start, lift }) => ({
    source: 'Giả lập',
    watch(onPosition) {
      const steps = [['1', start, lift], ['2', lift, start]].flatMap(([floor, from, to]) =>
        walk(findPath(floor, from, to) || [from, to]).map((at) => ({ floor, certainty: 1, at, accuracy: 3 })));
      let next = 0;
      setInterval(() => onPosition(steps[next++ % steps.length]), 700);
    },
  });

  // Chia đường gấp khúc thành các bước cách nhau khoảng 1,5 m
  function walk(points) {
    return points.slice(1).flatMap(([x, z], i) => {
      const [fromX, fromZ] = points[i];
      const count = Math.max(1, Math.round(Math.hypot(x - fromX, z - fromZ) / 1.5));
      return Array.from({ length: count }, (_, step) => {
        const part = (step + 1) / count;
        return [fromX + (x - fromX) * part, fromZ + (z - fromZ) * part];
      });
    });
  }

  document.getElementById('map').addEventListener('bim-ready', ({ detail }) => {
    const native = Boolean(window.cordova && typeof IA_API_KEY !== 'undefined');
    const provider = native ? indoorAtlas() : simulated(detail);
    const badge = document.querySelector('.sheet .badge');
    const note = document.querySelector('.sheet .muted');
    // Đường đi giả lập không liên quan tới nơi người dùng đã xác nhận nên không đem ra so
    let state = window.Here.startTracking(native ? window.Here.known()?.floor ?? null : null);
    let last = null;
    let floorShown = null;

    const ask = document.createElement('div');
    ask.className = 'ask';
    ask.setAttribute('role', 'alertdialog');
    ask.setAttribute('aria-labelledby', 'ask-floor');
    ask.hidden = true;
    ask.innerHTML = `<p id="ask-floor"></p><div class="row"><button type="button" class="primary grow" data-action="floor-yes">Đúng</button>
      <button type="button" class="grow" data-action="floor-no">Không phải</button></div>`;
    document.querySelector('.sheet h2').before(ask);   // tạm thay chỗ mục "Gần bạn" cho đến khi trả lời
    ask.addEventListener('click', (event) => {
      const action = event.target.closest('[data-action]')?.dataset.action;
      if (!action || state.asking === null) return;
      state = window.Here.answer(state, action === 'floor-yes');
      if (action === 'floor-yes' && native) {
        // Không có tọa độ thì chưa làm điểm xuất phát được, và chỗ cũ ở tầng khác cũng hết đúng
        if (last.at) window.Here.save({ floor: last.floor, at: last.at, source: 'sdk' });
        else window.Here.forget();
      }
      render();
    });

    function render() {
      const { floor, at, accuracy } = last;
      const onMap = floor !== null && floor in detail.floors;
      const followed = onMap && floor === state.shown;
      ask.hidden = state.asking === null;
      if (state.asking !== null) document.getElementById('ask-floor').textContent = `Bạn đang ở tầng ${state.asking} đúng không?`;

      if (floor !== null && !onMap) badge.textContent = `${provider.source} · Tầng ${floor}`;
      else if (state.shown !== null && floor !== null) badge.textContent = `${provider.source} · Tầng ${state.shown}`;
      else badge.textContent = `${provider.source} · Chưa rõ tầng`;

      if (floor === null || (floor === state.refused && !followed)) note.textContent = 'Quét mã QR gần nhất để biết bạn ở tầng nào';
      else if (onMap && !followed) note.textContent = `Có thể bạn đang ở tầng ${floor}, chưa chắc`;
      else note.textContent = `${Number.isFinite(accuracy) ? `Sai số khoảng ${Math.round(accuracy)} m` : 'Chưa rõ sai số'}${at && onMap ? '' : ' · chưa đặt được lên bản đồ'}`;

      if (!followed) return;
      // Chỉ đổi tầng trên bản đồ khi người dùng sang tầng khác, để họ vẫn xem được tầng khác
      if (state.shown !== floorShown) detail.showFloor(state.shown);
      floorShown = state.shown;
      if (at) detail.me?.moveTo(floor, at);
    }

    badge.textContent = `${provider.source}: đang tìm vị trí`;
    provider.watch((position) => {
      last = position;
      // Tầng không có trên bản đồ thì không hỏi, chỉ báo là chưa đặt được
      const known = position.floor !== null && position.floor in detail.floors;
      state = window.Here.track(state, { floor: known ? position.floor : null, certainty: position.certainty });
      render();
    });
  });
})();
