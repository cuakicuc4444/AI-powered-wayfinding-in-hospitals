/* Màn đo ngoài thực địa: xem vị trí IndoorAtlas trả về, ghi nhật ký và ghi các điểm kiểm tra.
   Nhật ký chỉ nằm trên máy (localStorage "medinav-log"), đọc ra bằng cáp USB để tính sai số và phát lại. */
(function () {
  const LOG = 'medinav-log';
  const byId = (id) => document.getElementById(id);
  const show = (id, value) => { byId(id).textContent = value ?? '–'; };
  const read = () => { try { return JSON.parse(localStorage.getItem(LOG)) || { fixes: [], marks: [] }; } catch { return { fixes: [], marks: [] }; } };
  let log = read();
  let startedAt = 0;
  let last = null;
  let dirty = false;

  function render() {
    show('count', log.fixes.length);
    byId('marks').replaceChildren(...log.marks.map((mark) => {
      const item = document.createElement('li');
      item.textContent = `${mark.name}: tầng ${mark.fix.floor ?? '?'}, ${mark.fix.point ? mark.fix.point.map((v) => v.toFixed(1)).join(' ; ') + ' m' : 'chưa có mặt bằng'}`;
      return item;
    }));
  }

  function save() {
    if (!dirty) return;
    dirty = false;
    try { localStorage.setItem(LOG, JSON.stringify(log)); } catch { show('status', 'Bộ nhớ nhật ký đã đầy. Hãy chép nhật ký ra máy tính rồi xóa.'); }
  }

  function onPosition(position) {
    const { coords, floorPlan, floorCertainty } = position;
    // Gốc ở góc trên bên trái ảnh mặt bằng, tính bằng mét
    const pixel = floorPlan?.coordinateToPoint(coords.latitude, coords.longitude);
    const point = pixel ? [pixel.x * floorPlan.pixelsToMeters, pixel.y * floorPlan.pixelsToMeters] : null;
    last = { t: Date.now(), floor: coords.floor ?? null, certainty: floorCertainty ?? null, accuracy: coords.accuracy ?? null,
      heading: coords.heading ?? null, latitude: coords.latitude, longitude: coords.longitude, plan: floorPlan?.name ?? null, point };
    if (byId('firstFix').textContent === '–') show('firstFix', `${Math.round((last.t - startedAt) / 1000)} giây`);
    log.fixes.push(last);
    dirty = true;
    show('status', 'Đang định vị.');
    show('floor', last.floor);
    show('floorCertainty', last.certainty?.toFixed(2));
    show('accuracy', last.accuracy === null ? null : `${last.accuracy.toFixed(1)} m`);
    show('point', point?.map((v) => v.toFixed(1)).join(' ; '));
    show('floorPlan', last.plan);
    show('count', log.fixes.length);
    byId('mark').disabled = false;
  }

  // Plugin gửi một đối tượng khi trạng thái đổi, nhưng gửi (mã, chuỗi) khi có lỗi bên trong
  function onStatus(status, message) {
    if (typeof status === 'object') show('status', { AVAILABLE: 'Dịch vụ sẵn sàng.', LIMITED: 'Tín hiệu yếu, định vị hạn chế.' }[status.name] || `Dịch vụ chưa dùng được: ${status.message || status.name}`);
    else show('status', `Lỗi: ${message}. Nếu vừa từ chối quyền Vị trí hoặc Thiết bị ở gần, hãy bật lại trong Cài đặt rồi mở lại app.`);
  }

  function running(on) {
    byId('start').disabled = on;
    byId('stop').disabled = !on;
    if (!on) byId('mark').disabled = true;
  }

  byId('start').addEventListener('click', () => {
    startedAt = Date.now();
    show('firstFix', null);
    show('status', 'Đang tìm vị trí, hãy đi vài bước…');
    running(true);
    window.IndoorAtlas.onStatusChanged(onStatus); // clearWatch xóa callback này nên phải gắn lại mỗi lần bắt đầu
    window.IndoorAtlas.watchPosition(onPosition);
  });
  byId('stop').addEventListener('click', () => {
    window.IndoorAtlas.clearWatch();
    show('status', 'Đã dừng.');
    running(false);
    save();
  });
  byId('mark').addEventListener('click', () => {
    log.marks.push({ t: Date.now(), name: byId('mark-name').value.trim() || `Điểm ${log.marks.length + 1}`, fix: last });
    byId('mark-name').value = '';
    dirty = true;
    save();
    render();
  });
  byId('clear').addEventListener('click', () => {
    if (!window.confirm('Xóa toàn bộ nhật ký và các điểm đã ghi?')) return;
    log = { fixes: [], marks: [] };
    dirty = true;
    save();
    render();
  });
  setInterval(save, 5000);
  document.addEventListener('pause', save);

  document.addEventListener('deviceready', () => {
    if (typeof IA_API_KEY === 'undefined') { show('status', 'Chưa có khóa IndoorAtlas (js/api-keys.js), xem mobile/README.md.'); return; }
    show('status', 'Sẵn sàng.');
    window.IndoorAtlas.onStatusChanged(onStatus);
    window.IndoorAtlas.initialize({ apiKey: IA_API_KEY });
    running(false);
  });
  render();
})();
