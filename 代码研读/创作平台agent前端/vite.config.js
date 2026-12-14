import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { localChat } from './scripts/local-creator-agent.mjs'

// 后端默认 8001（与 backend/.env.example 保持一致），可通过 VITE_BACKEND 覆盖
const BACKEND = process.env.VITE_BACKEND || 'http://127.0.0.1:8001'
const allowedPreviewHosts = ['.preview.with.woa.com', '.devnet-preview.with.woa.com']

export default defineConfig({
  base: './',
  envPrefix: 'VITE_AGENT_API',
  plugins: [react(), {
    name: 'huolong-local-chat',
    apply: 'serve',
    configureServer(server) {
      if (!process.env.VITE_BACKEND && !server.config.env.VITE_AGENT_API) {
        server.middlewares.use(localChat())
      }
    },
  }],
  server: {
    host: '0.0.0.0',
    port: 3000,
    strictPort: true,
    open: false,
    allowedHosts: allowedPreviewHosts,
    // 把 /api/* 转发到后端，前端不用关心 CORS；流式 SSE 由 http-proxy 透传
    proxy: {
      '/api': {
        target: BACKEND,
        changeOrigin: true,
      },
    },
  },
  preview: {
    host: '0.0.0.0',
    port: 3000,
    strictPort: true,
    allowedHosts: allowedPreviewHosts,
  },
})
