import '@fontsource-variable/overpass/wght.css'
import './styles/tokens.css'
import './styles/base.css'
import './guest/pages.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { CameraPage } from './guest/Camera'
import { Home } from './guest/Home'
import { Place } from './guest/Place'
import { Steps } from './guest/Steps'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/noi/:id" element={<Place />} />
        <Route path="/di" element={<CameraPage />} />
        <Route path="/cac-buoc" element={<Steps />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
