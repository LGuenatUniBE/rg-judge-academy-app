import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';


// base './' : the app works from any sub-path (GitHub Pages, Netlify, Cloudflare Pages…).
export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.png', 'apple-touch-icon.png', 'logo.png', 'logo-small.png'],
      manifest: {
        name: 'RG Judge Academy',
        short_name: 'RG Judge',
        description: 'Apprendre le Code de pointage FIG de gymnastique rythmique 2025-2028',
        lang: 'fr',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#fbf8f9',
        theme_color: '#fbf8f9',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,mjs,css,html,svg,png,woff2}'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        // The Code content (content/*.json) is NOT part of the build: it is cached at runtime, network first.
        // Replacing public/content/bundle.json on the host updates the Code without rebuilding the app;
        // offline, the last downloaded version is used.
        runtimeCaching: [
          { urlPattern: ({ url }) => String(url).includes('/content/'), handler: 'NetworkFirst', options: { cacheName: 'code-content', networkTimeoutSeconds: 4, expiration: { maxEntries: 10 } } },
        ],
        navigateFallback: 'index.html',
      },
    }),
  ],
  test: { environment: 'jsdom', setupFiles: ['./src/test/setup.ts'] },
} as any);
