import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
  server: {
    // In development the frontend runs on Vite (5173) and proxies API calls
    // to FastAPI (8000), matching the single-service production setup.
    proxy: {
      '/api': 'http://127.0.0.1:8000',
    },
  },
})