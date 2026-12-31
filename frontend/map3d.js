/* Bản đồ 3D cho các màn hình mẫu. Dữ liệu tòa nhà là dữ liệu giả. */
(async function () {
  const host = document.getElementById('map');
  const screen = host.closest('.phone') || document.body;

  // Thu nhỏ khung điện thoại cho vừa chiều cao cửa sổ
  const fitPhone = () => { if (screen !== document.body) screen.style.zoom = Math.min(1, (window.innerHeight - 72) / 844); };
  window.addEventListener('resize', fitPhone);
  fitPhone();

  let THREE, OrbitControls;
  try {
    THREE = await import('https://cdn.jsdelivr.net/npm/three@0.160.0/+esm');
    ({ OrbitControls } = await import('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/controls/OrbitControls.js/+esm'));
  } catch (error) {
    host.textContent = 'Không tải được thư viện 3D. Hãy kiểm tra kết nối mạng.';
    host.classList.add('map-error');
    return;
  }

  const mode = host.dataset.mode;
  const inset = { top: Number(host.dataset.top || 0), bottom: Number(host.dataset.bottom || 0) };
  const ROUTE_GAP = 34;   // khoảng tách hai tầng khi xem tuyến
  const STOREY = 11;      // chiều cao một tầng khi xem cả tòa nhà
  const LEVELS = ['B1', '1', '2', '3', '4', '5'];
  // Khi xem cả hai tầng chỉ giữ các nhãn nằm trên tuyến để khỏi chồng chữ
  const ON_ROUTE = /Bạn ở đây|X-quang|Thang máy/;
  const IN_BUILDING = /^Tầng|Mái/;

  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#dfeee9');
  const camera = new THREE.PerspectiveCamera(32, 1, 1, 600);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.maxPolarAngle = Math.PI * 0.42;

  scene.add(new THREE.HemisphereLight('#ffffff', '#9fb8b0', 1.9));
  const sun = new THREE.DirectionalLight('#fff4e0', 1.6);
  sun.position.set(24, 42, 18);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40 });
  scene.add(sun);

  const materials = {};
  const paint = (color) => (materials[color] ||= new THREE.MeshStandardMaterial({ color, roughness: 0.85 }));

  function mesh(parent, geometry, color, x, y, z) {
    const item = new THREE.Mesh(geometry, paint(color));
    item.position.set(x, y, z);
    item.castShadow = item.receiveShadow = true;
    parent.add(item);
    return item;
  }
  const box = (parent, w, h, d, color, x, y, z) => mesh(parent, new THREE.BoxGeometry(w, h, d), color, x, y + h / 2, z);
  const cylinder = (parent, r, h, color, x, y, z) => mesh(parent, new THREE.CylinderGeometry(r, r, h, 24), color, x, y + h / 2, z);

  // Nhãn luôn quay về người xem, cỡ cố định trên màn hình
  const labels = [];
  function label(parent, text, accent, x, y, z, strong) {
    const canvas = document.createElement('canvas');
    const pen = canvas.getContext('2d');
    const font = '800 30px Nunito, system-ui, sans-serif';
    pen.font = font;
    canvas.width = Math.ceil(pen.measureText(text).width) + 66;
    canvas.height = 58;
    pen.fillStyle = strong ? accent : '#ffffff';
    pen.beginPath();
    pen.roundRect(2, 2, canvas.width - 4, 54, 27);
    pen.fill();
    pen.fillStyle = strong ? '#ffffff' : accent;
    pen.beginPath();
    pen.arc(27, 29, 10, 0, Math.PI * 2);
    pen.fill();
    pen.font = font;
    pen.textBaseline = 'middle';
    pen.fillStyle = strong ? '#ffffff' : '#1f2d2b';
    pen.fillText(text, 46, 31);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, depthTest: false, sizeAttenuation: false }));
    sprite.position.set(x, y, z);
    sprite.renderOrder = 10;
    sprite.userData.pixels = { width: canvas.width / 2.3, height: canvas.height / 2.3 };
    sprite.userData.onRoute = ON_ROUTE.test(text) && !/^Tầng/.test(text);
    sprite.userData.inBuilding = IN_BUILDING.test(text);
    sprite.userData.floorTag = /^Tầng/.test(text);
    labels.push(sprite);
    parent.add(sprite);
  }

  function person(parent, x, z, color) {
    cylinder(parent, 0.45, 1.3, color, x, 0, z);
    mesh(parent, new THREE.SphereGeometry(0.42, 16, 12), '#f0c7a4', x, 1.75, z);
  }
  function plant(parent, x, z) {
    cylinder(parent, 0.55, 0.8, '#b98a63', x, 0, z);
    mesh(parent, new THREE.SphereGeometry(0.95, 14, 10), '#4f9d6b', x, 1.6, z);
  }
  function bench(parent, x, z) {
    box(parent, 5, 0.45, 1.2, '#5d8f86', x, 0.4, z);
    box(parent, 5, 1, 0.3, '#5d8f86', x, 0.85, z + 0.45);
  }
  function bed(parent, x, z) {
    box(parent, 2.4, 0.7, 4, '#ffffff', x, 0.2, z);
    box(parent, 2.4, 0.3, 2.4, '#8ec5e8', x, 0.9, z + 0.8);
    box(parent, 1.7, 0.35, 0.9, '#f4f4f4', x, 0.9, z - 1.3);
  }
  function desk(parent, x, z) {
    box(parent, 3, 1.1, 1.5, '#c9a27b', x, 0, z);
    box(parent, 1.1, 0.8, 0.15, '#33424a', x, 1.1, z);
    cylinder(parent, 0.55, 0.7, '#47606b', x, 0, z + 1.6);
  }

  // Phòng: nền tô màu khu, tường thấp, chừa cửa ở phía hành lang
  function room(floor, spec) {
    const [name, x, z, w, d, ground, accent, doorSide] = spec;
    box(floor, w, 0.12, d, ground, x, 0, z);
    const wall = (ww, dd, cx, cz) => box(floor, ww, 2.6, dd, '#fbfaf6', cx, 0.1, cz);
    wall(w, 0.3, x, z - d / 2);
    wall(w, 0.3, x, z + d / 2);
    for (const side of [-1, 1]) {
      const edge = x + (side * w) / 2;
      if (side !== doorSide) { wall(0.3, d, edge, z); continue; }
      const piece = (d - 2.6) / 2;
      wall(0.3, piece, edge, z - d / 2 + piece / 2);
      wall(0.3, piece, edge, z + d / 2 - piece / 2);
      box(floor, 0.2, 0.2, 2.6, accent, edge, 0.1, z);
    }
    label(floor, name, accent, x, 5, z, false);
  }

  function elevator(floor) {
    box(floor, 12, 0.12, 9, '#e9e4f3', 9, 0, -2.5);
    const cars = new THREE.Group();   // buồng thang chỉ hiện khi xem một tầng
    for (const dz of [-2.2, 2.2]) {
      box(cars, 3.6, 4, 3.6, '#b9c2c9', 11, 0.1, -2.5 + dz);
      box(cars, 0.2, 3, 1.3, '#6d7c86', 9.15, 0.1, -2.5 + dz - 0.7);
      box(cars, 0.2, 3, 1.3, '#7d8d97', 9.15, 0.1, -2.5 + dz + 0.7);
      box(cars, 0.2, 0.4, 1, '#1f2d2b', 9.1, 3.3, -2.5 + dz);
    }
    floor.add(cars);
    floor.userData.cars = cars;
    label(floor, 'Thang máy A', '#6b4fbb', 10, 6.4, -2.5, false);
  }

  // Thang bộ hai vế có chiếu nghỉ, cao đúng một tầng
  function stairs(floor) {
    box(floor, 12, 0.12, 8, '#efe9dd', 9, 0, 7);
    const steps = 10;
    const rise = STOREY / (steps * 2);
    for (let i = 0; i < steps; i += 1) {
      box(floor, 0.75, rise, 2.8, '#cbbfa8', 4.8 + i * 0.75, i * rise, 5.2);
      box(floor, 0.75, rise, 2.8, '#d9cdb5', 11.55 - i * 0.75, STOREY / 2 + i * rise, 8.8);
    }
    box(floor, 2.4, 0.3, 6.4, '#bfb29a', 13.4, STOREY / 2 - 0.3, 7);
    const slope = Math.atan2(STOREY / 2, steps * 0.75);
    const rail = (cx, cy, cz, angle) => { box(floor, 8.6, 0.18, 0.18, '#5a6670', cx, cy, cz).rotation.z = angle; };
    rail(8.2, STOREY / 4 + 1.5, 3.8, slope);
    rail(8.2, (STOREY * 3) / 4 + 1.5, 10.2, -slope);
    label(floor, 'Thang bộ', '#8a6d3b', 8, 5, 8, false);
  }

  const furnish = {
    exam: (f, x, z) => { bed(f, x - 3, z); desk(f, x + 2.5, z - 1.5); person(f, x + 2.5, z + 2, '#2f7d74'); },
    lab: (f, x, z) => { desk(f, x - 2, z - 2); desk(f, x + 3, z + 1); box(f, 4, 1.2, 1, '#aab6c0', x, 0, z + 3.6); },
    xray: (f, x, z) => { bed(f, x - 1, z); box(f, 1.2, 3.4, 1.2, '#e8ecef', x + 2.5, 0, z - 2); box(f, 4, 0.6, 1, '#c7ced4', x + 0.8, 2.9, z - 2); box(f, 1.4, 0.7, 1.4, '#5a6670', x - 1, 2.3, z - 2); },
    ward: (f, x, z) => { for (const dx of [-3.4, 0, 3.4]) bed(f, x + dx, z - 1); person(f, x + 2, z + 2.6, '#d97757'); },
    surgery: (f, x, z) => { bed(f, x, z); cylinder(f, 0.15, 3.6, '#8a949c', x + 2.2, 0, z); cylinder(f, 1.3, 0.3, '#fff2b0', x + 0.6, 3.4, z); box(f, 1.4, 1.8, 1, '#4b6b7a', x - 3, 0, z - 1); person(f, x - 1.8, z + 1, '#2f9d8f'); },
    office: (f, x, z) => { desk(f, x - 2.5, z - 1); desk(f, x + 2.5, z - 1); plant(f, x + 4.5, z + 3); },
    meeting: (f, x, z) => { box(f, 7, 1, 3, '#c9a27b', x, 0, z); for (const dx of [-2.5, 0, 2.5]) { cylinder(f, 0.55, 0.8, '#47606b', x + dx, 0, z - 2.6); cylinder(f, 0.55, 0.8, '#47606b', x + dx, 0, z + 2.6); } },
    pharmacy: (f, x, z) => { for (const dz of [-2.6, 0, 2.6]) box(f, 8, 2.2, 0.9, '#7fa7b8', x, 0, z + dz); },
    toilet: (f, x, z) => { for (const dx of [-3.5, -0.5, 2.5]) { box(f, 0.2, 2, 3, '#b9cbe8', x + dx + 1.3, 0.1, z - 2.4); cylinder(f, 0.6, 0.8, '#ffffff', x + dx, 0, z - 2.8); } },
    reception: (f, x, z) => { box(f, 6, 1.4, 1.6, '#0f6e66', x, 0, z); person(f, x, z - 1.7, '#2f7d74'); person(f, x + 1, z + 2.4, '#d97757'); },
    wait: (f, x, z) => { bench(f, x, z - 2); bench(f, x, z + 2); person(f, x - 1, z - 2.6, '#5b6ee1'); person(f, x + 2, z + 1.4, '#c4567a'); },
    parking: (f, x, z) => { ['#c4567a', '#5b6ee1', '#47606b'].forEach((color, i) => { box(f, 2.6, 0.9, 4.6, color, x - 3.4 + i * 3.4, 0.4, z); box(f, 2.3, 0.8, 2.4, '#dbe7ee', x - 3.4 + i * 3.4, 1.3, z); }); },
  };

  // Chế độ xem quyết định người dùng đang ở tầng nào và đích nằm ở đâu
  const HERE_FLOOR = mode === 'arrived' ? '2' : '1';
  const DESTINATION = { preview: ['2', 8], guide: ['2', 8], detour: ['2', 8], place: ['2', 8], 'preview-lab': ['1', 8] }[mode];

  const NO_USER = ['unknown', 'admin'];   // chưa biết vị trí, hoặc màn biên tập
  const GROUND = { exam: ['#d7ecf5', '#1b6ca8'], lab: ['#f1e3f3', '#8a3f97'], xray: ['#ffe9cf', '#b45f06'], ward: ['#e4efd9', '#4d7c2a'], surgery: ['#d5efec', '#0f7f76'],
    office: ['#eee8dc', '#8a6d3b'], meeting: ['#eee8dc', '#8a6d3b'], pharmacy: ['#f1e3f3', '#8a3f97'], toilet: ['#dbeafe', '#2457a6'], reception: ['#dcefea', '#0f6e66'], wait: ['#dcefea', '#0f6e66'], parking: ['#d5d9dc', '#47606b'] };

  // Mỗi tầng: tên khu, rồi bốn phòng [tên, loại]
  const BUILDING = {
    B1: ['Kho và nhà xe', ['Kho dược', 'pharmacy'], ['Phòng kỹ thuật', 'office'], ['Nhà vệ sinh', 'toilet'], ['Nhà xe nhân viên', 'parking']],
    1: ['Khám bệnh', ['Khám tổng quát · P.110', 'exam'], ['Xét nghiệm · P.112', 'lab'], ['Nhà vệ sinh', 'toilet'], ['Quầy tiếp đón', 'reception']],
    2: ['Chẩn đoán hình ảnh', ['Khám nội · P.201', 'exam'], ['X-quang · P.204', 'xray'], ['Nhà vệ sinh', 'toilet'], ['Phòng chờ · P.206', 'wait']],
    3: ['Nội trú', ['Nội trú · P.301', 'ward'], ['Nội trú · P.302', 'ward'], ['Nhà vệ sinh', 'toilet'], ['Trạm điều dưỡng', 'reception']],
    4: ['Phẫu thuật', ['Phòng mổ 1', 'surgery'], ['Phòng mổ 2', 'surgery'], ['Nhà vệ sinh', 'toilet'], ['Hồi sức', 'ward']],
    5: ['Hành chính', ['Ban giám đốc', 'office'], ['Phòng họp', 'meeting'], ['Nhà vệ sinh', 'toilet'], ['Kế toán', 'office']],
  };
  const SLOTS = [[-9, -16, 12, 10, 1], [9, -16, 12, 10, -1], [-9, -2.5, 12, 9, 1], [-9, 7, 12, 8, 1]];

  // Trần trong mờ có khung và đèn, để vẫn nhìn được bên trong
  function ceiling() {
    const roofing = new THREE.Group();
    const panel = new THREE.Mesh(new THREE.BoxGeometry(31, 0.12, 43), new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.22, depthWrite: false }));
    roofing.add(panel);
    const beam = (w, d, x, z) => mesh(roofing, new THREE.BoxGeometry(w, 0.16, d), '#aebfba', x, 0, z).castShadow = false;
    for (let x = -15; x <= 15; x += 7.5) beam(0.14, 43, x, 0);
    for (let z = -21; z <= 21; z += 7) beam(31, 0.14, 0, z);
    const lamp = new THREE.MeshBasicMaterial({ color: '#fff4b8' });
    for (const x of [-11.25, 0, 11.25]) for (const z of [-17.5, -10.5, -3.5, 3.5, 10.5, 17.5]) {
      const light = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.2, 1.1), lamp);
      light.position.set(x, -0.1, z);
      roofing.add(light);
    }
    roofing.position.y = 4.6;
    roofing.visible = false;
    return roofing;
  }

  function floorPlan(key) {
    const [zone, ...rooms] = BUILDING[key];
    const floor = new THREE.Group();
    box(floor, 32, 0.8, 44, '#cfdbd6', 0, -0.8, 0);
    box(floor, 6, 0.06, 32, '#f3f1ea', 0, 0, -5);
    box(floor, 30, 0.06, 4, '#f3f1ea', 0, 0, -9);
    rooms.forEach(([name, type], index) => {
      const [x, z, w, d, door] = SLOTS[index];
      room(floor, [name, x, z, w, d, GROUND[type][0], GROUND[type][1], door]);
      furnish[type](floor, x, z);
    });
    elevator(floor);
    stairs(floor);
    if (key === '1') {
      bench(floor, -9, 16); bench(floor, 9, 16); bench(floor, 9, 19);
      person(floor, 8, 15, '#5b6ee1'); person(floor, 11, 15, '#c4567a');
      plant(floor, -14, 20); plant(floor, 14, 13); plant(floor, -14, 13); plant(floor, 14, 20);
      box(floor, 8, 0.1, 2, '#7fb6a8', 0, 0, 21);
      label(floor, 'Lối vào chính', '#0f6e66', 6, 1.5, 22, false);
    } else if (key !== 'B1') {
      bench(floor, -8, 17); plant(floor, -14, 13); plant(floor, 14, 13);
    }
    const current = key === HERE_FLOOR && !NO_USER.includes(mode);
    label(floor, `Tầng ${key} · ${current ? 'Bạn ở đây' : zone}`, current ? '#1463ff' : '#0f6e66', -8, 2, 22, current);
    floor.userData.ceiling = ceiling();
    floor.add(floor.userData.ceiling);
    return floor;
  }

  const floors = Object.fromEntries(LEVELS.map((key) => [key, floorPlan(key)]));
  Object.values(floors).forEach((floor) => scene.add(floor));

  // Giếng thang máy kính chạy suốt tòa nhà, hai cabin di chuyển
  const shaft = new THREE.Group();
  const cabins = [];
  const height = STOREY * LEVELS.length;
  const glass = new THREE.MeshStandardMaterial({ color: '#8fc7ea', transparent: true, opacity: 0.25, depthWrite: false });
  for (const dz of [-2.2, 2.2]) {
    const tube = new THREE.Mesh(new THREE.BoxGeometry(3.8, height, 3.8), glass);
    tube.position.set(11, height / 2, -2.5 + dz);
    shaft.add(tube);
    for (const [ex, ez] of [[-1.9, -1.9], [-1.9, 1.9], [1.9, -1.9], [1.9, 1.9]]) box(shaft, 0.22, height, 0.22, '#5a6670', 11 + ex, 0, -2.5 + dz + ez);
    cabins.push(box(shaft, 3.2, 3.4, 3.2, '#6b4fbb', 11, 0, -2.5 + dz));
  }
  scene.add(shaft);

  // Mái tòa nhà: bãi đáp trực thăng và máy lạnh trung tâm
  const roof = new THREE.Group();
  const deck = new THREE.Mesh(new THREE.BoxGeometry(33, 0.5, 45), new THREE.MeshStandardMaterial({ color: '#b7c4c0', transparent: true, opacity: 0.55, depthWrite: false }));
  roof.add(deck);
  mesh(roof, new THREE.CylinderGeometry(7, 7, 0.2, 40), '#47606b', 0, 0.4, 6);
  for (const [w, d, x] of [[1, 6, -2.2], [1, 6, 2.2], [3.6, 1, 0]]) box(roof, w, 0.15, d, '#ffffff', x, 0.5, 6);
  for (const x of [-10, -4, 4]) box(roof, 4, 2, 3, '#d9e0e3', x, 0.25, -16);
  label(roof, 'Mái · Bãi đáp', '#47606b', 0, 3, 6, false);
  roof.position.y = STOREY * LEVELS.length;
  scene.add(roof);

  // Đường đi: ống màu kèm các hạt chạy theo chiều đi
  const movers = [];
  function route(parent, points) {
    const curve = new THREE.CurvePath();
    const vectors = points.map(([x, y, z]) => new THREE.Vector3(x, y, z));
    for (let i = 1; i < vectors.length; i += 1) curve.add(new THREE.LineCurve3(vectors[i - 1], vectors[i]));
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 240, 0.42, 10), new THREE.MeshBasicMaterial({ color: '#0f9f8f' }));
    parent.add(tube);
    for (let i = 0; i < 10; i += 1) {
      const bead = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
      parent.add(bead);
      movers.push({ bead, curve, offset: i / 10 });
    }
  }

  const here = new THREE.Group();
  here.position.set(0, 0, 16);
  mesh(here, new THREE.SphereGeometry(0.85, 24, 16), '#1463ff', 0, 1.1, 0);
  const halo = new THREE.Mesh(new THREE.RingGeometry(1.3, 2.3, 40), new THREE.MeshBasicMaterial({ color: '#1463ff', transparent: true, opacity: 0.3 }));
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.2;
  here.add(halo);
  if (mode === 'arrived') here.position.set(3, 0, -16);
  if (!NO_USER.includes(mode)) {
    floors[HERE_FLOOR].add(here);
    label(floors[HERE_FLOOR], 'Bạn ở đây', '#1463ff', here.position.x, mode === 'arrived' ? 1 : 3.6, here.position.z + (mode === 'arrived' ? 4 : 0), true);
  }

  const TO_LIFT = [[0, 0.6, 16], [0, 0.6, -2.5], [8.6, 0.6, -2.5]];
  // Đường vòng qua phía đông khi hành lang chính bị đóng
  const AROUND = [[0, 0.6, 16], [0, 0.6, 11.6], [14.8, 0.6, 11.6], [14.8, 0.6, 1.6], [8.6, 0.6, 1.6], [8.6, 0.6, -2.5]];
  const UPSTAIRS = [[8.6, 0.6, -2.5], [0, 0.6, -2.5], [0, 0.6, -16], [8, 0.6, -16]];
  const ROUTES = {
    preview: [['1', TO_LIFT], ['2', UPSTAIRS]],
    guide: [['1', TO_LIFT], ['2', UPSTAIRS]],
    detour: [['1', AROUND], ['2', UPSTAIRS]],
    'preview-lab': [['1', [[0, 0.6, 16], [0, 0.6, -16], [8, 0.6, -16]]]],
  };
  (ROUTES[mode] || []).forEach(([key, points]) => route(floors[key], points));

  if (mode === 'detour') {
    for (const angle of [Math.PI / 4, -Math.PI / 4]) box(floors[1], 7, 0.5, 0.9, '#c0392b', 0, 0.8, 4).rotation.y = angle;
    label(floors[1], 'Lối đóng', '#c0392b', 0, 3.4, 4, true);
  }

  let pin = null;
  if (DESTINATION) {
    const [key, x] = DESTINATION;
    pin = new THREE.Group();
    mesh(pin, new THREE.ConeGeometry(0.9, 2.2, 20), '#e5484d', 0, 1.1, 0).rotation.x = Math.PI;
    mesh(pin, new THREE.SphereGeometry(1, 20, 14), '#e5484d', 0, 2.6, 0);
    pin.position.set(x, 7.5, -16);
    floors[key].add(pin);
  }

  // Lớp thông tin chỉ dành cho màn quản trị, bật bằng data-show
  const layers = (host.dataset.show || '').split(' ');
  const dot = (floor, color, x, z, text) => { cylinder(floor, 0.9, 0.9, color, x, 0.1, z); if (text) label(floor, text, color, x, 3.4, z, true); };
  if (layers.includes('closed')) {
    for (const angle of [Math.PI / 4, -Math.PI / 4]) box(floors[1], 7, 0.5, 0.9, '#c0392b', 0, 0.8, 4).rotation.y = angle;
    label(floors[1], 'Lối đóng', '#c0392b', 0, 3.4, 4, true);
  }
  if (layers.includes('graph')) {
    const nodes = [[0, 16], [0, -2.5], [8.6, -2.5], [0, -16], [3, -16], [-3, -16], [-3, -2.5]];
    const edges = [[0, 1], [1, 2], [1, 3], [3, 4], [3, 5], [1, 6]];
    ['1', '2'].forEach((key) => {
      edges.forEach(([a, b]) => {
        const [ax, az] = nodes[a];
        const [bx, bz] = nodes[b];
        box(floors[key], Math.abs(bx - ax) + 0.4, 0.25, Math.abs(bz - az) + 0.4, '#1463ff', (ax + bx) / 2, 0.2, (az + bz) / 2);
      });
      nodes.forEach(([x, z]) => dot(floors[key], '#0f6e66', x, z));
    });
  }
  if (layers.includes('route')) {
    route(floors[2], UPSTAIRS);
    dot(floors[2], '#e5484d', 8, -16);
  }
  if (layers.includes('point')) dot(floors[1], '#1463ff', 0, 16, 'Sảnh chính');
  if (layers.includes('assets')) {
    dot(floors[1], '#6b4fbb', 2, 14, 'Xe lăn 03');
    dot(floors[2], '#6b4fbb', -5, -16, 'Máy đo 12');
  }

  const lift = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 1, 10), new THREE.MeshBasicMaterial({ color: '#0f9f8f' }));
  lift.position.set(8.6, 0, -2.5);
  scene.add(lift);

  // Có thể mở thẳng một chế độ xem bằng đường dẫn, ví dụ M01b.html#building,ceiling
  const wanted = window.location.hash.slice(1).split(',');
  let view = '3d';
  let shown = wanted.find((item) => item === 'building' || LEVELS.includes(item)) || host.dataset.floor || (mode === 'preview' ? 'route' : mode === 'place' || mode === 'arrived' ? '2' : '1');
  let showCeiling = wanted.includes('ceiling');

  function showFloors() {
    LEVELS.forEach((key, index) => {
      const floor = floors[key];
      floor.visible = shown === 'building' || shown === key || (shown === 'route' && (key === '1' || key === '2'));
      floor.position.y = shown === 'building' ? index * STOREY : shown === 'route' && key === '2' ? ROUTE_GAP : 0;
      floor.userData.cars.visible = shown !== 'building';
      floor.userData.ceiling.visible = showCeiling;
    });
    shaft.visible = roof.visible = shown === 'building';
    lift.visible = DESTINATION?.[0] === '2' && mode in ROUTES && (shown === 'route' || shown === 'building');
    if (lift.visible) {
      const from = floors['1'].position.y;
      const to = floors['2'].position.y;
      lift.scale.y = to - from;
      lift.position.y = (from + to) / 2;
    }
    labels.forEach((sprite) => {
      const data = sprite.userData;
      sprite.visible = shown === 'building' ? data.inBuilding : shown === 'route' ? data.onRoute : !data.floorTag;
    });
    screen.querySelectorAll('[data-floor]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.floor === shown)));
    screen.querySelectorAll('[data-action="ceiling"]').forEach((button) => button.setAttribute('aria-pressed', String(showCeiling)));
    frame();
  }

  // Đặt máy quay sao cho cả tòa nhà nằm trong vùng không bị che
  function frame() {
    const width = host.clientWidth;
    const height = host.clientHeight;
    const height3d = shown === 'building' ? STOREY * LEVELS.length + 2 : shown === 'route' ? ROUTE_GAP + 4 : 5;
    const target = new THREE.Vector3(0, height3d > 10 ? height3d / 2 : 0, 0);
    const azimuth = view === '3d' ? 0.36 : 0;
    const polar = view !== '3d' ? 0.001 : shown === 'building' ? 1.12 : 0.82;
    const direction = new THREE.Vector3(Math.sin(polar) * Math.sin(azimuth), Math.cos(polar), Math.sin(polar) * Math.cos(azimuth));
    camera.aspect = width / height;
    const bottom = inset.bottom + (shown === 'building' ? 56 : 0);
    camera.setViewOffset(width, height, 0, (bottom - inset.top) / 2, width, height);
    const limitY = (height - inset.top - bottom) / height;
    for (let distance = 50; distance < 400; distance += 3) {
      camera.position.copy(target).addScaledVector(direction, distance);
      camera.lookAt(target);
      camera.updateMatrixWorld();
      camera.updateProjectionMatrix();
      const centerY = (bottom - inset.top) / height;
      const fits = [-16, 16].every((x) => [0, height3d].every((y) => [-22, 22].every((z) => {
        const p = new THREE.Vector3(x, y, z).project(camera);
        return Math.abs(p.x) < 1.14 && Math.abs(p.y - centerY) < limitY;
      })));
      if (fits) break;
    }
    controls.target.copy(target);
    controls.update();
  }

  function resize() {
    const width = host.clientWidth;
    const height = host.clientHeight;
    renderer.setSize(width, height);
    const unit = (2 * Math.tan((camera.fov * Math.PI) / 360)) / height;
    labels.forEach((sprite) => sprite.scale.set(sprite.userData.pixels.width * unit, sprite.userData.pixels.height * unit, 1));
    frame();
  }

  function press(group, button) {
    group.querySelectorAll('button').forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
  }
  screen.querySelectorAll('[data-view]').forEach((button) => button.addEventListener('click', () => {
    view = button.dataset.view;
    press(button.parentElement, button);
    frame();
  }));
  screen.querySelectorAll('[data-floor]').forEach((button) => button.addEventListener('click', () => {
    shown = button.dataset.floor;
    showFloors();
  }));
  screen.querySelectorAll('[data-action="ceiling"]').forEach((button) => button.addEventListener('click', () => {
    showCeiling = !showCeiling;
    showFloors();
  }));
  screen.querySelectorAll('[data-action="recenter"]').forEach((button) => button.addEventListener('click', frame));

  // Toàn cảnh cho khung điện thoại: xem cả tòa nhà và xoay chậm
  if (screen !== document.body) {
    const overview = document.createElement('button');
    overview.type = 'button';
    overview.className = 'tool overview';
    overview.style.cssText = `top:${inset.top + 8}px;width:auto;padding:0 12px`;
    overview.textContent = 'Toàn cảnh';
    overview.setAttribute('aria-pressed', 'false');
    const before = () => (mode === 'preview' ? 'route' : mode === 'place' || mode === 'arrived' ? '2' : '1');
    const setOverview = (on) => {
      controls.autoRotate = on && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      controls.autoRotateSpeed = 1.2;
      overview.setAttribute('aria-pressed', String(on));
    };
    overview.addEventListener('click', () => {
      const on = overview.getAttribute('aria-pressed') !== 'true';
      shown = on ? 'building' : before();
      showFloors();
      setOverview(on);
    });
    screen.querySelectorAll('[data-floor]').forEach((button) => button.addEventListener('click', () => setOverview(false)));
    host.addEventListener('pointerdown', () => setOverview(false));
    screen.appendChild(overview);
  }

  await document.fonts.ready;
  showFloors();
  resize();
  window.addEventListener('resize', resize);

  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  renderer.setAnimationLoop((time) => {
    const seconds = still.matches ? 0 : time / 1000;
    movers.forEach(({ bead, curve, offset }) => bead.position.copy(curve.getPointAt((offset + seconds * 0.12) % 1)));
    cabins.forEach((cabin, i) => { cabin.position.y = 1.8 + (STOREY * LEVELS.length - 4) * (0.5 + 0.5 * Math.sin(seconds * 0.4 + i * 2.6)); });
    halo.scale.setScalar(1 + 0.18 * Math.sin(seconds * 3));
    if (pin) pin.position.y = 7.5 + 0.5 * Math.sin(seconds * 3);
    controls.update();
    renderer.render(scene, camera);
  });
})();
