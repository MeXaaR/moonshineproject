import gsap from 'gsap';

/** Paramètres animés par l'intro et lus à chaque image par la scène. */
export interface IntroState {
  gather: number; // particules : bords → disque
  pAlpha: number;
  pRot: number;
  burst: number; // particules éjectées par la rotation
  moonA: number;
  rot: number; // rotation de la Lune dans son plan
  blur: number;
  morph: number; // 0 Lune → 1 CD (disque « Lune »)
  cdA: number; // second disque (CD)
  split: number; // dédoublement
  settle: number; // 0 = au centre, 1 = posés dans les O
  light: number; // allumage des LED
  done: boolean;
}

export const introStart = (): IntroState => ({
  gather: 0, pAlpha: 1, pRot: 0, burst: 0, moonA: 0, rot: 0, blur: 0,
  morph: 0, cdA: 0, split: 0, settle: 0, light: 0, done: false,
});

const TAU = Math.PI * 2;

/**
 * Intro complète (~5,3 s) :
 * particules → tourbillon → Lune → rotation de plus en plus rapide → CD irisé
 * → dédoublement Lune + CD → descente dans les deux O → LED.
 */
export function fullIntro(s: IntroState, onDone: () => void): gsap.core.Timeline {
  return gsap
    .timeline({ onComplete: () => { s.done = true; onDone(); } })
    .to(s, { gather: 1, duration: 1.65, ease: 'none' }, 0)
    .to(s, { moonA: 1, duration: 0.5, ease: 'power2.inOut' }, 1.25)
    .to(s, { pAlpha: 0.5, duration: 0.5 }, 1.4)
    .to(s, { rot: TAU * 7, pRot: TAU * 7, duration: 1.45, ease: 'power3.in' }, 1.5)
    .to(s, { blur: 1, duration: 0.7, ease: 'power2.in' }, 2.0)
    .to(s, { burst: 1, duration: 0.95, ease: 'power2.out' }, 2.4)
    .to(s, { morph: 1, duration: 0.45, ease: 'power2.inOut' }, 2.5)
    .to(s, { pRot: TAU * 7 + 4, duration: 0.6, ease: 'power2.out' }, 2.95)
    // à cet instant le disque est un CD (symétrique) : on fige rotation et flou, le second disque naît dessous, identique
    .set(s, { cdA: 1, blur: 0, rot: 0 }, 2.98)
    .to(s, { split: 1, duration: 0.6, ease: 'back.out(1.5)' }, 3.0)
    .to(s, { morph: 0, duration: 0.5, ease: 'power2.inOut' }, 3.1)
    .to(s, { settle: 1, duration: 0.8, ease: 'power3.inOut' }, 3.6)
    .to(s, { light: 1, duration: 1.0, ease: 'none' }, 4.25);
}

/** Version courte (~1 s) : Lune et CD déjà en place, seules les LED s'allument. */
export function shortIntro(s: IntroState, onDone: () => void): gsap.core.Timeline {
  Object.assign(s, { gather: 1, pAlpha: 0, burst: 1, split: 1, settle: 1, morph: 0 });
  return gsap
    .timeline({ onComplete: () => { s.done = true; onDone(); } })
    .to(s, { moonA: 1, cdA: 1, duration: 0.3, ease: 'power2.out' }, 0)
    .to(s, { light: 1, duration: 0.9, ease: 'none' }, 0.1);
}
