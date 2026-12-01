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
  Vector2,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
  type Blending,
  type IUniform,
} from 'three';
import { colors, iridescent, rgb } from '../theme';
import { buildLogo, dockedLayout, heroLayout, mixLayout, TWO_LINES_BELOW, type LogoGrid } from '../logo/font';
import * as S from './shaders';
import { fullIntro, introStart, shortIntro } from './intro';
import { clamp01, createJourney, giantMoon, mix, mixPose, moonPhase, smooth, type Pose } from './journey';

export interface StageOptions {
  canvas: HTMLCanvasElement;
  scroller: HTMLElement;
  /** true : intro complète ; false : version courte */
  full: boolean;
  onReady: () => void;
  onFail: () => void;
}

type Uniforms = Record<string, IUniform>;

/** Tokens de theme.ts → uniforms GLSL partagés par tous les matériaux. */
function themeUniforms(): Uniforms {
  const v = (hex: string) => ({ value: new Vector3(...rgb(hex)) });
  return {
    cNight: v(colors.night),
    cIndigo: v(colors.indigo),
    cBlueViolet: v(colors.blueViolet),
    cStageViolet: v(colors.stageViolet),
    cLavender: v(colors.lavender),
    cSilver: v(colors.silver),
    cMoonWhite: v(colors.moonWhite),
    cI0: v(iridescent[0]),
    cI1: v(iridescent[1]),
    cI2: v(iridescent[2]),
    cI3: v(iridescent[3]),
  };
}

