/* Lựa chọn của người dùng, chỉ lưu trên máy: ngôn ngữ, đơn vị đo, đường cho xe lăn. */
(function () {
  const DEFAULTS = { lang: 'vi', unit: 'm', route: 'normal' };
  const read = () => { try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem('prefs')) }; } catch { return { ...DEFAULTS }; } };
  const state = read();

  window.Prefs = {
    ...state,
    wheelchair: state.route === 'wheelchair',
    pace: state.route === 'wheelchair' ? 0.8 : 1.2,   // m/s để ước tính thời gian
    set(key, value) {
      try { localStorage.setItem('prefs', JSON.stringify({ ...read(), [key]: value })); } catch { /* trình duyệt chặn lưu trữ */ }
      window.location.reload();
    },
  };

  // Mọi nút có data-pref="khóa" data-value="giá trị" đều là một lựa chọn
  document.addEventListener('click', (event) => {
    const button = event.target.closest('[data-pref]');
    if (button) window.Prefs.set(button.dataset.pref, button.dataset.value);
  });
  document.querySelectorAll('[data-pref]').forEach((button) => button.setAttribute('aria-pressed', String(state[button.dataset.pref] === button.dataset.value)));
})();
