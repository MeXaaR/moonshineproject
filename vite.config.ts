import { defineConfig, type Plugin } from 'vite';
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
        html: html.replace('%THEME_COLOR%', colors.night),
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
  plugins: [themePlugin()],
  build: { target: 'es2022', chunkSizeWarningLimit: 700 },
});
