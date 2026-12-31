/* Cảnh dẫn đường ngoài trời cho chế độ camera: máy quay đi sau xe trên bản đồ có nhà dạng khối.
   Vị trí là mô phỏng dọc theo tuyến, chưa dùng GPS. */
/* Đo dọc tuyến: khoảng cách cộng dồn, điểm ở một quãng đường, quãng ứng với một điểm */
window.measureRoute = function (line) {
  const metres = (a, b) => Math.hypot((b[0] - a[0]) * 111320 * Math.cos((a[1] * Math.PI) / 180), (b[1] - a[1]) * 110540);
  const run = line.reduce((list, point, i) => [...list, i ? list[i - 1] + metres(line[i - 1], point) : 0], []);
  const total = run[run.length - 1];
  const nearest = (point) => line.reduce((best, p, i) => (metres(p, point) < metres(line[best], point) ? i : best), 0);
  const alongOf = (point) => run[nearest(point)];

  function pointAt(along) {
    const i = Math.max(1, run.findIndex((value) => value >= Math.min(along, total)));
    const t = (Math.min(along, total) - run[i - 1]) / (run[i] - run[i - 1] || 1);
    return [line[i - 1][0] + (line[i][0] - line[i - 1][0]) * t, line[i - 1][1] + (line[i][1] - line[i - 1][1]) * t];
  }
  return { run, total, pointAt, alongOf };
};

window.createOutdoorStage = function ({ map, line, stops, car }) {
  const { run, total, pointAt, alongOf } = window.measureRoute(line);
  const marks = stops.map(alongOf);
  const bearing = (a, b) => (Math.atan2((b[0] - a[0]) * Math.cos((a[1] * Math.PI) / 180), b[1] - a[1]) * 180) / Math.PI;
  const slice = (from, to) => [pointAt(from), ...line.filter((_, i) => run[i] > from && run[i] < to), pointAt(to)];
  const geo = (coordinates) => ({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates } });

  const element = document.createElement('div');
  element.className = 'ar-avatar';
  element.innerHTML = car
    ? '<svg aria-hidden="true" viewBox="0 0 40 70"><rect x="5" y="3" width="30" height="64" rx="13" fill="#e9edf0" stroke="#55636b" stroke-width="2"/><path d="M10 22q10-6 20 0l-2 9H12zM12 49h16l2 8q-10 4-20 0z" fill="#3a4a55"/></svg>'
    : '<svg aria-hidden="true" viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" fill="#fff"/><path d="M20 7l10 24-10-6-10 6z" fill="#1463ff"/></svg>';

  let avatar = null;
  let frame = 0;
  let index = 0;
  let since = null;
  let turn = null;
  let arrived = () => {};

  function setup() {
    map.setMaxPitch(75);
    map.addSource('ar-route', { type: 'geojson', data: geo(line) });
    map.addSource('ar-ahead', { type: 'geojson', data: geo(line.slice(0, 2)) });
    const layout = { 'line-join': 'round', 'line-cap': 'round' };
    map.addLayer({ id: 'ar-route', type: 'line', source: 'ar-route', layout, paint: { 'line-color': '#1558d6', 'line-width': 6 } });
    map.addLayer({ id: 'ar-ahead', type: 'line', source: 'ar-ahead', layout, paint: { 'line-color': '#1463ff', 'line-width': 30, 'line-opacity': 0.5 } });
    avatar = new maplibregl.Marker({ element, rotationAlignment: 'map', pitchAlignment: 'map' }).setLngLat(line[0]).addTo(map);
    frame = requestAnimationFrame(tick);
  }

  function tick(time) {
    since ??= time;
    const from = marks[index];
    const to = marks[index + 1] ?? total;
    const speed = Math.max(14, (to - from) / 25);   // đoạn dài thì chạy nhanh hơn
    const along = Math.min(to, from + ((time - since) / 1000) * speed);
    const here = pointAt(along);
    const wanted = along < total - 1 ? bearing(here, pointAt(along + 25)) : turn ?? 0;
    turn ??= wanted;
    turn += (((wanted - turn + 540) % 360) - 180) * 0.08;
    avatar.setLngLat(here).setRotation(turn);
    map.getSource('ar-ahead').setData(geo(slice(along, Math.min(total, along + 70))));
    map.jumpTo({ center: here, bearing: turn, pitch: 70, zoom: 18, padding: { top: 340, bottom: 0, left: 0, right: 0 } });
    if (to > from && along === to) {
      const done = arrived;
      arrived = () => {};
      done();
    }
    frame = requestAnimationFrame(tick);
  }

  let closed = false;
  if (map.getSource('composite') || map.loaded()) setup();
  else map.once('idle', () => { if (!closed) setup(); });

  return {
    move(next, done) { index = next; since = null; arrived = done; },
    close() {
      closed = true;
      cancelAnimationFrame(frame);
      avatar?.remove();
      ['ar-ahead', 'ar-route'].forEach((id) => {
        if (map.getLayer(id)) map.removeLayer(id);
        if (map.getSource(id)) map.removeSource(id);
      });
      map.jumpTo({ bearing: 0, pitch: 0, padding: { top: 0, bottom: 0, left: 0, right: 0 } });
    },
  };
};