export function startStage(opts: StageOptions) {
  const { canvas, scroller } = opts;
  const coarse = matchMedia('(pointer: coarse)').matches;
  let w = window.innerWidth;
  let h = window.innerHeight;
  const lowPower = coarse || Math.min(w, h) < TWO_LINES_BELOW;
  const maxDpr = lowPower ? 1.75 : 2;
  const particleCount = lowPower ? 5000 : 13000;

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
  {
    const bakeScene = new Scene();
    const bakeMat = material(S.fullscreenVert, S.moonBakeFrag, {});
    bakeMat.transparent = false;
    const bake = new Mesh(quad, bakeMat);
    bake.frustumCulled = false;
    bakeScene.add(bake);
    renderer.setRenderTarget(moonTarget);
    renderer.render(bakeScene, camera);
    renderer.setRenderTarget(null);
    bakeMat.dispose();
  }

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

  const discUniforms = () => ({
    uMap: { value: moonTarget.texture },
    uMorph: { value: 0 },
    uAlpha: { value: 0 },
    uRot: { value: 0 },
    uBlur: { value: 0 },
    uPhase: { value: 0 },
    uDim: { value: 1 },
    uShift: shiftU as { value: number },
    uTime: timeU,
    uIri: { value: 0 },
    uLump: { value: 0 },
    uDark: { value: 0 },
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
  eclipseU.uGlow.value = 0;
  const eclipseCd = add(new Mesh(quad, material(S.discVert, S.discFrag, eclipseU)), 4);

  const partGeo = new BufferGeometry();
  {
    const start = new Float32Array(particleCount * 2);
    const target = new Float32Array(particleCount * 2);
    const rnd = new Float32Array(particleCount * 4);
    for (let i = 0; i < particleCount; i++) {
      // départ : un point au-delà d'un des quatre bords de l'écran
      const side = i % 4;
      const t = Math.random() * 2 - 1;
      const out = 1.06 + Math.random() * 0.4;
      start[i * 2] = side === 0 ? t : side === 1 ? out : side === 2 ? t : -out;
      start[i * 2 + 1] = side === 0 ? out : side === 1 ? t : side === 2 ? -out : t;
      const r = Math.sqrt(Math.random());
      const a = Math.random() * Math.PI * 2;
      target[i * 2] = r * Math.cos(a);
      target[i * 2 + 1] = r * Math.sin(a);
      for (let k = 0; k < 4; k++) rnd[i * 4 + k] = Math.random();
    }
    partGeo.setAttribute('position', new BufferAttribute(new Float32Array(particleCount * 3), 3));
    partGeo.setAttribute('aStart', new BufferAttribute(start, 2));
    partGeo.setAttribute('aTarget', new BufferAttribute(target, 2));
    partGeo.setAttribute('aRand', new BufferAttribute(rnd, 4));
  }
  const partU = {
    uT: { value: 0 }, uRot: { value: 0 }, uBurst: { value: 0 }, uAlpha: { value: 1 },
    uDpr: dprU, uRadius: { value: 100 }, uTime: timeU, uHalf: half, uCenter: { value: new Vector2() },
  };
  const particles = add(new Points(partGeo, material(S.particlesVert, S.particlesFrag, partU, AdditiveBlending)), 5);

  const ledU = {
    uOrigin: { value: new Vector2() }, uPitch: { value: 8 }, uDpr: dprU,
    uLight: { value: 0 }, uO1: { value: 0 }, uTime: timeU, uGlow: { value: 1 }, uCore: { value: 0.33 },
  };
  const leds = add(new Points(new BufferGeometry(), material(S.ledVert, S.ledFrag, ledU, AdditiveBlending)), 6);

  const cdU = discUniforms();
  cdU.uMorph.value = 1;
  cdU.uShift = { value: 0 }; // ses reflets suivent sa propre rotation
  const cd = add(new Mesh(quad, material(S.discVert, S.discFrag, cdU)), 7);

  /* --- logo LED --- */
  let grid: LogoGrid | null = null;
  function buildLeds(twoLines: boolean) {
    grid = buildLogo(twoLines);
    const n = grid.dots.length;
    const g = new BufferGeometry();
    const gridAttr = new Float32Array(n * 2);
    const delay = new Float32Array(n);
    const kind = new Float32Array(n);
    const rnd = new Float32Array(n);
    grid.dots.forEach((d, i) => {
      gridAttr[i * 2] = d.x;
      gridAttr[i * 2 + 1] = d.y;
      delay[i] = d.delay;
      kind[i] = d.kind;
      rnd[i] = Math.random();
    });
    g.setAttribute('position', new BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('aGrid', new BufferAttribute(gridAttr, 2));
    g.setAttribute('aDelay', new BufferAttribute(delay, 1));
    g.setAttribute('aKind', new BufferAttribute(kind, 1));
    g.setAttribute('aRand', new BufferAttribute(rnd, 1));
    leds.geometry.dispose();
    leds.geometry = g;
  }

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
  }
  resize();

  /* --- état --- */
  const intro = introStart();
  const journey = createJourney(scroller);
  let j = 0; // position lissée dans le voyage
  let flip = 0; // rotation du CD du logo sur lui-même
  let lastScroll = scroller.scrollTop;
  let time = 0;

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

    /* logo : grand et centré → réduit en haut à gauche */
    const dock = smooth(j / 0.55);
    const lay = mixLayout(heroLayout(grid, w, h), dockedLayout(grid), dock);
    const slot = (i: 0 | 1): Pose => ({
      x: lay.x + grid!.slots[i].x * lay.pitch - w / 2,
      y: h / 2 - (lay.y + grid!.slots[i].y * lay.pitch),
      R: grid!.slotRadius * lay.pitch,
    });
    ledU.uOrigin.value.set(lay.x - w / 2, h / 2 - lay.y);
    ledU.uPitch.value = lay.pitch;
    ledU.uLight.value = intro.light;
    ledU.uO1.value = intro.done ? smooth((j - 0.14) / 0.36) : 0;
    const big = smooth((lay.pitch - 2.5) / 6);
    ledU.uGlow.value = 0.2 + 0.8 * big;
    ledU.uCore.value = mix(0.46, 0.4, big);

    /* pose d'intro : au centre, puis dédoublée */
    const center = { x: 0, y: h * 0.02 };
    const Rc = Math.min(w, h) * (mobile ? 0.25 : 0.18);
    // en se dédoublant, les deux disques rétrécissent juste assez pour tenir côte à côte dans l'écran
    const pairR = Math.min(Rc, (w * 0.46) / 2.28);
    const bump = (1 + 0.07 * Math.sin(Math.PI * clamp01(intro.split))) * mix(1, pairR / Rc, clamp01(intro.split));
    const off = pairR * 1.28 * intro.split;

    /* Lune : O n°1 → décor géant, phase selon la section */
    const leave = smooth((j - 0.06) / 0.8);
    const eclipse = clamp01(j - 3);
    // la masse naît au centre et grossit au rythme où les particules s'y agglomèrent
    const grow = Math.pow(clamp01((intro.gather - S.GROW_T0) / (1 - S.GROW_T0)), S.GROW_EXP);
    const moonPose = mixPose(
      { x: center.x - off, y: center.y, R: Rc * bump * grow },
      mixPose(slot(0), giantMoon(j, w, h, mobile), leave),
      intro.settle,
    );
    place(moon, moonPose, S.DISC_HALO);
    moonU.uMorph.value = intro.morph;
    moonU.uAlpha.value = intro.moonA;
    moonU.uRot.value = intro.rot;
    moonU.uBlur.value = intro.blur;
    moonU.uPhase.value = moonPhase(j);
    moonU.uDim.value = mix(1, 0.82, leave) + 0.25 * eclipse;
    moonU.uGlow.value = mix(0.55, 0.3, leave);
    moonU.uLump.value = 1 - smooth(grow * 1.15);
    moon.visible = intro.moonA > 0.001 && grow > 0.001;

    /* CD du logo : pivote sur lui-même dans le O n°2 */
    if (intro.done) flip += dt * 1.25 + Math.abs(scrollTop - lastScroll) * 0.006;
    lastScroll = scrollTop;
    const c = Math.cos(flip);
    place(cd, mixPose({ x: center.x + off, y: center.y, R: Rc * bump }, slot(1), intro.settle), S.DISC_HALO, Math.max(Math.abs(c), 0.04));
    cdU.uAlpha.value = intro.cdA;
    // irisé des deux côtés ; les reflets tournent avec le disque
    cdU.uShift.value = flip * 1.3 + (c >= 0 ? 0 : 1.9) + shiftU.value;
    cdU.uGlow.value = mix(0.5, 0.25, dock);
    cd.visible = intro.cdA > 0.001;

    /* éclipse : un CD passe devant la Lune */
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

    /* particules de l'intro */
    particles.visible = intro.pAlpha > 0.001 && intro.burst < 0.999;
    if (particles.visible) {
      partU.uT.value = intro.gather;
      partU.uRot.value = intro.pRot;
      partU.uBurst.value = intro.burst;
      partU.uAlpha.value = intro.pAlpha;
      partU.uRadius.value = Rc;
      partU.uCenter.value.set(center.x, center.y);
    }

    smokeU.uAurora.value = mix(0.4, 0.75, intro.settle);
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
  const run = () => {
    if (dead || raf || document.hidden) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  };
  const pause = () => {
    cancelAnimationFrame(raf);
    raf = 0;
  };

  let timeline: gsap.core.Timeline | null = null;
  const onVisibility = () => {
    if (document.hidden) {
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
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('resize', onResize);
    scroller.removeEventListener('scroll', hurry);
    canvas.removeEventListener('webglcontextlost', onLost);
  }

  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('resize', onResize);
  scroller.addEventListener('scroll', hurry, { passive: true });
  canvas.addEventListener('webglcontextlost', onLost);

  // compile les shaders avant de lancer l'intro pour qu'elle démarre sans à-coup
  renderer.compile(scene, camera);
  frame(0);
  requestAnimationFrame(() => {
    opts.onReady();
    timeline = (opts.full ? fullIntro : shortIntro)(intro, () => journey.refresh());
    if (document.hidden) timeline.pause();
    run();
  });

  return { destroy };
}
