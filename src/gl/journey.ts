import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/** Sections du voyage, dans l'ordre : premier quartier, pleine lune, dernier quartier, éclipse. */
const SECTIONS = ['#duo', '#live', '#dates', '#contact'];

export interface Pose { x: number; y: number; R: number }

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const smooth = (v: number) => { const t = clamp01(v); return t * t * (3 - 2 * t); };
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const mixPose = (a: Pose, b: Pose, t: number): Pose => ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), R: mix(a.R, b.R, t) });

/**
 * Position dans le voyage : 0 = bannière, 1 = premier quartier, 2 = pleine lune,
 * 3 = dernier quartier, 4 = éclipse. Mesurée par ScrollTrigger sur le conteneur qui défile.
 */
export function createJourney(scroller: HTMLElement) {
  const seg = SECTIONS.map(() => 0);
  const triggers = SECTIONS.map((sel, i) =>
    ScrollTrigger.create({
      trigger: sel,
      scroller,
      start: 'top bottom',
      end: 'top 22%',
      onUpdate: (self) => { seg[i] = self.progress; },
      onRefresh: (self) => { seg[i] = self.progress; },
    }),
  );

  // apparition douce des contenus
  gsap.utils.toArray<HTMLElement>('.phase .panel').forEach((panel) => {
    gsap.from(panel.children, {
      opacity: 0, y: 26, duration: 0.8, ease: 'power2.out', stagger: 0.07,
      scrollTrigger: { trigger: panel, scroller, start: 'top 82%' },
    });
  });

  return {
    get position() { return seg.reduce((a, b) => a + b, 0); },
    refresh: () => ScrollTrigger.refresh(),
    kill: () => triggers.forEach((t) => t.kill()),
  };
}

/** Phase de la Lune (angle du soleil) en fonction du voyage. */
export function moonPhase(j: number): number {
  const Q = Math.PI / 2;
  if (j <= 1) return smooth((j - 0.12) / 0.88) * Q;       // pleine (dans le logo) → premier quartier
  if (j <= 2) return mix(Q, 0, smooth(j - 1));            // → pleine lune
  if (j <= 3) return mix(0, -Q, smooth(j - 2));           // → dernier quartier
  return mix(-Q, 0, smooth((j - 3) / 0.55));              // → se rallume derrière le CD (éclipse)
}

/** Lune géante de fond : position (px, origine au centre, y vers le haut) et rayon par section. */
export function giantMoon(j: number, w: number, h: number, mobile: boolean): Pose {
  const R = mobile ? w * 0.54 : Math.min(h * 0.42, w * 0.3);
  const side = mobile ? w * 0.24 : Math.min(w * 0.24, w / 2 - R * 0.75);
  const K: Pose[] = mobile
    ? [
        { x: side, y: h * 0.2, R },
        { x: 0, y: h * 0.1, R: R * 1.06 },
        { x: -side, y: h * 0.2, R },
        { x: 0, y: h * 0.16, R: R * 0.72 },
      ]
    : [
        { x: side, y: 0, R },
        { x: 0, y: 0, R: R * 1.08 },
        { x: -side, y: 0, R },
        { x: 0, y: h * 0.05, R: R * 0.8 },
      ];
  const t = Math.min(Math.max(j, 1), 4) - 1;
  const i = Math.min(Math.floor(t), 2);
  return mixPose(K[i], K[i + 1], smooth(t - i));
}
