import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  NormalBlending,
  OrthographicCamera,
  PlaneGeometry,
  Points,
  Scene,
  ShaderMaterial,
  TextureLoader,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderer,
  WebGLRenderTarget,
  type Blending,
  type IUniform,
} from 'three';
import { colors } from '../theme';
import { themeUniforms } from './theme-uniforms';
import { buildLogo, dockedLayout, moonLayout, TWO_LINES_BELOW, type LogoGrid } from '../logo/font';
import * as S from './shaders';
import drawingUrl from '../logo/moonshine.svg?url';
import { introStart, phasesIntro } from './intro';
import { clamp01, createJourney, createMobileCardJourney, journeyMoon, mix, mixPose, smooth, type Pose } from './journey';

export interface StageOptions {
  canvas: HTMLCanvasElement;
  scroller: HTMLElement;
  onReady: () => void;
  /** l'intro est terminée : le nom est allumé sur la Lune */
  onIntroDone?: () => void;
  onFail: () => void;
}

type Uniforms = Record<string, IUniform>;

export function startStage(opts: StageOptions) {
  const { canvas, scroller } = opts;
  const coarse = matchMedia('(pointer: coarse)').matches;
  let w = window.innerWidth;
  let h = window.innerHeight;
  const lowPower = coarse || Math.min(w, h) < TWO_LINES_BELOW;
  const maxDpr = lowPower ? 1.75 : 2;

  const renderer = new WebGLRenderer({
    canvas,
    antialias: false,
    alpha: false,
    depth: false,
    stencil: false,
    powerPreference: 'high-performance',
  });
  renderer.setClearColor(colors.night, 1);
  let dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
  renderer.setPixelRatio(dpr);
  renderer.setSize(w, h, false);

  const theme = themeUniforms();
  const scene = new Scene();
  const camera = new OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, -10, 10);
  const quad = new PlaneGeometry(2, 2);

  const material = (vertexShader: string, fragmentShader: string, uniforms: Uniforms, blending: Blending = NormalBlending) =>
    new ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: { ...theme, ...uniforms },
      blending,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
  const add = <T extends Mesh | Points>(obj: T, order: number): T => {
    obj.frustumCulled = false;
    obj.renderOrder = order;
    scene.add(obj);
    return obj;
  };

  /* --- texture de Lune, calculée une fois --- */
  const texSize = lowPower ? 1024 : 2048;
  const moonTarget = new WebGLRenderTarget(texSize, texSize, {
    depthBuffer: false,
    generateMipmaps: true,
    minFilter: LinearMipmapLinearFilter,
    magFilter: LinearFilter,
  });
  // Cratères tirés une fois avec une graine fixe pour la texture.
  let seed = 20261114;
  const rnd = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const craters = Array.from({ length: S.CRATERS }, () => {
    const a = rnd() * Math.PI * 2;
    const d = Math.sqrt(rnd()) * 0.93;
    const k = rnd();
    return { x: d * Math.cos(a), y: d * Math.sin(a), rad: 0.011 + 0.135 * k ** 4, time: 0.16 + 0.64 * rnd() ** 0.85 };
  });
  const craterU = { uCr: { value: craters.map((c) => new Vector4(c.x, c.y, c.rad, c.time)) } };
  const bakeScene = new Scene();
  const bakeMat = material(S.fullscreenVert, S.moonBakeFrag, craterU);
  bakeMat.transparent = false;
  const bake = new Mesh(quad, bakeMat);
  bake.frustumCulled = false;
  bakeScene.add(bake);
  renderer.setRenderTarget(moonTarget);
  renderer.render(bakeScene, camera);
  renderer.setRenderTarget(null);
  bakeMat.dispose();

  /* --- objets --- */
  const half = { value: new Vector2(w / 2, h / 2) };
  const dprU = { value: dpr };
  const timeU = { value: 0 };
  const shiftU = { value: 0 };

  const smokeU = { uTime: { value: 0 }, uRes: { value: new Vector2(w, h) }, uShift: shiftU, uAurora: { value: 0 } };
  const smokeMat = material(S.fullscreenVert, S.smokeFrag, smokeU);
  smokeMat.transparent = false;
  add(new Mesh(quad, smokeMat), 0);

  const starCount = lowPower ? 140 : 260;
  const starGeo = new BufferGeometry();
  {
    const pos = new Float32Array(starCount * 3);
    const rnd = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      pos[i * 3] = Math.random() * 2 - 1;
      pos[i * 3 + 1] = Math.random() * 2 - 1;
      rnd[i * 3] = Math.random() ** 3;
      rnd[i * 3 + 1] = Math.random();
      rnd[i * 3 + 2] = Math.random();
    }
    starGeo.setAttribute('position', new BufferAttribute(pos, 3));
    starGeo.setAttribute('aRand', new BufferAttribute(rnd, 3));
  }
  const starsU = { uTime: timeU, uDpr: dprU, uHalf: half, uDrift: { value: 0 }, uAlpha: { value: 0 } };
  add(new Points(starGeo, material(S.starsVert, S.starsFrag, starsU, AdditiveBlending)), 1);

  let drawingReady = false;
  const drawing = new TextureLoader().load(drawingUrl, () => { drawingReady = true; });
  const discUniforms = () => ({
    uDrawing: { value: drawing },
    uDrawingAmount: { value: 0 },
    uMap: { value: moonTarget.texture },
    uMorph: { value: 0 },
    uAlpha: { value: 0 },
    uRot: { value: 0 },
    uBlur: { value: 0 },
    uSun: { value: new Vector3(0, 0.1, 1).normalize() },
    uSmoothTerminator: { value: 0 },
    uDim: { value: 1 },
    uShift: shiftU as { value: number },
    uTime: timeU,
    uIri: { value: 0 },
    uReveal: { value: 1 },
    uDark: { value: 0 },
    uEclipseLight: { value: 0 },
    uFace: { value: 1 },
    uGlow: { value: 0.5 },
    uTexel: { value: 3 / texSize },
  });
  const moonU = discUniforms();
  moonU.uIri.value = 0.75;
  const moon = add(new Mesh(quad, material(S.discVert, S.discFrag, moonU)), 2);

  const coronaU = { uAmount: { value: 0 }, uTime: timeU, uShift: shiftU };
  const corona = add(new Mesh(quad, material(S.discVert, S.coronaFrag, coronaU, AdditiveBlending)), 3);

  const eclipseU = discUniforms();
  eclipseU.uMorph.value = 1;
  eclipseU.uDark.value = 1;
  eclipseU.uEclipseLight = coronaU.uAmount;
  eclipseU.uGlow.value = 0;
  const eclipseCd = add(new Mesh(quad, material(S.discVert, S.discFrag, eclipseU)), 4);

  const logoU = {
    uOriginA: { value: new Vector2() }, uPitchA: { value: 8 }, uOriginB: { value: new Vector2() }, uPitchB: { value: 4 },
    uPushFrom: { value: new Vector2() }, uMix: { value: 0 }, uDpr: dprU, uLight: { value: 0 }, uTime: timeU,
  };
  const trailU = { ...logoU, uLag: { value: 0 }, uStep: { value: 0 } };
  const ledU = { ...logoU, uSun: moonU.uSun, uPhaseIgnition: { value: 0 }, uGlow: { value: 1 }, uCore: { value: 0.4 }, uAlpha: { value: 1 }, uMoonC: { value: new Vector2() }, uMoonR: { value: 100 } };
  const trails = add(new Points(new BufferGeometry(), material(S.trailVert, S.trailFrag, trailU, AdditiveBlending)), 5.5);
  const leds = add(new Points(new BufferGeometry(), material(S.ledVert, S.ledFrag, ledU, AdditiveBlending)), 6);

  /* --- logo LED --- */
  const GHOSTS = lowPower ? 16 : 28; // copies de chaque LED qui dessinent sa traînée
  const gridMoon = buildLogo(true); // sur la Lune : deux lignes, comme sur scène
  let grid: LogoGrid | null = null; // logo réduit : une ligne, deux sur mobile
  const letterRand = gridMoon.letters.map(() => [Math.random(), Math.random(), Math.random()]);
  function buildLeds(twoLines: boolean) {
    grid = buildLogo(twoLines);
    const dock = grid;
    const n = dock.dots.length;
    const fill = (copies: number) => {
      const g = new BufferGeometry();
      const local = new Float32Array(n * copies * 2);
      const cenA = new Float32Array(n * copies * 2);
      const cenB = new Float32Array(n * copies * 2);
      const let4 = new Float32Array(n * copies * 4);
      const extra = new Float32Array(n * copies); // LED : hasard d'allumage ; traînée : retard 0..1
      for (let c = 0; c < copies; c++) {
        dock.dots.forEach((d, i) => {
          const k = c * n + i;
          const L = d.letter;
          local[k * 2] = d.x - dock.letters[L].x;
          local[k * 2 + 1] = d.y - dock.letters[L].y;
          cenA[k * 2] = gridMoon.letters[L].x;
          cenA[k * 2 + 1] = gridMoon.letters[L].y;
          cenB[k * 2] = dock.letters[L].x;
          cenB[k * 2 + 1] = dock.letters[L].y;
          let4.set([...letterRand[L], L === 2 ? 1 : L === 1 ? 2 : 0], k * 4); // 2e O : poussé ; 1er O : pousse
          extra[k] = copies === 1 ? Math.random() : (c + 1) / copies;
        });
      }
      g.setAttribute('position', new BufferAttribute(new Float32Array(n * copies * 3), 3));
      g.setAttribute('aLocal', new BufferAttribute(local, 2));
      g.setAttribute('aCenA', new BufferAttribute(cenA, 2));
      g.setAttribute('aCenB', new BufferAttribute(cenB, 2));
      g.setAttribute('aLet', new BufferAttribute(let4, 4));
      g.setAttribute(copies === 1 ? 'aRand' : 'aGhost', new BufferAttribute(extra, 1));
      return g;
    };
    leds.geometry.dispose();
    trails.geometry.dispose();
    leds.geometry = fill(1);
    trails.geometry = fill(GHOSTS);
    trailU.uStep.value = 1 / GHOSTS;
    logoU.uPushFrom.value.set(dock.letters[1].x, dock.letters[1].y);
  }

  const scrollHint = scroller.querySelector<HTMLElement>('.scroll-hint')!;
  let hintTop = 0;
  let hintOpacity = 1;

  function resize() {
    w = window.innerWidth;
    h = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    dprU.value = dpr;
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.left = -w / 2;
    camera.right = w / 2;
    camera.top = h / 2;
    camera.bottom = -h / 2;
    camera.updateProjectionMatrix();
    half.value.set(w / 2, h / 2);
    smokeU.uRes.value.set(w, h);
    const twoLines = w < TWO_LINES_BELOW;
    if (!grid || grid.twoLines !== twoLines) buildLeds(twoLines);
    hintTop = scrollHint.offsetTop;
  }
  resize();

  /* --- état --- */
  const intro = introStart();
  const journey = createJourney(scroller);
  const mobileCards = createMobileCardJourney(scroller);
  const technicalMoon = scroller.querySelector<HTMLElement>('.technical-moon')!;
  let j = 0; // position lissée dans le voyage
  let time = 0;
  let lag = 0; // progression du logo, en retard : sert à dessiner les traînées

  const place = (mesh: Mesh, p: Pose, extent: number, squash = 1) => {
    mesh.position.set(p.x, p.y, 0);
    mesh.scale.set(p.R * extent * squash, p.R * extent, 1);
  };

  function frame(dt: number) {
    if (!grid) return;
    time += dt;
    const scrollTop = scroller.scrollTop;
    const target = journey.position;
    j += (target - j) * (1 - Math.exp(-dt * 7));
    if (Math.abs(target - j) < 0.0002) j = target;
    const mobile = grid.twoLines;

    timeU.value = time;
    smokeU.uTime.value = time;
    shiftU.value = time * 0.12 + scrollTop * 0.0025;

    /* Lune : au centre de la bannière → logo mobile au fil des sections */
    const heroPose: Pose = {
      x: 0,
      y: h * (mobile ? 0.1 : 0.06),
      // sur mobile, la Lune est bornée par la largeur de l'écran
      R: mobile ? Math.min(w * 0.47, h * 0.3) : Math.min(w * 0.4, h * 0.35),
    };
    // la Lune se fabrique sur place, du centre vers le bord, d'un seul mouvement continu
    const reveal = smooth(clamp01((intro.gather - S.FLOW_IN) / (S.BUILD_END - S.FLOW_IN)));
    const leave = smooth((j - 0.06) / 0.8);
    moonU.uDrawingAmount.value = drawingReady ? smooth((j - 0.1) / 0.83) : 0;
    let technicalPose: Pose | undefined;
    if ((mobile || j > 3) && j < 5) {
      const rect = technicalMoon.getBoundingClientRect();
      const R = rect.width / 2;
      // Lorsque le titre sort de l’écran, la Lune repart de son bord pour l’éclipse.
      technicalPose = { x: rect.left + R - w / 2, y: Math.min(h / 2 + R, h / 2 - rect.top - R), R };
    }
    const route = mobile && j <= 4 && technicalPose
      ? mobileCards(journeyMoon(1, w, h, true), h, technicalPose, time)
      : journeyMoon(j, w, h, mobile, technicalPose);
    const moonPose = mixPose(heroPose, route, leave);
    place(moon, moonPose, S.DISC_HALO);
    // Le texte se fond dans le halo en approchant du bord inférieur de la Lune.
    const moonBottom = h / 2 - moonPose.y + moonPose.R;
    const fadeDistance = Math.min(64, h * 0.07);
    const fadeStart = Math.max(0, hintTop - moonBottom - fadeDistance);
    const opacity = 1 - smooth((scrollTop - fadeStart) / fadeDistance);
    if (opacity !== hintOpacity) {
      scrollHint.style.opacity = String(opacity);
      scrollHint.style.visibility = opacity === 0 ? 'hidden' : 'visible';
      hintOpacity = opacity;
    }
    ledU.uMoonC.value.set(heroPose.x, heroPose.y);
    ledU.uMoonR.value = heroPose.R;
    moonU.uAlpha.value = intro.moonA;
    const phasesOn = !intro.done;
    const phase = phasesOn ? -Math.PI * (1 - intro.light) * (1 - leave) : 0;
    const smoothTerminator = phasesOn ? (1 - smooth((intro.light - 0.82) / 0.18)) * (1 - leave) : 0;
    moonU.uSmoothTerminator.value = smoothTerminator;
    moonU.uSun.value.set(Math.sin(phase), 0.1 * (1 - smoothTerminator), Math.cos(phase)).normalize();
    ledU.uPhaseIgnition.value = phasesOn ? 1 - leave : 0;
    // la Lune s'assombrit un peu sous les LED pour qu'on lise le nom, comme sur scène
    moonU.uDim.value = mix(mix(1, 0.6, intro.light), 0.82, leave);
    moonU.uIri.value = mix(mix(0.75, 0.5, intro.light), 0.75, leave);
    moonU.uGlow.value = mix(0.55, 0.3, leave);
    if (phasesOn) moonU.uGlow.value *= mix(0.055, 1, (1 + Math.cos(phase)) / 2);
    moonU.uReveal.value = reveal;
    moon.visible = intro.moonA > 0.001 && reveal > 0.001;

    /* logo : écrit sur la Lune → chaque lettre file à sa façon vers le coin haut gauche, en laissant une traînée */
    const fly = clamp01(j / 0.55);
    lag += (fly - lag) * (1 - Math.exp(-dt * 5));
    if (Math.abs(fly - lag) < 0.0005) lag = fly;
    const onMoon = moonLayout(gridMoon, heroPose.x + w / 2, h / 2 - heroPose.y, heroPose.R);
    const docked = dockedLayout(grid);
    logoU.uOriginA.value.set(onMoon.x - w / 2, h / 2 - onMoon.y);
    logoU.uPitchA.value = onMoon.pitch;
    logoU.uOriginB.value.set(docked.x - w / 2, h / 2 - docked.y);
    logoU.uPitchB.value = docked.pitch;
    logoU.uMix.value = fly;
    logoU.uLight.value = intro.light;
    trailU.uLag.value = lag;
    trails.visible = lag !== fly;
    const big = smooth((mix(onMoon.pitch, docked.pitch, smooth(fly)) - 2.5) / 6);
    ledU.uGlow.value = 0.2 + 0.8 * big;
    ledU.uCore.value = mix(0.46, 0.4, big);

    /* éclipse : un CD passe devant la Lune */
    const eclipse = clamp01(j - 4); // la section Contact suit la fiche technique
    eclipseCd.visible = corona.visible = eclipse > 0.001;
    if (eclipseCd.visible) {
      const s = smooth(eclipse / 0.95);
      const pose: Pose = {
        x: moonPose.x + mix(w * 0.5 + moonPose.R * 2, 0, s),
        y: moonPose.y + Math.sin(s * Math.PI) * h * 0.05,
        R: moonPose.R * 0.93,
      };
      place(eclipseCd, pose, S.DISC_HALO);
      eclipseU.uAlpha.value = 1;
      place(corona, { ...moonPose, R: pose.R }, S.CORONA_EXTENT);
      coronaU.uAmount.value = smooth((eclipse - 0.7) / 0.3);
    }

    smokeU.uAurora.value = mix(0.4, 0.75, intro.light);
    starsU.uDrift.value = j * 0.06;
    // étoiles discrètes tant que les particules volent, pour qu'on voie bien ces dernières
    starsU.uAlpha.value = mix(0.25, 0.9, smooth((intro.gather - 0.85) / 0.15)) * Math.max(intro.moonA, intro.gather);

    renderer.render(scene, camera);
  }

  /* --- boucle : en pause quand l'onglet est caché --- */
  let raf = 0;
  let last = 0;
  let dead = false;
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    frame(dt);
  };
  const offscreen = () => document.hidden || scroller.inert;
  const run = () => {
    if (dead || raf || offscreen()) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  };
  const pause = () => {
    cancelAnimationFrame(raf);
    raf = 0;
  };

  let timeline: gsap.core.Timeline | null = null;
  const onVisibility = () => {
    if (offscreen()) {
      pause();
      timeline?.pause();
    } else {
      run();
      if (timeline && !intro.done) timeline.resume();
    }
  };
  const hurry = () => {
    // pas de bouton « passer » : si le visiteur défile pendant l'intro, elle se termine simplement plus vite
    if (timeline && !intro.done && scroller.scrollTop > 8) timeline.timeScale(3.5);
  };
  let resizeRaf = 0;
  const onResize = () => {
    cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(() => {
      resize();
      journey.refresh();
    });
  };
  const onLost = (e: Event) => {
    e.preventDefault();
    destroy();
    opts.onFail();
  };

  function destroy() {
    dead = true;
    pause();
    timeline?.kill();
    journey.kill();
    scrollHint.style.removeProperty('opacity');
    scrollHint.style.removeProperty('visibility');
    drawing.dispose();
    document.removeEventListener('sitepagechange', onVisibility);
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('resize', onResize);
    scroller.removeEventListener('scroll', hurry);
    canvas.removeEventListener('webglcontextlost', onLost);
  }

  document.addEventListener('sitepagechange', onVisibility);
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('resize', onResize);
  scroller.addEventListener('scroll', hurry, { passive: true });
  canvas.addEventListener('webglcontextlost', onLost);

  // compile les shaders avant de lancer l'intro pour qu'elle démarre sans à-coup
  renderer.compile(scene, camera);
  frame(0);
  requestAnimationFrame(() => {
    opts.onReady();
    timeline = phasesIntro(intro, () => {
      journey.refresh();
      opts.onIntroDone?.();
    });
    if (offscreen()) timeline.pause();
    run();
  });

  return { destroy };
}
