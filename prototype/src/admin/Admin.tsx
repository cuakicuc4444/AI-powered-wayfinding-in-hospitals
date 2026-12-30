import { ExternalLink, LogOut } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { APP_NAME } from '../data/hospital'
import { resetAll, useStore } from '../lib/store'
import { Closures } from './Closures'
import { Editor } from './Editor'
import { ImportPlan } from './ImportPlan'
import { Release } from './Release'
import './Admin.css'

const SESSION = 'medinav-quan-tri'

/** Trình duyệt có thể chặn lưu trữ; khi đó chỉ phải đăng nhập lại sau khi tải trang. */
function remember(value?: '1' | null) {
  try {
    if (value === undefined) return sessionStorage.getItem(SESSION) === '1'
    if (value) sessionStorage.setItem(SESSION, value)
    else sessionStorage.removeItem(SESSION)
  } catch {
    // Không lưu được thì thôi.
  }
  return value === '1'
}

export default function Admin() {
  const [signedIn, setSignedIn] = useState(() => remember())
  const [leaving, setLeaving] = useState(false)
  const { draft, closures } = useStore()
  const { search } = useLocation()

  if (!signedIn) {
    return (
      <main className="login">
        <p className="app-name">{APP_NAME}</p>
        <h1>Quản trị bản đồ</h1>
        <p>Đóng lối tạm, sửa bản đồ và phát hành bản mới cho khách.</p>
        <button
          type="button"
          className="btn btn-main"
          onClick={() => {
            remember('1')
            setSignedIn(true)
          }}
        >
          Đăng nhập bằng tài khoản bệnh viện
        </button>
        <p className="note">Bản thử không kiểm tra tài khoản. Bản thật chuyển sang trang đăng nhập của bệnh viện, không giữ mật khẩu ở đây.</p>
      </main>
    )
  }

  return (
    <div className="admin">
      <header className="admin-top">
        <p className="app-name">{APP_NAME}</p>
        <nav aria-label="Quản trị">
          <NavLink to="/quan-tri/loi-dong">Lối đóng{closures.length > 0 && ` (${closures.length})`}</NavLink>
          <NavLink to="/quan-tri/ban-do">Sửa bản đồ</NavLink>
          <NavLink to="/quan-tri/nhap">Nhập mặt bằng</NavLink>
          <NavLink to="/quan-tri/phat-hanh">Phát hành{draft && ' (có bản nháp)'}</NavLink>
        </nav>
        <div className="admin-side">
          {import.meta.env.MODE === 'artifact' ? (
            <Link className="btn" to="/">
              Xem như khách
            </Link>
          ) : (
            <a className="btn" href={import.meta.env.BASE_URL} target="_blank" rel="noreferrer">
              Xem như khách
              <ExternalLink size={18} aria-hidden />
            </a>
          )}
          <button
            type="button"
            className="btn"
            onClick={() => {
              remember(null)
              setSignedIn(false)
            }}
          >
            <LogOut size={18} aria-hidden />
            Đăng xuất
          </button>
        </div>
      </header>
      <Routes>
        <Route path="loi-dong" element={<Closures />} />
        <Route path="ban-do" element={<Editor key={search} />} />
        <Route path="nhap" element={<ImportPlan />} />
        <Route path="phat-hanh" element={<Release />} />
        <Route path="*" element={<Navigate to="/quan-tri/loi-dong" replace />} />
      </Routes>
      <footer className="admin-foot">
        Bản thử. Dữ liệu minh họa, chỉ lưu trong trình duyệt này.
        {leaving ? (
          <>
            <strong>Xóa mọi thay đổi?</strong>
            <button type="button" className="link" onClick={() => (resetAll(), setLeaving(false))}>
              Xóa
            </button>
            <button type="button" className="link" onClick={() => setLeaving(false)}>
              Giữ lại
            </button>
          </>
        ) : (
          <button type="button" className="link" onClick={() => setLeaving(true)}>
            Đặt lại dữ liệu mẫu
          </button>
        )}
      </footer>
    </div>
  )
}
