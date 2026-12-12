import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    // App instalável + funciona sem internet (só aparece no "npm run build", não no modo de desenvolvimento)
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icone.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Lumen',
        short_name: 'Lumen',
        description: 'Suas notas e estudos num lugar só',
        lang: 'pt-BR',
        start_url: '/',
        display: 'standalone',
        background_color: '#F5F5F7',
        theme_color: '#5B7FFF',
        icons: [
          { src: 'icone-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icone-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icone-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        navigateFallback: '/index.html',
        // O app (telas, código, ícones) fica guardado no aparelho
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        runtimeCaching: [
          {
            // Dados (notas, tarefas…): tenta a internet primeiro; sem internet, mostra a última cópia
            urlPattern: ({ url, request }) =>
              request.method === 'GET' && url.hostname.endsWith('.supabase.co') && url.pathname.startsWith('/rest/v1/'),
            handler: 'NetworkFirst',
            options: {
              cacheName: 'lumen-api',
              networkTimeoutSeconds: 4,
              expiration: { maxEntries: 200, maxAgeSeconds: 30 * 24 * 3600 },
            },
          },
        ],
      },
    }),
  ],
  // O editor de notas passa de 500 KB, mas só carrega quando abre uma nota
  build: { chunkSizeWarningLimit: 700 },
})
