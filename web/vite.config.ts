/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';

/*
 * The AUFPV plugin's pages, built into ../ui (committed; the plugin's ui.static).
 *
 * One classic script (IIFE) and one stylesheet, shared by every page: the app shows plugin pages in a sandboxed frame
 * (an opaque origin), where an ES module script or a lazily loaded chunk is a cross-origin fetch the app's asset
 * server doesn't allow (no Access-Control-Allow-Origin), while a plain <script src> and <link rel=stylesheet> load
 * fine. Fonts go into the stylesheet as data: URLs for the same reason. scripts/pages.mjs then writes the pages
 * (one small HTML file each, <body data-page>) and the language catalogs (i18n/<code>.js).
 *
 * Not minified: the plugin registry refuses minified code, and anyone can read what the pages do.
 */
export default defineConfig(({ command }) => ({
  plugins: [react()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  base: './',
  // A library build leaves process.env alone; React needs its production build here.
  define: command === 'build' ? { 'process.env.NODE_ENV': JSON.stringify('production') } : {},
  publicDir: false,
  build: {
    outDir: '../ui',
    emptyOutDir: true,
    minify: false,
    cssMinify: false,
    sourcemap: false,
    target: 'es2020',
    cssCodeSplit: false,
    reportCompressedSize: false,
    chunkSizeWarningLimit: 4000,
    assetsInlineLimit: (file: string) => (/\.woff2?$/.test(file) ? true : undefined),
    lib: {
      entry: fileURLToPath(new URL('./src/main.tsx', import.meta.url)),
      name: 'FrpAufpvPages',
      formats: ['iife'],
      fileName: () => 'assets/aufpv.js',
      cssFileName: 'assets/aufpv',
    },
    rollupOptions: {
      output: { inlineDynamicImports: true },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    css: false,
    restoreMocks: true,
    testTimeout: 15_000,
  },
}));
