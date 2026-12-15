// Shapes for water.bath-salt-fizz-soak: sunlit warm bath-water light & meniscus,
// plus foreshortened concentric water-surface ripples where rock salt enters the bath.
import { defineShape } from '../core/define.ts';

const SDF_HELPERS = `
float sdEll(vec2 p, vec2 r) {
  vec2 rr = max(r, vec2(1e-4));
  float k0 = length(p / rr);
  float k1 = length(p / (rr * rr));
  return k0 * (k0 - 1.0) / max(k1, 1e-4);
}
float sdSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h);
}
`;

/**
 * Sunlit warm bath-water cross-section: gently rippling top meniscus, soft diagonal sunbeams
 * (or graphic horizontal water-current glints in flat styles), and a calm mineral shimmer bed below.
 * c0: sunlit water & meniscus (primary), c1: deeper water & mineral bed (secondary),
 * c2: caustic shimmer & crest glints (accent).
 */
export const bathWaterColumn = defineShape({
  name: 'bath-water-column',
  about: 'Sunlit warm bath water with a rippling surface meniscus, slanting light shafts and a calm settled mineral shimmer bed.',
  thin: '',
  params: {
    colW: 0.78,
    sway: 1.0,
    calm: 0,
    reveal: 1.0,
  },
  glsl: `${SDF_HELPERS}
vec4 shape(vec2 uv) {
  vec2 p = vec2(uv.x * ASPECT, uv.y);
  float px = max(PIXEL, 0.004);
  float flatMode = step(EDGE, 0.2);
  float phase = p_calm > 0.5 ? 0.0 : U * 6.2831853;
  float breathe = 0.5 - 0.5 * cos(phase);

  float halfW = min(p_colW, ASPECT * 0.76);
  float topY = 0.64;
  float botY = -0.66;

  // Undulating water surface meniscus across the top of the warm bath (exact capsule SDF: no extreme-aspect whiskers).
  float waveAmp = (p_calm > 0.5 ? 0.008 : 0.024) * clamp(0.6 + 0.3 * p_sway, 0.5, 1.35);
  float surfY = topY + waveAmp * sin(p.x * (3.2 / max(halfW, 0.35)) + phase);
  float menHalf = halfW * 0.86;
  float dMeniscus = sdSeg(vec2(p.x, p.y - surfY), vec2(-menHalf, 0.0), vec2(menHalf, 0.0)) - max(0.034, px * 1.4);
  float crestX = halfW * 0.16 * cos(phase);
  float dCrest = sdSeg(vec2(p.x - crestX, p.y - surfY - 0.010), vec2(-halfW * 0.46, 0.0), vec2(halfW * 0.46, 0.0)) - max(0.016, px * 0.9);

  // Calm mineral shimmer pool resting along the bath floor.
  float poolRx = halfW * (0.82 + 0.05 * breathe);
  float dPool = sdEll(vec2(p.x, p.y - botY), vec2(poolRx, max(0.082, px * 2.0)));
  float dPoolCore = sdEll(vec2(p.x, p.y - botY - 0.008), vec2(poolRx * 0.54, max(0.038, px * 1.2)));
  float edgeMask = 1.0 - smoothstep(halfW * 0.88, halfW * 1.08, abs(p.x));

  if (flatMode > 0.5) {
    // Flat themes (toon & pixel): organic wavy water surface, floating horizontal current shimmer
    // strokes at staggered depths (no rigid vertical bars), and the calm settled mineral bed.
    float dWaves = 1e4;
    for (int i = 0; i < 3; i++) {
      float fi = float(i);
      float wy = mix(0.28, -0.34, fi * 0.5);
      float wx = (fi - 1.0) * halfW * 0.34 + (p_calm > 0.5 ? 0.0 : 0.10 * p_sway * sin(phase + fi * 2.0944));
      float wr = halfW * mix(0.32, 0.24, abs(fi - 1.0));
      float dy = p.y - (wy + 0.014 * sin((p.x - wx) * 5.0 + phase + fi * 1.7));
      float dw = sdEll(vec2(p.x - wx, dy), vec2(max(wr, px * 2.0), max(0.022, px * 1.0)));
      dWaves = min(dWaves, dw);
    }

    float dAll = min(min(dMeniscus, dPool), dWaves);
    float aMen = fillw(dMeniscus, 0.18);
    float aPool = fillw(dPool, 0.20);
    float aWav = fillw(dWaves, 0.16);
    float a = max(max(aMen, aPool), aWav) * step(0.12, p_reveal);

    vec3 rgb = c0;
    rgb = mix(rgb, mix(c0, c2, 0.45), aWav * 0.9);
    rgb = mix(rgb, c1, aPool * 0.95);
    rgb = mix(rgb, c2, fillw(dPoolCore, 0.16) * 0.78);
    rgb = mix(rgb, c0, aMen * 0.95);
    rgb = mix(rgb, c2, fillw(dCrest, 0.14) * 0.92);
    return vec4(inked(rgb, dAll), a);
  }

  // Soft themes (neon / generated soft): luminous sunlit water column with gentle slanting caustic shafts.
  float shaftMask = 0.0;
  float shaftAccent = 0.0;
  for (int i = 0; i < 3; i++) {
    float fi = float(i) - 1.0;
    float swayOff = p_calm > 0.5 ? 0.0 : 0.08 * p_sway * sin(phase + fi * 2.0944);
    vec2 aPt = vec2(fi * halfW * 0.42 + swayOff * 0.5, topY - 0.03);
    vec2 bPt = vec2(fi * halfW * 0.56 + 0.14 + swayOff, botY + 0.06);
    float wRay = mix(0.075, 0.05, abs(fi)) * clamp(halfW / 0.75, 0.75, 1.25);
    float dSeg = sdSeg(p, aPt, bPt) - wRay;
    float vertFade = smoothstep(botY - 0.04, botY + 0.24, p.y) * smoothstep(topY + 0.08, topY - 0.10, p.y);
    float glowRay = halo(max(dSeg, 0.0), 0.18) * vertFade;
    float shimmer = 0.65 + 0.35 * sin(phase + fi * 2.1 + p.y * 3.0);
    shaftMask = max(shaftMask, glowRay * shimmer * (i == 1 ? 0.56 : 0.40));
    if (glowRay > 0.14) {
      shaftAccent = max(shaftAccent, i == 1 ? 0.85 : 0.35);
    }
  }

  float colFadeX = 1.0 - smoothstep(halfW * 0.62, halfW * 1.06, abs(p.x));
  float colFadeY = smoothstep(botY - 0.14, botY + 0.10, p.y) * smoothstep(topY + 0.12, topY - 0.05, p.y);
  float bodyWash = colFadeX * colFadeY * (0.18 + 0.05 * breathe);

  float aMen = max(fillw(dMeniscus, 0.24), EDGE * 0.38 * halo(max(dMeniscus, 0.0), 0.11) * edgeMask);
  float aPool = max(fillw(dPool, 0.28) * 0.82, EDGE * 0.42 * halo(max(dPool, 0.0), 0.14) * edgeMask);
  float aCrest = fillw(dCrest, 0.20);
  float aPoolCore = fillw(dPoolCore, 0.22);

  float a = clamp(max(max(aMen, aPool), max(shaftMask, bodyWash)), 0.0, 1.0) * p_reveal;

  float depthT = clamp((p.y - botY) / max(topY - botY, 0.2), 0.0, 1.0);
  vec3 waterRgb = mix(c1, c0, smoothstep(0.15, 0.85, depthT));
  waterRgb = mix(waterRgb, mix(c0, c2, 0.38), clamp(shaftMask * 1.15 * shaftAccent, 0.0, 0.85));
  waterRgb = mix(waterRgb, mix(c1, c2, 0.42), aPool * 0.78);
  waterRgb = mix(waterRgb, c2, clamp(aPoolCore * 0.72 + aCrest * 0.88, 0.0, 0.95));
  waterRgb = mix(waterRgb, c0, aMen * 0.52 * (1.0 - aCrest));

  return vec4(waterRgb, a);
}`,
});

