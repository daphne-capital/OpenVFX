// Custom shapes for pickup.cowrie-shell-shower: a tearing hessian trade sack seam,
// a loose dome heap of glossy slotted cowrie shells, and crisp 4-point lamplight pearl glints.
import { defineShape } from '../core/define.ts';

/**
 * A gathered, rope-tied hessian trade sack tearing open along its lower seam.
 * Colour roles: c0 sunlit burlap highlight & tie cord, c1 woven hessian body, c2 glowing seam tear & ragged lip.
 */
export const hessianTear = defineShape({
  name: 'hessian-tear',
  about: 'A rope-tied woven hessian sack tearing open at its lower seam with burlap weave (c1/c0) and bright rip (c2).',
  params: { rip: 0.85, open: 1, bloom: 0.75 },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float s = max(p_open, 0.001);
  vec2 q = uv / s;

  // Plump rounded burlap belly (y from -0.46 to +0.26) narrowing cleanly into a tied neck at y = +0.34.
  float bellyBulge = 0.62 + 0.16 * cos(clamp((q.y + 0.1) * 3.8, -1.57, 1.57));
  float neckPinch = mix(1.0, 0.34, smoothstep(0.08, 0.36, q.y));
  float earFlare = mix(1.0, 1.55, smoothstep(0.36, 0.62, q.y));
  float sackHalfW = bellyBulge * neckPinch * earFlare;
  float dSack = max(abs(q.x) - sackHalfW, max(-0.46 - q.y, q.y - 0.64));
  // Smooth round corners on the sack silhouette.
  float dBelly = length(vec2(q.x / 0.74, (q.y + 0.08) / 0.44)) - 1.0;
  dBelly *= 0.42;
  float dEars = max(abs(q.x) - sackHalfW, max(0.28 - q.y, q.y - 0.62));
  float dPouch = min(dBelly, max(dSack, dEars));

  // Cinched twine rope band around the pinched sack neck (y = +0.34).
  float dCord = max(abs(q.y - 0.34) - max(0.045, 0.75 * PIXEL), abs(q.x) - 0.28);

  // Jagged split seam tearing open across the lower belly (y around -0.36).
  float tearW = 0.48 * clamp(p_rip, 0.0, 1.0);
  float zig = 0.036 * sin(q.x * 24.0 + 0.5);
  float dTear = max(abs(q.y + 0.38 - zig) - (0.04 + 0.11 * p_rip), abs(q.x) - tearW);
  float dShell = max(dPouch, -dTear);

  float visible = step(1.1 * px, s);
  float pouchCov = fillw(dShell * s, 0.15) * visible;
  float cordCov = fillw(dCord * s, 0.12) * visible;
  float ripRimCov = fillw(abs(dTear) * s - max(0.032, 0.75 * PIXEL), 0.12) * fillw(dPouch * s - 0.04, 0.14) * visible * step(0.08, p_rip);
  float solidCov = max(max(pouchCov, cordCov), ripRimCov);

  float edgeFade = 1.0 - smoothstep(0.84, 1.0, length(uv));
  float bloomCov = EDGE * 0.4 * p_bloom * p_rip * halo(max(dTear * s, 0.0), 0.22) * edgeFade * visible;
  float cover = max(solidCov, bloomCov);

  // Woven hessian cross-hatch texture and soft vertical cloth folds radiating from the tied neck.
  float weave = 0.5 + 0.25 * sin(q.x * 34.0) + 0.25 * sin(q.y * 34.0);
  float folds = 0.5 + 0.5 * cos(q.x * 16.0);
  float shade = clamp(0.28 + 0.38 * (q.y + 0.42) + 0.18 * weave + 0.16 * folds, 0.0, 1.0);
  vec3 clothRgb = mix(c1, c0, shade * 0.68);
  vec3 bodyRgb = mix(clothRgb, c0, clamp(cordCov * 0.85, 0.0, 1.0));
  vec3 solidRgb = mix(bodyRgb, c2, clamp(ripRimCov * 0.94, 0.0, 1.0));

  float dAll = min(dShell, dCord);
  float inkD = dAll * s * max(1.0, 0.1 / 0.13);
  vec3 inkedRgb = inked(solidRgb, inkD);
  vec3 finalRgb = mix(c2, inkedRgb, clamp(solidCov / max(cover, 1e-4), 0.0, 1.0));
  return vec4(finalRgb, cover);
}`,
});

/**
 * A loose dome heap of 7 glossy oval cowrie shells resting on market boards:
 * each shell shows a plump pearly oval dome (c0), a signature central toothed slit (c1) and lamplight specular gloss (c2).
 * Fixed 7-step loop (strictly <= 8 steps, 100% WGSL-portable).
 */
export const cowrieHeap = defineShape({
  name: 'cowrie-heap',
  about: 'A loose mound of glossy oval cowrie shells with signature slits (c1), pearly domes (c0) and lamplight gloss (c2).',
  params: { fill: 1, gloss: 0.9, shimmer: 0.5, bloom: 0.8 },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float f = clamp(p_fill, 0.0, 1.0);
  float visible = step(0.08, f);

  // Subtle wooden board plinth rim beneath the settled cowrie mound.
  vec2 bb = abs(vec2(uv.x, uv.y + 0.56)) - vec2(0.84 * (0.4 + 0.6 * f), 0.075);
  float dBoard = length(max(bb, 0.0)) + min(max(bb.x, bb.y), 0.0) - 0.03;

  float dBest = 10.0;
  float bestSlit = 0.0;
  float bestGloss = 0.0;
  float bestTint = 0.0;

  // Seven overlapping cowrie shells arranged in a natural low 3-row mound (4 base, 2 mid, 1 crown).
  for (int i = 0; i < 7; i++) {
    float fi = float(i);
    // Reveal shells progressively from bottom row to crown as p_fill grows.
    float appear = clamp((f * 1.15 - fi * 0.08) / 0.3, 0.0, 1.0);
    if (appear > 0.05) {
      vec2 center = vec2(0.0, -0.34);
      float ang = 0.0;
      if (i == 0) { center = vec2(-0.52, -0.36); ang = 0.28; }
      else if (i == 1) { center = vec2(-0.18, -0.38); ang = -0.18; }
      else if (i == 2) { center = vec2(0.18, -0.37); ang = 0.22; }
      else if (i == 3) { center = vec2(0.52, -0.35); ang = -0.3; }
      else if (i == 4) { center = vec2(-0.24, -0.11); ang = -0.24; }
      else if (i == 5) { center = vec2(0.24, -0.1); ang = 0.26; }
      else { center = vec2(0.0, 0.14); ang = -0.1; }

      float sc = appear * (0.94 + 0.08 * sin(fi * 2.1));
      vec2 dpos = (uv - center) / max(sc, 0.05);
      vec2 ruv = rot2(ang) * dpos;

      // Oval cowrie shell silhouette (wider than tall, plump rounded ends).
      float dShell = (length(vec2(ruv.x * 0.72, ruv.y * 1.15)) - 0.185) * sc;
      if (dShell < dBest) {
        dBest = dShell;
        // Signature cowrie central slit with fine transverse ridge teeth.
        float slitLen = 0.16;
        float teeth = 0.012 + 0.008 * abs(sin(ruv.x * 58.0));
        float dSlit = max(abs(ruv.y) - max(teeth, 0.65 * PIXEL), abs(ruv.x) - slitLen);
        bestSlit = 1.0 - smoothstep(-0.008, 0.018, dSlit);
        // Glossy lamplight specular highlight crescent on the upper-left dome of each shell.
        float spec = exp(-pow(length(vec2((ruv.x + 0.05) * 3.8, (ruv.y - 0.065) * 6.0)), 2.0));
        float wave = 0.65 + 0.35 * sin(p_shimmer * 6.2831853 + fi * 1.35);
        bestGloss = spec * wave;
        bestTint = fract(fi * 0.37);
      }
    }
  }

  float boardCov = fillw(dBoard, 0.12) * visible;
  float heapCov = fillw(dBest, 0.14) * visible;
  float solidCov = max(heapCov, boardCov);

  float edgeFade = 1.0 - smoothstep(0.84, 1.0, length(uv));
  float bloomCov = EDGE * 0.36 * p_bloom * p_gloss * halo(max(dBest, 0.0), 0.22) * edgeFade * visible;
  float cover = max(solidCov, bloomCov);

  // Pearly shell dome (c0) slightly varied per shell, recessed slit (c1), bright specular gloss (c2).
  vec3 shellRgb = mix(c0, mix(c0, c1, 0.32), bestTint * 0.55);
  shellRgb = mix(shellRgb, c1, clamp(bestSlit * 0.85, 0.0, 1.0));
  shellRgb = mix(shellRgb, c2, clamp(bestGloss * 0.9 * p_gloss, 0.0, 1.0));
  vec3 boardRgb = mix(c1, c0, 0.2);
  vec3 solidRgb = mix(boardRgb, shellRgb, clamp(heapCov, 0.0, 1.0));

  float dAll = min(dBest, dBoard);
  float inkD = dAll * max(1.0, 0.1 / 0.12);
  vec3 inkedRgb = inked(solidRgb, inkD);
  vec3 finalRgb = mix(mix(c0, c2, 0.45), inkedRgb, clamp(solidCov / max(cover, 1e-4), 0.0, 1.0));
  return vec4(finalRgb, cover);
}`,
});

