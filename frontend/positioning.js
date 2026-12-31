/* Chấm vị trí trên màn bản đồ, tự chạy theo nguồn ở locator.js và tự lưu làm điểm xuất phát.
   Tầng tự đổi khi đủ chắc; mãi không chắc mới hỏi (POS-02, here.js). Trên web thì đi giả lập để trình diễn. */
(function () {
  // Đi từ sảnh tới thang máy ở tầng 1, lên tầng 2 rồi đi ngược lại, lặp mãi
  function simulate({ findPath, start, lift }, onPosition) {
    const steps = [['1', start, lift], ['2', lift, start]].flatMap(([floor, from, to]) =>
      walk(findPath(floor, from, to) || [from, to]).map((at) => ({ floor, certainty: 1, at, accuracy: 3 })));
    let next = 0;
    setInterval(() => onPosition(steps[next++ % steps.length]), 700);
  }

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
    const { native, off, source, label } = window.Locator;
    const title = document.querySelector('.sheet h1');
    const badge = document.querySelector('.sheet .badge');
    const note = document.querySelector('.sheet .muted');
    let state = window.Here.startTracking(native ? window.Here.known()?.floor ?? null : null);
    // Vị trí giả lập không được đè lên nơi người dùng đã quét mã hoặc chọn
    const mayKeep = native || [undefined, 'sim'].includes(window.Here.known()?.source);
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
      keep();
      render();
    });

    // Lưu vị trí đang theo làm điểm xuất phát, người dùng không phải bấm gì
    function keep() {
      if (!mayKeep || last.floor === null || last.floor !== state.shown) return;
      if (last.at) window.Here.save({ floor: last.floor, at: last.at, source });
      // Không có tọa độ thì chưa làm điểm xuất phát được, và chỗ cũ ở tầng khác cũng hết đúng
      else if (window.Here.known() && window.Here.known().floor !== last.floor) window.Here.forget();
    }

    function render() {
      const { floor, at, accuracy } = last;
      const onMap = floor !== null && floor in detail.floors;
      const followed = onMap && floor === state.shown;
      ask.hidden = state.asking === null;
      if (state.asking !== null) document.getElementById('ask-floor').textContent = `Bạn đang ở tầng ${state.asking} đúng không?`;

      if (floor !== null && !onMap) badge.textContent = `${label} · Tầng ${floor}`;
      else if (state.shown !== null && floor !== null) badge.textContent = `${label} · Tầng ${state.shown}`;
      else badge.textContent = `${label} · Chưa rõ tầng`;

      if (floor === null || (floor === state.refused && !followed)) note.textContent = 'Quét mã QR gần nhất để biết bạn ở tầng nào';
      else if (onMap && !followed) note.textContent = `Có thể bạn đang ở tầng ${floor}, chưa chắc`;
      else note.textContent = `${Number.isFinite(accuracy) ? `Sai số khoảng ${Math.round(accuracy)} m` : 'Chưa rõ sai số'}${at && onMap ? '' : ' · chưa đặt được lên bản đồ'}`;

      title.textContent = followed && at ? 'Đã xác định vị trí của bạn' : 'Quét mã QR gần nhất';
      if (!followed) return;
      // Chỉ đổi tầng trên bản đồ khi người dùng sang tầng khác, để họ vẫn xem được tầng khác
      if (state.shown !== floorShown) detail.showFloor(state.shown);
      floorShown = state.shown;
      if (at) detail.me?.moveTo(floor, at);
    }

    badge.textContent = `${label}: đang tìm vị trí`;
    if (off) {
      badge.textContent = 'Chưa rõ vị trí';
      note.textContent = 'Quét mã QR gần nhất để biết bạn ở tầng nào';
      return;
    }
    const watch = native ? window.Locator.listen : (onPosition) => simulate(detail, onPosition);
    watch((position) => {
      last = position;
      // Tầng không có trên bản đồ thì không hỏi, chỉ báo là chưa đặt được
      const known = position.floor !== null && position.floor in detail.floors;
      state = window.Here.track(state, { floor: known ? position.floor : null, certainty: position.certainty, time: Date.now() });
      keep();
      render();
    });
  });
})();
