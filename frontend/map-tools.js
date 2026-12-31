/* Công cụ vẽ của màn sửa bản đồ: POI, phòng, cửa, nút, cạnh.
   Mọi thứ vẽ ra là bản nháp, chỉ lưu trên máy này, người đi đường chưa thấy. */
document.getElementById('map').addEventListener('bim-ready', (event) => {
  const { editor } = event.detail;
  const SNAP = 2;   // m: bấm gần một nút trong khoảng này thì bắt dính vào nút đó
  const COLOR = { poi: '#c0392b', room: '#0f6e66', door: '#8a6d3b', node: '#2457a6', edge: '#1463ff', closed: '#c0392b' };

  const field = (name, label, attrs = '') => `<label>${label}<input name="${name}" maxlength="40" ${attrs}></label>`;
  const choice = (name, label, options) => `<label>${label}<select name="${name}">${options.map((o) => `<option>${o}</option>`).join('')}</select></label>`;

  // Mỗi công cụ: số lần bấm, ô nhập và câu mô tả trong danh sách
  const TOOLS = {
    poi: { title: 'Điểm POI', hints: ['Bấm vào mặt bằng để đặt điểm mới.'],
      fields: field('name', 'Tên điểm', 'required placeholder="Máy bán nước"') + '<label>Chú thích<textarea name="note" maxlength="200" rows="3" placeholder="Cạnh thang máy, mở 24 giờ"></textarea></label>',
      detail: (v) => v.note },
    room: { title: 'Phòng', hints: ['Bấm vào một góc của phòng.', 'Bấm tiếp góc đối diện.'],
      fields: field('name', 'Tên phòng', 'required placeholder="Phòng siêu âm"') + field('code', 'Mã phòng', 'placeholder="P.207"') + choice('access', 'Quyền xem', ['Công khai', 'Nội bộ']),
      detail: (v) => [v.code, v.access].filter(Boolean).join(' · ') },
    door: { title: 'Cửa', hints: ['Bấm vào vị trí cửa.'],
      fields: field('name', 'Tên cửa', 'required placeholder="Cửa P.207"') + field('width', 'Độ rộng (m)', 'type="number" min="0.4" max="6" step="0.1" value="0.9"') + choice('access', 'Ai được qua', ['Mọi người', 'Chỉ nhân viên', 'Chỉ khi khẩn cấp']),
      detail: (v) => `${v.width || '?'} m · ${v.access}` },
    node: { title: 'Nút', hints: ['Bấm vào chỗ đặt nút đường đi.'],
      fields: field('name', 'Tên nút (không bắt buộc)', 'placeholder="Ngã rẽ hành lang B"') + choice('kind', 'Loại', ['Hành lang', 'Cửa phòng', 'Thang máy', 'Cầu thang', 'Lối ra']),
      detail: (v) => v.kind },
    edge: { title: 'Cạnh', hints: ['Bấm vào nút đầu.', 'Bấm vào nút cuối.'],
      fields: choice('direction', 'Chiều đi', ['Hai chiều', 'Một chiều (đầu → cuối)']) + choice('state', 'Trạng thái', ['Đang mở', 'Đang đóng']) + choice('wheelchair', 'Xe lăn', ['Đi được', 'Không đi được']),
      detail: (v) => `${v.direction} · ${v.state} · xe lăn ${v.wheelchair.toLowerCase()}` },
  };

  const centre = ([a, b]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const length = ([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]);

  // Vẽ một mục lên bản đồ, trả về hàm gỡ
  function draw({ tool, floor, points, values }) {
    if (tool === 'room') {
      const parts = [editor.area(floor, points[0], points[1], COLOR.room), editor.mark(floor, centre(points), values.name, COLOR.room)];
      return () => parts.forEach((remove) => remove());
    }
    if (tool === 'edge') {
      const color = values.state === 'Đang đóng' ? COLOR.closed : COLOR.edge;
      const parts = [editor.line(floor, points, color)];
      if (values.direction !== 'Hai chiều') parts.push(editor.arrow(floor, points[0], points[1], color));
      return () => parts.forEach((remove) => remove());
    }
    return editor.mark(floor, points[0], values.name, COLOR[tool]);
  }

  const save = (list) => { try { localStorage.setItem('mapDraft', JSON.stringify(list)); } catch { /* trình duyệt chặn lưu trữ */ } };
  function load() {
    try {
      // Điểm POI lưu từ bản trước được chuyển sang cùng một danh sách
      const old = (JSON.parse(localStorage.getItem('pois')) ?? []).map(({ id, floor, at, name, note }) => ({ id, tool: 'poi', floor, points: [at], values: { name, note } }));
      const list = [...(JSON.parse(localStorage.getItem('mapDraft')) ?? []), ...old];
      if (old.length) { save(list); localStorage.removeItem('pois'); }
      return list;
    } catch { return []; }
  }

  let items = load();
  const drawn = new Map(items.map((item) => [item.id, draw(item)]));

  const input = document.querySelector('input');
  const properties = input.closest('label')?.parentElement ?? input.parentElement;
  const panel = document.createElement('form');
  panel.className = 'tool-panel';
  panel.hidden = true;
  panel.innerHTML = `<h2></h2><p role="status"></p><fieldset hidden></fieldset><ul></ul>`;
  // Dùng đúng khung và vị trí của bảng thuộc tính; khung đó có style inline nên phải ẩn bằng display
  panel.style.cssText = properties.style.cssText;
  const shownAs = properties.style.display;
  properties.after(panel);
  const [heading, hint, fields, list] = ['h2', 'p', 'fieldset', 'ul'].map((tag) => panel.querySelector(tag));

  let active = null;    // tên công cụ đang chọn
  let clicks = [];      // các điểm đã bấm của hình đang vẽ
  let previews = [];    // chấm tạm trên bản đồ

  const title = (item) => item.values.name || (item.tool === 'edge' ? `Cạnh ${length(item.points).toFixed(1).replace('.', ',')} m` : TOOLS[item.tool].title);

  function render() {
    list.replaceChildren(...items.filter((item) => item.tool === active).map((item) => {
      const row = document.createElement('li');
      row.innerHTML = '<span><b></b><small></small></span><button type="button" data-action="delete">Xóa</button>';
      row.querySelector('b').textContent = `${title(item)} · tầng ${item.floor}`;
      row.querySelector('small').textContent = TOOLS[item.tool].detail(item.values);
      row.querySelector('button').dataset.id = item.id;
      return row;
    }));
  }

  function discard() {
    previews.forEach((remove) => remove());
    previews = [];
    clicks = [];
    fields.hidden = true;
    fields.innerHTML = '';
    if (active) hint.textContent = TOOLS[active].hints[0];
  }

  function activate(tool) {
    discard();
    active = tool;
    panel.hidden = !tool;
    properties.style.display = tool ? 'none' : shownAs;
    editor.canvas.style.cursor = tool ? 'crosshair' : '';
    if (!tool) return;
    heading.textContent = TOOLS[tool].title;
    hint.textContent = TOOLS[tool].hints[0];
    render();
  }

  const nearestNode = ({ floor, at }) => items
    .filter((item) => item.tool === 'node' && item.floor === floor && length([item.points[0], at]) <= SNAP)
    .sort((a, b) => length([a.points[0], at]) - length([b.points[0], at]))[0];

  function place(spot) {
    const tool = TOOLS[active];
    if (clicks.length === tool.hints.length) discard();   // đang chờ lưu mà bấm chỗ khác thì vẽ lại
    if (clicks.length && clicks[0].floor !== spot.floor) discard();
    let point = spot;
    if (active === 'edge') {
      const node = nearestNode(spot);
      if (!node) { hint.textContent = 'Chưa trúng nút nào. Hãy đặt nút trước bằng công cụ Nút rồi bấm vào đúng nút.'; return; }
      if (clicks[0]?.node === node.id) { hint.textContent = 'Hãy chọn một nút khác làm nút cuối.'; return; }
      point = { floor: node.floor, at: node.points[0], node: node.id };
    }
    clicks.push(point);
    previews.push(editor.mark(point.floor, point.at, '', COLOR[active]));
    if (clicks.length < tool.hints.length) { hint.textContent = tool.hints[clicks.length]; return; }
    if (active === 'room') previews.push(editor.area(point.floor, clicks[0].at, clicks[1].at, COLOR.room));
    if (active === 'edge') previews.push(editor.line(point.floor, clicks.map((c) => c.at), COLOR.edge));
    fields.innerHTML = `${tool.fields}<div><button type="submit" data-action="save">Lưu</button><button type="button" data-action="cancel">Hủy</button></div>`;
    fields.hidden = false;
    hint.textContent = `Đã vẽ ở tầng ${point.floor}. Nhập thông tin rồi bấm Lưu.`;
    fields.querySelector('input, select').focus();
  }

  // Kéo để xoay bản đồ thì không tính là bấm đặt
  let down = null;
  editor.canvas.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
  editor.canvas.addEventListener('pointerup', (e) => {
    if (!active || !down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    const spot = editor.pick(e);
    if (spot) place(spot);
    else hint.textContent = 'Hãy chọn một tầng rồi bấm vào phần mặt bằng.';
  });

  panel.addEventListener('submit', (e) => {
    e.preventDefault();
    if (clicks.length < TOOLS[active].hints.length) return;
    const values = Object.fromEntries([...new FormData(panel)].map(([key, value]) => [key, value.trim()]));
    const item = { id: String(Date.now()), tool: active, floor: clicks[0].floor, points: clicks.map((c) => c.at), values };
    if (active === 'edge') item.nodes = clicks.map((c) => c.node);
    items = [...items, item];
    save(items);
    discard();
    drawn.set(item.id, draw(item));
    render();
    hint.textContent = `Đã lưu “${title(item)}”. ${TOOLS[active].hints[0]}`;
  });

  panel.addEventListener('click', (e) => {
    const button = e.target.closest('button');
    if (button?.dataset.action === 'cancel') discard();
    if (button?.dataset.action !== 'delete') return;
    // Xóa một nút thì xóa luôn các cạnh nối vào nó
    const gone = items.filter((item) => item.id === button.dataset.id || item.nodes?.includes(button.dataset.id));
    gone.forEach((item) => { drawn.get(item.id)?.(); drawn.delete(item.id); });
    items = items.filter((item) => !gone.includes(item));
    save(items);
    discard();
    render();
  });

  // Bấm công cụ nào thì mở bảng của công cụ đó; "Chọn" thì trả lại bảng thuộc tính
  document.querySelector('[data-tool]').parentElement.addEventListener('click', (e) => {
    const button = e.target.closest('button');
    if (button) activate(button.dataset.tool || null);
  });
});
