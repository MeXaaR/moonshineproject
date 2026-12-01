import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import { concertPhotos } from './src/concert-photos.ts';
import { colors, cssVariables } from './src/theme.ts';

import { logoPath, pageFromPath, pageMetadata } from './src/page-metadata.ts';

/** Thème et métadonnées présents dans chaque page HTML, dès la première requête. */
function themePlugin(): Plugin {
  return {
    name: 'moonshine-theme',
    transformIndexHtml(html, context) {
      const page = pageMetadata(pageFromPath(context.path));
      return {
        html: html.replace('%THEME_COLOR%', colors.night)
          .replace('<!-- photos-selection -->', () => concertPhotos(true))
          .replace('<!-- photos-album -->', () => concertPhotos(false)),
        tags: [
          { tag: 'style', attrs: { id: 'theme-tokens' }, children: cssVariables(), injectTo: 'head-prepend' },
          { tag: 'link', attrs: { rel: 'icon', href: logoPath, type: 'image/png', sizes: '384x384' } },
          { tag: 'title', children: page.title },
          { tag: 'meta', attrs: { name: 'description', content: page.description } },
          { tag: 'link', attrs: { rel: 'canonical', href: page.url } },
          { tag: 'script', attrs: { id: 'page-schema', type: 'application/ld+json' }, children: page.jsonLd },
        ],
      };
    },
  };
}

export default defineConfig({
  plugins: [
    {
      name: 'moonshine-pages',
      transformIndexHtml: {
        order: 'pre',
        handler: html => html.replace('<!-- site-content -->', () =>
          readFileSync(new URL('./src/site.html', import.meta.url), 'utf8')),
      },
    },
    themePlugin(),
  ],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 700,
    rolldownOptions: { input: ['index.html', 'galerie/index.html', 'mentions-legales/index.html'] },
  },
});
