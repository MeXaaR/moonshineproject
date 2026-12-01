import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import { concertPhotos } from './src/concert-photos.ts';
import { colors, iridescent, cssVariables } from './src/theme.ts';

/** Injecte les tokens de `src/theme.ts` dans le HTML : variables CSS, theme-color, favicon. */
function themePlugin(): Plugin {
  const favicon =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">` +
    iridescent.map((c, i) => `<stop offset="${i / (iridescent.length - 1)}" stop-color="${c}"/>`).join('') +
    `</linearGradient></defs>` +
    `<rect width="64" height="64" rx="14" fill="${colors.night}"/>` +
    `<circle cx="26" cy="32" r="17" fill="${colors.lavender}"/>` +
    `<circle cx="40" cy="32" r="17" fill="url(#g)"/><circle cx="40" cy="32" r="4" fill="${colors.night}"/></svg>`;
  return {
    name: 'moonshine-theme',
    transformIndexHtml(html) {
      return {
        html: html.replace('%THEME_COLOR%', colors.night)
          .replace('<!-- photos-selection -->', () => concertPhotos(true))
          .replace('<!-- photos-album -->', () => concertPhotos(false)),
        tags: [
          { tag: 'style', attrs: { id: 'theme-tokens' }, children: cssVariables(), injectTo: 'head-prepend' },
          {
            tag: 'link',
            attrs: { rel: 'icon', type: 'image/svg+xml', href: `data:image/svg+xml,${encodeURIComponent(favicon)}` },
            injectTo: 'head',
          },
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
