/* Điền tên, vị trí, quãng đường và các bước theo nơi đang chọn vào phần tử có data-dest. */
(function () {
  const place = window.Places.current();
  const set = (key, text) => document.querySelectorAll(`[data-dest="${key}"]`).forEach((item) => { item.textContent = text; });
  set('name', place.name);
  set('where', window.Places.where(place));
  set('code', place.code || place.name);
  set('mode', window.Prefs.wheelchair ? 'Đường cho xe lăn' : 'Nhanh nhất');
  if (new URLSearchParams(window.location.search).has('shared')) set('shared', 'Được chia sẻ với bạn');

  document.querySelector('[data-action="share-place"]')?.addEventListener('click', () => {
    const url = new URL(`M02b.html?to=${place.id}&shared=1`, window.location.href).href;
    window.sharePlace(place.name, url);
  });

  // Quãng đường và các bước chỉ tính được khi mô hình đã dựng xong
  document.getElementById('map')?.addEventListener('bim-ready', (event) => {
    const steps = window.planIndoorSteps?.(event.detail);
    if (!steps) return;
    const meters = steps.reduce((sum, step) => sum + (step.meters || 0), 0);
    set('time', `${Math.max(1, Math.round(meters / window.Prefs.pace / 60))} phút`);
    set('distance', `${meters} m`);
    const list = document.querySelector('[data-dest="steps"]');
    if (!list) return;
    list.replaceChildren(...steps.map((step) => {
      const row = document.createElement('li');
      row.innerHTML = `<span class="tile teal"><svg aria-hidden="true" viewBox="0 0 24 24">${window.TURN_ICONS[step.turn]}</svg></span><span class="grow"></span><span class="muted"></span>`;
      row.children[1].textContent = step.text;
      row.children[2].textContent = step.meters ? `${step.meters} m` : '';
      return row;
    }));
  });
})();
