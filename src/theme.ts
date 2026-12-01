/**
 * SOURCE DE VÉRITÉ UNIQUE des couleurs (et des polices) du site.
 *
 * - CSS : `vite.config.ts` injecte ces valeurs en variables `--…` dans le <head>
 *   (voir `cssVariables()`), y compris en build statique, donc sans flash.
 * - WebGL : les shaders et particules reçoivent ces mêmes valeurs en uniforms
 *   (voir `src/gl/stage.ts`, via `rgb()`).
 *
 * Changer une valeur ici répercute partout. Ne jamais écrire une couleur en dur ailleurs.
 */
export const colors = {
  /** fond */
  night: '#07050D',
  /** profondeur, fumée */
  indigo: '#171049',
  /** base */
  blueViolet: '#2C196A',
  /** accent */
  stageViolet: '#761F89',
  /** Lune, douceur */
  lavender: '#9A56A7',
  /** face argent du CD */
  silver: '#C9CCD6',
  /** LED, texte */
  moonWhite: '#F4F1F8',
} as const;

/** Face irisée du CD — réservée aux moments forts. Dégradé cyclique en 4 arrêts. */
export const iridescent = ['#5EE7F0', '#D670A2', '#F2D48A', '#8EF0B5'] as const;

/** Typographie (proposition, à valider). Les familles sont chargées dans `src/styles.css`. */
export const fonts = {
  display: "'Syne Variable', 'Syne', 'Avenir Next', 'Segoe UI', system-ui, sans-serif",
  body: "'Instrument Sans Variable', 'Instrument Sans', 'Avenir Next', 'Segoe UI', system-ui, sans-serif",
} as const;

export type ColorToken = keyof typeof colors;
export type Rgb = [number, number, number];

/** '#RRGGBB' → [r, g, b] entre 0 et 1 (pour les uniforms GLSL). */
export function rgb(hex: string): Rgb {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

const kebab = (s: string) => s.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase());
const channels = (hex: string) =>
  rgb(hex)
    .map((v) => Math.round(v * 255))
    .join(' ');

/** Déclarations CSS `--token: valeur;` (+ variantes `--token-rgb` pour gérer l'alpha). */
export function cssVariables(): string {
  const out: string[] = [];
  for (const [name, hex] of Object.entries(colors)) {
    out.push(`--${kebab(name)}:${hex}`, `--${kebab(name)}-rgb:${channels(hex)}`);
  }
  iridescent.forEach((hex, i) => out.push(`--iri-${i + 1}:${hex}`));
  out.push(`--iridescent:linear-gradient(100deg,${iridescent.join(',')})`);
  out.push(`--iridescent-conic:conic-gradient(from 20deg,${[...iridescent, ...iridescent, iridescent[0]].join(',')})`);
  out.push('--cursor-neon:linear-gradient(100deg,#f954ff,#b465ff 29%,#787aff 55%,#d8caff 76%,#ffdc62 92%,#fff3aa)');
  out.push(`--font-display:${fonts.display}`, `--font-body:${fonts.body}`);
  return `:root{${out.join(';')}}`;
}
