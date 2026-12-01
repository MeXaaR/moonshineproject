import gsap from 'gsap';

/** Paramètres animés par l'intro et lus à chaque image par la scène. */
export interface IntroState {
  gather: number; // les effluves arrivent, la Lune se construit du centre vers le bord, les effluves se tarissent
  moonA: number;
  light: number; // allumage des LED sur la Lune
  done: boolean;
}

export const introStart = (): IntroState => ({ gather: 0, moonA: 0, light: 0, done: false });

/**
 * Intro complète (~4,6 s) :
 * des effluves irisés arrivent de tous les bords → ils fabriquent le centre de la Lune,
 * puis le reste par cercles irréguliers → MOONSHINE PROJECT s'allume dessus, comme des néons.
 */
export function fullIntro(s: IntroState, onDone: () => void): gsap.core.Timeline {
  return gsap
    .timeline({ onComplete: () => { s.done = true; onDone(); } })
    .set(s, { moonA: 1 }, 0)
    .to(s, { gather: 1, duration: 3.4, ease: 'none' }, 0)
    .to(s, { light: 1, duration: 1.25, ease: 'none' }, 3.2);
}

/** Version courte (~1 s) : Lune déjà formée, seules les LED s'allument. */
export function shortIntro(s: IntroState, onDone: () => void): gsap.core.Timeline {
  s.gather = 1;
  return gsap
    .timeline({ onComplete: () => { s.done = true; onDone(); } })
    .to(s, { moonA: 1, duration: 0.3, ease: 'power2.out' }, 0)
    .to(s, { light: 1, duration: 1.1, ease: 'none' }, 0.1);
}
