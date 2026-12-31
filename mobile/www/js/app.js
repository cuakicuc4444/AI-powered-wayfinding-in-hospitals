/* Demo đọc vị trí từ IndoorAtlas và hiện lên màn hình để đo thử ngoài thực địa. */
(function () {
  const byId = (id) => document.getElementById(id);
  const startButton = byId('start');
  const stopButton = byId('stop');
  let startedAt = 0;

  const show = (id, value) => { byId(id).textContent = value ?? '–'; };
  const setRunning = (running) => {
    startButton.disabled = running;
    stopButton.disabled = !running;
  };

  function showPosition(position) {
    const { floor, accuracy, latitude, longitude } = position.coords;
    const seconds = Math.round((Date.now() - startedAt) / 1000);
    show('status', `Cập nhật sau ${seconds} giây`);
    show('floor', floor);
    show('floorCertainty', position.floorCertainty?.toFixed(2));
    show('accuracy', accuracy?.toFixed(1));
    show('latitude', latitude.toFixed(6));
    show('longitude', longitude.toFixed(6));
    show('venue', position.venue?.name);
    show('floorPlan', position.floorPlan?.name);
  }

  function start() {
    startedAt = Date.now();
    show('status', 'Đang tìm vị trí, hãy đi vài bước…');
    setRunning(true);
    IndoorAtlas.watchPosition(showPosition);
  }

  function stop() {
    IndoorAtlas.clearWatch();
    show('status', 'Đã dừng.');
    setRunning(false);
  }

  function init() {
    if (typeof IA_API_KEY === 'undefined') {
      show('status', 'Thiếu file js/api-keys.js, xem README.');
      return;
    }
    IndoorAtlas.initialize({ apiKey: IA_API_KEY });
    startButton.addEventListener('click', start);
    stopButton.addEventListener('click', stop);
    show('status', 'Sẵn sàng.');
    setRunning(false);
  }

  document.addEventListener('deviceready', init);
})();
