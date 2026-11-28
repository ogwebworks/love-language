// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

const NOINDEX = ['/result', '/couples/', '/share'];

export default defineConfig({
  site: 'https://lovelanguagelab.com',
  output: 'static',
  devToolbar: { enabled: false },
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'always', ...(process.env.PREVIEW ? { assets: 'assets' } : {}) },
  prefetch: { prefetchAll: false, defaultStrategy: 'hover' },
  integrations: [
    react(),
    mdx(),
    sitemap({
      // Only indexable pages go in the sitemap. /couples/ itself is a landing page and stays indexable.
      filter: (page) => {
        const path = new URL(page).pathname;
        if (path === '/couples/') return true;
        return !NOINDEX.some((p) => path.startsWith(p)) && path !== '/test/';
      },
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
    // PREVIEW=1 (static preview build): no absolute-path modulepreload lists, so relative hosting works.
    build: { cssMinify: 'lightningcss', ...(process.env.PREVIEW ? { modulePreload: false } : {}) },
  },
});
