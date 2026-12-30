import '@fontsource-variable/overpass/wght.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate as Redirect, Route, Routes } from 'react-router-dom'
import { Navigate } from './guest/Navigate'
import './styles/tokens.css'
import './styles/base.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/di" element={<Navigate />} />
        {/* Tạm thời: các màn hình khác làm sau khi duyệt phong cách. */}
        <Route path="*" element={<Redirect to="/di?tai=cua-chinh&den=noi-soi" replace />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
