import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: 'https://v16-worker.v16.workers.dev',
        changeOrigin: true,
        secure: false,
      }
    }
  }
})
