/* Danh mục nơi đến trong tòa nhà (dữ liệu mẫu), tìm kiếm và nơi đang chọn.
   Vị trí trên mặt bằng do bim.js gắn theo id. */
(function () {
  const FLOORS = ['1', '2', '3', '4', '5', '6'];
  const ZONES = { 1: 'Khám bệnh', 2: 'Chẩn đoán hình ảnh', 3: 'Nội trú', 4: 'Phẫu thuật', 5: 'Hành chính', 6: 'Kỹ thuật và kho' };
  const TYPES = { room: 'Phòng', toilet: 'Nhà vệ sinh', lift: 'Thang máy', exit: 'Lối ra', counter: 'Quầy', zone: 'Khu', floor: 'Tầng' };
  const ALIAS = { 'Quầy tiếp đón': ['quầy', 'tiếp đón', 'lễ tân'], 'X-quang': ['xquang', 'chụp phim'], 'Nhà vệ sinh': ['vệ sinh', 'toilet', 'wc'],
    'Xét nghiệm': ['lấy máu'], 'Trạm điều dưỡng': ['quầy', 'y tá'] };
  // [id, tên, mã phòng, loại] · thứ tự của tầng 2–6 khớp với bốn vị trí phòng trong bim.js
  const ROOMS = {
    1: [['reception', 'Quầy tiếp đón', '', 'counter'], ['exam', 'Khám tổng quát', 'P.110'], ['lab', 'Xét nghiệm', 'P.112'], ['toilet', 'Nhà vệ sinh', '', 'toilet']],
    2: [['s0', 'Khám nội', 'P.201'], ['s1', 'X-quang', 'P.204'], ['s2', 'Nhà vệ sinh', '', 'toilet'], ['s3', 'Phòng chờ', 'P.206']],
    3: [['s0', 'Nội trú', 'P.301'], ['s1', 'Nội trú', 'P.302'], ['s2', 'Nhà vệ sinh', '', 'toilet'], ['s3', 'Trạm điều dưỡng', '', 'counter']],
    4: [['s0', 'Phòng mổ 1'], ['s1', 'Phòng mổ 2'], ['s2', 'Nhà vệ sinh', '', 'toilet'], ['s3', 'Hồi sức']],
    5: [['s0', 'Ban giám đốc'], ['s1', 'Phòng họp'], ['s2', 'Nhà vệ sinh', '', 'toilet'], ['s3', 'Kế toán']],
    6: [['s0', 'Kho dược'], ['s1', 'Phòng kỹ thuật'], ['s2', 'Nhà vệ sinh', '', 'toilet'], ['s3', 'Kho vật tư']],
  };

  const make = (floor, id, short, code = '', type = 'room', extra = {}) => {
    const number = code.replace('P.', '');
    const codes = number ? [`phòng ${number}`, `p ${number}`, number] : [];
    return { id: `${floor}-${id}`, floor, short, code, type, kind: type, name: code ? `${short} · ${code}` : short,
      keys: [short, ...(ALIAS[short] || []), ...codes], door: type === 'room' || type === 'toilet', ...extra };
  };
  const all = FLOORS.flatMap((floor) => [
    make(floor, 'floor', `Tầng ${floor} · ${ZONES[floor]}`, '', 'floor', { keys: [ZONES[floor]] }),
    ...(floor === '1' ? [make('1', 'lobby', 'Sảnh chính', '', 'lobby')] : []),
    ...ROOMS[floor].map((room) => make(floor, ...room)),
    make(floor, 'lift', 'Thang máy A', '', 'lift'),
    ...(floor === '1' ? [make('1', 'exit', 'Lối ra chính', '', 'exit', { keys: ['lối ra', 'cổng ra'] })] : []),
    ...['A', 'B'].map((zone) => make(floor, `zone${zone}`, `Khu ${zone}`, '', 'zone', { zone, keys: [] })),
  ]);

  const plain = (text) => ` ${text.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()} `;
  const byId = (id) => all.find((place) => place.id === id);
  const read = () => { try { return sessionStorage.getItem('destination'); } catch { return null; } };
  const save = (id) => { try { sessionStorage.setItem('destination', id); } catch { /* trình duyệt chặn lưu trữ */ } };

  const clear = () => { try { sessionStorage.removeItem('destination'); } catch { /* trình duyệt chặn lưu trữ */ } };
  // Nút "Kết thúc", "Tìm nơi khác": chuyến đã xong nên quên nơi đến
  document.addEventListener('click', (event) => { if (event.target.closest('[data-end-trip]')) clear(); }, true);

  // Liên kết có ?to=… thì nơi đó thành nơi đang chọn
  const linked = new URLSearchParams(window.location.search).get('to');
  if (byId(linked)) save(linked);
  // Lưu ngay lúc bấm, phòng khi nơi đăng trang làm rơi phần ?to=… của liên kết
  document.addEventListener('click', (event) => {
    const id = event.target.closest('a[href*="?to="]')?.getAttribute('href').match(/[?&]to=([^&#]+)/)?.[1];
    if (byId(id)) save(id);
  }, true);

  // Gõ tự do: lọc không phân biệt dấu; "tầng 4" và "khu B" trong câu cũng là bộ lọc
  function search(query, floor, type) {
    let said = plain(query);
    const spoken = said.match(/ (?:tang|lau) (\d) /)?.[1];
    const zone = said.match(/ khu (a|b) /)?.[1]?.toUpperCase();
    said = said.replace(/ (?:tang|lau) \d(?= )/, '').replace(/ khu [ab](?= )/, '');
    const words = said.trim().split(' ').filter(Boolean);
    return all.filter((place) => {
      if ((spoken || floor) && place.floor !== (spoken || floor)) return false;
      if (zone) return place.zone === zone;
      if (type && place.type !== type) return false;
      if (!words.length) return type ? true : floor || spoken ? place.kind !== 'zone' : place.kind !== 'zone' && place.kind !== 'floor';
      const text = plain([place.name, ...place.keys, TYPES[place.type]].join(' '));
      return words.every((word) => text.includes(word));
    });
  }

  window.Places = {
    all, byId, search, ZONES, TYPES,
    current: () => byId(read()) || byId('2-s1'),
    chosen: () => byId(read()) || null,   // null khi người dùng chưa chọn gì
    choose: save,
    clear,
    where: (place) => (place.kind === 'floor' ? place.name : `Tầng ${place.floor}${place.code ? ` · ${place.code}` : ''}`),
  };
})();
