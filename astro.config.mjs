import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  devToolbar: { enabled: false },
  output: 'static',
  build: { format: 'file', inlineStylesheets: 'never' },

  site: 'https://lucas-nieto-portfolio.portfolio-lucas-nieto.workers.dev',
  // The home page CSP only allows script files, so small scripts must not be inlined.
  vite: { plugins: [tailwindcss()], build: { assetsInlineLimit: 0 } },
});
