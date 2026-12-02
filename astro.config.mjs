// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://cafecosta.nl',
  trailingSlash: 'never',
  // agenda.html i.p.v. agenda/index.html: dan serveert Netlify /agenda zonder doorverwijzing naar /agenda/
  build: { format: 'file' },
  integrations: [
    sitemap({
      // Bedanktpagina's horen niet in Google
      filter: (page) => !page.includes('/bedankt') && !page.includes('/gesolliciteerd'),
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
