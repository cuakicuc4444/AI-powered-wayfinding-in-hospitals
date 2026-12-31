/* Phản hồi cho các nút của bản mẫu: đổi lựa chọn, lọc danh sách, báo kết quả giả lập. */
(function () {
  const SELECTED = /background:\s*(#0f6e66|#dcefea)/;
  const MESSAGES = {
    'Quét bằng điện thoại': 'Bản mẫu: sẽ mở camera để quét mặt bằng.',
    'Lưu giờ': 'Đã lưu giờ hoạt động.',
    'Thêm điểm đo': 'Đứng tại điểm cần đo rồi bấm vào bản đồ.',
    'In hàng loạt': 'Đã tạo file in cho tất cả mã QR.',
    'In': 'Đã gửi mã QR đến máy in.',
    'Tạo API key': 'Đã tạo key thử: key-mau-****',
    'Tải SDK': 'Bản mẫu: chưa có SDK để tải.',
    'Đổi gói': 'Bản mẫu: chưa mở thanh toán.',
    'Tạo tenant': 'Đã tạo tổ chức mẫu.',
    'Hỏi nhân viên': 'Quầy tiếp đón ở sảnh chính, tầng 1.',
    'Chia sẻ điểm đến': 'Bản mẫu: chưa gửi liên kết thật.',
    'Thêm điểm': 'Chọn thêm nơi muốn ghé trong ô tìm kiếm.',
    'Thêm tòa nhà': 'Bản mẫu: chưa mở biểu mẫu thêm tòa nhà.',
    'Mời người dùng': 'Đã gửi lời mời mẫu.',
    'Lưu': 'Đã lưu thay đổi.',
    'Tải logo lên': 'Bản mẫu: chưa nhận file.',
  };

  const toast = document.createElement('div');
  toast.setAttribute('role', 'status');
  toast.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:50;max-width:min(360px,90vw);padding:12px 18px;border-radius:14px;background:#1f2d2b;color:#fff;font:700 14px Nunito,system-ui,sans-serif;text-align:center;display:none';
  document.body.appendChild(toast);
  let timer = 0;
  function notify(text) {
    toast.textContent = text;
    toast.style.display = 'block';
    clearTimeout(timer);
    timer = setTimeout(() => { toast.style.display = 'none'; }, 2600);
  }

  // Các nút cùng khung và cùng loại, trong đó đúng một nút đang được chọn
  const family = (button) => (button.dataset.view ? 'view' : button.dataset.floor ? 'floor' : 'other');
  const isSelected = (button) => SELECTED.test(button.getAttribute('style') || '');
  function choiceGroup(button) {
    const group = [...button.parentElement.children].filter((item) => item.tagName === 'BUTTON' && family(item) === family(button));
    return group.length > 1 && group.filter(isSelected).length === 1 ? group : null;
  }

  function choose(group, button) {
    const current = group.find(isSelected);
    if (current !== button) {
      const chosen = current.getAttribute('style');
      current.setAttribute('style', button.getAttribute('style'));
      button.setAttribute('style', chosen);
    }
    group.forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
  }

  function filterByFloor(label) {
    const rows = [...document.querySelectorAll('a[href]:not(.to-index)')].filter((row) => /Tầng \d/.test(row.textContent) && row.textContent.trim().length > 12);
    if (!rows.length) return;
    rows.forEach((row) => { row.style.display = label === 'Tất cả tầng' || row.textContent.includes(label) ? '' : 'none'; });
    if (rows.every((row) => row.style.display === 'none')) notify(`Chưa có dữ liệu mẫu ở ${label.toLowerCase()}.`);
  }

  document.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    const label = button.textContent.trim();
    const group = button.getAttribute('style') ? choiceGroup(button) : null;
    if (group) {
      choose(group, button);
      if (!button.dataset.floor && /^(Tất cả tầng|Tầng \d)$/.test(label)) filterByFloor(label);
      return;
    }
    if (button.dataset.floor || button.dataset.view || button.dataset.action) return;
    notify(MESSAGES[label] || `Bản mẫu: “${label}” chưa có chức năng thật.`);
  });
})();
