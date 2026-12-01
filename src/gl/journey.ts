import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export interface Pose { x: number; y: number; R: number }

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const smooth = (v: number) => { const t = clamp01(v); return t * t * (3 - 2 * t); };
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const mixPose = (a: Pose, b: Pose, t: number): Pose => ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), R: mix(a.R, b.R, t) });

/** Le déplacement vaut une unité par section parcourue après la bannière. */
export function createJourney(scroller: HTMLElement) {
  const sections = Array.from(scroller.querySelectorAll<HTMLElement>('section.phase'));
  const seg = sections.map(() => 0);
  const triggers = sections.map((sel, i) =>
    ScrollTrigger.create({
      trigger: sel,
      scroller,
      start: 'top bottom',
      end: 'top 22%',
      onUpdate: (self) => { seg[i] = self.progress; },
      onRefresh: (self) => { seg[i] = self.progress; },
    }),
  );

  // Le fondu au scroll agit sur les images, l’apparition d’intro sur leurs figures.
  const portraitFade = gsap.fromTo('.hero .portrait img', { autoAlpha: 1 }, {
    autoAlpha: 0, ease: 'none',
    scrollTrigger: { trigger: '.hero', scroller, start: 'top top', end: '45% top', scrub: true },
  });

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
    kill: () => {
      portraitFade.revert();
      triggers.forEach(t => t.kill());
    },
  };
}

/** Positions du médaillon au fil des sections, en pixels depuis le centre de l’écran. */
export function journeyMoon(j: number, w: number, h: number, mobile: boolean, technicalPose?: Pose): Pose {
  const R = mobile ? Math.min(w * 0.38, h * 0.18) : Math.min(w * 0.22, h * 0.4);
  const side = mobile ? w / 2 - R - 12 : w * 0.25;
  const y = mobile ? h * 0.24 : 0;
  const above = mobile ? y : h * 0.2;
  const stops: Pose[] = [
    { x: side, y, R },                            // duo
    { x: 0, y: above, R: Math.min(R, h * 0.24) }, // live
    { x: -side, y, R },                           // dates
    technicalPose ?? { x: side, y, R },           // technique
    { x: 0, y: above, R: Math.min(R * 0.8, h * 0.21) }, // contact et éclipse
  ];
  const t = Math.min(Math.max(j - 1, 0), stops.length - 1);
  const i = Math.min(Math.floor(t), stops.length - 2);
  return mixPose(stops[i], stops[i + 1], smooth(t - i));
}
