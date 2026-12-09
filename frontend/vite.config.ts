import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { mockApi } from './mock-api/plugin'

// A API .NET expõe as rotas sem prefixo (/pedidos...). O front chama /api/* e o proxy remove o prefixo.
// Porta 5080: no macOS a 5000 é ocupada pelo Receptor AirPlay.
const apiTarget = process.env.VITE_API_TARGET ?? 'http://localhost:5080'
// VITE_API_MOCK=1 (npm run dev:mock) troca o proxy pela API simulada de mock-api/.
const useMock = process.env.VITE_API_MOCK === '1'

export default defineConfig(() => ({
  plugins: [vue(), tailwindcss(), ...(useMock ? [mockApi()] : [])],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    port: 5173,
    proxy: useMock ? undefined : {
      '/api': {
        target: apiTarget,
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
}))
