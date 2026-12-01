import gsap from 'gsap';

/** Paramètres animés par l'intro et lus à chaque image par la scène. */
export interface IntroState {
  gather: number; // particules : bords → masse qui grossit jusqu'à la Lune
  pAlpha: number;
  burst: number; // la poussière restée en orbite se disperse
  moonA: number;
  light: number; // allumage des LED sur la Lune
  done: boolean;
}

export const introStart = (): IntroState => ({ gather: 0, pAlpha: 1, burst: 0, moonA: 0, light: 0, done: false });

/**
 * Intro complète (~4,2 s) :
 * particules venues de partout → elles s'agglomèrent en une masse qui grossit jusqu'à la Lune
 * → MOONSHINE PROJECT s'allume sur la Lune, comme des néons.
 */
export function fullIntro(s: IntroState, onDone: () => void): gsap.core.Timeline {
  return gsap
    .timeline({ onComplete: () => { s.done = true; onDone(); } })
    .set(s, { moonA: 1 }, 0)
    .to(s, { gather: 1, duration: 2.7, ease: 'none' }, 0)
    .to(s, { burst: 1, duration: 1.1, ease: 'power2.out' }, 2.6)
    .to(s, { light: 1, duration: 1.25, ease: 'none' }, 2.9);
}

/** Version courte (~1 s) : Lune déjà formée, seules les LED s'allument. */
export function shortIntro(s: IntroState, onDone: () => void): gsap.core.Timeline {
  Object.assign(s, { gather: 1, pAlpha: 0, burst: 1 });
  return gsap
    .timeline({ onComplete: () => { s.done = true; onDone(); } })
    .to(s, { moonA: 1, duration: 0.3, ease: 'power2.out' }, 0)
    .to(s, { light: 1, duration: 1.1, ease: 'none' }, 0.1);
}
