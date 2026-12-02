import gsap from 'gsap';

/** Paramètres animés par l'intro et lus à chaque image par la scène. */
export interface IntroState {
  gather: number; // les effluves arrivent, la Lune se construit du centre vers le bord, les effluves se tarissent
  moonA: number;
  light: number; // allumage des LED sur la Lune
  done: boolean;
}

export const introStart = (): IntroState => ({ gather: 0, moonA: 0, light: 0, done: false });

/** Le soleil éclaire progressivement la surface et amorce les LED. */
export function phasesIntro(s: IntroState, onDone: () => void): gsap.core.Timeline {
  s.gather = 1;
  s.moonA = 1;
  return gsap
    .timeline({ onComplete: () => { s.done = true; onDone(); } })
    .to(s, { light: 1, duration: 6, ease: 'none' });
}
