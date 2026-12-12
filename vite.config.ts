import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  build: { target: 'es2020', chunkSizeWarningLimit: 800 },
  preview: { port: 4185, strictPort: true },
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'गारो — इँटा, सिमेन्ट, बालुवा हिसाब',
        short_name: 'गारो',
        description: 'गारो, प्लास्टर र ढलानको सामान हिसाब — फिट-इन्चमा।',
        lang: 'ne',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#f4ecdf',
        theme_color: '#8e3418',
        icons: [
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,woff,webmanifest}'],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        navigateFallback: 'index.html'
      }
    })
  ],
  test: { environment: 'node', include: ['tests/**/*.test.ts'] }
} as any);
