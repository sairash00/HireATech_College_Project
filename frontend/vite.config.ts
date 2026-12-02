import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The React dev server proxies /api to the Express backend so the browser
// talks to a single origin. That keeps the httpOnly `hat_session` cookie
// working without any CORS setup (see context/TECHNICAL.md section 4).
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true,
      },
    },
  },
})
