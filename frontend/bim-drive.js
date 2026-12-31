/* Chia tuyến thành từng chặng, dùng chung cho chế độ camera và màn dẫn đường tự động.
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

/* Cảnh dẫn đường trong nhà cho chế độ camera: máy quay đi sau lưng người dùng trên mô hình BIM.
   Chuyển động là mô phỏng. */
window.createIndoorStage = function (world, place) {
  const { THREE, camera, floors, labels, showFloor, onFrame } = world;
  const WALK = 3;        // m/s trên màn mô phỏng, nhanh hơn đi bộ thật cho dễ xem
  const NEAR = 18;       // chỉ hiện nhãn phòng ở gần
  const distance = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const steps = window.planIndoorSteps(world, place);

  // Người đi và dải đường luôn vẽ đè lên tường để không bị che
  const flat = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, opacity, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide });
  const onTop = (item, order) => { item.renderOrder = order; return item; };

  const avatar = new THREE.Group();
  const body = onTop(new THREE.Mesh(new THREE.CircleGeometry(0.75, 28), flat('#ffffff')), 8);
  body.rotation.x = -Math.PI / 2;
  const nose = onTop(new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.1, 3), flat('#1463ff')), 9);
  nose.rotation.x = Math.PI / 2;
  nose.scale.z = 0.2;
  avatar.add(body, nose);

  // Mỗi đoạn đi bộ một dải xanh; đoạn đã qua thì ẩn
  function ribbon({ from, to, floor }) {
    const item = onTop(new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1), flat('#1463ff', 0.55)), 7);
    item.rotation.order = 'YXZ';
    floors[floor].add(item);
    stretch(item, from, to);
    return item;
  }
  function stretch(item, from, to) {
    item.position.set((from[0] + to[0]) / 2, 0.45, (from[1] + to[1]) / 2);
    item.rotation.set(-Math.PI / 2, Math.atan2(to[0] - from[0], to[1] - from[1]), 0);
    item.scale.y = Math.max(0.01, distance(from, to));
  }
  const ribbons = steps.map((item) => (distance(item.from, item.to) ? ribbon(item) : null));

  let index = 0;
  let step = steps[0];
  let since = null;
  let heading = null;
  let arrived = () => {};

  function move(next, done) {
    ribbons.forEach((item, i) => {
      if (!item) return;
      item.visible = i >= next;
      stretch(item, steps[i].from, steps[i].to);
    });
    index = next;
    step = steps[next];
    since = null;
    arrived = done;
    showFloor(step.floor);
    floors[step.floor].add(avatar);
  }

  onFrame((time) => {
    const span = distance(step.from, step.to);
    since ??= time;
    const seconds = (time - since) / 1000;
    const t = span ? Math.min(1, seconds * (WALK / span)) : 1;
    const x = step.from[0] + (step.to[0] - step.from[0]) * t;
    const z = step.from[1] + (step.to[1] - step.from[1]) * t;
    const wanted = span ? Math.atan2(step.to[0] - step.from[0], step.to[1] - step.from[1]) : heading ?? 0;
    heading ??= wanted;
    heading += Math.atan2(Math.sin(wanted - heading), Math.cos(wanted - heading)) * 0.08;
    const [dx, dz] = [Math.sin(heading), Math.cos(heading)];

    avatar.position.set(x, 0.6, z);
    avatar.rotation.y = heading;
    if (ribbons[index]) stretch(ribbons[index], [x, z], step.to);

    camera.clearViewOffset();
    camera.fov = 55;
    camera.position.set(x - dx * 10, 11, z - dz * 10);
    camera.lookAt(x + dx * 5, 0.5, z + dz * 5);
    camera.updateProjectionMatrix();
    labels.forEach((sprite) => {
      const { tag, text } = sprite.userData;
      sprite.visible = !tag && text !== 'Bạn ở đây' && Math.hypot(sprite.position.x - x, sprite.position.z - z) < NEAR;
    });

    // Đi hết đoạn (hoặc chờ thang máy xong) thì báo để sang đoạn kế, mỗi đoạn một lần
    if (t === 1 && seconds > (span ? span / WALK : 2.5)) {
      const done = arrived;
      arrived = () => {};
      done();
    }
  });

  // Gỡ người đi và dải đường cũ trước khi dựng tuyến khác
  const close = () => [avatar, ...ribbons].forEach((item) => item?.removeFromParent());

  return { steps, move, close };
};
