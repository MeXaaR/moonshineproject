import { buildLogo } from './font';

/**
 * Version statique du logo (SVG), utilisée sans WebGL ou avec « réduire les animations ».
 * Même grille que la version WebGL ; couleurs via les variables CSS issues de theme.ts.
 */
export function logoSvg(twoLines: boolean, moonInFirstO: boolean): string {
  const g = buildLogo(twoLines);
  const pad = 1;
  const id = `lg${twoLines ? 2 : 1}${moonInFirstO ? 'm' : 'l'}`;
  const dots = g.dots
    .filter((d) => d.kind === 0 || !moonInFirstO)
    .map((d) => `<circle cx="${d.x}" cy="${d.y}" r=".33"/>`)
    .join('');
  const [a, b] = g.slots;
  const r = g.slotRadius;
  const moon = moonInFirstO ? `<circle cx="${a.x}" cy="${a.y}" r="${r}" fill="url(#${id}-moon)"/>` : '';
  const cd =
    `<circle cx="${b.x}" cy="${b.y}" r="${r}" fill="url(#${id}-cd)"/>` +
    `<circle cx="${b.x}" cy="${b.y}" r="${r * 0.3}" fill="var(--silver)" opacity=".55"/>` +
    `<circle cx="${b.x}" cy="${b.y}" r="${r * 0.12}" fill="var(--night)"/>`;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-pad} ${-pad} ${g.cols - 1 + pad * 2} ${g.rows - 1 + pad * 2}" role="img" aria-label="Moonshine Project">` +
    `<defs><radialGradient id="${id}-moon" cx=".38" cy=".35" r=".8">` +
    `<stop offset="0" stop-color="var(--moon-white)"/><stop offset=".55" stop-color="var(--lavender)"/><stop offset="1" stop-color="var(--blue-violet)"/></radialGradient>` +
    `<linearGradient id="${id}-cd" x1="0" y1="0" x2="1" y2="1">` +
    `<stop offset="0" stop-color="var(--iri-1)"/><stop offset=".35" stop-color="var(--iri-2)"/><stop offset=".7" stop-color="var(--iri-3)"/><stop offset="1" stop-color="var(--iri-4)"/></linearGradient></defs>` +
    `<g fill="var(--moon-white)">${dots}</g>${moon}${cd}</svg>`
  );
}
