/* Chỉ đường trên hình camera trong tòa nhà: nhìn từ mắt người đi, mũi tên nằm trên sàn, bảng báo ở chỗ rẽ.
   Bật camera thì chỉ còn mũi tên vẽ trên hình thật; tắt camera thì thấy hành lang 3D của tòa nhà.
   Bước đi là MÔ PHỎNG: mũi tên chưa bám theo sàn và hướng máy thật. Có định vị thật thì thay phần tính `along`. */
window.createCameraStage = function (world, target) {
  const { THREE, scene, camera, labels, showFloor, onFrame, setInside, editor: { canvas } } = world;
  const WALK = 1.6;      // m/s
  const EYE = 1.6;       // m, độ cao máy khi cầm trước ngực
  const AHEAD = 2.5;     // m, nhìn trước chừng này để hướng quay mượt khi rẽ
  const GAP = 1.5;       // m giữa hai mũi tên
  const NEAR = 9;        // m, chỉ hiện biển phòng ở gần
  const gap = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const steps = window.planIndoorSteps(world, target);
  const { toward } = target?.locate ? target.locate() : target || world.place;   // điểm nhìn vào phòng khi đã tới cửa

  /* Các chặng đi bộ liền nhau trên một tầng nối thành một đường, mỗi chặng chiếm đoạn [from, to] tính bằng mét */
  const spans = [];
  let run = null;
  steps.forEach((step, i) => {
    if (step.path) {
      if (!run) run = { points: [step.path[0]], marks: [0] };
      const from = run.marks.at(-1);
      step.path.slice(1).forEach((point) => {
        run.marks.push(run.marks.at(-1) + gap(run.points.at(-1), point));
        run.points.push(point);
      });
      spans[i] = { run, from, to: run.marks.at(-1) };
      return;
    }
    // Chờ thang máy hoặc đã tới nơi: đứng yên ở cuối đường vừa đi
    const end = run ? run.marks.at(-1) : 0;
    spans[i] = { run: run || { points: [step.from], marks: [0] }, from: end, to: end };
    if (step.turn !== 'arrive') {
      step.to = steps[i + 1].floor;
      step.wait = `Tôi đã đến tầng ${step.to}`;   // nút dự phòng, chỉ hiện khi app không tự nhận ra tầng
      run = null;
    }
  });

  function pointAt({ points, marks }, along) {
    const i = marks.findIndex((mark) => mark > along);
    if (i < 1) return points[i === 0 ? 0 : points.length - 1];
    const share = (along - marks[i - 1]) / (marks[i] - marks[i - 1]);
    return points[i - 1].map((v, k) => v + (points[i][k] - v) * share);
  }
  const headingOf = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]);

  /* ---------- Mũi tên và bảng báo ---------- */
  const drawing = new THREE.Group();
  scene.add(drawing);
  const chevron = new THREE.Shape([[-0.5, -0.4], [0, 0.05], [0.5, -0.4], [0.5, -0.05], [0, 0.4], [-0.5, -0.05]].map(([x, y]) => new THREE.Vector2(x, y)));
  const flat = (color, scale, y, order) => {
    const item = new THREE.Mesh(new THREE.ShapeGeometry(chevron).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color, transparent: true, side: THREE.DoubleSide }));
    item.scale.set(scale, 1, scale);
    item.position.y = y;
    item.renderOrder = order;
    return item;
  };
  const arrows = Array.from({ length: 6 }, () => {
    const arrow = new THREE.Group();
    arrow.add(flat('#ffffff', 1.25, 0.08, 6), flat('#1463ff', 1, 0.1, 7));
    drawing.add(arrow);
    return arrow;
  });

  const boards = {};
  function board(turn) {
    if (boards[turn]) return boards[turn];
    const size = 256;
    const paper = document.createElement('canvas');
    paper.width = paper.height = size;
    const pen = paper.getContext('2d');
    pen.fillStyle = '#ffffff';
    pen.beginPath(); pen.arc(size / 2, size / 2, size / 2 - 2, 0, Math.PI * 2); pen.fill();
    pen.fillStyle = turn === 'arrive' ? '#0f6e66' : '#1463ff';
    pen.beginPath(); pen.arc(size / 2, size / 2, size / 2 - 14, 0, Math.PI * 2); pen.fill();
    pen.translate(size * 0.2, size * 0.2);
    pen.scale((size * 0.6) / 24, (size * 0.6) / 24);
    pen.strokeStyle = '#ffffff';
    pen.lineWidth = 3;
    pen.lineCap = pen.lineJoin = 'round';
    for (const [, path] of window.TURN_ICONS[turn].matchAll(/ d="([^"]+)"/g)) pen.stroke(new Path2D(path));
    const map = new THREE.CanvasTexture(paper);
    map.colorSpace = THREE.SRGBColorSpace;
    const item = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false }));
    item.renderOrder = 12;
    drawing.add(item);
    boards[turn] = item;
    return item;
  }

  /* ---------- Kéo ngang để nhìn quanh, thả tay thì quay về hướng đi ---------- */
  let look = 0;
  let drag = null;
  const listen = new AbortController();
  const on = (item, name, run) => item.addEventListener(name, run, { signal: listen.signal });
  on(canvas, 'pointerdown', (event) => { drag = event.clientX; });
  on(window, 'pointermove', (event) => {
    if (drag === null) return;
    look = Math.max(-2, Math.min(2, look + ((event.clientX - drag) / canvas.clientWidth) * 1.6));
    drag = event.clientX;
  });
  for (const name of ['pointerup', 'pointercancel']) on(window, name, () => { drag = null; });

  /* ---------- Đi ---------- */
  const background = scene.background;
  let index = 0;
  let along = 0;
  let last = null;
  let heading = null;
  let paused = false;
  let real = false;
  let arrived = () => {};
  let report = () => {};
  let riding = null;      // hàm ngừng chờ thang máy
  let onNewFloor = false; // app đã tự nhận ra tầng mới

  function move(next, done, progress = () => {}, lost = () => {}) {
    const step = steps[next];
    riding?.();
    riding = null;
    // Vào thang máy là rời tầng cũ; app tự nhận ra tầng mới, không được thì người dùng bấm xác nhận
    if (step.wait) {
      window.Here.forget();
      riding = window.Locator.onFloor(step.to, () => { onNewFloor = true; }, lost);
    } else if (next && steps[next - 1].wait) window.Here.save({ place: `${step.floor}-lift`, source: onNewFloor ? window.Locator.source : 'manual' });
    onNewFloor = false;
    if (!next || step.floor !== steps[index].floor) heading = null;
    index = next;
    along = spans[next].from;
    arrived = done;
    report = progress;
    showFloor(step.floor);
  }

  function frame(time) {
    const seconds = last === null ? 0 : Math.min(0.1, (time - last) / 1000);
    last = time;
    const step = steps[index];
    const { run: path, to } = spans[index];
    const end = path.marks.at(-1);
    if (!paused) along = Math.min(to, along + WALK * seconds);
    const [x, z] = pointAt(path, along);

    // Gần cuối đường thì giữ hướng đi cuối cùng
    const back = Math.min(along, Math.max(0, end - AHEAD));
    const facing = step.turn === 'arrive' && toward && gap([x, z], toward) > 0.1;
    const wanted = facing ? headingOf([x, z], toward) : end ? headingOf(pointAt(path, back), pointAt(path, back + AHEAD)) : heading ?? 0;
    heading ??= wanted;
    heading += Math.atan2(Math.sin(wanted - heading), Math.cos(wanted - heading)) * Math.min(1, seconds * 4);
    if (drag === null) look *= Math.max(0, 1 - seconds * 3);
    const view = heading + look;

    camera.clearViewOffset();
    camera.fov = 68;
    camera.near = 0.1;
    camera.position.set(x, EYE, z);
    camera.lookAt(x + Math.sin(view) * 4, EYE - 0.9, z + Math.cos(view) * 4);
    camera.updateProjectionMatrix();

    const first = Math.ceil((along + 1.8) / GAP) * GAP;
    arrows.forEach((arrow, i) => {
      const mark = first + i * GAP;
      arrow.visible = !step.wait && mark < end;
      if (!arrow.visible) return;
      const [ax, az] = pointAt(path, mark);
      arrow.position.set(ax, 0, az);
      arrow.rotation.y = headingOf(pointAt(path, mark - 0.4), pointAt(path, Math.min(end, mark + 0.4)));
      const opacity = 1 - i / (arrows.length + 1);
      arrow.children.forEach((item) => { item.material.opacity = opacity; });
    });

    // Bảng báo đứng ở chỗ sắp rẽ; đang chờ thang hoặc đã tới thì đứng ngay trước mặt
    const still = step.wait || step.turn === 'arrive';
    const sign = still ? step.turn : steps[index + 1].turn;
    const [bx, bz] = still ? [x + Math.sin(heading) * 2.6, z + Math.cos(heading) * 2.6] : pointAt(path, to);
    const far = gap([x, z], [bx, bz]);
    Object.entries(boards).forEach(([turn, item]) => { item.visible = turn === sign; });
    const shown = board(sign);
    shown.visible = still || (sign !== 'straight' && far > 0.8 && far < 14);
    shown.position.set(bx, 1.75, bz);
    shown.scale.setScalar(0.35 + far * 0.07);

    labels.forEach((sprite) => {
      const { tag, text, floor } = sprite.userData;
      const [dx, dz] = [sprite.position.x - x, sprite.position.z - z];
      sprite.visible = !tag && floor === step.floor && text !== 'Bạn ở đây' && Math.hypot(dx, dz) < NEAR && Math.hypot(dx, dz) > 1.2;
    });
    world.floors[step.floor].visible = !real;

    report(Math.max(0, to - along));
    // Hết chặng thì báo để sang chặng kế, mỗi chặng một lần. Thang máy thì chờ tới khi nhận ra tầng mới
    if (step.wait ? onNewFloor && !paused : along >= to) {
      const done = arrived;
      arrived = () => {};
      done();
    }
  }

  setInside(true);
  onFrame(frame);

  return {
    steps,
    move,
    pause(on) { paused = on; },
    showReal(on) { real = on; scene.background = on ? null : background; },
    close() {
      riding?.();
      listen.abort();
      drawing.removeFromParent();
      scene.background = background;
      setInside(false);
      onFrame(null);
    },
  };
};
