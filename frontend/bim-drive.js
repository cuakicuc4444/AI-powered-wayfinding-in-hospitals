/* Chia tuyến thành từng chặng, dùng chung cho chế độ camera (ar-indoor.js) và màn dẫn đường tự động.
   Chỉ dẫn được suy ra từ chính đường đi vẽ trên mô hình nên khớp với hình. */
window.planIndoorSteps = function ({ findPath, start, startFloor, lift, place: chosen }, target = chosen) {
  // Nơi lấy từ danh sách nói/gõ chưa có tọa độ thì tính lúc này
  const place = target.at ? target : target.locate();
  const arrival = `Đến ${place.door ? 'cửa ' : ''}${place.title || place.name}`;
  const distance = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

  // Douglas-Peucker: bỏ các khúc ngoằn ngoèo do đi trên lưới ô, chỉ giữ những chỗ rẽ thật
  function simplify(points, tolerance) {
    if (points.length < 3) return points;
    const [a, b] = [points[0], points[points.length - 1]];
    const span = distance(a, b) || 1;
    let far = 0;
    let worst = 0;
    for (let i = 1; i < points.length - 1; i += 1) {
      const off = Math.abs((b[0] - a[0]) * (a[1] - points[i][1]) - (a[0] - points[i][0]) * (b[1] - a[1])) / span;
      if (off > worst) { worst = off; far = i; }
    }
    if (worst <= tolerance) return [a, b];
    return [...simplify(points.slice(0, far + 1), tolerance).slice(0, -1), ...simplify(points.slice(far), tolerance)];
  }

  function turnAt(before, from, to) {
    const [ax, az] = [from[0] - before[0], from[1] - before[1]];
    const [bx, bz] = [to[0] - from[0], to[1] - from[1]];
    const angle = Math.atan2(az * bx - ax * bz, ax * bx + az * bz);
    if (Math.abs(angle) < Math.PI / 6) return ['straight', 'Đi thẳng'];
    return angle > 0 ? ['left', 'Rẽ trái'] : ['right', 'Rẽ phải'];
  }

  function legs(floor, from, to) {
    const raw = findPath(floor, from, to);
    const corners = simplify(raw, 1.6);
    return corners.slice(1).map((end, i) => {
      const [turn, text] = i ? turnAt(corners[i - 1], corners[i], end) : ['straight', 'Đi thẳng'];
      return { turn, text, floor, from: corners[i], to: end, meters: Math.round(distance(corners[i], end)),
        path: raw.slice(raw.indexOf(corners[i]), raw.indexOf(end) + 1) };
    });
  }

  // Cùng tầng thì đi thẳng tới, khác tầng thì qua thang máy
  const up = Number(place.floor) > Number(startFloor);
  const walk = place.floor === startFloor ? legs(startFloor, start, place.at) : [
    ...legs(startFloor, start, lift),
    { turn: up ? 'up' : 'down', text: `Đi thang máy A ${up ? 'lên' : 'xuống'} tầng ${place.floor}`, floor: startFloor, from: lift, to: lift },
    ...legs(place.floor, lift, place.at),
  ];
  return [...walk, { turn: 'arrive', text: arrival, floor: place.floor, from: place.at, to: place.at }];
};

window.tripOf = function (steps) {
  const meters = steps.reduce((sum, step) => sum + (step.meters || 0), 0);
  return { meters, minutes: Math.max(1, Math.round(meters / window.Prefs.pace / 60)) };
};
