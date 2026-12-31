/* Màn tìm kiếm trong tòa nhà: gõ để lọc, chọn tầng, chọn loại.
   Khung có data-pick-here thì danh sách dùng để chọn nơi đang đứng (M03b) thay vì nơi đến. */
(function () {
  const { Places } = window;
  const phone = document.querySelector('.phone');
  const picking = phone.hasAttribute('data-pick-here');
  const link = (place) => (picking ? `href="M03e.html" data-pick="${place.id}"` : `href="M02b.html?to=${place.id}"`);
  const fitPhone = () => { phone.style.zoom = Math.min(1, (window.innerHeight - 72) / 844); };
  window.addEventListener('resize', fitPhone);
  fitPhone();

  const input = document.getElementById('query');
  const chosen = { floor: '', type: new URLSearchParams(window.location.search).get('type') || '' };
  const chips = (key, items) => items.map(([value, label]) => `<button type="button" data-key="${key}" data-value="${value}" aria-pressed="${chosen[key] === value}">${label}</button>`).join('');

  function render() {
    document.getElementById('floors').innerHTML = chips('floor', [['', 'Tất cả tầng'], ...Object.keys(Places.ZONES).map((key) => [key, `Tầng ${key}`])]);
    if (!picking) document.getElementById('types').innerHTML = chips('type', [['', 'Tất cả'], ...['room', 'toilet', 'lift', 'exit', 'counter'].map((key) => [key, Places.TYPES[key]])]);
    const found = Places.search(input.value, chosen.floor, chosen.type)
      .filter((place) => !picking || !['zone', 'floor'].includes(place.kind));   // khu và tầng quá rộng để làm chỗ đứng
    document.getElementById('results').innerHTML = found.length
      ? found.map((place) => `<li><a class="result btn" ${link(place)}><span class="grow"><b>${place.name}</b><small>${Places.where(place)}</small></span></a></li>`).join('')
      : '<li class="empty">Không tìm thấy nơi này. Thử từ khác, ví dụ: X-quang, P.204, khu B tầng 4.</li>';
  }

  input.addEventListener('input', render);
  phone.addEventListener('click', (event) => {
    const chip = event.target.closest('[data-key]');
    if (!chip) return;
    chosen[chip.dataset.key] = chip.dataset.value;
    render();
  });
  render();
  input.focus();
})();
