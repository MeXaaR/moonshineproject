/**
 * Shaders GLSL de la scène. Aucune couleur en dur : tout arrive par les uniforms `c…`
 * alimentés depuis `src/theme.ts` (voir `stage.ts`).
 */

const NOISE = /* glsl */ `
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p, int oct){
  float a = 0.5, s = 0.0;
  for (int i = 0; i < 6; i++) { if (i >= oct) break; s += a * vnoise(p); p = p * 2.03 + 17.1; a *= 0.5; }
  return s;
}
`;

const IRI = /* glsl */ `
uniform vec3 cI0, cI1, cI2, cI3;
vec3 iri(float t){
  t = fract(t) * 4.0;
  return t < 1.0 ? mix(cI0, cI1, t) : t < 2.0 ? mix(cI1, cI2, t - 1.0) : t < 3.0 ? mix(cI2, cI3, t - 2.0) : mix(cI3, cI0, t - 3.0);
}
`;

/* ---------- plein écran (fumée, cuisson de la texture de Lune) ---------- */

export const fullscreenVert = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

export const smokeFrag = /* glsl */ `
precision highp float;
uniform float uTime;
uniform vec2 uRes;
uniform vec3 cNight, cIndigo, cBlueViolet, cStageViolet;
varying vec2 vUv;
${NOISE}
void main(){
  vec2 p = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0) * 1.7;
  float t = uTime * 0.035;
  float q = vnoise(p * 1.2 + vec2(t, -t * 0.7));
  float f = fbm(p * 1.1 + q * 1.5 + vec2(-t * 1.3, t), 3);
  float g = vnoise(p * 0.7 - vec2(t * 0.5, t * 0.2) + 7.0);
  vec3 col = cNight;
  col = mix(col, cIndigo, smoothstep(0.25, 0.8, f) * 0.95);
  col = mix(col, cBlueViolet, smoothstep(0.42, 0.95, f * g * 1.9) * 0.55);
  col += cStageViolet * pow(f, 2.6) * g * 0.7;
  vec2 v = vUv - 0.5;
  col *= 1.0 - dot(v, v) * 1.25;
  col += (hash(gl_FragCoord.xy + uTime) - 0.5) / 160.0; // anti-banding
  gl_FragColor = vec4(max(col, 0.0), 1.0);
}
`;

/** Texture de la Lune peinte, calculée une seule fois. RGB = couleur, A = relief. */
export const moonBakeFrag = /* glsl */ `
precision highp float;
uniform vec3 cBlueViolet, cStageViolet, cLavender, cMoonWhite, cSilver;
varying vec2 vUv;
${NOISE}
void main(){
  vec2 p = vUv * 2.0 - 1.0;
  float r = length(p);
  vec2 sp = p * (1.0 + 0.3 * r * r);
  float m = fbm(sp * 1.5 + 3.1, 5);
  float m2 = fbm(sp * 3.4 + m * 2.2 + 9.0, 5);
  float fine = fbm(sp * 9.0 + 4.0, 5);
  float maria = smoothstep(0.46, 0.63, m);
  float A = 0.5 + 0.42 * fine + 0.2 * m2;
  float h = 0.5 + 0.22 * (fine - 0.5) - 0.08 * maria;
  for (int i = 0; i < 26; i++) {
    float fi = float(i);
    vec2 c = (vec2(hash(vec2(fi, 1.7)), hash(vec2(fi, 9.2))) * 2.0 - 1.0) * 0.86;
    float k = hash(vec2(fi, 4.4));
    float rad = 0.022 + 0.12 * k * k * k;
    float d = length(sp - c) / rad;
    float bowl = 1.0 - smoothstep(0.0, 1.0, d);
    float rim = exp(-pow((d - 1.0) * 4.5, 2.0));
    h += rim * 0.2 - bowl * 0.26;
    A += rim * 0.26 - bowl * 0.2;
    // éjectas clairs autour de quelques grands cratères
    float rays = step(0.72, k) * pow(abs(sin(atan(sp.y - c.y, sp.x - c.x) * 7.0 + fi)), 9.0) * exp(-max(d - 1.0, 0.0) * 0.55) * step(1.0, d);
    A += rays * 0.14;
  }
  vec3 high = mix(cLavender, cMoonWhite, clamp(A, 0.0, 1.0));
  high = mix(high, cSilver, 0.18 * m2);
  vec3 low = mix(mix(cBlueViolet, cStageViolet, clamp(m2 * 1.2, 0.0, 1.0)), cLavender, 0.28) * (0.8 + 0.55 * fine);
  vec3 col = mix(high, low, maria * 0.8);
  gl_FragColor = vec4(col, clamp(h, 0.0, 1.0));
}
`;

