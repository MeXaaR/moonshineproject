import { buildLogo } from './font';

/**
 * Version statique du logo (SVG), utilisée sans WebGL ou avec « réduire les animations ».
 * Même grille que la version WebGL ; couleurs via les variables CSS issues de theme.ts.
 */
export function logoSvg(twoLines: boolean): string {
  const g = buildLogo(twoLines);
  const pad = 1;
  const dots = g.dots.map((d) => `<circle cx="${d.x}" cy="${d.y}" r=".33"/>`).join('');
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-pad} ${-pad} ${g.cols - 1 + pad * 2} ${g.rows - 1 + pad * 2}" role="img" aria-label="Moonshine Project">` +
    `<g fill="var(--moon-white)">${dots}</g></svg>`
  );
}
