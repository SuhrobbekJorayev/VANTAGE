import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The Django API is served from the same host in production (reverse proxy).
// During development Vite proxies /api to Django so no backend CORS changes
// are required.
export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    proxy: {
      '/api': {
        target: process.env.VITE_API_PROXY_TARGET ?? 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
    },
  },
})
