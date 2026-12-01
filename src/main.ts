import { setupAudio } from './audio';
import { logoSvg } from './logo/svg';
import { TWO_LINES_BELOW } from './logo/font';

const root = document.documentElement;
const scroller = document.getElementById('scroller') as HTMLElement;
const canvas = document.getElementById('stage') as HTMLCanvasElement;

setupAudio(
  document.getElementById('sound') as HTMLButtonElement,
  document.getElementById('listen') as HTMLButtonElement | null,
);

// le conteneur qui défile prend le focus : flèches / espace / page suivante fonctionnent d'emblée
scroller.focus({ preventScroll: true });
scroller.scrollTop = 0;

/** Version statique : logo en SVG, Lune et fond en CSS, aucune animation de scène. */
function staticMode() {
  root.classList.remove('gl');
  root.classList.add('static');
  const draw = () => {
    const twoLines = window.innerWidth < TWO_LINES_BELOW;
    document.getElementById('logo-hero')!.innerHTML = logoSvg(twoLines, true);
    document.getElementById('logo-small')!.innerHTML = logoSvg(twoLines, false);
  };
  draw();
  let wasTwoLines = window.innerWidth < TWO_LINES_BELOW;
  window.addEventListener('resize', () => {
    const now = window.innerWidth < TWO_LINES_BELOW;
    if (now !== wasTwoLines) draw();
    wasTwoLines = now;
  });
}

function webglAvailable(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!c.getContext('webgl2');
  } catch {
    return false;
  }
}

/** Intro complète une fois par visite ; version courte ensuite. `?intro=full|short` force l'une ou l'autre. */
function wantsFullIntro(): boolean {
  const KEY = 'moonshine:intro';
  const forced = new URLSearchParams(location.search).get('intro');
  let seen = false;
  try {
    seen = sessionStorage.getItem(KEY) === '1';
    sessionStorage.setItem(KEY, '1');
  } catch {
    /* stockage indisponible : on rejoue l'intro complète */
  }
  return forced === 'full' || (forced !== 'short' && !seen);
}

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

if (reducedMotion || !webglAvailable()) {
  staticMode();
} else {
  // texte et structure d'abord ; la scène WebGL est chargée ensuite, dans un fichier séparé
  const full = wantsFullIntro();
  requestAnimationFrame(() => {
    import('./gl/stage')
      .then(({ startStage }) =>
        startStage({
          canvas,
          scroller,
          full,
          onReady: () => root.classList.add('gl'),
          onFail: staticMode,
        }),
      )
      .catch((err) => {
        console.warn('[moonshine] scène WebGL indisponible, version statique', err);
        staticMode();
      });
  });
}
