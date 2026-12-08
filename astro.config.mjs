import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://normalarchitect.com',
  build: {
    inlineStylesheets: 'auto',   // shared CSS stays cacheable across pages
    assets: 'assets',
  },
  devToolbar: { enabled: false },
  vite: {
    build: {
      assetsInlineLimit: 1024,
      minify: 'esbuild',
    },
  },
});
