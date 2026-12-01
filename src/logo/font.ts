/**
 * Logo « MOONSHINE PROJECT » en matrice de points LED, généré en code.
 * Police 5×7, toutes les lettres dans la même grille : les O de MOON sont les mêmes
 * que celui de PROJECT (un peu tassés, comme sur la Lune de scène).
 */
const GLYPHS: Record<string, string[]> = {
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  N: ['10001', '11001', '11001', '10101', '10011', '10011', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['111', '010', '010', '010', '010', '010', '111'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  J: ['00111', '00010', '00010', '00010', '00010', '10010', '01100'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
};
const WORDS = ['MOONSHINE', 'PROJECT'] as const;
const ROWS = 7;
const WORD_GAP = 4;
const LINE_GAP = 2;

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

const wordWidth = (word: string) => [...word].reduce((sum, ch, i) => sum + GLYPHS[ch][0].length + (i ? 1 : 0), 0);

export function buildLogo(twoLines: boolean): LogoGrid {
  const widths = WORDS.map(wordWidth);
  const cols = twoLines ? Math.max(...widths) : widths[0] + WORD_GAP + widths[1];
  const rows = twoLines ? ROWS * 2 + LINE_GAP : ROWS;
  const dots: Dot[] = [];
  const letters: { x: number; y: number }[] = [];
  WORDS.forEach((word, w) => {
    let x0 = twoLines ? Math.round((cols - widths[w]) / 2) : w === 0 ? 0 : widths[0] + WORD_GAP;
    const y0 = twoLines ? w * (ROWS + LINE_GAP) : 0;
    for (const ch of word) {
      const letter = letters.length;
      letters.push({ x: x0 + (GLYPHS[ch][0].length - 1) / 2, y: y0 + (ROWS - 1) / 2 });
      GLYPHS[ch].forEach((row, y) =>
        [...row].forEach((bit, x) => {
          if (bit === '1') dots.push({ x: x0 + x, y: y0 + y, letter });
        }),
      );
      x0 += GLYPHS[ch][0].length + 1;
    }
  });
  return { dots, letters, cols, rows, twoLines };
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
