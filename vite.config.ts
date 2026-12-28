import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { PAGINAS } from './src/config/paginas'
import { generarSitemap, renderizarHome, renderizarPagina } from './src/lib/paginasHtml'

// Al terminar el build, escribe dist/plantillas/<slug>.html para cada página de
// cotización (con su título, descripción y texto propios), el texto de la portada y el sitemap.xml con
// todas las direcciones. Es la misma app: solo cambia el HTML de arranque.
// Las plantillas las sirve api/pagina, que les agrega los precios del momento.
function paginasPorCotizacion(): Plugin {
  return {
    name: 'paginas-por-cotizacion',
    apply: 'build',
    closeBundle() {
      const dist = fileURLToPath(new URL('./dist/', import.meta.url))
      const base = readFileSync(dist + 'index.html', 'utf8')
      mkdirSync(dist + 'plantillas', { recursive: true })
      for (const pagina of PAGINAS) {
        writeFileSync(dist + `plantillas/${pagina.slug}.html`, renderizarPagina(base, pagina))
      }
      writeFileSync(dist + 'index.html', renderizarHome(base))
      writeFileSync(dist + 'sitemap.xml', generarSitemap())
    },
  }
}

export default defineConfig({
  plugins: [
    react(),
    paginasPorCotizacion(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: null,
      includeAssets: ['pwa-192x192.png', 'pwa-512x512.png'],
      manifest: {
        id: '/',
        name: 'DollarTracker',
        short_name: 'DollarTracker',
        description:
          'Cotizaciones del dólar (oficial, blue, MEP, CCL, cripto, tarjeta, mayorista), euro, real brasileño, riesgo país, inflación y UVA.',
        lang: 'es-AR',
        theme_color: '#08090c',
        background_color: '#08090c',
        display: 'standalone',
        scope: '/',
        start_url: '/',
        categories: ['finance', 'business'],
        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any maskable',
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2}'],
        globIgnores: ['**/node_modules/**/*', 'plantillas/**'],
        runtimeCaching: [
          {
            urlPattern: ({ sameOrigin }) => !sameOrigin,
            handler: 'NetworkOnly',
          },
        ],
      },
    }),
  ],
})
