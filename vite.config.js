import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import asyncCss from './vite-plugin-async-css.js';
import { SW_FALLBACK_ALLOW, SW_IMAGE_RE, SW_AUDIO_RE, APP_SHELL, swCacheCaps } from './sw-routes.js';
import { audioCacheName } from './sw-audio-cache.js';
import { WORD_COUNT } from './src/data/wordCount.js';
import { STEP_COUNT } from './src/data/stepCount.js';
import { startHtml } from './scripts/start-html.mjs';

// index.html's prerendered copy and meta write the one word count as %WORD_COUNT% and the steps of a set as %STEP_COUNT% (persona P5:
// the same number as the app and every generated page; it was a stale hand-typed 480).
const wordCountHtml = () => ({
  name: 'cde-word-count',
  transformIndexHtml: { order: 'pre', handler: (html) => startHtml(html).replaceAll('%WORD_COUNT%', String(WORD_COUNT)).replaceAll('%STEP_COUNT%', String(STEP_COUNT)) },
});

// Runtime-cache caps follow the real file counts (sw-routes.js; 1.5x headroom, swCacheCaps.test.js).
const SW_CAPS = swCacheCaps();

export default defineConfig({
  plugins: [
    wordCountHtml(),
    react(),
    tailwindcss(),
    asyncCss(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['favicon.png', 'icon-192.png', 'icon-512.png', 'og-image.png'],
      workbox: {
        globPatterns: ['**/*.{js,css,html}', 'images/avatars/*.svg', 'favicon.png', 'icon-192.png', 'icon-512.png', 'og-image.png'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        clientsClaim: true,
        skipWaiting: true,
        // scripts/app-shell.mjs moves the app's page to /app/ after this build, so the worker stores it under that name.
        // "/" (the hub) comes from the network; without one, the app opens there as it always did.
        manifestTransforms: [(entries) => ({ manifest: entries.map((e) => (e.url === 'index.html' ? { ...e, url: APP_SHELL.slice(1) } : e)), warnings: [] })],
        navigateFallback: APP_SHELL.slice(1),
        navigateFallbackAllowlist: [SW_FALLBACK_ALLOW],
        navigateFallbackDenylist: [/\/images\//, /\/api\//, /\/battle\//, /\/vocabulary\//, /\/printable-flashcards\//, /\/guides\//, /\/about\//, /\/he\//, /\.webp$/, /\.png$/, /\.js$/, /\.css$/],
        runtimeCaching: [
          {
            urlPattern: SW_IMAGE_RE,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'word-images-v12' /* 12-25: 41 word pictures were redrawn under the same names */,
              expiration: {
                // Must exceed the full image set or the cache thrashes and quizzes re-fetch.
                maxEntries: SW_CAPS.imageCap,
                maxAgeSeconds: 30 * 24 * 60 * 60,
              },
            },
          },
          {
            urlPattern: SW_AUDIO_RE,
            handler: 'StaleWhileRevalidate',
            options: {
              // Bump = add a file to scripts/audio-cache-bumps/ (sw-audio-cache.js), never edit a version here.
              cacheName: audioCacheName(),
              expiration: {
                // Word, sentence (audio/s), CVC, pairs and game audio: all match /audio/.
                maxEntries: SW_CAPS.audioCap,
                maxAgeSeconds: 30 * 24 * 60 * 60,
              },
            },
          },
          {
            // API calls are live data (battle polls /api/live every 2 s, beacons): never cache them.
            // Under the catch-all below, each poll was written to Cache Storage and pushed real
            // pages out of the 'pages' cache.
            urlPattern: /\/api\//,
            handler: 'NetworkOnly',
          },
          {
            urlPattern: ({ url, request }) => request.mode === 'navigate' && url.pathname === '/',
            handler: 'NetworkFirst',
            options: { cacheName: 'pages', precacheFallback: { fallbackURL: APP_SHELL.slice(1) } },
          },
          {
            urlPattern: /^https?:\/\/.*$/,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'pages',
              expiration: {
                // Static pages plus each game's html/js/css; a few visited games fill 50.
                maxEntries: 200,
                maxAgeSeconds: 24 * 60 * 60,
              },
            },
          },
        ],
      },
      manifest: {
        name: 'Children Do English',
        // an installed app keeps opening the app, not the hub; id = the address it was installed under
        id: '/',
        start_url: '/app',
        short_name: 'KidsEnglish',
        description: 'Fun English vocabulary learning for kids ages 6-12',
        theme_color: '#fff8e8',
        background_color: '#fff8e8',
        display: 'standalone',
        orientation: 'portrait',
        categories: ['education', 'games', 'kids'],
        icons: [
          {
            src: 'icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          // Full-bleed, lettering inside the 40% safe zone (scripts/generate-icons.js maskable).
          // The `any` icons have transparent rounded corners, which showed through the mask.
          {
            src: 'icon-maskable-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'maskable',
          },
          {
            src: 'icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
    }),
  ],
  build: {
    rollupOptions: {
      output: {
        // Vite 8 (rolldown) replaced object-form manualChunks with codeSplitting
        codeSplitting: {
          groups: [
            { name: 'icons', test: /node_modules[\\/]lucide-react[\\/]/ },
            { name: 'vendor', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
            // The word list (~60% of the old entry chunk) in its own chunk: still loaded up front (23 modules
            // import WORDS synchronously), but a code-only deploy no longer busts it, and it downloads in
            // parallel with the entry (modulepreload). Lazy-loading it is the next step (audit 11-18 A).
            { name: 'words', test: /src[\\/]data[\\/](words|imageStyle)\.js$/ },
          ],
        },
      },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/setupTests.js',
    exclude: ['e2e/**', 'node_modules/**', 'game-kit/**', 'templates/**', '.claude/**'], // .claude/worktrees = agent checkouts (11-08) // templates/ = kit harness CLIs, .spec named but not vitest suites
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
      include: ['src/**/*.{js,jsx}'],
      exclude: ['src/setupTests.js', 'src/__tests__/**'],
    },
  },
});
