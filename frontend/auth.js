/* Vai trò và phiên đăng nhập của BẢN MẪU. Chỉ để trình diễn giao diện:
   quyền thật phải được máy chủ kiểm ở từng API (xem 03_Requirement_Engineering.md). */
(function () {
  const ROLES = {
    R01: { name: 'Khách', home: 'screens/M01a.html' },
    R02: { name: 'Nhân viên', home: 'screens/M01b.html' },
    R03: { name: 'Chuyên viên tạo bản đồ', home: 'screens/A02a.html' },
    R04: { name: 'Quản lý cơ sở vật chất', home: 'screens/A05a.html' },
    R05: { name: 'Quản trị tổ chức', home: 'screens/Q02a.html' },
    R06: { name: 'Vận hành nền tảng', home: 'screens/K03a.html' },
    R07: { name: 'Nhà tích hợp API', home: 'screens/K01a.html' },
  };
  const MAP = ['R01', 'R02', 'R03', 'R04', 'R05', 'R07'];
  const EDITORS = ['R03', 'R04', 'R05'];
  // Mã màn (hoặc tiền tố) và những vai trò được mở
  const ACCESS = [
    ['M10', Object.keys(ROLES)], ['M', MAP], ['outdoor', MAP], ['A01', Object.keys(ROLES)], ['A', EDITORS],
    ['Q01', EDITORS], ['Q02', ['R05']], ['Q03', ['R05']], ['Q', ['R04', 'R05']],
    ['K03', ['R06']], ['K', ['R05', 'R07']], ['X03', ['R05', 'R07']], ['X', ['R04', 'R05']],
  ];
  const allowed = (code, role) => (ACCESS.find(([prefix]) => code.startsWith(prefix))?.[1] ?? []).includes(role);

  const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
  const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* trình duyệt chặn lưu trữ */ } };

  window.Auth = {
    ROLES,
    allowed,
    session: () => read('session', null),
    signIn: (name, role) => write('session', { name, role }),
    signOut: () => write('session', null),
    accounts: () => read('accounts', []),
    // Không lưu mật khẩu: bản mẫu không được giữ dữ liệu nhạy cảm
    register: (account) => write('accounts', [...read('accounts', []), account]),
  };

  /* ---------- Trên các màn: hiện vai trò và chặn màn không có quyền ---------- */
  const code = window.location.pathname.match(/screens\/([^/]+)\.html$/)?.[1];
  const session = window.Auth.session();
  if (!code || !session || !ROLES[session.role]) return;   // chưa chọn vai trò thì cho xem tự do

  const style = 'font:700 13px Nunito,system-ui,sans-serif;text-decoration:none;';
  const chip = document.createElement('a');
  chip.href = '../index.html';
  chip.textContent = `${ROLES[session.role].name} · đổi`;
  chip.style.cssText = `${style}position:fixed;top:8px;right:8px;z-index:30;padding:9px 14px;border-radius:12px;background:#dcefea;color:#0f6e66`;
  document.body.appendChild(chip);

  // Ẩn mục menu dẫn đến màn không có quyền
  document.querySelectorAll('div[style*="width:220px"] a[href]').forEach((link) => {
    const target = link.getAttribute('href').replace('.html', '');
    if (!allowed(target, session.role)) link.style.display = 'none';
  });

  if (allowed(code, session.role)) return;
  const wall = document.createElement('div');
  wall.setAttribute('role', 'alertdialog');
  wall.style.cssText = 'position:fixed;inset:0;z-index:25;display:flex;align-items:center;justify-content:center;padding:24px;background:rgba(223,227,226,.97)';
  wall.innerHTML = `<div style="max-width:340px;padding:24px;border-radius:24px;background:#fff;text-align:center;font-family:Nunito,system-ui,sans-serif;color:#1f2d2b">
    <h1 style="margin:0 0 8px;font-size:22px">Bạn không có quyền xem màn này</h1><p></p>
    <a href="../index.html" style="${style}display:block;padding:14px;border-radius:16px;background:#0f6e66;color:#fff">Đổi tài khoản</a></div>`;
  wall.querySelector('p').textContent = `Vai trò hiện tại: ${session.role} ${ROLES[session.role].name}.`;
  document.body.appendChild(wall);
})();
