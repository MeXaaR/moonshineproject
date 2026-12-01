/**
 * Logo « MOONSHINE PROJECT » en matrice de points LED, généré en code.
 * Police 5×7 ; les deux O de MOON sont des emplacements ronds 7×7 :
 *  - 1er O : accueille la Lune, puis se remplit de LED quand elle le quitte ;
 *  - 2e O  : accueille le CD (aucune LED).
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
/** O rond 7×7 qui remplit le 1er emplacement une fois la Lune partie. */
const ROUND_O = ['0011100', '0100010', '1000001', '1000001', '1000001', '0100010', '0011100'];

const WORDS = ['MOONSHINE', 'PROJECT'] as const;
const SLOT_W = 7;
const ROWS = 7;
const WORD_GAP = 4;
const LINE_GAP = 2;

export interface Dot {
  /** colonne / ligne dans la grille (unités = pas entre deux LED) */
  x: number;
  y: number;
  /** ordre d'allumage normalisé 0..1 */
  delay: number;
  /** 0 = LED normale, 1 = LED du 1er O (s'allume quand la Lune est sortie) */
  kind: 0 | 1;
}
export interface LogoGrid {
  dots: Dot[];
  cols: number;
  rows: number;
  /** centres des deux O de MOON (unités grille) */
  slots: [{ x: number; y: number }, { x: number; y: number }];
  /** rayon d'un disque logé dans un O (unités grille) */
  slotRadius: number;
  twoLines: boolean;
}

const isSlot = (word: number, letter: number) => word === 0 && (letter === 1 || letter === 2);
const letterWidth = (word: number, letter: number) =>
  isSlot(word, letter) ? SLOT_W : GLYPHS[WORDS[word][letter]][0].length;
const wordWidth = (word: number) =>
  [...WORDS[word]].reduce((sum, _, i) => sum + letterWidth(word, i) + (i ? 1 : 0), 0);

// pseudo-aléatoire déterministe (le logo s'allume toujours pareil)
const rand = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

export function buildLogo(twoLines: boolean): LogoGrid {
  const widths = [wordWidth(0), wordWidth(1)];
  const cols = twoLines ? Math.max(...widths) : widths[0] + WORD_GAP + widths[1];
  const rows = twoLines ? ROWS * 2 + LINE_GAP : ROWS;
  const totalLetters = WORDS[0].length + WORDS[1].length;
  const dots: Dot[] = [];
  const slots: { x: number; y: number }[] = [];
  let n = 0;

  WORDS.forEach((word, w) => {
    let x0 = twoLines ? Math.round((cols - widths[w]) / 2) : w === 0 ? 0 : widths[0] + WORD_GAP;
    const y0 = twoLines ? w * (ROWS + LINE_GAP) : 0;
    [...word].forEach((ch, l) => {
      const width = letterWidth(w, l);
      if (isSlot(w, l)) {
        const first = slots.length === 0;
        slots.push({ x: x0 + (SLOT_W - 1) / 2, y: y0 + (ROWS - 1) / 2 });
        if (first) {
          ROUND_O.forEach((row, y) =>
            [...row].forEach((bit, x) => {
              if (bit !== '1') return;
              const angle = Math.atan2(y - 3, x - 3) / (Math.PI * 2) + 0.5;
              dots.push({ x: x0 + x, y: y0 + y, delay: angle * 0.85, kind: 1 });
            }),
          );
        }
      } else {
        GLYPHS[ch].forEach((row, y) =>
          [...row].forEach((bit, x) => {
            if (bit !== '1') return;
            const delay = ((n + (x / width) * 0.8 + y * 0.03) / totalLetters) * 0.94 + rand(dots.length) * 0.02;
            dots.push({ x: x0 + x, y: y0 + y, delay, kind: 0 });
          }),
        );
      }
      x0 += width + 1;
      n++;
    });
  });

  return { dots, cols, rows, slots: [slots[0], slots[1]], slotRadius: 3.3, twoLines };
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

/** Grand logo centré de la bannière. */
export function heroLayout(grid: LogoGrid, w: number, h: number): LogoLayout {
  const pitch = Math.min((w * 0.88) / (grid.cols - 1), (h * (grid.twoLines ? 0.3 : 0.16)) / (grid.rows - 1), 14);
  return {
    pitch,
    x: w / 2 - ((grid.cols - 1) * pitch) / 2,
    y: h * (grid.twoLines ? 0.4 : 0.43) - ((grid.rows - 1) * pitch) / 2,
  };
}

export function mixLayout(a: LogoLayout, b: LogoLayout, t: number): LogoLayout {
  return { pitch: a.pitch + (b.pitch - a.pitch) * t, x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}