/**
 * A crisp 4-point diamond lamplight pearl glint twinkling on the glossy cowrie shells.
 * Colour roles: c0 accent rays, c1 hot core centre, c2 primary ray shoulders.
 */
export const pearlGlint = defineShape({
  name: 'pearl-glint',
  about: 'A sharp 4-point lamplight glint star with hot core (c1), accent tips (c0) and primary shoulders (c2).',
  params: { radius: 0.78, inner: 0.18, bloom: 1 },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  float phase = abs(fract((ang / 6.2831853) * 4.0 + 0.5) - 0.5) * 2.0;
  float lobe = pow(clamp(1.0 - phase, 0.0, 1.0), 3.0);
  float dStar = r - mix(p_inner, 1.0, lobe) * p_radius;
  float dCore = r - p_radius * p_inner * 1.15;

  float visible = step(1.1 * px, p_radius);
  float solidCov = fillw(dStar, max(p_radius * 0.5, 0.14)) * visible;
  float edgeFade = 1.0 - smoothstep(0.84, 1.0, r);
  float bloomCov = EDGE * 0.55 * p_bloom * halo(max(dStar, 0.0), 0.25) * edgeFade * visible;
  float cover = max(solidCov, bloomCov);

  float coreMix = fillw(dCore, max(p_radius * 0.35, 0.1));
  vec3 rgb = mix(c2, c0, smoothstep(p_radius * 0.2, p_radius * 0.85, r));
  rgb = mix(rgb, c1, coreMix);
  vec3 inkedRgb = inked(rgb, dStar * 1.4);
  vec3 finalRgb = mix(c0, inkedRgb, clamp(solidCov / max(cover, 1e-4), 0.0, 1.0));
  return vec4(finalRgb, cover);
}`,
});
