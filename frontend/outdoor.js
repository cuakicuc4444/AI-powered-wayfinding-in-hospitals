/* Dẫn đường ngoài trời: tìm kiếm, chi tiết địa điểm, chỉ đường, đi từng chặng. Dữ liệu mẫu. */
(function () {
  const phone = document.querySelector('.phone');
  const ui = document.getElementById('ui');
  const { origin, places } = window.OUTDOOR;
  const HOSPITAL = 'benhvien';

  const fitPhone = () => { phone.style.zoom = Math.min(1, (window.innerHeight - 72) / 844); };
  window.addEventListener('resize', fitPhone);
  fitPhone();

  const icon = (path) => `<svg aria-hidden="true" viewBox="0 0 24 24">${path}</svg>`;
  const ICON = {
    search: icon('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>'),
    back: icon('<path d="M19 12H5M11 6l-6 6 6 6"/>'),
    close: icon('<path d="M6 6l12 12M18 6L6 18"/>'),
    clock: icon('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
    pin: icon('<path d="M12 21s7-6.5 7-12a7 7 0 10-14 0c0 5.5 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/>'),
    fill: icon('<path d="M17 17L7 7M7 15V7h8"/>'),
    route: icon('<path d="M12 2l10 10-10 10L2 12z"/><path d="M9 15v-3h6M13 9l3 3-3 3"/>'),
    start: icon('<path d="M12 3l7 18-7-4-7 4z"/>'),
    locate: icon('<circle cx="12" cy="12" r="4"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>'),
    layers: icon('<path d="M12 3l9 5-9 5-9-5zM3 13l9 5 9-5"/>'),
    share: icon('<path d="M12 15V3M8 7l4-4 4 4M5 12v9h14v-9"/>'),
    swap: icon('<path d="M8 20V4M4 8l4-4 4 4M16 4v16M12 16l4 4 4-4"/>'),
    building: icon('<path d="M4 21V4h11v17M15 9h5v12M2 21h20M8 8h3M8 12h3M8 16h3"/>'),
    hospital: icon('<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 8v8M8 12h8"/>'),
    car: icon('<path d="M4 16v-4l2-6h12l2 6v4zM4 12h16M7 16v3M17 16v3"/>'),
    moto: icon('<circle cx="5" cy="16" r="3.5"/><circle cx="19" cy="16" r="3.5"/><path d="M8.5 16H14l3-7h-3M9 11h5"/>'),
    bus: icon('<rect x="5" y="3" width="14" height="15" rx="3"/><path d="M5 11h14M8 18v3M16 18v3M8 14h.5M15.5 14h.5"/>'),
    bike: icon('<circle cx="6" cy="16" r="4"/><circle cx="18" cy="16" r="4"/><path d="M6 16l4-8h5l3 8M10 8l4 8H6M9 5h3"/>'),
    walk: icon('<circle cx="13" cy="4" r="2"/><path d="M12 8l-2 6 4 3v4M10 14l-3 7M12 8l4 4h3M12 8l-4 2v3"/>'),
    left: icon('<path d="M17 20V10a3 3 0 00-3-3H6M9 3L5 7l4 4"/>'),
    right: icon('<path d="M7 20V10a3 3 0 013-3h8M15 3l4 4-4 4"/>'),
    straight: icon('<path d="M12 20V5M6 11l6-6 6 6"/>'),
    roundabout: icon('<circle cx="12" cy="9" r="5"/><path d="M12 14v7M16 5l3-2"/>'),
    arrive: icon('<path d="M6 21V4h11l-2 4 2 4H6"/>'),
  };
  const KIND = { hospital: ['Bệnh viện', ICON.hospital], pharmacy: ['Nhà thuốc', ICON.hospital], parking: ['Bãi xe', ICON.car], school: ['Trường đại học', ICON.building],
    station: ['Nhà ga', ICON.bus], bus: ['Bến xe', ICON.bus], tv: ['Đài truyền hình', ICON.building], airport: ['Sân bay', ICON.pin] };
  const MODES = [['car', 'Ô tô', ICON.car], ['moto', 'Xe máy', ICON.moto], ['bus', 'Xe buýt', ICON.bus], ['bike', 'Xe đạp', ICON.bike], ['foot', 'Đi bộ', ICON.walk]];

  // Xe máy và xe buýt chưa có dữ liệu thật: ước tính từ tuyến ô tô
  function routesFor(place, mode) {
    const { car, bike, foot } = place.routes;
    if (mode === 'moto') return car.map((r) => ({ ...r, seconds: r.seconds * 0.9 }));
    if (mode === 'bus') return car.slice(0, 1).map((r) => ({ ...r, seconds: r.seconds * 1.8 + 540 }));
    return { car, bike, foot }[mode];
  }

  const minutes = (seconds) => {
    const total = Math.max(1, Math.round(seconds / 60));
    return total < 60 ? `${total} phút` : `${Math.floor(total / 60)} giờ ${total % 60} phút`;
  };
  const distance = (meters) => (meters < 1000 ? `${Math.round(meters / 10) * 10} m` : `${(meters / 1000).toFixed(1).replace('.', ',')} km`);
  const arrival = (seconds) => new Date(Date.now() + seconds * 1000).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  const plain = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gi, 'd').toLowerCase();
  const escape = (text) => text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const byId = (id) => places.find((place) => place.id === id);
  const away = (place) => distance(place.routes.car[0].meters);

  // Lịch sử tìm kiếm chỉ nằm trên máy người dùng
  const history = {
    read() { try { return JSON.parse(localStorage.getItem('history')) ?? ['vtv', 'ga']; } catch { return ['vtv', 'ga']; } },
    write(list) { try { localStorage.setItem('history', JSON.stringify(list)); } catch { /* trình duyệt chặn lưu trữ */ } },
    add(id) { this.write([id, ...this.read().filter((item) => item !== id)].slice(0, 5)); },
  };

  /* ---------- Bản đồ ---------- */
  let map = null;
  let ready = false;
  let pending = null;
  let tilted = true;   // nghiêng để thấy nhà dạng khối (hiện từ mức phóng 14)
  const pitch = () => (tilted ? 55 : 0);
  const markers = [];
  let meMarker = null;
  let walking = 0;        // vòng lặp mô phỏng đang đi
  let following = true;   // bản đồ bám theo người, tắt khi người dùng tự kéo
  if (window.maplibregl) {
    map = new maplibregl.Map({ container: 'map', style: 'https://tiles.openfreemap.org/styles/liberty', center: origin.at, zoom: 13.5, attributionControl: { compact: true }, preserveDrawingBuffer: true });
    map.on('load', () => { ready = true; if (pending) pending(); });
  } else {
    document.getElementById('map').textContent = 'Không tải được bản đồ. Hãy kiểm tra kết nối mạng.';
    document.getElementById('map').classList.add('map-error');
  }

  function addMarker(className, html, at, onClick) {
    const element = document.createElement(onClick ? 'button' : 'div');
    element.className = className;
    element.innerHTML = html;
    if (onClick) element.addEventListener('click', onClick);
    const marker = new maplibregl.Marker({ element }).setLngLat(at).addTo(map);
    markers.push(marker);
    if (className === 'me') meMarker = marker;
  }

  // Vẽ lại toàn bộ lớp đường và điểm theo màn đang xem
  function draw({ routes = [], selected = 0, pins = [], focus, padding, dashed, zoom, onPick, me = origin.at }) {
    if (!map) return;
    const run = () => {
      markers.splice(0).forEach((marker) => marker.remove());
      ['route-alt', 'route-case', 'route-main'].forEach((id) => { if (map.getLayer(id)) map.removeLayer(id); });
      if (map.getSource('routes')) map.removeSource('routes');
      if (routes.length) {
        map.addSource('routes', { type: 'geojson', data: { type: 'FeatureCollection', features: routes.map((route, index) => ({ type: 'Feature', properties: { main: index === selected }, geometry: { type: 'LineString', coordinates: route.line } })) } });
        const line = (id, main, color, width, dash) => map.addLayer({ id, type: 'line', source: 'routes', filter: ['==', ['get', 'main'], main], layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': color, 'line-width': width, ...(dash ? { 'line-dasharray': [0.2, 1.8] } : {}) } });
        line('route-alt', false, '#8fb3e8', 6);
        line('route-case', true, '#ffffff', 11);
        line('route-main', true, '#1558d6', 7, dashed);
        if (onPick && routes.length > 1) routes.forEach((route, index) => addMarker(index === selected ? 'bubble on' : 'bubble', minutes(route.seconds), route.line[Math.floor(route.line.length * (0.45 + index * 0.12))], () => onPick(index)));
      }
      addMarker('me', '', me);
      pins.forEach((place) => addMarker('pin', `${ICON.pin}<span>${place.name}</span>`, place.at, () => show('place', { id: place.id })));
      if (focus && focus.length > 1) {
        const bounds = focus.reduce((box, point) => box.extend(point), new maplibregl.LngLatBounds(focus[0], focus[0]));
        map.fitBounds(bounds, { padding, pitch: pitch(), duration: 600, maxZoom: 16 });
      } else if (focus) {
        map.easeTo({ center: focus[0], zoom: zoom || 15, pitch: pitch(), padding, duration: 600 });
      }
    };
    if (ready) run(); else pending = run;
  }

  const tiltButton = document.createElement('button');
  tiltButton.type = 'button';
  tiltButton.className = 'tool tilt';
  const labelTilt = () => { tiltButton.textContent = tilted ? '2D' : '3D'; tiltButton.setAttribute('aria-label', tilted ? 'Nhìn thẳng từ trên' : 'Nghiêng bản đồ'); };
  labelTilt();
  tiltButton.addEventListener('click', () => {
    tilted = !tilted;
    labelTilt();
    if (!map) return;
    // Khi bật 3D mà đang ở quá xa thì phóng gần lại để khối nhà hiện ra
    map.easeTo({ pitch: pitch(), zoom: tilted ? Math.max(map.getZoom(), 15.5) : map.getZoom(), duration: 500 });
  });
  phone.appendChild(tiltButton);

  // Toàn cảnh: nghiêng mạnh và xoay chậm quanh khu đang xem, chạm vào bản đồ để dừng
  const overviewButton = document.createElement('button');
  overviewButton.type = 'button';
  overviewButton.className = 'tool overview outdoor-overview';
  overviewButton.textContent = 'Toàn cảnh';
  overviewButton.setAttribute('aria-pressed', 'false');
  let spinning = 0;
  function stopOverview() {
    cancelAnimationFrame(spinning);
    spinning = 0;
    overviewButton.setAttribute('aria-pressed', 'false');
  }
  function spin() {
    map.setBearing(map.getBearing() + 0.12);
    spinning = requestAnimationFrame(spin);
  }
  overviewButton.addEventListener('click', () => {
    if (!map) return;
    if (spinning) { stopOverview(); map.easeTo({ bearing: 0, pitch: pitch(), duration: 500 }); return; }
    tilted = true;
    labelTilt();
    overviewButton.setAttribute('aria-pressed', 'true');
    map.easeTo({ zoom: 15.4, pitch: 60, duration: 900 });
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!still) spinning = setTimeout(spin, 950);
  });
  document.getElementById('map').addEventListener('pointerdown', () => { stopOverview(); following = false; });
  phone.appendChild(overviewButton);

  const spoken = places.map((place) => ({ id: place.id, name: place.name, keys: [place.name, KIND[place.kind][0]] }));

  function startAR({ id, mode = 'moto', step = 0 }, onClose) {
    if (!map) return;
    stopOverview();
    let target = id;
    const route = (found) => {
      target = found.id;
      const place = byId(target);
      const best = routesFor(place, mode)[0];
      const steps = best.steps.filter((s) => s.meters > 0 || s.turn === 'arrive');
      const stage = window.createOutdoorStage({ map, line: best.line, stops: steps.map((s) => s.at || place.at), car: mode === 'car' });
      return { steps, stage, speed: best.meters / best.seconds, place: `Đến ${place.name}` };
    };
    window.openAR({
      // Đang ở trang chủ, chưa chọn nơi nào thì hỏi trước
      ...(id ? route({ id }) : {}),
      start: step,
      destinations: { search: (text) => window.matchPlace(text, spoken), route, example: 'Nhà ga' },
      // Đã đổi nơi đến thì về màn dẫn đường của nơi mới
      onClose: (index) => (onClose && target === id ? onClose(index) : show('navigate', { id: target, mode, step: index })),
    });
  }

  // Đến nơi thì đi tiếp đúng phòng đã chọn, chưa chọn thì mời chọn
  function indoorLink() {
    const room = window.Places.chosen();
    const [href, text] = room ? ['M04b.html', `Vào trong, đi tiếp đến ${room.name}`] : ['M02a.html', 'Chọn phòng cần đến'];
    return `<a class="btn primary" href="${href}" style="min-height:56px">${ICON.building}${text}</a>`;
  }

  // Tự đi hết chặng hiện tại rồi chuyển chỉ dẫn, người dùng không phải bấm
  function walk(line, from, to, remaining) {
    const path = window.measureRoute(line);
    const start = path.alongOf(from);
    const end = path.alongOf(to);
    const duration = Math.min(12, Math.max(4, (end - start) / 60)) * 1000;
    let elapsed = 0;
    let last = null;
    following = true;
    const tick = (time) => {
      // Đang ở chế độ camera thì đứng chờ, cảnh 3D tự lo phần đi
      if (!phone.classList.contains('driving')) elapsed += last === null ? 0 : time - last;
      last = time;
      const share = Math.min(1, elapsed / duration);
      const here = path.pointAt(start + (end - start) * share);
      meMarker?.setLngLat(here);
      if (following && elapsed > 700) map.setCenter(here);
      remaining((1 - share) * (end - start));
      if (share < 1) walking = requestAnimationFrame(tick);
      else show('navigate', { ...current.params, step: (current.params.step || 0) + 1 });
    };
    walking = requestAnimationFrame(tick);
  }

  // Nút AR luôn thấy được; bấm STOP thì trở lại đúng màn đang xem
  const arButton = document.createElement('button');
  arButton.type = 'button';
  arButton.className = 'cam-entry outdoor-ar';
  arButton.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 8h4l2-3h4l2 3h4v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>';
  arButton.setAttribute('aria-label', 'Chỉ đường bằng camera');
  arButton.addEventListener('click', () => startAR(current.params, () => show(current.name, current.params)));
  phone.appendChild(arButton);

  /* ---------- Các màn ---------- */
  const nav = (current) => `<nav class="nav">${[['home', 'Khám phá', ICON.pin], ['search', 'Lịch sử', ICON.clock]]
    .map(([to, label, glyph]) => `<a href="#${to}" data-go="${to}"${to === current ? ' aria-current="page"' : ''}>${glyph}${label}</a>`).join('')}</nav>`;

  const screens = {
    home() {
      const chips = [['benhvien', 'Bệnh viện', ICON.hospital], ['nhathuoc', 'Nhà thuốc', ICON.hospital], ['baixe', 'Bãi xe', ICON.car], ['ga', 'Nhà ga', ICON.bus]]
        .map(([id, label, glyph]) => `<button type="button" data-go="place" data-id="${id}">${glyph}${label}</button>`).join('');
      const near = [HOSPITAL, 'nhathuoc', 'ga'].map(byId).map((place) => `<button type="button" data-go="place" data-id="${place.id}"><span class="tile teal">${KIND[place.kind][1]}</span>${place.name}<span class="muted">${away(place)}</span></button>`).join('');
      draw({ pins: places.filter((p) => ['benhvien', 'ga'].includes(p.id)), focus: [origin.at, byId(HOSPITAL).at], padding: { top: 190, bottom: 310, left: 50, right: 60 } });
      return `<div class="overlay-top">
        <button type="button" class="card search wide" data-go="search">${ICON.search}<span>Tìm kiếm ở đây</span></button>
        <div class="chips"><a class="chip-inside" href="M01b.html">${ICON.building}Trong tòa nhà</a>${chips}</div></div>
        <div class="controls right" style="bottom:300px">
          <button type="button" class="round" data-action="locate" aria-label="Vị trí của tôi">${ICON.locate}</button>
          <button type="button" class="fab" data-go="directions" data-id="${HOSPITAL}" aria-label="Chỉ đường">${ICON.route}</button></div>
        <div class="sheet"><div class="grip"></div><h1>Quanh bạn</h1><div class="near">${near}</div>${nav('home')}</div>`;
    },

    search() {
      draw({ focus: [origin.at], padding: {} });
      return `<div class="full">
        <div class="field">${'<button type="button" class="bare" data-go="home" aria-label="Quay lại">' + ICON.back + '</button>'}
          <input id="query" autocomplete="off" aria-label="Tìm địa điểm" placeholder="Tìm địa điểm">
          <button type="button" class="bare" data-action="clear" aria-label="Xóa nội dung">${ICON.close}</button></div>
        <ul class="results" id="results"></ul></div>`;
    },

    place({ id }) {
      const place = byId(id);
      history.add(id);
      const car = routesFor(place, 'moto')[0];
      draw({ pins: [place], focus: [place.at], padding: { top: 90, bottom: 330 }, zoom: 15.5 });
      const room = window.Places.chosen();
      const inside = id === HOSPITAL ? `<p class="row"><span class="grow">Phòng cần đến: <b>${room ? `${room.name} · Tầng ${room.floor}` : 'chưa chọn'}</b></span><a class="btn" href="M02a.html">${room ? 'Đổi' : 'Chọn'}</a></p>
        <a class="btn soft" href="M01b.html#building">${ICON.building}Xem bên trong (3D)</a>` : '';
      return `<div class="overlay-top"><div class="card row" style="padding:5px 8px">
          <button type="button" class="bare" data-go="search" aria-label="Quay lại">${ICON.back}</button><p class="grow" style="font-weight:800">${place.name}</p>
          <button type="button" class="bare" data-go="home" aria-label="Đóng">${ICON.close}</button></div></div>
        <div class="sheet"><div class="grip"></div>
          <h1>${place.name}</h1>
          <p class="muted">${KIND[place.kind][0]} · ${place.address}</p>
          <p class="row">${ICON.moto}<b>${minutes(car.seconds)}</b><span class="muted">${distance(car.meters)} bằng xe máy</span></p>
          <div class="row"><button type="button" class="primary grow" data-go="directions" data-id="${id}">${ICON.route}Đường đi</button>
            <button type="button" class="soft" data-go="navigate" data-id="${id}">${ICON.start}Bắt đầu</button>
            <button type="button" class="icon" data-action="share" aria-label="Chia sẻ">${ICON.share}</button></div>
          ${inside}<p class="muted" id="note" role="status"></p></div>`;
    },

    directions({ id, mode = 'moto', index = 0, swapped = false }) {
      const place = byId(id);
      const routes = routesFor(place, mode);
      const route = routes[index] || routes[0];
      draw({ routes, selected: index, pins: [place], focus: route.line, padding: { top: 170, bottom: 400, left: 40, right: 40 }, dashed: mode === 'foot',
        onPick: (next) => show('directions', { id, mode, index: next, swapped }) });
      const ends = [['dot', 'Vị trí của bạn'], ['flag', place.name]];
      if (swapped) ends.reverse();
      const tabs = MODES.map(([key, label, glyph]) => `<button type="button" role="tab" aria-selected="${key === mode}" data-mode="${key}">${glyph}<span>${minutes(routesFor(place, key)[0].seconds)}</span><em>${label}</em></button>`).join('');
      const note = { car: 'Chưa tính giao thông thực tế', moto: 'Ước tính từ tuyến ô tô', bike: 'Tuyến dành cho xe đạp', foot: 'Tuyến đi bộ', bus: 'Dữ liệu mẫu, chưa có lịch xe thật' }[mode];
      const bus = `<ul class="steps"><li><span class="tile teal">${ICON.walk}</span><span class="grow">Đi bộ đến trạm mẫu gần Hồ Gươm</span><span class="muted">5 phút</span></li>
        <li><span class="tile violet">${ICON.bus}</span><span class="grow">Xe buýt <b>Tuyến mẫu 01</b></span><span class="muted">[GIÁ VÉ]</span></li>
        <li><span class="tile orange">${ICON.walk}</span><span class="grow">Đi bộ đến ${place.name}</span><span class="muted">4 phút</span></li></ul>`;
      const steps = `<ul class="steps">${route.steps.filter((s) => s.meters > 0 || s.turn === 'arrive').map((s) => `<li><span class="tile teal">${ICON[s.turn]}</span><span class="grow">${escape(s.text)}</span><span class="muted">${s.meters ? distance(s.meters) : ''}</span></li>`).join('')}</ul>`;
      return `<div class="overlay-top"><div class="card row" style="padding:8px">
          <button type="button" class="bare" data-go="place" data-id="${id}" aria-label="Quay lại">${ICON.back}</button>
          <div class="grow ends">${ends.map(([cls, text]) => `<p><i class="${cls}"></i>${text}</p>`).join('')}</div>
          <button type="button" class="bare" data-action="swap" aria-label="Đổi điểm đi và đến">${ICON.swap}</button></div></div>
        <div class="sheet tall"><div class="grip"></div>
          <div class="tabs" role="tablist">${tabs}</div>
          <div class="row"><h1 class="grow" style="font-size:26px;color:#0f6e66">${minutes(route.seconds)} <span class="muted" style="font-size:16px">${distance(route.meters)}</span></h1>
            <span class="badge">${index === 0 ? 'Nhanh nhất' : 'Tuyến khác'}</span></div>
          <p class="muted">Đến nơi lúc ${arrival(route.seconds)} · ${note}</p>
          <div class="scroll">${mode === 'bus' ? bus : steps}</div>
          <div class="row">${swapped ? '<p class="muted grow">Chiều về chỉ để xem, chưa dẫn đường.</p>' : `<button type="button" class="primary grow" data-go="navigate" data-id="${id}" data-mode-start="${mode}">${ICON.start}Bắt đầu</button>`}
            <button type="button" class="soft" data-action="share">${ICON.share}Chia sẻ</button></div>
          <p class="muted" id="note" role="status"></p></div>`;
    },

    navigate({ id, mode = 'moto', step = 0 }) {
      const place = byId(id);
      const route = routesFor(place, mode)[0];
      const steps = route.steps.filter((s) => s.meters > 0 || s.turn === 'arrive');
      const current = steps[step];
      const done = current.turn === 'arrive' || step === steps.length - 1;
      const left = steps.slice(step).reduce((sum, s) => sum + s.meters, 0);
      const next = steps[step + 1];
      draw({ routes: [route], focus: [done ? place.at : current.at], zoom: 16.5, padding: { top: 190, bottom: 250 }, pins: [place], me: done ? place.at : current.at });
      const banner = `<div class="banner"><div class="row" style="gap:16px">${ICON[current.turn].replace('<svg ', '<svg class="big" ')}<div><strong>${escape(done ? 'Đã đến nơi' : current.text)}</strong><span style="font-size:17px;font-weight:700">${done ? place.name : distance(current.meters)}</span></div></div>
        ${next ? `<div class="next">${ICON[next.turn]}Sau đó: ${escape(next.text)}</div>` : ''}</div>`;
      const action = done
        ? (id === HOSPITAL ? indoorLink() : `<button type="button" class="primary" data-go="home">Xong</button>`)
        : `<p class="muted" role="status">Đang tự theo dõi vị trí (mô phỏng).</p>`;
      if (!done && map) {
        const after = left - current.meters;
        // Chờ màn mới vẽ xong rồi mới cho chấm chạy
        queueMicrotask(() => walk(route.line, current.at, next.at || place.at, (meters) => {
          ui.querySelector('.banner span').textContent = distance(meters);
          ui.querySelector('.sheet h1').textContent = `Còn ${minutes(route.seconds * ((after + meters) / route.meters))} · ${distance(after + meters)}`;
        }));
      }
      return `<div class="overlay-top">${banner}</div>
        <div class="sheet"><div class="grip"></div>
          <div class="row"><h1 class="grow">${done ? 'Hoàn thành' : `Còn ${minutes(route.seconds * (left / route.meters))} · ${distance(left)}`}</h1><span class="badge">Mô phỏng</span></div>
          <div class="progress"><i style="width:${Math.round(((step + 1) / steps.length) * 100)}%"></i></div>
          ${action}<div class="row"><button type="button" class="soft grow" data-action="ar">Xem bằng AR</button><button type="button" class="grow" data-go="directions" data-id="${id}">Kết thúc</button></div></div>`;
    },
  };

  let current = { name: 'home', params: {} };

  // Dòng ghi nguồn bản đồ phải luôn nằm ngay trên bảng dưới, không che nút
  function liftAttribution() {
    const corner = document.querySelector('.maplibregl-ctrl-bottom-right');
    if (corner) corner.style.bottom = `${ui.querySelector('.sheet')?.offsetHeight ?? 0}px`;
  }

  function show(name, params = {}) {
    cancelAnimationFrame(walking);
    current = { name, params };
    ui.innerHTML = screens[name](params);
    liftAttribution();
    tiltButton.hidden = name === 'search';
    overviewButton.hidden = name === 'search' || name === 'navigate';
    stopOverview();
    arButton.hidden = name === 'search';
    if (name === 'search') {
      const input = document.getElementById('query');
      input.addEventListener('input', () => listResults(input.value));
      listResults('');
      input.focus();
    }
  }

  // Chưa gõ: lịch sử rồi đến gợi ý. Đang gõ: lọc không phân biệt dấu.
  function listResults(query) {
    const recent = history.read().map(byId).filter(Boolean);
    const words = plain(query.trim());
    const found = words
      ? places.filter((place) => plain(`${place.name} ${place.address} ${KIND[place.kind][0]}`).includes(words))
      : [...recent, ...places.filter((place) => !recent.includes(place))];
    const rows = found.map((place, index) => `<li><button type="button" class="result" data-go="place" data-id="${place.id}">
        <span class="when">${recent.includes(place) ? ICON.clock : ICON.pin}<small>${away(place)}</small></span>
        <span class="grow"><b>${place.name}</b><small>${place.address}</small></span></button>
        <button type="button" class="bare" data-fill="${place.id}" aria-label="Điền tên ${place.name}">${ICON.fill}</button>
        ${index === 0 ? `<button type="button" class="soft quick" data-go="directions" data-id="${place.id}">${ICON.route}Đường đi</button>` : ''}</li>`).join('');
    const clear = !words && recent.length ? '<li class="clear"><button type="button" data-action="forget">Xóa lịch sử tìm kiếm</button></li>' : '';
    document.getElementById('results').innerHTML = found.length ? rows + clear : `<li class="empty">Không tìm thấy “${escape(query)}”. Hãy thử tên khác.</li>`;
  }

  ui.addEventListener('click', (event) => {
    const target = event.target.closest('[data-go], [data-action], [data-mode], [data-fill]');
    if (!target) return;
    const { go, id, action, mode, fill, modeStart } = target.dataset;
    const note = (text) => { document.getElementById('note').textContent = text; };
    if (go) { event.preventDefault(); show(go, id ? { id, ...(modeStart ? { mode: modeStart } : {}) } : {}); return; }
    if (mode) show('directions', { ...current.params, mode, index: 0 });
    if (fill) { const input = document.getElementById('query'); input.value = byId(fill).name; listResults(input.value); }
    if (action === 'clear') { const input = document.getElementById('query'); input.value = ''; input.focus(); listResults(''); }
    if (action === 'forget') { history.write([]); listResults(''); }
    if (action === 'swap') show('directions', { ...current.params, swapped: !current.params.swapped });
    if (action === 'ar') startAR(current.params);
    if (action === 'locate' && map) map.easeTo({ center: origin.at, zoom: 15.5 });
    if (action === 'share') window.sharePlace(byId(current.params.id).name, new URL(`#place,${current.params.id}`, window.location.href).href);
  });

  // Mở thẳng một màn: outdoor.html#directions,benhvien
  const [name, id] = window.location.hash.slice(1).split(',');
  show(screens[name] ? name : 'home', id && byId(id) ? { id } : {});
})();
