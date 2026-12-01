import { setupNavigation } from './navigation';
import { setupAudio } from './audio';
import { logoSvg } from './logo/svg';
import { TWO_LINES_BELOW } from './logo/font';

const root = document.documentElement;
// Sur les appareils Apple, respecter l’affichage de la barre choisi par le système.
root.classList.toggle('styled-scrollbar', !/Macintosh|iPhone|iPad|iPod/.test(navigator.userAgent));
const scroller = document.getElementById('scroller') as HTMLElement;
const canvas = document.getElementById('stage') as HTMLCanvasElement;

setupAudio(
  document.getElementById('sound') as HTMLButtonElement,
  document.getElementById('ambience') as HTMLAudioElement,
  document.querySelectorAll<HTMLAudioElement>('.tracks audio'),
);

/** Version statique : logo en SVG, Lune et fond en CSS, aucune animation de scène. */
function staticMode() {
  root.classList.remove('gl');
  root.classList.add('static', 'intro-done'); // si le sous-titre a déjà été découpé, il doit quand même apparaître
  const draw = () => {
    const twoLines = window.innerWidth < TWO_LINES_BELOW;
    document.getElementById('logo-hero')!.innerHTML = logoSvg(true); // sur la Lune : toujours deux lignes
    document.getElementById('logo-small')!.innerHTML = logoSvg(twoLines);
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

/** Les phases se jouent à chaque arrivée. Les autres intros restent accessibles par leur URL. */
function chosenIntro() {
  const v = new URLSearchParams(location.search).get('intro');
  return v === 'waves' || v === 'rotation' || v === 'meteor' || v === 'short' ? v : 'phases';
}

/**
 * Découpe le sous-titre en lettres pour l'effet de vapeur (voir `.tagline .v` dans styles.css).
 * Chaque lettre reçoit son retard et le point d'où sa vapeur arrive. Le texte complet reste lisible
 * par les lecteurs d'écran via `aria-label`.
 */
function splitTagline() {
  const el = document.querySelector<HTMLElement>('.tagline');
  if (!el) return;
  el.setAttribute('aria-label', el.textContent ?? '');
  let n = 0;
  const walk = (node: Node) => {
    for (const child of [...node.childNodes]) {
      if (child.nodeType !== Node.TEXT_NODE) {
        walk(child);
        continue;
      }
      const frag = document.createDocumentFragment();
      for (const part of (child.textContent ?? '').split(/(\s+)/)) {
        if (!part) continue;
        if (/^\s+$/.test(part)) {
          frag.append(part);
          continue;
        }
        const word = document.createElement('span');
        word.className = 'w';
        word.setAttribute('aria-hidden', 'true');
        for (const ch of part) {
          const v = document.createElement('span');
          v.className = 'v';
          v.textContent = ch;
          v.style.setProperty('--d', `${(n++ * 0.022 + Math.random() * 0.4).toFixed(2)}s`);
          v.style.setProperty('--x', `${(Math.random() * 28 - 14).toFixed(0)}px`);
          v.style.setProperty('--y', `${(-12 - Math.random() * 26).toFixed(0)}px`);
          word.append(v);
        }
        frag.append(word);
      }
      child.replaceWith(frag);
    }
  };
  walk(el);
}

function startHome() {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (reducedMotion || !webglAvailable()) {
    staticMode();
  } else {
    // texte et structure d'abord ; la scène WebGL est chargée ensuite, dans un fichier séparé
    const intro = chosenIntro();
    splitTagline();
    requestAnimationFrame(() => {
      import('./gl/stage')
        .then(({ startStage }) =>
          startStage({
            canvas,
            scroller,
            intro,
            onReady: () => root.classList.add('gl'),
            onIntroDone: () => root.classList.add('intro-done'),
            onFail: staticMode,
          }),
        )
        .catch((err) => {
          console.warn('[moonshine] scène WebGL indisponible, version statique', err);
          staticMode();
        });
    });
  }
}

setupNavigation(startHome);
