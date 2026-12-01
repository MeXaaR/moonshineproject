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
uniform float uShift, uAurora;
uniform vec3 cNight, cIndigo, cBlueViolet, cStageViolet, cMoonWhite;
varying vec2 vUv;
${NOISE}
${IRI}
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
  // aurore irisée : reflets de CD projetés, en voiles qui ondulent en permanence
  float ta = uTime * 0.07;
  float wx = p.x * 1.25 + p.y * 0.35
    + 0.95 * vnoise(vec2(p.x * 0.8 + ta, p.y * 0.55 - ta * 0.6))
    + 0.32 * vnoise(p * 2.3 + vec2(-ta * 1.7, ta));
  float veil = vnoise(vec2(wx * 4.2, p.y * 0.45 + ta * 0.9));
  float thread = vnoise(vec2(wx * 13.0 + 3.0, p.y * 0.8 - ta * 1.4));
  float hair = vnoise(vec2(wx * 34.0 + 8.0, p.y * 1.1 + ta * 2.0));
  float cur = pow(smoothstep(0.45, 0.95, veil * 0.55 + thread * 0.38 + hair * 0.22), 2.0);
  float env = smoothstep(0.16, 0.6, vnoise(p * 0.55 + vec2(-ta * 0.6, ta * 0.35) + 11.0));
  vec3 ac = iri(wx * 0.42 + p.y * 0.22 + uTime * 0.015 + uShift * 0.5);
  col += (ac * cur + cMoonWhite * pow(cur, 3.0) * 0.35) * env * uAurora;
  vec2 v = vUv - 0.5;
  col *= 1.0 - dot(v, v) * 1.25;
  col += (hash(gl_FragCoord.xy + uTime) - 0.5) / 160.0; // anti-banding
  gl_FragColor = vec4(max(col, 0.0), 1.0);
}
`;

/** Texture de la Lune peinte, calculée une seule fois. RGB = couleur, A = relief. */
export const CRATERS = 96;

export const moonBakeFrag = /* glsl */ `
precision highp float;
uniform vec3 cBlueViolet, cStageViolet, cLavender, cMoonWhite, cSilver;
uniform vec4 uCr[${CRATERS}];   // xy : centre, z : rayon, w : instant d'impact (intro Météore)
varying vec2 vUv;
${NOISE}
void main(){
  vec2 p = vUv * 2.0 - 1.0;
  float r = length(p);
  vec2 sp = p * (1.0 + 0.3 * r * r);
  float m = fbm(sp * 1.5 + 3.1, 5);
  float m2 = fbm(sp * 3.4 + m * 2.2 + 9.0, 5);
  float fine = fbm(sp * 14.0 + 4.0, 5);
  // coups de pinceau de la Lune peinte : bruit étiré, tordu par le relief
  float brush = fbm(vec2(sp.x * 5.0, sp.y * 26.0) + vec2(m2 * 9.0, m * 14.0), 4);
  float maria = smoothstep(0.5, 0.68, m) * 0.6;
  float A = 0.62 + 0.3 * (fine - 0.5) + 0.24 * (brush - 0.5) + 0.16 * (m2 - 0.5);
  float h = 0.5 + 0.2 * (fine - 0.5) + 0.16 * (brush - 0.5) - 0.06 * maria;
  for (int i = 0; i < ${CRATERS}; i++) {
    float fi = float(i);
    vec2 c = uCr[i].xy;
    float rad = uCr[i].z;
    float k = pow(clamp((rad - 0.011) / 0.135, 0.0, 1.0), 0.25);
    float d = length(sp - c) / rad;
    if (d > 3.5) continue;
    float bowl = 1.0 - smoothstep(0.0, 0.85, d);
    float rim = exp(-pow((d - 1.0) * 3.4, 2.0));          // bourrelet épais, façon papier mâché
    float peak = step(0.8, k) * exp(-d * d * 30.0);       // piton central des grands cratères
    h += rim * 0.26 - bowl * 0.32 + peak * 0.12;
    A += rim * 0.2 - bowl * 0.17 + peak * 0.1;
    float rays = step(0.86, k) * pow(abs(sin(atan(sp.y - c.y, sp.x - c.x) * 7.0 + fi)), 9.0) * exp(-max(d - 1.0, 0.0) * 0.55) * step(1.0, d);
    A += rays * 0.12;
  }
  vec3 high = mix(mix(cLavender, cMoonWhite, clamp(A, 0.0, 1.0)), cSilver * clamp(A + 0.25, 0.0, 1.0), 0.4);
  vec3 low = mix(mix(cBlueViolet, cStageViolet, clamp(m2 * 1.2, 0.0, 1.0)), cLavender, 0.4) * (0.8 + 0.5 * fine);
  vec3 col = mix(high, low, maria);
  gl_FragColor = vec4(col, clamp(h, 0.0, 1.0));
}
`;

/**
 * Carte des impacts (intro Météore) : pour chaque point de la Lune, l'instant où son relief apparaît.
 * Un cratère naît à l'impact de son météore ; le reste du relief suit, en onde qui s'éloigne de chaque impact.
 */
export const moonTimeFrag = /* glsl */ `
precision highp float;
uniform vec4 uCr[${CRATERS}];
varying vec2 vUv;
void main(){
  vec2 p = vUv * 2.0 - 1.0;
  vec2 sp = p * (1.0 + 0.3 * dot(p, p));
  // champ continu : chaque point prend l'instant d'impact des cratères voisins, pondéré par leur proximité.
  // Dans un cratère, c'est exactement son impact ; entre deux, le relief naît en fondu, sans frontière visible.
  float sum = 0.0, wsum = 0.0;
  for (int i = 0; i < ${CRATERS}; i++) {
    float d = max(length(sp - uCr[i].xy) - uCr[i].z * 1.3, 0.0);
    float w = 1.0 / (d * d * d * d + 1e-7);
    sum += w * uCr[i].w;
    wsum += w;
  }
  float tm = sum / wsum;
  gl_FragColor = vec4(vec3(clamp(tm, 0.0, 0.93)), 1.0);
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
uniform sampler2D uDrawing;
uniform float uDrawingAmount;
uniform float uMorph;   // 0 = Lune, 1 = CD
uniform float uAlpha;
uniform float uRot;     // rotation dans le plan
uniform float uBlur;    // flou de rotation (0..1)
uniform vec3 uSun;
uniform float uSmoothTerminator;
uniform float uDim;     // luminosité de la face éclairée
uniform float uShift;   // dérive des reflets irisés
uniform float uDark;    // CD en contre-jour (éclipse)
uniform float uEclipseLight;
uniform float uFace;    // 1 = face irisée, 0 = face argent
uniform float uGlow;
uniform float uTexel;
uniform float uTime;
uniform float uIri;     // reflets irisés mouvants sur la Lune
uniform float uSpin;    // intro Rotation : angle de la Lune autour de son axe vertical (0 = face au spectateur)
uniform sampler2D uTMap; // carte des impacts
uniform float uHit;     // intro Météore : avancement (>= 1.5 : inactif)
uniform float uAwake;   // intro Météore : 0 = Lune très sombre, 1 = pleinement éclairée
uniform float uReveal;  // construction de la Lune : 0 = rien, 1 = entière (du centre vers le bord)
uniform vec3 cNight, cIndigo, cLavender, cSilver, cMoonWhite;
varying vec2 vUv;
${NOISE}
${IRI}
vec2 rot(vec2 p, float a){ float c = cos(a), s = sin(a); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }

void main(){
  vec2 p = (vUv * 2.0 - 1.0) * ${DISC_HALO.toFixed(1)};
  float r = length(p);
  float aa = fwidth(r) * 1.1 + 1e-4;
  float rE = r;
  float disc = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, r);
  // la Lune se fabrique sur place : son centre d'abord, puis des cercles irréguliers jusqu'au bord
  float front = 0.0;
  if (uReveal < 0.999) {
    vec2 dir = p / max(r, 1e-3);
    float n = vnoise(dir * 2.6 + uTime * 0.35 + 3.0) * 0.65 + vnoise(dir * 6.5 - uTime * 0.5) * 0.35;
    // le bord avance en restant irrégulier, atteint le pourtour, puis ses creux se comblent : il se stabilise en cercle
    float amp = 0.5 * (1.0 - smoothstep(0.7, 1.0, uReveal));
    float edge = min(uReveal * 1.18, 1.0) * (1.0 - amp * (1.0 - n)) + aa;
    float soft = mix(0.05, aa * 2.0, smoothstep(0.8, 1.0, uReveal));
    front = exp(-pow((r - edge) / 0.07, 2.0)) * smoothstep(0.0, 0.04, uReveal) * (1.0 - smoothstep(0.88, 1.0, uReveal)) * disc;
    disc *= 1.0 - smoothstep(edge - soft, edge, r);
  }
  float ang = atan(p.y, p.x);

  vec3 moonCol = vec3(0.0);
  if (uMorph < 0.999) {
    vec2 q = rot(p, -uRot);
    float back = 0.0, cs = 1.0, sn = 0.0, faceLight = 1.0;
    {
      // vraie sphère, toujours : on retrouve quel point de la Lune se trouve sous ce pixel, Lune tournée ou non.
      // La texture est enroulée de la même façon à l'arrêt et en rotation, donc rien ne glisse quand elle s'arrête.
      float zz = sqrt(max(0.0, 1.0 - r * r));
      cs = cos(uSpin); sn = sin(uSpin);
      float mz = zz * cs + p.x * sn;
      q = vec2(p.x * cs - zz * sn, p.y);
      // dépliée régulièrement du centre de chaque hémisphère jusqu'à son bord (pas d'étirement à la jonction)
      float rq = length(q);
      if (rq > 1e-4) q *= acos(clamp(abs(mz), 0.0, 1.0)) / 1.5708 / rq;
      back = smoothstep(0.0, 0.5, -mz);   // 1 = face cachée
      // parti pris assumé : la face cachée est dans l'ombre, la face avant est en pleine lumière
      faceLight = mix(0.05, 1.0, smoothstep(-0.65, 0.0, mz));
    }
    vec4 t = texture2D(uMap, q * 0.5 + 0.5);
    float h0 = t.a;
    // la face cachée a son propre paysage (même texture, tournée d'un quart), raccordé sans couture au bord
    if (back > 0.0) t = mix(t, texture2D(uMap, vec2(-q.y, q.x) * 0.5 + 0.5), back);
    float born = 1.0, ripple = 0.0;
    if (uHit < 1.5) {
      // avant l'impact : surface lisse ; l'impact fait naître le relief, suivi d'une onde lumineuse
      float tm = texture2D(uTMap, q * 0.5 + 0.5).r;
      born = smoothstep(tm - 0.02, tm + 0.1, uHit);
      ripple = smoothstep(tm - 0.01, tm + 0.04, uHit) * (1.0 - smoothstep(tm + 0.03, tm + 0.18, uHit));
      // même teinte moyenne que la Lune finie, pour que les zones encore lisses ne fassent pas des trous sombres
      t = mix(vec4(mix(mix(cLavender, cMoonWhite, 0.62), cSilver * 0.87, 0.4), 0.5), t, born);
    }
    vec2 pn = p * (rE / max(r, 1e-4));
    float z = sqrt(max(0.0, 1.0 - rE * rE));
    vec3 n = vec3(pn, z);
    if (uBlur > 0.001) {
      vec4 acc = t;
      for (int i = 1; i < 8; i++) acc += texture2D(uMap, rot(q, float(i) * 0.7854 * uBlur) * 0.5 + 0.5);
      t = acc / 8.0;
    } else {
      float hx = texture2D(uMap, (q + vec2(uTexel, 0.0)) * 0.5 + 0.5).a - h0;
      float hy = texture2D(uMap, (q + vec2(0.0, uTexel)) * 0.5 + 0.5).a - h0;
      vec2 g = rot(vec2(hx, hy), uRot);
      n = normalize(n - vec3(g.x * cs, g.y, -g.x * sn) * 7.0 * born);
    }
    float nl = dot(n, uSun);
    // Garder les cratères en relief dans la lumière et une ombre continue sur la nouvelle lune.
    float lit = smoothstep(-0.03, 0.2, mix(nl, dot(vec3(pn, z), uSun), uSmoothTerminator));
    float limb = mix(0.62, 1.0, sqrt(z));
    vec3 shade = cIndigo * (0.3 + 0.55 * t.rgb) * limb;          // lumière cendrée
    vec3 sun = t.rgb * limb * (0.7 + 0.42 * clamp(nl, 0.0, 1.0)) * uDim;
    if (uIri > 0.001) {
      // lumières de scène : bandes irisées qui glissent sur la Lune, jamais immobiles
      float tt = uTime * 0.12;
      float wv = vnoise(vec2(p.x * 1.3 + tt, p.y * 1.1 - tt * 0.7));
      vec3 ic = iri(p.y * 0.55 + wv * 0.9 + uShift * 0.6);
      float streak = pow(vnoise(vec2(p.x * 2.2 - tt * 1.4 + wv * 2.0, p.y * 5.0 + tt * 2.0)), 2.0);
      float k = uIri * (0.35 + 0.65 * streak);
      sun = mix(sun, sun * ic * 1.6, k) + ic * streak * streak * 0.24 * uIri * limb;
    }
    sun *= faceLight;
    if (uHit < 1.5) {
      sun *= mix(0.1, 1.0, uAwake);
      sun += (iri(p.x * 0.4 + p.y * 0.3 + uTime * 0.1) * 0.24 + cMoonWhite * 0.06) * ripple;
    }
    moonCol = mix(shade, sun, lit);
  }

  vec3 cdCol = vec3(0.0);
  float cdA = 1.0;
  if (uMorph > 0.001) {
    const float holeRadius = 0.115;
    float aperture = 1.0 - smoothstep(holeRadius - aa, holeRadius + aa, r);
    cdA = 1.0 - aperture * (1.0 - uDark);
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
    // La lumière de la couronne accroche aussi le bord du trou et se diffuse sur le moyeu.
    float hubDistance = abs(r - holeRadius);
    vec3 hubTint = iri(ang / 6.28318 * 2.0 + uShift * 0.25 + 0.25);
    dark += uEclipseLight * (cMoonWhite * 0.34 * exp(-hubDistance * 49.0)
      + hubTint * 0.33 * exp(-hubDistance * 14.0));
    // En contre-jour, toute l’ouverture est blanche et opaque, jusqu’au liseré.
    dark = mix(dark, mix(cMoonWhite, vec3(1.0), uEclipseLight), aperture);
    cdCol = mix(cdCol, dark, uDark);
  }

  vec3 col = mix(moonCol, cdCol, uMorph);
  float alpha = disc * mix(1.0, cdA, uMorph);

  float halo = exp(-max(r - 1.0, 0.0) * 7.0) * uGlow * smoothstep(${DISC_HALO.toFixed(1)}, 1.15, r) * smoothstep(0.8, 1.0, uReveal);
  vec3 haloCol = mix(cLavender, iri(ang / 6.28318 + uShift * 0.2), uMorph * 0.7);
  halo *= 1.0 - disc;
  // liseré irisé là où les effluves déposent la matière
  vec3 outCol = mix(haloCol, col, alpha) + iri(ang / 6.28318 + r * 0.6 + uTime * 0.1) * front * 0.9;
  vec4 surface = vec4(outCol, max(max(alpha, halo), front * 0.85));
  if (uDrawingAmount > 0.0) {
    // Le lavis gagne la surface du centre vers le bord en suivant le défilement.
    vec4 ink = texture2D(uDrawing, p * 0.5 + 0.5);
    float edge = r + 0.07 * vnoise(p * 8.0);
    float wash = 1.0 - smoothstep(uDrawingAmount * 1.95 - 0.35, uDrawingAmount * 1.95, edge);
    surface.rgb = mix(surface.rgb, ink.rgb, wash * ink.a);
  }
  gl_FragColor = vec4(surface.rgb, surface.a * uAlpha);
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
  // Échantillonner le bruit sur un cercle évite le saut de π à -π à gauche du CD.
  vec2 dir = p / max(r, 1e-4);
  float rays = 0.55 + 0.45 * vnoise(dir * 2.5 + vec2(20.0, uTime * 0.15))
                    + 0.25 * vnoise(dir * 9.0 + vec2(0.0, uTime * 0.3 + 4.0));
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

/** Repères de l'intro (en part de `gather`) : les effluves arrivent, la Lune se construit, les effluves se tarissent. */
export const FLOW_IN = 0.25;
export const BUILD_END = 0.9;
export const FLOW_OUT = 0.8;

/**
 * Effluves : des rubans de lumière irisée qui coulent des bords de l'écran vers la Lune en construction.
 * Chaque ruban est une file de points flous qui avancent le long d'une courbe en spirale.
 */
export const wispsVert = /* glsl */ `
attribute vec4 aStream;  // x : angle de départ, y : enroulement, z w : hasards du ruban
attribute vec4 aPt;      // x : place dans la file, y z : écarts latéraux, w : taille
uniform float uT, uDpr, uTime, uFront, uSize;
uniform vec2 uHalf, uCenter;
varying vec4 vCol;
${IRI}
void main(){
  float head = clamp(uT / ${FLOW_IN.toFixed(2)}, 0.0, 1.0);                                   // le ruban avance depuis le bord
  float tail = clamp((uT - ${FLOW_OUT.toFixed(2)}) / ${(1 - FLOW_OUT).toFixed(2)}, 0.0, 1.0);  // puis se tarit
  float u = fract(aPt.x + uTime * (0.2 + 0.12 * aStream.z));
  float vis = smoothstep(head, head - 0.1, u) * smoothstep(tail - 0.001, tail + 0.1, u) * step(0.001, 1.0 - tail);
  float r0 = length(uHalf) * 1.08;
  float r1 = uFront * (0.8 + 0.3 * aStream.w);
  float rr = mix(r0, r1, pow(u, 0.8)) + (aPt.z - 0.5) * 14.0 * uSize * (1.0 - u * 0.6);
  float ang = aStream.x + aStream.y * pow(u, 1.5)
    + sin(u * 9.0 + uTime * 1.3 + aStream.z * 40.0) * 0.13 * (1.0 - u)
    + (aPt.y - 0.5) * 0.03 * (1.0 - u * 0.7);
  vec2 pos = uCenter + rr * vec2(cos(ang), sin(ang));
  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 0.0, 1.0);
  gl_PointSize = (26.0 + 30.0 * aPt.w) * (0.6 + 0.8 * aStream.w) * uSize * uDpr * (1.0 - 0.5 * u);
  vCol = vec4(iri(aStream.z * 3.0 + u * 0.6 + uTime * 0.05), vis * smoothstep(0.0, 0.08, u) * (0.55 + 0.45 * aStream.w));
}
`;

export const wispsFrag = /* glsl */ `
precision mediump float;
varying vec4 vCol;
void main(){
  if (vCol.a < 0.004) discard;
  float d = length(gl_PointCoord - 0.5) * 2.0;
  gl_FragColor = vec4(vCol.rgb * exp(-d * d * 3.2) * (1.0 - smoothstep(0.75, 1.0, d)) * vCol.a * 0.16, 1.0);
}
`;

/* ---------- intro Météore : étoiles filantes ---------- */

/**
 * Chaque étoile filante est un ruban étiré. Elle part de derrière la caméra (grosse et rapide, hors de l'écran)
 * et file vers son point d'impact sur la Lune en rapetissant : la perspective fait le travail.
 * À l'impact, le ruban devient un petit éclat rond.
 */
export const meteorVert = /* glsl */ `
attribute vec2 aCorner;   // x : 0 queue → 1 tête ; y : -1..1 en travers
attribute vec2 aStart;    // départ, en demi-diagonales d'écran
attribute vec2 aEnd;      // point d'impact, en rayons de Lune
attribute vec4 aM;        // x : instant d'impact, y : durée du vol, z : taille (px), w : hasard
uniform float uHit, uR;
uniform vec2 uHalf, uCenter;
varying vec2 vUv;
varying vec3 vCol;
varying float vA, vFlash;
${IRI}
const float Z0 = 0.13;    // profondeur de départ (1 = distance de la Lune)
vec3 path(float t, vec2 s0, vec2 s1){ float z = mix(Z0, 1.0, t); return vec3(mix(s0 * Z0, s1, t) / z, z); }
void main(){
  float t = (uHit - (aM.x - aM.y)) / aM.y;
  vec2 s1 = aEnd * uR;
  vec2 s0 = aStart * length(uHalf);
  vec2 pos = vec2(0.0);
  vA = 0.0;
  vFlash = 0.0;
  if (t > 0.0 && t <= 1.0) {
    vec3 hd = path(t, s0, s1);
    vec3 tl = path(max(t - 0.17, 0.0), s0, s1);
    vec2 dir = hd.xy - tl.xy;
    float len = max(length(dir), 1e-3);
    float wd = aM.z * pow(1.0 / hd.z, 0.6);
    pos = mix(tl.xy, hd.xy + dir / len * wd, aCorner.x) + vec2(-dir.y, dir.x) / len * aCorner.y * wd;
    vA = smoothstep(0.0, 0.08, t);
  } else if (t > 1.0) {
    float f = (t - 1.0) * aM.y / 0.035;
    pos = s1 + vec2(aCorner.x * 2.0 - 1.0, aCorner.y) * (3.0 + aM.z * (1.2 + 2.2 * f));
    vA = max(1.0 - f, 0.0);
    vFlash = 1.0;
  }
  vUv = aCorner;
  vCol = iri(aM.w * 3.0);
  gl_Position = vA > 0.0 ? projectionMatrix * modelViewMatrix * vec4(uCenter + pos, 0.0, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
}
`;

export const meteorFrag = /* glsl */ `
precision mediump float;
uniform vec3 cMoonWhite;
varying vec2 vUv;
varying vec3 vCol;
varying float vA, vFlash;
void main(){
  vec3 col;
  if (vFlash > 0.5) {
    float d = length(vec2(vUv.x * 2.0 - 1.0, vUv.y));
    col = mix(vCol, cMoonWhite, 0.6) * exp(-d * d * 6.0) * (1.0 - smoothstep(0.8, 1.0, d)) * 0.8;
  } else {
    float across = exp(-vUv.y * vUv.y * 5.0) * (1.0 - smoothstep(0.8, 1.0, abs(vUv.y)));
    float head = exp(-pow((1.0 - vUv.x) * 6.0, 2.0));
    col = vCol * pow(vUv.x, 2.2) * across * 0.75 + cMoonWhite * head * exp(-vUv.y * vUv.y * 9.0) * 1.3;
  }
  gl_FragColor = vec4(col * vA, 1.0);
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

/**
 * Trajet d'une LED entre la Lune (A) et le logo réduit (B). Chaque lettre part à son moment,
 * suit sa propre course un peu folle, en tournant sur elle-même, puis se range.
 * Les deux O de MOON : le premier arrivé se gare à la place de gauche, le second le pousse à droite.
 */
const LOGO_MOTION = /* glsl */ `
attribute vec2 aLocal;        // position de la LED dans sa lettre (unités grille, depuis le centre de la lettre)
attribute vec2 aCenA, aCenB;  // centre de la lettre : sur la Lune / dans le logo réduit
attribute vec4 aLet;          // x : départ, y z : hasards de la lettre, w : 0 normale, 1 O poussé, 2 O qui pousse
uniform vec2 uOriginA, uOriginB, uPushFrom;
uniform float uPitchA, uPitchB;
float gFlight;   // 0 quand la lettre est posée (au départ ou à l'arrivée), 1 en plein vol
vec3 logoPos(float p){
  float flag = aLet.w;
  float start = flag > 1.5 ? 0.4 : flag > 0.5 ? 0.0 : 0.02 + aLet.x * 0.3;
  float dur = flag > 1.5 ? 0.5 : 0.55;
  float t = clamp((p - start) / dur, 0.0, 1.0);
  float e = t * t * (3.0 - 2.0 * t);
  vec2 cenB = aCenB;
  if (flag > 0.5 && flag < 1.5) {
    float k = clamp((p - 0.84) / 0.16, 0.0, 1.0);
    k = k * k * (3.0 - 2.0 * k);
    cenB = mix(uPushFrom, aCenB, k + 0.16 * sin(3.14159 * k) * k);   // poussé, avec un petit rebond
  }
  vec2 ca = uOriginA + vec2(aCenA.x, -aCenA.y) * uPitchA;
  vec2 cb = uOriginB + vec2(cenB.x, -cenB.y) * uPitchB;
  float pitch = mix(uPitchA, uPitchB, e);
  float env = sin(3.14159 * t);
  gFlight = env;
  vec2 wob = vec2(
    sin(t * (5.0 + 4.0 * aLet.y) + aLet.y * 40.0) + 0.5 * sin(t * 13.0 + aLet.z * 30.0),
    cos(t * (4.0 + 5.0 * aLet.z) + aLet.z * 50.0) + 0.5 * cos(t * 11.0 + aLet.y * 20.0));
  vec2 c = mix(ca, cb, e) + wob * env * length(cb - ca) * 0.15;
  float th = env * (aLet.y - 0.5) * 5.0 * sin(t * 6.0 + aLet.z * 10.0);
  vec2 l = vec2(aLocal.x, -aLocal.y) * pitch;
  float cs = cos(th), sn = sin(th);
  return vec3(c + vec2(cs * l.x - sn * l.y, sn * l.x + cs * l.y), pitch);
}
`;

export const ledVert = /* glsl */ `
attribute float aRand, aOn;
uniform float uMix, uDpr, uLight, uTime, uHit, uSpin, uMoonR;
uniform vec2 uMoonC;
uniform vec3 uSun;
uniform float uPhaseIgnition;
varying float vI, vBody;
${LOGO_MOTION}
float h1(float n){ return fract(sin(n * 127.1) * 43758.5453); }
void main(){
  vec3 lp = logoPos(uMix);
  // allumage façon néon : toutes partent ensemble, chacune clignote à son rythme puis se stabilise
  float p = uLight;
  if (uPhaseIgnition > 0.0) {
    vec2 xy = (lp.xy - uMoonC) / uMoonR;
    float z = sqrt(max(0.0, 1.0 - dot(xy, xy)));
    float sunlight = dot(vec3(xy, z), uSun);
    // Une courte amorce par diode, juste derrière la frontière entre lumière et ombre.
    p = mix(1.0, smoothstep(0.025, 0.18, sunlight), uPhaseIgnition);
  }
  float facing = 1.0, shown = 1.0;
  if (uSpin != 0.0) {
    // intro Rotation : la LED est collée à la sphère et tourne avec elle ; vue de biais près du bord, elle s'y tasse.
    // Elle s'allume en néon à mesure qu'elle passe du côté visible.
    vec2 u = (lp.xy - uMoonC) / uMoonR;
    float z = sqrt(max(0.0, 1.0 - dot(u, u)));
    float cs = cos(uSpin), sn = sin(uSpin);
    facing = z * cs - u.x * sn;
    lp.xy = uMoonC + vec2(u.x * cs + z * sn, u.y) * uMoonR;
    // la LED apparaît d'abord éteinte en passant le bord droit, et ne s'allume qu'une fois arrivée
    // au tiers de la Lune (angle parcouru depuis le bord ≈ 70°, soit x ≈ R/3).
    // Les dernières lettres n'iront jamais aussi loin : elles s'allument quand la Lune finit de tourner.
    shown = smoothstep(0.02, 0.1, facing);
    float travelled = 1.5708 - atan(u.x * cs + z * sn, facing);
    p = max(smoothstep(1.1, 1.42, travelled), 1.0 - smoothstep(0.08, 0.5, uSpin));
    lp.z *= mix(0.5, 1.0, clamp(facing, 0.0, 1.0));
  }
  float steadyAt = 0.3 + 0.65 * aRand;
  float tick = floor(uTime * (9.0 + 22.0 * h1(aRand * 7.3)));
  float chance = 0.2 + 0.65 * p / steadyAt;
  float fl = step(1.0 - chance, h1(tick * 0.731 + aRand * 91.7)) * (0.4 + 0.6 * h1(tick * 1.37 + aRand * 13.0));
  float on = p <= 0.0 ? 0.0 : (p >= steadyAt ? 1.0 : fl);
  float pop = step(steadyAt, p) * exp(-(p - steadyAt) * 14.0);
  float twinkle = 0.93 + 0.07 * sin(uTime * 2.6 + aRand * 50.0);
  // intro Météore : chaque LED attend son étoile filante (uHit >= 1.5 : sans effet)
  float gate = step(aOn, uHit);
  float spark = gate * exp(-(uHit - aOn) * 45.0);
  vI = on * (1.0 + pop * 0.9) * twinkle * gate * (1.0 + spark * 1.8);
  vBody = (uSpin != 0.0 ? shown : smoothstep(0.0, 0.06, p)) * gate;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(lp.xy, 0.0, 1.0);
  gl_PointSize = max(lp.z * 2.4, 2.6) * uDpr;
}
`;

/** Traînées irisées laissées par les lettres en vol : copies de chaque LED, en retard sur le trajet. */
export const trailVert = /* glsl */ `
attribute float aGhost;   // 0 = collé à la LED, 1 = le plus en retard
uniform float uMix, uLag, uDpr, uTime, uLight, uStep;
varying vec4 vCol;
${LOGO_MOTION}
${IRI}
void main(){
  vec3 head = logoPos(uMix);
  vec3 lp = logoPos(mix(uMix, uLag, aGhost));
  float flying = smoothstep(0.02, 0.3, gFlight);   // les copies encore posées ne s'empilent pas en tache blanche
  // rien sous la LED elle-même : la traînée ne commence qu'à distance, sinon les copies s'empilent en blanc
  float away = smoothstep(head.z * 0.8, head.z * 4.0, distance(lp.xy, head.xy));
  // là où la lettre va lentement, les copies se serrent : on les atténue d'autant pour garder une traînée régulière
  vec3 next = logoPos(mix(uMix, uLag, aGhost + uStep));
  float spread = clamp(distance(lp.xy, next.xy) / (lp.z * 1.6), 0.0, 1.0);
  float a = pow(1.0 - aGhost, 1.3) * away * flying * spread * uLight;
  vCol = vec4(iri(aLet.y * 2.0 + aGhost * 0.7 + uTime * 0.06), a);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(lp.xy, 0.0, 1.0);
  gl_PointSize = max(lp.z * (3.6 + 3.0 * aGhost), 4.0) * uDpr;
}
`;

export const trailFrag = /* glsl */ `
precision mediump float;
varying vec4 vCol;
void main(){
  if (vCol.a < 0.004) discard;
  float d = length(gl_PointCoord - 0.5) * 2.0;
  gl_FragColor = vec4(vCol.rgb * exp(-d * d * 3.5) * (1.0 - smoothstep(0.75, 1.0, d)) * vCol.a * 0.2, 1.0);
}
`;

export const ledFrag = /* glsl */ `
precision mediump float;
uniform vec3 cMoonWhite, cLavender, cSilver;
uniform float uGlow, uCore, uAlpha;
varying float vI, vBody;
void main(){
  if (vBody < 0.004) discard;
  vec2 uv = (gl_PointCoord - 0.5) * 2.0;
  float d = length(uv);
  // petite LED en volume : dôme bombé, reflet, collerette, halo
  float q = d / uCore;
  float dome = 1.0 - smoothstep(0.9, 1.0, q);
  float z = sqrt(max(0.0, 1.0 - q * q));
  vec3 n = vec3(uv / uCore, z);
  float spec = pow(max(dot(n, normalize(vec3(-0.45, -0.55, 0.7))), 0.0), 18.0) * dome;
  float collar = smoothstep(0.95, 1.05, q) * (1.0 - smoothstep(1.2, 1.32, q));
  vec3 lens = mix(cLavender * 0.55, cMoonWhite, z * z * z) * (0.3 + 0.7 * z * z);   // cœur blanc, bord teinté et sombre
  vec3 lit = lens * dome + cMoonWhite * spec * 0.6;
  float halo = exp(-d * d * 4.0) * 0.5 * uGlow * (1.0 - smoothstep(0.7, 1.0, d)) * (1.0 - dome);
  lit += mix(cLavender, cMoonWhite, 0.35) * halo + cSilver * collar * 0.3 * uGlow;
  vec3 off = (cSilver * (0.08 + 0.14 * z) * dome + cMoonWhite * spec * 0.3 + cSilver * collar * 0.1) * uGlow;
  gl_FragColor = vec4((off * vBody + lit * vI) * uAlpha, 1.0);
}
`;