/**
 * Foreshortened elliptical water-surface ripple ring lying flat on top of the bath meniscus.
 * Stays cleanly horizontal in every camera view without sticking up as a vertical circle.
 * c0: outer ripple ring (accent), c1: bright inner crest (core), c2: trailing water sheen (primary).
 */
export const bathSurfaceRipple = defineShape({
  name: 'bath-surface-ripple',
  about: 'A foreshortened elliptical ripple ring spreading across the flat top surface of warm water.',
  thin: 'width',
  params: {
    radius: 0.65,
    width: 0.12,
    squash: 0.28,
  },
  glsl: `${SDF_HELPERS}
vec4 shape(vec2 uv) {
  vec2 p = vec2(uv.x * ASPECT, uv.y);
  float px = max(PIXEL, 0.004);
  float rx = max(p_radius * ASPECT * 0.84, 0.06);
  float ry = max(rx * clamp(p_squash, 0.16, 0.55), px * 1.8);
  float w = max(p_width * 0.5, 0.0);

  float dEll = sdEll(p, vec2(rx, ry));
  float dRing = abs(dEll) - w;
  float flatMode = step(EDGE, 0.2);

  if (flatMode > 0.5) {
    float minW = max(px * 0.9, 0.012);
    float vis = step(minW * 0.65, w);
    float a = stroke(dEll, max(w, minW)) * vis;
    vec3 rgb = mix(c1, c0, step(0.0, dEll));
    float inkD = dRing * max(1.0, 0.12 / max(w, 1e-4));
    return vec4(inked(rgb, inkD), a);
  }

  float aFill = fillw(dRing, 0.25);
  float quadGuard = 1.0 - smoothstep(0.84, 0.98, max(abs(uv.x), abs(uv.y)));
  float aGlow = EDGE * 0.40 * halo(max(dRing, 0.0), w * 1.35 + 0.03) * quadGuard;
  float a = max(aFill, aGlow) * quadGuard;
  float t = clamp(dEll / max(w * 2.0, 0.01) + 0.5, 0.0, 1.0);
  vec3 rgb = mix(mix(c1, c2, 0.35), c0, t);
  return vec4(rgb, a);
}`,
});
