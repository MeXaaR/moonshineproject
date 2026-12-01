import drawing from './moonshine.svg?raw';

export interface Dot {
  /** colonne / ligne dans la grille (unités = pas entre deux LED) */
  x: number;
  y: number;
  /** rang de la lettre dans « MOONSHINEPROJECT » */
  letter: number;
}
export interface LogoGrid {
  /** centre de chaque lettre (unités grille) */
  letters: { x: number; y: number }[];
  /** même ordre de LED en une ou deux lignes : on peut passer d'une disposition à l'autre */
  dots: Dot[];
  cols: number;
  rows: number;
  twoLines: boolean;
}

// Le dessin SVG est la source des positions des diodes, sur scène comme dans le médaillon.
const artwork = new DOMParser().parseFromString(drawing, 'image/svg+xml');
const words = Array.from(artwork.querySelectorAll('[data-word]'), word => {
  const glyphs = Array.from(word.children, letter => Array.from(letter.querySelectorAll('circle'), led => ({
    x: Number(led.getAttribute('cx')),
    y: Number(led.getAttribute('cy')),
  })));
  const xs = glyphs.flat().map(dot => dot.x);
  return { glyphs, left: Math.min(...xs), width: Math.max(...xs) - Math.min(...xs) };
});

export function buildLogo(twoLines: boolean): LogoGrid {
  const wordGap = 4;
  const width = twoLines ? Math.max(...words.map(w => w.width)) : words[0].width + wordGap + words[1].width;
  const dots: Dot[] = [];
  const letters: LogoGrid['letters'] = [];
  words.forEach((word, row) => {
    const start = twoLines ? (width - word.width) / 2 : row * (words[0].width + wordGap);
    const dx = start - word.left;
    const dy = twoLines ? row * 11.55 : 0;
    for (const glyph of word.glyphs) {
      const index = letters.length;
      const xs = glyph.map(dot => dot.x);
      letters.push({ x: dx + (Math.min(...xs) + Math.max(...xs)) / 2, y: dy + 3.5 });
      for (const dot of glyph) dots.push({ x: dx + dot.x, y: dy + dot.y, letter: index });
    }
  });
  return { dots, letters, cols: width + 1, rows: twoLines ? 19.55 : 8, twoLines };
}

export interface LogoLayout {
  /** pas entre deux LED, en px CSS */
  pitch: number;
  /** position écran (px CSS, origine en haut à gauche) de la LED (0,0) */
  x: number;
  y: number;
}

/** Largeur sous laquelle le logo passe sur deux lignes (même valeur que le CSS). */
export const TWO_LINES_BELOW = 760;

/** Logo réduit en haut à gauche. Les dimensions CSS de `.home` en dépendent. */
export function dockedLayout(grid: LogoGrid): LogoLayout {
  return grid.twoLines ? { pitch: 2.7, x: 18, y: 16 } : { pitch: 3.8, x: 28, y: 22 };
}

/** Logo écrit sur la Lune (toujours sur deux lignes), comme sur scène. `cx`, `cy` : centre de la Lune en px écran. */
export function moonLayout(grid: LogoGrid, cx: number, cy: number, R: number): LogoLayout {
  const pitch = (R * 1.6) / (grid.cols - 1);
  return { pitch, x: cx - ((grid.cols - 1) * pitch) / 2, y: cy - ((grid.rows - 1) * pitch) / 2 };
}

export function mixLayout(a: LogoLayout, b: LogoLayout, t: number): LogoLayout {
  return { pitch: a.pitch + (b.pitch - a.pitch) * t, x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}
