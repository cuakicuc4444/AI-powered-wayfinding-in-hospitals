import '@fontsource-variable/overpass/wght.css'
import './styles/tokens.css'
import './styles/base.css'
import './guest/pages.css'
import { lazy, StrictMode, Suspense, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, MemoryRouter, Navigate, Route, Routes } from 'react-router-dom'
import { CameraPage } from './guest/Camera'
import { Home } from './guest/Home'
import { Place } from './guest/Place'
import { Steps } from './guest/Steps'
import { Where } from './guest/Where'

const Admin = lazy(() => import('./admin/Admin'))

/** Trong artifact, trang không có đường dẫn riêng nên lịch sử màn hình giữ trong bộ nhớ. */
const router = (screens: ReactNode) =>
  import.meta.env.MODE === 'artifact' ? <MemoryRouter>{screens}</MemoryRouter> : <BrowserRouter basename={import.meta.env.BASE_URL}>{screens}</BrowserRouter>

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {router(
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/noi/:id" element={<Place />} />
        <Route path="/di" element={<CameraPage />} />
        <Route path="/vi-tri" element={<Where />} />
        <Route path="/cac-buoc" element={<Steps />} />
        <Route
          path="/quan-tri/*"
          element={
            <Suspense>
              <Admin />
            </Suspense>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>,
    )}
  </StrictMode>,
)
