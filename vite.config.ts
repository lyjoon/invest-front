import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // 개발 서버로 들어온 /api 요청을 백엔드(Spring Boot, context-path /api)로 넘긴다.
    // 브라우저 입장에서는 같은 주소(localhost:5173)로 요청하므로 CORS 설정이 필요 없다.
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
    },
  },
})
