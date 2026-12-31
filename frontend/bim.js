/* Bản đồ trong nhà dùng chung cho mọi màn, dựng từ mô hình BIM (bim-data.js).
   Tầng 3–6 là bản sao của tầng 2; tên phòng và thang máy là dữ liệu mẫu gán thêm. */
(async function () {
  const host = document.getElementById('map');
  const screen = host.closest('.phone') || document.body;
  const phone = screen !== document.body;
  const fitPhone = () => { if (phone) screen.style.zoom = Math.min(1, (window.innerHeight - 72) / 844); };
  window.addEventListener('resize', fitPhone);
  fitPhone();

  let THREE, OrbitControls;
  try {
    THREE = await import('https://cdn.jsdelivr.net/npm/three@0.160.0/+esm');
    ({ OrbitControls } = await import('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/controls/OrbitControls.js/+esm'));
  } catch {
    host.textContent = 'Không tải được thư viện 3D. Hãy kiểm tra kết nối mạng.';
    host.classList.add('map-error');
    return;
  }

  const mode = host.dataset.mode;
  const layers = (host.dataset.show || '').split(' ');
  const inset = { top: Number(host.dataset.top || 0), bottom: Number(host.dataset.bottom || 0) };
  const LEVELS = ['1', '2', '3', '4', '5', '6'];
  const STOREY = 4.57;
  const GAP = { building: 17, route: 40 };   // khoảng tách tầng để nhìn được bên trong
  const COLOR = { user: '#1463ff', teal: '#0f6e66', blue: '#2457a6', violet: '#6b4fbb', brown: '#8a6d3b', orange: '#b45f06', purple: '#8a3f97', red: '#c0392b', green: '#4d7c2a' };

  /* ---------- Vị trí phòng: lấy chỗ thật trong BIM, tên theo chức năng từng tầng ---------- */
  const roomsOf = (floor) => window.BIM.rooms.filter((room) => room.floor === floor).sort((a, b) => b.area - a.area);
  const taken = [];
  function spot(floor, pattern) {
    const free = (room) => taken.every(([f, x, z]) => f !== floor || Math.hypot(room.at[0] - x, room.at[1] - z) > 10);
    const rooms = roomsOf(floor);
    const room = rooms.find((item) => pattern.test(item.name) && free(item)) || rooms.find(free) || rooms[0];
    taken.push([floor, ...room.at]);
    return room.at;
  }
  const lobby = spot('1', /^CENTRAL WAITING/);
  const START = [lobby[0] + 3, lobby[1] + 3];
  const STAIR = spot('1', /^STAIR/);
  const LIFT = spot('1', /^STAIR|ELEC/);
  const FIRST = [['1-reception', spot('1', /RECEPTION/), 'teal'], ['1-exam', spot('1', /PHYSICAL EXAM/), 'blue'],
    ['1-lab', spot('1', /^LAB$|SPECIMEN COLL/), 'purple'], ['1-toilet', spot('1', /TOILET/), 'blue']]
    .map(([id, at, color]) => [window.Places.byId(id).name, at, color, id]);
  const SLOTS = [spot('2', /PHYSICAL EXAM|CONSULT/), spot('2', /RADIOGRAPHIC|X-RAY/), spot('2', /TOILET/), spot('2', /WAITING/)];
  const ZONE = (key) => window.Places.ZONES[key];
  const LAB = FIRST[2][1];
  const XRAY = SLOTS[1];

  /* ---------- Tìm đường A* trên lưới ô của mặt bằng ---------- */
  const bytes = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0)).buffer;
  const unpack = (part) => ({ position: Float32Array.from(new Int16Array(bytes(part.position)), (v) => v / 100), index: new Uint32Array(bytes(part.index)) });
  const parts = window.BIM.parts.filter((part) => part.floor !== 'roof').map((part) => ({ ...part, ...unpack(part) }));
  const CELL = 0.3;
  const [W, D] = window.BIM.size;
  const cols = Math.ceil(W / CELL) + 8;
  const rows = Math.ceil(D / CELL) + 8;
  const toCell = ([x, z]) => [Math.round(x / CELL + cols / 2), Math.round(z / CELL + rows / 2)];
  const toWorld = (c, r) => [(c - cols / 2) * CELL, (r - rows / 2) * CELL];

  // `cut`: chỉ lấy lát cắt ở độ cao đó (mét). Tường cắt ngang người thì lỗ cửa hiện đúng chỗ,
  // còn chiếu cả bức tường xuống sàn thì mảng tường phía trên cửa che mất lỗ.
  function mask(floor, kind, width, cut) {
    const canvas = document.createElement('canvas');
    canvas.width = cols;
    canvas.height = rows;
    const pen = canvas.getContext('2d', { willReadFrequently: true });
    pen.fillStyle = pen.strokeStyle = '#000';
    pen.lineWidth = width;
    pen.translate(0.5, 0.5);   // tâm ô nằm ở số nguyên (xem toCell), còn tâm điểm ảnh ở nửa
    const toPen = ([x, , z]) => [x / CELL + cols / 2, z / CELL + rows / 2];
    for (const part of parts.filter((item) => item.floor === floor && item.kind === kind)) {
      for (let i = 0; i < part.index.length; i += 3) {
        let shape = [0, 1, 2].map((k) => part.position.subarray(part.index[i + k] * 3, part.index[i + k] * 3 + 3));
        if (cut !== undefined) {
          shape = shape.flatMap((a, k) => {
            const b = shape[(k + 1) % 3];
            if ((a[1] < cut) === (b[1] < cut)) return [];
            const t = (cut - a[1]) / (b[1] - a[1]);
            return [[a[0] + (b[0] - a[0]) * t, cut, a[2] + (b[2] - a[2]) * t]];
          });
          if (!shape.length) continue;
        }
        pen.beginPath();
        shape.forEach((point) => pen.lineTo(...toPen(point)));
        if (cut === undefined) {
          pen.closePath();
          pen.fill();
        }
        if (width) pen.stroke();
      }
    }
    const data = pen.getImageData(0, 0, cols, rows).data;
    return (i) => data[i * 4 + 3] > 100;
  }

  const grids = {};
  const doorways = {};   // ô nằm trong lỗ cửa, theo tầng
  const CHEST = 1.2;
  const WALL = 300;
  // Giá mỗi ô: đi trong phòng rẻ, sát tường (dưới khoảng 0,6 m) đắt hơn, ngoài nhà đắt, xuyên tường rất đắt nên đường đi giữa lối và qua cửa
  function grid(floor) {
    if (grids[floor]) return grids[floor];
    const source = floor === '1' ? '1' : '2';
    const [inside, wall, beside, door] = [mask(source, 'room', 0), mask(source, 'wall', 1, CHEST), mask(source, 'wall', 4, CHEST), mask(source, 'door', 1)];
    doorways[floor] = (i) => door(i) && !wall(i);
    grids[floor] = Float32Array.from({ length: cols * rows }, (_, i) => (wall(i) ? WALL : door(i) ? 1 : !inside(i) ? 12 : beside(i) ? 4 : 1));
    return grids[floor];
  }

  // Giữa hai ô có đi thẳng được không, tức là không chạm tường
  function clear(cost, [ac, ar], [bc, br]) {
    const n = Math.ceil(Math.hypot(bc - ac, br - ar) * 4);
    for (let i = 1; i < n; i += 1) if (cost[Math.round(ar + ((br - ar) * i) / n) * cols + Math.round(ac + ((bc - ac) * i) / n)] >= WALL) return false;
    return true;
  }

  function findPath(floor, from, to, blocked) {
    const cost = grid(floor).slice();
    if (blocked) {
      const [bc, br] = toCell(blocked);
      for (let r = br - 9; r <= br + 9; r += 1) for (let c = bc - 9; c <= bc + 9; c += 1) if (Math.hypot(c - bc, r - br) <= 9) cost[r * cols + c] = 2000;
    }
    const [sc, sr] = toCell(from);
    const [tc, tr] = toCell(to);
    const start = sr * cols + sc;
    const goal = tr * cols + tc;
    const best = new Float64Array(cols * rows).fill(Infinity);
    const done = new Uint8Array(cols * rows);
    const parent = new Int32Array(cols * rows).fill(-1);
    const heap = [[0, start]];
    best[start] = 0;
    const swap = (a, b) => { [heap[a], heap[b]] = [heap[b], heap[a]]; };
    const push = (item) => { heap.push(item); for (let i = heap.length - 1; i && heap[(i - 1) >> 1][0] > heap[i][0]; i = (i - 1) >> 1) swap(i, (i - 1) >> 1); };
    const pop = () => {
      const top = heap[0];
      const last = heap.pop();
      if (heap.length) {
        heap[0] = last;
        for (let i = 0; ;) {
          let next = i * 2 + 1;
          if (next >= heap.length) break;
          if (next + 1 < heap.length && heap[next + 1][0] < heap[next][0]) next += 1;
          if (heap[i][0] <= heap[next][0]) break;
          swap(i, next);
          i = next;
        }
      }
      return top;
    };
    const STEPS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.41], [1, -1, 1.41], [-1, 1, 1.41], [-1, -1, 1.41]];
    while (heap.length) {
      const [, here] = pop();
      if (here === goal) break;
      if (done[here]) continue;
      done[here] = 1;
      const c = here % cols;
      const r = (here - c) / cols;
      for (const [dc, dr, length] of STEPS) {
        const nc = c + dc;
        const nr = r + dr;
        if (nc < 0 || nr < 0 || nc >= cols || nr >= rows) continue;
        const next = nr * cols + nc;
        const score = best[here] + length * cost[next];
        if (score >= best[next]) continue;
        best[next] = score;
        parent[next] = here;
        push([score + Math.hypot(nc - tc, nr - tr), next]);
      }
    }
    const cells = [];
    for (let i = goal; i >= 0; i = parent[i]) cells.unshift([i % cols, (i - (i % cols)) / cols]);
    // Bớt điểm cho đường gọn, nhưng không nối tắt qua góc tường
    const turns = [cells[0]];
    for (let i = 1, kept = 0; i < cells.length; i += 1) {
      if (i < cells.length - 1 && i - kept < 4 && clear(cost, cells[kept], cells[i + 1])) continue;
      turns.push(cells[i]);
      kept = i;
    }
    return turns.map(([c, r]) => toWorld(c, r));
  }

  /* ---------- Cảnh 3D ---------- */
  const STYLE = { room: ['#f3f1e8'], slab: ['#cfd9d5'], wall: ['#fbfaf6'], stair: ['#b9a98a'], rail: ['#5a6670'], glass: ['#8fc7ea', 0.35], frame: ['#7d8d97'],
    door: ['#c9a27b'], furniture: ['#5d8f86'], fixture: ['#9db4d6'], ceiling: ['#ffffff', 0.3] };
  // Cắt thấp các phần đứng để nhìn thấy đường đi bên trong; bật "Trần" thì trả về chiều cao thật
  const CUTAWAY = ['wall', 'door', 'glass', 'frame'];
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#dfeee9');
  const camera = new THREE.PerspectiveCamera(32, 1, 1, 1200);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.maxPolarAngle = Math.PI * 0.42;
  scene.add(new THREE.HemisphereLight('#ffffff', '#8fa8a0', 2));
  const sun = new THREE.DirectionalLight('#fff4e0', 1.3);
  sun.position.set(30, 60, 20);
  scene.add(sun);

  const materials = {};
  const paint = (color, opacity = 1) => (materials[color + opacity] ||= new THREE.MeshStandardMaterial({ color, opacity, transparent: opacity < 1, depthWrite: opacity === 1, flatShading: true, side: THREE.DoubleSide }));
  function partMesh(part) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(part.position, 3));
    geometry.setIndex(new THREE.BufferAttribute(part.index, 1));
    const item = new THREE.Mesh(geometry, paint(...STYLE[part.kind]));
    item.userData.kind = part.kind;
    return item;
  }

  // Hình gốc của tầng 2 nằm ở độ cao STOREY; đưa về mốc 0 để co chiều cao tường được từ chân tường
  parts.filter((part) => part.floor === '2').forEach((part) => {
    for (let i = 1; i < part.position.length; i += 3) part.position[i] -= STOREY;
  });
  const storeyGroup = (source) => {
    const group = new THREE.Group();
    const content = new THREE.Group();
    parts.filter((part) => part.floor === source).forEach((part) => content.add(partMesh(part)));
    group.add(content);
    return group;
  };
  const floors = { 1: storeyGroup('1') };
  const second = storeyGroup('2');
  for (const key of LEVELS.slice(1)) floors[key] = key === '2' ? second : second.clone();
  // Cầu thang của tầng 1 lặp lại ở các tầng giữa để thang đi suốt
  for (const key of LEVELS.slice(1, -1)) floors[1].children[0].children.filter((item) => item.userData.kind === 'stair').forEach((item) => floors[key].add(item.clone()));
  Object.values(floors).forEach((group) => scene.add(group));

  const labels = [];
  function label(floor, text, accent, [x, z], options = {}) {
    const canvas = document.createElement('canvas');
    const drawn = window.translate?.(text) ?? text;
    const pen = canvas.getContext('2d');
    const font = '800 30px Nunito, system-ui, sans-serif';
    pen.font = font;
    canvas.width = Math.ceil(pen.measureText(drawn).width) + 40;
    canvas.height = 56;
    pen.fillStyle = options.strong ? accent : '#ffffff';
    pen.beginPath();
    pen.roundRect(2, 2, canvas.width - 4, 52, 26);
    pen.fill();
    pen.font = font;
    pen.textBaseline = 'middle';
    pen.fillStyle = options.strong ? '#ffffff' : accent;
    pen.fillText(drawn, 20, 30);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, depthTest: false, sizeAttenuation: false }));
    sprite.position.set(x, options.y ?? 2.8, z);
    sprite.renderOrder = 10;
    if (options.above) { sprite.center.set(0.5, -0.45); sprite.renderOrder = 12; }   // nhãn nằm ngay trên chấm định vị
    sprite.userData = { width: canvas.width / 2.5, height: canvas.height / 2.5, tag: options.tag || false, mine: options.mine, floor, text };
    labels.push(sprite);
    floors[floor].add(sprite);
  }

  /* ---------- Gắn vị trí cho danh mục nơi đến ---------- */
  const doorPoints = ['1', '2'].map((floor) => parts.filter((part) => part.floor === floor && part.kind === 'door')
    .flatMap((part) => Array.from({ length: part.position.length / 3 }, (_, i) => [part.position[i * 3], part.position[i * 3 + 2]])));

  function half(floor, zone) {
    const rooms = roomsOf(floor === '1' ? '1' : '2');
    const inside = rooms.filter((item) => (zone === 'A' ? item.at[0] < 0 : item.at[0] >= 0));
    return (inside.find((item) => /WAITING|CORRIDOR/.test(item.name)) || inside[0] || rooms[0]).at;
  }
  // Lối ra: cửa nằm xa tâm tòa nhà nhất
  const exitAt = () => doorPoints[0].reduce((best, p) => (Math.hypot(...p) > Math.hypot(...best) ? p : best));

  function centre(place) {
    const [, slot] = place.id.split('-');
    if (place.kind === 'zone') return half(place.floor, place.zone);
    if (place.kind === 'floor') return place.floor === '1' ? lobby : SLOTS[3];
    if (slot === 'lift') return LIFT;
    if (slot === 'lobby') return START;
    if (slot === 'exit') return exitAt();
    return place.floor === '1' ? FIRST.find((room) => room[3] === place.id)[1] : SLOTS[Number(slot.slice(1))];
  }

  // Tuyến dừng trước lỗ cửa cuối cùng đi qua khoảng 1 m; `toward` là lỗ cửa đó, để biết nhìn về đâu khi tới nơi
  function doorOf(place, inside) {
    const path = findPath(place.floor, place.floor === '1' ? START : LIFT, inside);
    const cost = grid(place.floor);
    const STEP = 0.15;
    const back = [];   // đi ngược từ giữa phòng ra, mỗi bước 0,15 m
    for (let i = path.length - 1; i > 0; i -= 1) {
      const [a, b] = [path[i], path[i - 1]];
      const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / STEP);
      for (let k = 0; k < n; k += 1) back.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
    }
    const isDoor = (point) => { const [c, r] = toCell(point); return doorways[place.floor](r * cols + c); };
    const first = back.slice(0, 10 / STEP).findIndex(isDoor);
    if (first < 0) return { at: inside };
    let last = first;
    while (last + 1 < back.length && isDoor(back[last + 1])) last += 1;
    const toward = back[Math.round((first + last) / 2)];
    let stop = last;
    while (stop + 1 < back.length && stop - last < 1 / STEP && clear(cost, toCell(back[stop + 1]), toCell(toward))) stop += 1;
    return { at: back[stop], toward };
  }

  const located = new Map();
  function locate(place) {
    if (!located.has(place.id)) located.set(place.id, place.door ? doorOf(place, centre(place)) : { at: centre(place) });
    return { ...place, ...located.get(place.id) };
  }
  const goal = locate(window.Places.current());

  // Điểm xuất phát: nơi người dùng đã xác nhận; chưa có thì tạm lấy sảnh chính
  const fix = !['home', 'place', 'preview', 'guide', 'detour', 'drive'].includes(mode) ? null
    : host.dataset.here === 'asking' ? window.Here?.asking() : window.Here?.known();
  const origin = !fix ? { floor: '1', at: START } : fix.place ? locate(window.Places.byId(fix.place)) : fix;
  const sameFloor = goal.floor === origin.floor;
  const here = mode === 'arrived' ? { floor: goal.floor, at: goal.at } : { floor: origin.floor, at: origin.at };
  // Màn dẫn đường tự mô phỏng vị trí nên luôn có chỗ đứng rõ ràng
  const exact = Boolean(fix) || ['arrived', 'guide', 'detour', 'preview-lab'].includes(mode);
  const knowsUser = !['admin', 'drive'].includes(mode);
  FIRST.forEach(([name, at, color]) => label('1', name, COLOR[color], at, { y: at === LAB ? 20 : 2.8 }));
  for (const key of LEVELS.slice(1)) SLOTS.forEach((at, i) => label(key, window.Places.byId(`${key}-s${i}`).name, COLOR[['blue', 'orange', 'blue', 'teal'][i]], at));
  for (const key of LEVELS) {
    label(key, 'Thang bộ', COLOR.brown, STAIR);
    label(key, 'Thang máy A', COLOR.violet, LIFT, { y: 4.4 });
    label(key, `Tầng ${key} · ${ZONE(key)}`, COLOR.teal, [0, D / 2], { tag: true, mine: false });
    if (knowsUser) label(key, `Tầng ${key} · Bạn ở đây`, COLOR.user, [0, D / 2], { tag: true, strong: true, mine: true });
  }

  const sphere = (floor, color, [x, z], radius = 0.9) => {
    const item = new THREE.Mesh(new THREE.SphereGeometry(radius, 20, 14), new THREE.MeshBasicMaterial({ color }));
    item.position.set(x, 1.2, z);
    floors[floor].add(item);
    return item;
  };
  /* Chấm định vị kiểu Google Maps: vòng sai số nhấp nháy, quạt chỉ hướng và chấm xanh viền trắng */
  let halo = null;
  let userFloor = knowsUser && exact ? here.floor : null;   // tầng có nhãn "Bạn ở đây" khi xem cả tòa
  let me = null;
  function locationDot(floor, [x, z], accuracy) {
    const flat = (geometry, opacity) => {
      const item = new THREE.Mesh(geometry.rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: COLOR.user, opacity, transparent: true, depthTest: false, side: THREE.DoubleSide }));
      item.position.set(x, 0.6, z);
      item.renderOrder = 8;
      floors[floor].add(item);
      return item;
    };
    halo = flat(new THREE.CircleGeometry(accuracy, 48), 0.18);
    const facing = Math.atan2(-(LIFT[1] - z), LIFT[0] - x);   // quay mặt về phía thang máy
    const cone = flat(new THREE.CircleGeometry(accuracy * 1.5, 24, facing - Math.PI / 7, (Math.PI * 2) / 7), 0.28);

    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 64;
    const pen = canvas.getContext('2d');
    pen.shadowColor = 'rgba(0,0,0,.35)';
    pen.shadowBlur = 8;
    for (const [radius, color] of [[24, '#ffffff'], [17, COLOR.user]]) {
      pen.fillStyle = color;
      pen.beginPath();
      pen.arc(32, 32, radius, 0, Math.PI * 2);
      pen.fill();
      pen.shadowColor = 'transparent';
    }
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    const dot = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false, sizeAttenuation: false }));
    dot.position.set(x, 0.8, z);
    dot.renderOrder = 11;
    dot.userData = { width: 28, height: 28, tag: false, floor, text: 'Bạn ở đây' };
    labels.push(dot);
    floors[floor].add(dot);

    // Màn dẫn đường tự động dời chấm, quạt hướng và nhãn đi theo người dùng
    const parts = [halo, cone, dot];
    me = {
      parts,
      moveTo(key, [px, pz], toward) {
        for (const item of parts) {
          item.position.x = px;
          item.position.z = pz;
          if (item.userData.floor !== undefined) item.userData.floor = key;
          if (item.parent !== floors[key]) floors[key].add(item);
        }
        if (userFloor !== key) { userFloor = key; showLabels(); }
        if (toward) cone.rotation.y = Math.atan2(-(toward[1] - pz), toward[0] - px) - facing;
      },
    };
  }
  if (knowsUser) {
    locationDot(here.floor, here.at, exact ? 3.5 : 7);   // chưa quét mã QR thì sai số lớn hơn
    if (exact) {
      label(here.floor, 'Bạn ở đây', COLOR.user, here.at, { strong: true, y: 0.8, above: true });
      me.parts.push(labels[labels.length - 1]);
    }
  }

  // Giếng thang máy trong suốt chạy suốt tòa nhà
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1, 2.4), paint(COLOR.violet, 0.35));
  shaft.position.set(LIFT[0], 0, LIFT[1]);
  scene.add(shaft);

  const movers = [];
  function tube(floor, points, color = '#0f9f8f', radius = 0.35, animated = true) {
    const vectors = points.map(([x, z]) => new THREE.Vector3(x, 0.7, z));
    const curve = new THREE.CurvePath();
    for (let i = 1; i < vectors.length; i += 1) curve.add(new THREE.LineCurve3(vectors[i - 1], vectors[i]));
    floors[floor].add(new THREE.Mesh(new THREE.TubeGeometry(curve, vectors.length * 6, radius, 8), new THREE.MeshBasicMaterial({ color })));
    if (!animated) return;
    for (let i = 0; i < 10; i += 1) {
      const bead = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
      floors[floor].add(bead);
      movers.push({ bead, curve, offset: i / 10 });
    }
  }
  function cross(floor, [x, z]) {
    for (const angle of [Math.PI / 4, -Math.PI / 4]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(5, 0.5, 0.7), new THREE.MeshBasicMaterial({ color: COLOR.red }));
      bar.position.set(x, 1.4, z);
      bar.rotation.y = angle;
      floors[floor].add(bar);
    }
    label(floor, 'Lối đóng', COLOR.red, [x, z], { strong: true, y: 4 });
  }

  const meters = (points) => Math.round(points.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - points[i][0], p[1] - points[i][1]), 0));
  const routes = [];
  const add = (floor, points) => {
    if (points.length < 2) return;   // đang đứng ngay tại đích của chặng
    routes.push({ floor, meters: meters(points) });
    tube(floor, points);
  };
  const middle = (points) => points[Math.floor(points.length / 2)];
  const blockAt = () => middle(findPath('1', START, LIFT));
  const firstLeg = (closed) => findPath(origin.floor, origin.at, sameFloor ? goal.at : LIFT, closed);
  const toGoal = (closed) => {
    add(origin.floor, firstLeg(closed));
    if (!sameFloor) add(goal.floor, findPath(goal.floor, LIFT, goal.at));
  };
  if (mode === 'preview' || mode === 'guide') toGoal();
  if (mode === 'detour') { const closed = middle(firstLeg()); toGoal(closed); cross(origin.floor, closed); }
  if (mode === 'preview-lab') add('1', findPath('1', START, LAB));
  if (layers.includes('route')) add('2', findPath('2', LIFT, XRAY));
  if (layers.includes('closed')) cross('1', blockAt());
  if (layers.includes('point')) { sphere('1', COLOR.user, START); label('1', 'Sảnh chính', COLOR.user, START, { strong: true, y: 4 }); }
  if (layers.includes('assets')) {
    sphere('1', COLOR.violet, START);
    label('1', 'Xe lăn 03', COLOR.violet, START, { strong: true, y: 4 });
    sphere('2', COLOR.violet, SLOTS[0]);
  }
  if (layers.includes('graph')) {
    for (const floor of LEVELS.slice(0, 2)) {
      const from = floor === '1' ? START : LIFT;
      for (const to of floor === '1' ? [LIFT, ...FIRST.map((room) => room[1])] : SLOTS) {
        tube(floor, findPath(floor, from, to), COLOR.user, 0.18, false);
        sphere(floor, COLOR.teal, to, 0.6);
      }
    }
  }
  host.dataset.meters = routes.map((item) => `${item.floor}:${item.meters}`).join(' ');

  const chosen = [goal.floor, goal.at];
  const target = { preview: chosen, guide: chosen, detour: chosen, place: chosen, 'preview-lab': ['1', LAB] }[mode];
  let pin = null;
  if (target) {
    pin = new THREE.Group();
    const red = new THREE.MeshBasicMaterial({ color: '#e5484d' });
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.8, 2, 20), red);
    tip.rotation.x = Math.PI;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.9, 20, 14), red);
    head.position.y = 1.4;
    pin.add(tip, head);
    pin.position.set(target[1][0], 6, target[1][1]);
    floors[target[0]].add(pin);
  }

  /* ---------- Chế độ xem ---------- */
  const initial = () => (mode === 'preview' ? 'route' : mode === 'place' || mode === 'arrived' ? goal.floor : host.dataset.floor || here.floor);
  const wanted = window.location.hash.slice(1).split(',');
  let shown = wanted.find((item) => item === 'building' || LEVELS.includes(item)) || initial();
  let view = '3d';
  let showCeiling = wanted.includes('ceiling');
  let inside = false;   // nhìn từ mắt người đi trong hành lang (ar-indoor.js)

  const bar = screen.querySelector('.floorbar');
  if (bar) {
    const items = [...(mode === 'preview' ? [['route', 'Tuyến']] : []), ['building', 'Tòa'], ...LEVELS.map((key) => [key, key])];
    bar.innerHTML = items.map(([key, name]) => `<button type="button" data-floor="${key}" aria-label="${LEVELS.includes(key) ? `Tầng ${key}` : name}">${name}</button>`).join('');
  }

  const span = () => (shown === 'building' ? GAP.building * (LEVELS.length - 1) + STOREY : shown === 'route' && !sameFloor ? GAP.route + STOREY : 0);

  // Lùi máy quay cho đến khi phần đang xem nằm trong vùng không bị thanh tìm kiếm và bảng dưới che
  function frame() {
    const width = host.clientWidth;
    const height = host.clientHeight;
    const top = span();
    const center = new THREE.Vector3(0, top / 2, 0);
    const azimuth = view === '3d' ? -1.2 : -Math.PI / 2;
    const polar = view !== '3d' ? 0.001 : shown === 'building' ? 1.12 : shown === 'route' ? 1 : 0.75;
    const direction = new THREE.Vector3(Math.sin(polar) * Math.sin(azimuth), Math.cos(polar), Math.sin(polar) * Math.cos(azimuth));
    const shift = (inset.bottom - inset.top) / height;
    camera.aspect = width / height;
    camera.setViewOffset(width, height, 0, (inset.bottom - inset.top) / 2, width, height);
    for (let distance = 40; distance < 900; distance += 4) {
      camera.position.copy(center).addScaledVector(direction, distance);
      camera.lookAt(center);
      camera.updateMatrixWorld();
      camera.updateProjectionMatrix();
      const fits = [-W / 2, W / 2].every((x) => [0, top].every((y) => [-D / 2, D / 2].every((z) => {
        const p = new THREE.Vector3(x, y, z).project(camera);
        return Math.abs(p.x) < (shown === 'building' ? 0.72 : 0.82) && Math.abs(p.y - shift) < (height - inset.top - inset.bottom) / height;
      })));
      if (fits) break;
    }
    controls.target.copy(center);
    controls.update();
  }

  function showLabels() {
    labels.forEach((sprite) => {
      const { tag, mine, floor, text } = sprite.userData;
      sprite.visible = shown === 'building' ? tag && mine === (floor === userFloor)
        : !tag && (shown !== 'route' || /Bạn ở đây|Thang máy/.test(text ?? '') || text === goal.name || floor === here.floor);
    });
  }

  function update() {
    const upper = Number(goal.floor) > Number(origin.floor) ? goal.floor : origin.floor;
    LEVELS.forEach((key, i) => {
      floors[key].visible = shown === 'building' || shown === key || (shown === 'route' && (key === origin.floor || key === goal.floor));
      floors[key].position.y = shown === 'building' ? i * GAP.building : shown === 'route' && !sameFloor && key === upper ? GAP.route : 0;
      floors[key].traverse((item) => {
        if (item.userData.kind === 'ceiling') item.visible = showCeiling || inside;
        if (item.userData.kind === 'door') item.visible = !inside;   // cửa mở sẵn để đi xuyên qua
        if (CUTAWAY.includes(item.userData.kind)) item.scale.y = showCeiling || inside ? 1 : 0.3;
      });
    });
    const tall = span() || STOREY;
    shaft.visible = shown === 'building' || shown === 'route';
    shaft.scale.y = tall;
    shaft.position.y = tall / 2;
    showLabels();
    screen.querySelectorAll('[data-floor]:not(#map)').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.floor === shown)));
    screen.querySelectorAll('[data-action="ceiling"]').forEach((button) => button.setAttribute('aria-pressed', String(showCeiling)));
    frame();
  }

  function resize() {
    renderer.setSize(host.clientWidth, host.clientHeight);
    const unit = (2 * Math.tan((camera.fov * Math.PI) / 360)) / host.clientHeight;
    labels.forEach((sprite) => sprite.scale.set(sprite.userData.width * unit, sprite.userData.height * unit, 1));
    frame();
  }

  let overview = null;
  const setOverview = (on) => {
    controls.autoRotate = on && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    controls.autoRotateSpeed = 1.2;
    overview?.setAttribute('aria-pressed', String(on));
  };
  if (phone && mode !== 'drive') {
    overview = document.createElement('button');
    overview.type = 'button';
    overview.className = 'tool overview';
    overview.style.cssText = `top:${inset.top + 28}px;width:auto;padding:0 12px`;
    overview.textContent = 'Toàn cảnh';
    overview.setAttribute('aria-pressed', 'false');
    overview.addEventListener('click', () => {
      const on = overview.getAttribute('aria-pressed') !== 'true';
      shown = on ? 'building' : initial();
      update();
      setOverview(on);
    });
    screen.appendChild(overview);
  }
  if (phone) {
    // Giấy phép CC BY 4.0 yêu cầu ghi nguồn và nêu thay đổi ngay nơi hiển thị
    const credit = document.createElement('a');
    credit.className = 'bim-credit';
    credit.href = 'https://github.com/buildingsmart-community/Community-Sample-Test-Files';
    credit.textContent = 'Mô hình: BSI 2020, CC BY 4.0, đã chỉnh sửa';
    credit.style.top = `${inset.top}px`;
    screen.appendChild(credit);
  }

  screen.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    const { floor, view: nextView, action } = button.dataset;
    if (floor) { shown = floor; setOverview(false); update(); }
    if (nextView) {
      view = nextView;
      screen.querySelectorAll('[data-view]').forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
      frame();
    }
    if (action === 'ceiling') { showCeiling = !showCeiling; update(); }
    if (action === 'recenter') frame();
  });
  host.addEventListener('pointerdown', () => setOverview(false));

  await document.fonts.ready;
  update();
  resize();
  window.addEventListener('resize', resize);
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  let drive = null;   // chế độ camera tự điều khiển máy quay
  renderer.setAnimationLoop((time) => {
    const seconds = still.matches ? 0 : time / 1000;
    movers.forEach(({ bead, curve, offset }) => bead.position.copy(curve.getPointAt((offset + seconds * 0.12) % 1)));
    if (pin) pin.position.y = 6 + 0.5 * Math.sin(seconds * 3);
    halo?.scale.setScalar(1 + 0.18 * Math.sin(seconds * 2.5));
    if (drive) drive(time);
    else controls.update();
    renderer.render(scene, camera);
  });
  // Hình vẽ tay luôn đè lên tường để không bị che
  function add3d(floor, geometry, color, opacity) {
    const item = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color, opacity, transparent: true, depthTest: false, side: THREE.DoubleSide }));
    item.renderOrder = 6;
    floors[floor].add(item);
    return () => item.removeFromParent();
  }

  /* Cho màn sửa bản đồ: lấy tọa độ tại chỗ bấm và gắn điểm có nhãn */
  const editor = {
    canvas: renderer.domElement,
    pick(pointer) {
      if (!LEVELS.includes(shown)) return null;
      const box = renderer.domElement.getBoundingClientRect();
      const ray = new THREE.Raycaster();
      ray.setFromCamera(new THREE.Vector2(((pointer.clientX - box.left) / box.width) * 2 - 1, 1 - ((pointer.clientY - box.top) / box.height) * 2), camera);
      const hit = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -(floors[shown].position.y + 0.2)), new THREE.Vector3());
      return hit && Math.abs(hit.x) <= W / 2 && Math.abs(hit.z) <= D / 2 ? { floor: shown, at: [hit.x, hit.z] } : null;
    },
    mark(floor, at, text, color = COLOR.red) {
      const dot = sphere(floor, color, at, 0.7);
      if (!text) return () => dot.removeFromParent();
      label(floor, text, color, at, { strong: true, y: 3.6 });
      const sprite = labels[labels.length - 1];
      const unit = (2 * Math.tan((camera.fov * Math.PI) / 360)) / host.clientHeight;
      sprite.scale.set(sprite.userData.width * unit, sprite.userData.height * unit, 1);
      sprite.visible = shown === floor;
      return () => {
        dot.removeFromParent();
        sprite.removeFromParent();
        labels.splice(labels.indexOf(sprite), 1);
      };
    },
    line(floor, points, color) {
      const [from, to] = points.map(([x, z]) => new THREE.Vector3(x, 1.1, z));
      return add3d(floor, new THREE.TubeGeometry(new THREE.LineCurve3(from, to), 1, 0.3, 8), color, 1);
    },
    area(floor, [ax, az], [bx, bz], color) {
      const plane = new THREE.PlaneGeometry(Math.abs(bx - ax), Math.abs(bz - az)).rotateX(-Math.PI / 2).translate((ax + bx) / 2, 0.9, (az + bz) / 2);
      return add3d(floor, plane, color, 0.45);
    },
    arrow(floor, [ax, az], [bx, bz], color) {
      const cone = new THREE.ConeGeometry(0.8, 1.8, 12).rotateX(Math.PI / 2).rotateY(Math.atan2(bx - ax, bz - az)).translate((ax + bx) / 2, 1.1, (az + bz) / 2);
      return add3d(floor, cone, color, 1);
    },
  };

  {
    host.dispatchEvent(new CustomEvent('bim-ready', { detail: {
      editor, THREE, scene, camera, floors, labels, findPath, start: origin.at, startFloor: origin.floor, known: Boolean(fix), lift: LIFT, goal: goal.at, place: goal, me,
      // Vị trí của mỗi nơi chỉ tính khi được dùng tới
      places: window.Places.all.map((item) => ({ ...item, name: item.kind === 'floor' ? item.name : `${item.name} · Tầng ${item.floor}`, title: item.name, locate: () => locate(item) })),
      setInside: (on) => { inside = on; update(); },
      showFloor: (key) => { shown = key; update(); },
      onFrame: (callback) => { drive = callback; },
    } }));
  }
})();
