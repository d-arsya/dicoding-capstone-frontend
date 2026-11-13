import { defineConfig, loadEnv } from 'vite'
import { devtools } from '@tanstack/devtools-vite'

import { tanstackRouter } from '@tanstack/router-plugin/vite'

import viteReact from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const config = defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    resolve: { tsconfigPaths: true },
    plugins: [
      devtools(),
      tailwindcss(),
      tanstackRouter({ target: 'react', autoCodeSplitting: true }),
      viteReact(),
    ],
    server: {
      // `.localhost` resolves to ::1 first on this development machine.
      // Listening on the IPv6 wildcard also accepts IPv4 on Linux.
      host: '::',
      proxy: {
        '/api': {
          target: env.BACKEND_ORIGIN || 'http://127.0.0.1:4050',
          changeOrigin: false,
          configure(proxy) {
            proxy.on('proxyReq', (proxyRequest, request) => {
              proxyRequest.removeHeader('x-tumbass-host')
              proxyRequest.removeHeader('x-tumbass-timestamp')
              proxyRequest.removeHeader('x-tumbass-signature')
              if (request.headers.host) {
                proxyRequest.setHeader('host', request.headers.host)
              }
            })
          },
        },
      },
    },
  }
})

export default config
