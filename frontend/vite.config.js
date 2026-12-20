import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const apiPort = loadEnv('development', path.resolve(__dirname, '../backend'), 'PORT').PORT || 5001

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: process.env.NAMAI_BACKEND_URL || 'http://localhost:' + apiPort,
        changeOrigin: true
      }
    }
  }
})
