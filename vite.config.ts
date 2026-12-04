import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ command }) => {
  const isBuild = command === 'build';

  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'icon.svg',
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
        ],
        manifest: {
          id: '/',
          name: "Bel Sekolah Otomatis SD Qur'an Unggulan",
          short_name: 'Bel Sekolah',
          description:
            "Sistem Bel Sekolah Otomatis khusus SD QUR'AN UNGGULAN dengan Murottal otomatis, jadwal presisi, dan mode offline.",
          theme_color: '#2563eb',
          background_color: '#f4f7fb',
          display: 'standalone',
          orientation: 'any',
          start_url: '/',
          scope: '/',
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
          globIgnores: ['**/assets/aistudio/**'],
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
          cleanupOutdatedCaches: true,
          clientsClaim: true,
          skipWaiting: true,
          ignoreURLParametersMatching: [/.*/],
          // Only bind navigateFallback in production build; in dev mode Vite must serve index.html dynamically with @react-refresh preamble
          ...(isBuild
            ? {
                navigateFallback: 'index.html',
                navigateFallbackDenylist: [/^\/api\//],
              }
            : {
                navigateFallback: null,
              }),
          runtimeCaching: [
            {
              urlPattern: /^\/api\/.*/i,
              handler: 'NetworkOnly',
            },
            ...(isBuild
              ? [
                  {
                    urlPattern: ({ request, url }: { request: Request; url: URL }) =>
                      !url.pathname.startsWith('/api/') &&
                      (request.mode === 'navigate' ||
                        url.pathname === '/' ||
                        url.pathname === '/index.html'),
                    handler: 'StaleWhileRevalidate' as const,
                    options: {
                      cacheName: 'app-shell-html-cache',
                      expiration: {
                        maxEntries: 5,
                        maxAgeSeconds: 60 * 60 * 24 * 30,
                      },
                      cacheableResponse: {
                        statuses: [0, 200],
                      },
                      precacheFallback: {
                        fallbackURL: 'index.html',
                      },
                    },
                  },
                  {
                    urlPattern: ({ request, url }: { request: Request; url: URL }) =>
                      url.origin === self.location.origin &&
                      !url.pathname.startsWith('/api/') &&
                      (request.destination === 'script' ||
                        request.destination === 'style' ||
                        request.destination === 'worker'),
                    handler: 'StaleWhileRevalidate' as const,
                    options: {
                      cacheName: 'app-static-assets-cache',
                      expiration: {
                        maxEntries: 60,
                        maxAgeSeconds: 60 * 60 * 24 * 30,
                      },
                      cacheableResponse: {
                        statuses: [0, 200],
                      },
                    },
                  },
                ]
              : []),
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/(res\.cloudinary\.com|archive\.org|.*\.archive\.org)\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'sd-quran-offline-audio-v1',
                expiration: {
                  maxEntries: 80,
                  maxAgeSeconds: 60 * 60 * 24 * 180,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: true,
          type: 'module',
          suppressWarnings: true,
        },
      }),
      {
        name: 'safe-pwa-dev-hmr',
        apply: 'serve',
        enforce: 'post',
        transform(code, id) {
          if (id.includes('pwa-entry-point-loaded')) {
            const safeCode = code
              .replace(/import\.meta\.hot\.on\(/g, 'import.meta.hot?.on(')
              .replace(
                /import\.meta\.hot\.send\(([^)]+)\);/g,
                `import.meta.hot?.on('vite:ws:connect', () => { setTimeout(() => { try { import.meta.hot?.send($1); } catch {} }, 0); });`
              );
            return { code: safeCode, map: null };
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
