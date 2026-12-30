import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/** Gộp mọi thứ vào một file HTML, vì artifact chạy trong khung kín. */
const singleFile: Plugin = {
  name: 'single-file',
  enforce: 'post',
  generateBundle: {
    // Chạy sau cùng, khi Vite đã điền xong các chỗ tải sau.
    order: 'post',
    handler(_, bundle) {
      const page = bundle['index.html']
      if (page?.type !== 'asset') return
      let html = String(page.source)
      for (const [name, file] of Object.entries(bundle)) {
        if (file.type === 'chunk') {
          html = html.replace(/\s*<script type="module"[^>]*><\/script>/, '')
          const code = file.code.replaceAll('</script', '<\\/script').replaceAll('<!--', '<\\!--')
          html = html.replace('</body>', () => `<script type="module">${code}</script>\n  </body>`)
        } else if (name.endsWith('.css')) {
          html = html.replace(/\s*<link rel="stylesheet"[^>]*>/, '')
          html = html.replace('</head>', () => `<style>${file.source}</style>\n  </head>`)
        } else continue
        delete bundle[name]
      }
      page.source = html
    },
  },
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), ...(mode === 'artifact' ? [singleFile] : [])],
  // Three.js tải sau, khai báo trước để lần mở đầu tiên không bị tải lại trang.
  optimizeDeps: { include: ['three'] },
  build: mode === 'artifact' ? { outDir: 'dist-artifact', modulePreload: false, assetsInlineLimit: 200_000, cssCodeSplit: false, rolldownOptions: { output: { codeSplitting: false } } } : {},
  server: { host: '127.0.0.1', port: 3134, strictPort: true },
  preview: { host: '127.0.0.1', port: 3134, strictPort: true },
}))
