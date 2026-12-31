/* Định vị cho màn bản đồ. Mỗi provider có watch(onPosition); vị trí gồm { floor, at, accuracy }.
   Trong app Android dùng IndoorAtlas; trên web không có SDK nên đi giả lập để trình diễn. */
(function () {
  const METERS_PER_LAT = 110540;
  const METERS_PER_LON = 111320;

  // Đổi vĩ độ, kinh độ sang lưới mặt bằng. bearing là hướng la bàn của trục x trên bản đồ.
  function toPlan({ latitude, longitude }, { origin: [lat, lon], bearing }) {
    const east = (longitude - lon) * METERS_PER_LON * Math.cos((lat * Math.PI) / 180);
    const north = (latitude - lat) * METERS_PER_LAT;
    const turn = (bearing * Math.PI) / 180;
    return [east * Math.sin(turn) + north * Math.cos(turn), east * Math.cos(turn) - north * Math.sin(turn)];
  }

  const indoorAtlas = () => ({
    source: 'IndoorAtlas',
    watch(onPosition) {
      document.addEventListener('deviceready', () => {
        window.IndoorAtlas.initialize({ apiKey: IA_API_KEY }).watchPosition(({ coords }) => onPosition({
          floor: String(coords.floor),
          // Chưa khai báo IA_MAP thì không biết đặt chấm ở đâu trên mặt bằng
          at: typeof IA_MAP === 'undefined' ? null : toPlan(coords, IA_MAP),
          accuracy: coords.accuracy,
        }));
      });
    },
  });

  // Đi từ sảnh tới thang máy ở tầng 1, lên tầng 2 rồi đi ngược lại, lặp mãi
  const simulated = ({ findPath, start, lift }) => ({
    source: 'Giả lập',
    watch(onPosition) {
      const steps = [['1', start, lift], ['2', lift, start]].flatMap(([floor, from, to]) =>
        walk(findPath(floor, from, to) || [from, to]).map((at) => ({ floor, at, accuracy: 3 })));
      let next = 0;
      setInterval(() => onPosition(steps[next++ % steps.length]), 700);
    },
  });

  // Chia đường gấp khúc thành các bước cách nhau khoảng 1,5 m
  function walk(points) {
    return points.slice(1).flatMap(([x, z], i) => {
      const [fromX, fromZ] = points[i];
      const count = Math.max(1, Math.round(Math.hypot(x - fromX, z - fromZ) / 1.5));
      return Array.from({ length: count }, (_, step) => {
        const part = (step + 1) / count;
        return [fromX + (x - fromX) * part, fromZ + (z - fromZ) * part];
      });
    });
  }

  document.getElementById('map').addEventListener('bim-ready', ({ detail }) => {
    const native = window.cordova && typeof IA_API_KEY !== 'undefined';
    const provider = native ? indoorAtlas() : simulated(detail);
    const badge = document.querySelector('.sheet .badge');
    const note = document.querySelector('.sheet .muted');
    let floorShown = null;

    badge.textContent = `${provider.source}: đang tìm vị trí`;
    provider.watch(({ floor, at, accuracy }) => {
      const onMap = floor in detail.floors;
      badge.textContent = `${provider.source} · Tầng ${floor}`;
      note.textContent = `Sai số khoảng ${Math.round(accuracy)} m${at && onMap ? '' : ' · chưa đặt được lên bản đồ'}`;
      if (!onMap) return;
      // Chỉ tự đổi tầng khi người dùng thật sự sang tầng khác, để họ vẫn xem được tầng khác
      if (floor !== floorShown) detail.showFloor(floor);
      floorShown = floor;
      if (at) detail.me?.moveTo(floor, at);
    });
  });
})();
