/* Khung chia sẻ điểm đến: hiện liên kết mở thẳng đúng đích. */
window.sharePlace = function (title, url) {
  const phone = document.querySelector('.phone');
  phone.querySelector('.share-sheet')?.remove();
  const sheet = document.createElement('div');
  sheet.className = 'share-sheet';
  sheet.setAttribute('role', 'dialog');
  sheet.setAttribute('aria-label', 'Chia sẻ điểm đến');
  sheet.innerHTML = `<h2></h2><input readonly aria-label="Liên kết"><p class="muted" role="status">Người nhận mở liên kết sẽ thấy đúng nơi này.</p>
    <button type="button" class="primary" data-action="copy">Sao chép liên kết</button>
    ${navigator.share ? '<button type="button" data-action="send">Gửi qua ứng dụng khác</button>' : ''}
    <button type="button" data-action="dismiss">Đóng</button>`;
  sheet.querySelector('h2').textContent = title;
  const field = sheet.querySelector('input');
  const note = sheet.querySelector('p');
  field.value = url;
  if (window.location.protocol === 'file:') note.textContent = 'Đang mở từ máy bạn nên liên kết chỉ dùng được trên máy này.';
  sheet.addEventListener('click', async (event) => {
    event.stopPropagation();
    const action = event.target.closest('button')?.dataset.action;
    if (action === 'dismiss') sheet.remove();
    if (action === 'send') navigator.share({ title, url }).catch(() => {});
    if (action === 'copy') {
      field.select();
      try { await navigator.clipboard.writeText(url); note.textContent = 'Đã sao chép.'; }
      catch { note.textContent = 'Không sao chép tự động được. Liên kết đã bôi đen, hãy sao chép bằng tay.'; }
    }
  });
  phone.appendChild(sheet);
};