/* ---------- disque : Lune ⇄ CD (un seul shader pour les deux ronds) ---------- */

export const DISC_HALO = 1.6;

export const discVert = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;

export const discFrag = /* glsl */ `
precision highp float;
uniform sampler2D uMap;
uniform float uMorph;   // 0 = Lune, 1 = CD
uniform float uAlpha;
uniform float uRot;     // rotation dans le plan
uniform float uBlur;    // flou de rotation (0..1)
uniform float uPhase;   // +PI/2 premier quartier, 0 pleine lune, -PI/2 dernier quartier
uniform float uDim;     // luminosité de la face éclairée
uniform float uShift;   // dérive des reflets irisés
uniform float uDark;    // CD en contre-jour (éclipse)
uniform float uFace;    // 1 = face irisée, 0 = face argent
uniform float uGlow;
uniform float uTexel;
uniform vec3 cNight, cIndigo, cLavender, cSilver, cMoonWhite;
varying vec2 vUv;
${IRI}
vec2 rot(vec2 p, float a){ float c = cos(a), s = sin(a); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }

void main(){
  vec2 p = (vUv * 2.0 - 1.0) * ${DISC_HALO.toFixed(1)};
  float r = length(p);
  float aa = fwidth(r) * 1.1 + 1e-4;
  float disc = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, r);
  float ang = atan(p.y, p.x);

  vec3 moonCol = vec3(0.0);
  if (uMorph < 0.999) {
    vec2 q = rot(p, -uRot);
    vec4 t = texture2D(uMap, q * 0.5 + 0.5);
    float z = sqrt(max(0.0, 1.0 - r * r));
    vec3 n = vec3(p, z);
    if (uBlur > 0.001) {
      vec4 acc = t;
      for (int i = 1; i < 8; i++) acc += texture2D(uMap, rot(q, float(i) * 0.7854 * uBlur) * 0.5 + 0.5);
      t = acc / 8.0;
    } else {
      float hx = texture2D(uMap, (q + vec2(uTexel, 0.0)) * 0.5 + 0.5).a - t.a;
      float hy = texture2D(uMap, (q + vec2(0.0, uTexel)) * 0.5 + 0.5).a - t.a;
      n = normalize(n - vec3(rot(vec2(hx, hy), uRot), 0.0) * 5.0);
    }
    vec3 L = normalize(vec3(sin(uPhase), 0.1, cos(uPhase)));
    float nl = dot(n, L);
    float lit = smoothstep(-0.03, 0.2, nl);
    float limb = mix(0.62, 1.0, sqrt(z));
    vec3 shade = cIndigo * (0.3 + 0.55 * t.rgb) * limb;          // lumière cendrée
    vec3 sun = t.rgb * limb * (0.7 + 0.42 * clamp(nl, 0.0, 1.0)) * uDim;
    moonCol = mix(shade, sun, lit);
  }

  vec3 cdCol = vec3(0.0);
  float cdA = 1.0;
  if (uMorph > 0.001) {
    cdA = smoothstep(0.115 - aa, 0.115 + aa, r);
    float data = smoothstep(0.30, 0.30 + aa * 2.0, r) * (1.0 - smoothstep(0.95, 0.95 + aa * 2.0, r));
    float w1 = pow(abs(cos(ang - uShift)), 5.0);
    float w2 = pow(abs(cos(ang + uShift * 1.6 + 1.1)), 12.0) * 0.7;
    float w = clamp(w1 + w2, 0.0, 1.0);
    vec3 rainbow = iri(ang / 6.28318 * 2.0 + r * 0.8 - uShift * 0.35);
    vec3 base = cSilver * (0.26 + 0.24 * r);
    vec3 iriFace = mix(base, rainbow, 0.3 + 0.7 * w) + cMoonWhite * pow(w1, 7.0) * 0.4;
    vec3 silverFace = cSilver * (0.5 + 0.5 * pow(abs(cos(ang - uShift * 0.5 + 0.6)), 3.0));
    vec3 face = mix(silverFace, iriFace, uFace);
    face *= 1.0 - 0.07 * sin(r * 110.0) * (1.0 - smoothstep(0.0, 0.012, aa)); // sillons
    vec3 hub = mix(cIndigo, cSilver, 0.3)
      + cSilver * 0.45 * (smoothstep(0.02, 0.0, abs(r - 0.165)) + smoothstep(0.015, 0.0, abs(r - 0.28)));
    cdCol = mix(hub, face, data);
    cdCol += cMoonWhite * smoothstep(0.03, 0.0, abs(r - 0.972)) * 0.3;
    vec3 dark = cNight + rainbow * w * 0.2 * data + cIndigo * 0.25 * (1.0 - data);
    cdCol = mix(cdCol, dark, uDark);
  }

  vec3 col = mix(moonCol, cdCol, uMorph);
  float alpha = disc * mix(1.0, cdA, uMorph);

  float halo = exp(-max(r - 1.0, 0.0) * 7.0) * uGlow * smoothstep(${DISC_HALO.toFixed(1)}, 1.15, r);
  vec3 haloCol = mix(cLavender, iri(ang / 6.28318 + uShift * 0.2), uMorph * 0.7);
  halo *= 1.0 - disc;
  gl_FragColor = vec4(mix(haloCol, col, alpha), max(alpha, halo) * uAlpha);
}
`;

