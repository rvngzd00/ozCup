import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig(({ mode }) => ({
  appType: mode === 'demo' ? 'mpa' : 'spa',
  plugins: [
    react(),
    mode === 'demo' && {
      name: 'demo-directory-urls',
      configurePreviewServer(server) {
        server.middlewares.use((req, res, next) => {
          req.url = req.url.replace(/^\/(az|ru|en)(?=\?|$)/, '/$1/')
          next()
        })
      },
    },
  ],
  build: { assetsInlineLimit: 0 },
  server: {
    host: '127.0.0.1',
    fs: { deny: ['.local/**', '**/.local/**', '**/.env*', '**/.git/**', '**/*.{crt,pem}'] },
  },
}))
