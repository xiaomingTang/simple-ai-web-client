import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const backendUrl = `http://localhost:${env.PORT || 3000}`

  return {
    plugins: [react(), tailwindcss()],
    root: 'web',
    build: {
      outDir: '../dist/web',
      emptyOutDir: true,
    },
    server: {
      port: 5173,
      proxy: {
        '/api/chat': backendUrl,
        '/api/health': backendUrl,
      },
    },
  }
})