/* ---------- couronne irisée de l'éclipse ---------- */

export const CORONA_EXTENT = 3.0;

export const coronaFrag = /* glsl */ `
precision highp float;
uniform float uAmount, uTime, uShift;
uniform vec3 cMoonWhite;
varying vec2 vUv;
${NOISE}
${IRI}
void main(){
  vec2 p = (vUv * 2.0 - 1.0) * ${CORONA_EXTENT.toFixed(1)};
  float r = length(p);
  float ang = atan(p.y, p.x);
  float rays = 0.55 + 0.45 * vnoise(vec2(ang * 2.5 + 20.0, uTime * 0.15)) + 0.25 * vnoise(vec2(ang * 9.0, uTime * 0.3 + 4.0));
  float glow = exp(-max(r - 1.0, 0.0) * 2.4) * rays * smoothstep(0.86, 1.02, r);
  float ring = exp(-abs(r - 1.03) * 16.0);
  vec2 dp = p - 1.04 * vec2(cos(0.7), sin(0.7));
  float diamond = exp(-length(dp) * 9.0) + 0.35 * exp(-length(dp) * 2.5);
  vec3 col = iri(ang / 6.28318 * 2.0 + uShift * 0.25 + r * 0.25) * glow * 0.8 + cMoonWhite * (ring * 0.6 + diamond * 0.9);
  float fade = smoothstep(${CORONA_EXTENT.toFixed(1)}, 1.6, r);
  gl_FragColor = vec4(col, uAmount * fade);
}
`;

/* ---------- particules de l'intro ---------- */

