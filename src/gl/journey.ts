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
    gsap.from(Array.from(panel.children).filter(child => !child.matches('.moon-dock')), {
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

/** Le trajet anticipe la carte. Le rayon diminue à partir de son entrée dans l’écran. */
export function createMobileCardJourney(scroller: HTMLElement) {
  const duo = scroller.querySelector<HTMLElement>('#duo .panel')!;
  const cards = Array.from(scroller.querySelectorAll<HTMLElement>('.moon-dock, .technical-moon'), dock => ({
    dock, panel: dock.closest<HTMLElement>('.panel')!,
  }));

  return (duoPose: Pose, h: number, technicalPose: Pose, time: number): Pose => {
    const scroll = scroller.scrollTop;
    const entries = cards.map(({ panel }) => scroll + panel.getBoundingClientRect().top - h);
    const center = { x: 0, y: Math.sin(time * .65) * 2.5, R: duoPose.R };
    const leaveDuo = scroll + duo.getBoundingClientRect().bottom - h * .90;
    const progress = (start: number, end: number) => clamp01((scroll - start) / Math.max(1, end - start));
    let pose = mixPose(duoPose, center, smooth(progress(leaveDuo, entries[0])));
    let approach = mix(leaveDuo, entries[0], .35);

    for (const [i, { dock, panel }] of cards.entries()) {
      const entry = entries[i];
      const next = entries[i + 1];
      const rect = dock.getBoundingClientRect();
      const R = rect.width / 2;
      const cy = rect.top + R;
      const anchorScroll = scroll + cy;
      // Sur les sections courtes, libérer le coin assez tôt pour regrossir avant la carte suivante.
      const release = next === undefined ? Infinity : Math.min(
        anchorScroll - Math.max(108, h * .17),
        next - Math.min(h * .38, (next - entry) * .34),
      );
      const docked = Math.min(anchorScroll - h * .36, release - h * .10);
      const departing = next === undefined ? 0 : smooth(progress(release, next));
      const position = smooth(progress(approach, docked)) * (1 - departing);
      const t = progress(entry, docked);
      const size = t * (1 + t * (1 - t)) * (1 - departing);

      const lift = h * .09;
      const distanceOut = Math.max(0, scroll - release);
      const flightY = distanceOut ? cy + distanceOut + lift * Math.expm1(-distanceOut / lift) : cy;
      const anchor = next === undefined ? technicalPose : {
        x: rect.left + R - scroller.clientWidth / 2, y: h / 2 - flightY, R,
      };
      pose = { x: mix(pose.x, anchor.x, position), y: mix(pose.y, anchor.y, position), R: mix(pose.R, anchor.R, size) };

      if (next !== undefined) {
        const cover = String(1 - size);
        if (panel.style.getPropertyValue('--dock-cover') !== cover) panel.style.setProperty('--dock-cover', cover);
        // Le mouvement vers le prochain coin commence pendant le retour vers le centre.
        approach = mix(release, next, .35);
      }
    }
    return pose;
  };
}
