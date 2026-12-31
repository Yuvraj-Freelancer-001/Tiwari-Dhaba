import path from 'path';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

import runtimeErrorOverlay from '@replit/vite-plugin-runtime-error-modal';

const rawPort = process.env.PORT;

if (!rawPort) {
  throw new Error(
    'PORT environment variable is required but was not provided.',
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

const basePath = process.env.BASE_PATH;

if (!basePath) {
  throw new Error(
    'BASE_PATH environment variable is required but was not provided.',
  );
}

// Canonical origin used in canonical links, sitemap, structured data and
// social tags. Set SITE_URL in the deployment environment (e.g. when a custom
// domain goes live); it falls back to the current Vercel address.
const siteUrl = (process.env.SITE_URL || 'https://tiwari-dhaba-navy.vercel.app')
  .trim()
  .replace(/\/+$/, '');

export default defineConfig(async ({ isSsrBuild }) => ({
  base: basePath,
  define: {
    __SITE_URL__: JSON.stringify(siteUrl),
  },
  plugins: [
    react(),
    tailwindcss(),
    runtimeErrorOverlay(),
    ...(process.env.NODE_ENV !== 'production' &&
    process.env.REPL_ID !== undefined
      ? [
          await import('@replit/vite-plugin-cartographer').then((m) =>
            m.cartographer({
              root: path.resolve(import.meta.dirname, '..'),
            }),
          ),
          await import('@replit/vite-plugin-dev-banner').then((m) =>
            m.devBanner(),
          ),
        ]
      : []),
  ],
  resolve: {
    alias: [
      // Build-time server render only: swap the browser-effects wrapper
      // (gsap, lenis, window) for a plain wrapper. Must come before '@'.
      ...(isSsrBuild
        ? [
            {
              find: /^@\/components\/motion-experience$/,
              replacement: path.resolve(
                import.meta.dirname,
                'src/components/motion-experience.server.tsx',
              ),
            },
          ]
        : []),
      { find: '@', replacement: path.resolve(import.meta.dirname, 'src') },
      {
        find: '@assets',
        replacement: path.resolve(
          import.meta.dirname,
          '..',
          '..',
          'attached_assets',
        ),
      },
    ],
    dedupe: ['react', 'react-dom'],
  },
  root: path.resolve(import.meta.dirname),
  build: {
    outDir: path.resolve(import.meta.dirname, 'dist/public'),
    emptyOutDir: true,
    // The server bundle is a build tool, not something to publish.
    copyPublicDir: !isSsrBuild,
  },
  server: {
    port,
    strictPort: true,
    host: '0.0.0.0',
    allowedHosts: true,
    fs: {
      strict: true,
    },
  },
  preview: {
    port,
    host: '0.0.0.0',
    allowedHosts: true,
  },
}));