export const particlesVert = /* glsl */ `
attribute vec2 aStart;   // point de départ sur les bords (-1..1, un peu au-delà)
attribute vec2 aTarget;  // cible dans le disque unité
attribute vec4 aRand;
uniform float uT, uRot, uBurst, uAlpha, uDpr, uRadius, uTime;
uniform vec2 uHalf, uCenter;
uniform vec3 cLavender, cMoonWhite;
varying float vA;
varying vec3 vCol;
${IRI}
void main(){
  float pr = clamp((uT - aRand.x * 0.42) / 0.58, 0.0, 1.0);
  float e = pr * pr * (3.0 - 2.0 * pr);
  vec2 s = aStart * uHalf - uCenter;
  float r0 = length(s), a0 = atan(s.y, s.x);
  vec2 tg = aTarget * uRadius;
  float r1 = length(tg), a1 = atan(tg.y, tg.x);
  float travel = (a0 - a1) + 6.28318 * (1.0 + floor(aRand.y * 2.0));   // toujours dans le même sens
  float ang = a1 + pow(1.0 - e, 1.35) * travel + uRot;
  float rr = mix(r0, r1, pow(e, 0.85));
  rr += sin(uTime * 2.0 + aRand.z * 30.0) * 1.5 * e;
  rr *= 1.0 + uBurst * (0.5 + aRand.z * 4.0);
  vec2 pos = uCenter + rr * vec2(cos(ang), sin(ang));
  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 0.0, 1.0);
  gl_PointSize = (1.3 + aRand.w * 2.4) * uDpr * (1.0 + (1.0 - e) * 0.9);
  vA = uAlpha * smoothstep(0.0, 0.12, pr) * (0.35 + 0.65 * aRand.z) * pow(1.0 - uBurst, 1.5);
  vCol = aRand.y > 0.86 ? iri(aRand.x * 3.0) : mix(cLavender, cMoonWhite, aRand.w);
}
`;

export const particlesFrag = /* glsl */ `
precision mediump float;
varying float vA;
varying vec3 vCol;
void main(){
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d);
  gl_FragColor = vec4(vCol, a * a * vA);
}
`;

/* ---------- étoiles d'ambiance ---------- */

export const starsVert = /* glsl */ `
attribute vec3 aRand;
uniform float uTime, uDpr, uDrift;
uniform vec2 uHalf;
varying float vA;
void main(){
  vec2 pos = position.xy;
  pos.y = mod(pos.y + uDrift * (0.3 + aRand.x) + 1.0, 2.0) - 1.0;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos * uHalf, 0.0, 1.0);
  gl_PointSize = (1.0 + aRand.x * 2.0) * uDpr;
  vA = (0.15 + 0.5 * aRand.y) * (0.6 + 0.4 * sin(uTime * (0.6 + aRand.z * 1.8) + aRand.y * 40.0));
}
`;

export const starsFrag = /* glsl */ `
precision mediump float;
uniform vec3 cMoonWhite;
uniform float uAlpha;
varying float vA;
void main(){
  float d = length(gl_PointCoord - 0.5);
  gl_FragColor = vec4(cMoonWhite, smoothstep(0.5, 0.05, d) * vA * uAlpha);
}
`;

/* ---------- LED du logo ---------- */

export const ledVert = /* glsl */ `
attribute vec2 aGrid;
attribute float aDelay, aKind, aRand;
uniform vec2 uOrigin;
uniform float uPitch, uDpr, uLight, uO1, uTime;
varying float vI;
void main(){
  vec2 pos = uOrigin + vec2(aGrid.x, -aGrid.y) * uPitch;
  float k = (aKind < 0.5 ? uLight : uO1) * 1.14 - aDelay - 0.02;
  float on = smoothstep(0.0, 0.012, k);
  float flash = exp(-max(k, 0.0) * 16.0);
  float twinkle = 0.92 + 0.08 * sin(uTime * 2.6 + aRand * 50.0);
  vI = on * (1.0 + flash * 1.6) * twinkle;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 0.0, 1.0);
  gl_PointSize = max(uPitch * 2.4, 2.6) * uDpr;
}
`;

export const ledFrag = /* glsl */ `
precision mediump float;
uniform vec3 cMoonWhite, cLavender;
uniform float uGlow, uCore;
varying float vI;
void main(){
  if (vI < 0.004) discard;
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float core = 1.0 - smoothstep(uCore - 0.13, uCore, d);
  float glow = exp(-d * d * 5.0) * 0.4 * uGlow * (1.0 - smoothstep(0.7, 1.0, d));
  vec3 col = cMoonWhite * core + mix(cLavender, cMoonWhite, 0.35) * glow;
  gl_FragColor = vec4(col, vI);
}
`;
