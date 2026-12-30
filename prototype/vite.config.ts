import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  // Three.js tải sau, khai báo trước để lần mở đầu tiên không bị tải lại trang.
  optimizeDeps: { include: ['three'] },
  server: { host: '127.0.0.1', port: 3134, strictPort: true },
  preview: { host: '127.0.0.1', port: 3134, strictPort: true },
})
