// Shapes for status.stun-status-orbit-stars: a tilted 3D-foreshortened orbit of crisp five-pointed gilt stars
// and the luminous dizzy halo track with comet wakes behind each star.
import { defineShape } from '../core/define.ts';

/**
 * A tilted elliptical orbit of 3 to 8 crisp five-pointed gilt stars with 3D front/back depth scaling.
 * c0 is the gilt star body, c1 is the hot star-centre highlight, c2 is the back-arc and bevel accent.
 */
export const stunStars = defineShape({
  name: 'stun-orbit-stars',
  about: 'A tilted 3D-foreshortened ring of five-pointed gilt stars orbiting with depth scaling and twinkle.',
  params: { count: 5, phase: 0, tilt: 0.22, squash: 0.38, orbitR: 0.56, starSize: 0.165, wobble: 0.4, spin: 0.5 },
  thin: '',
  glsl: `float sdStar5(vec2 p, float r, float rf) {
  vec2 k1 = vec2(0.809016994375, -0.587785252292);
  vec2 k2 = vec2(-k1.x, k1.y);
  p.x = abs(p.x);
  p -= 2.0 * max(dot(k1, p), 0.0) * k1;
  p -= 2.0 * max(dot(k2, p), 0.0) * k2;
  p.x = abs(p.x);
  p.y -= r;
  vec2 ba = rf * vec2(-k1.y, k1.x) - vec2(0.0, 1.0);
  float h = clamp(dot(p, ba) / dot(ba, ba), 0.0, r);
  return length(p - ba * h) * sign(p.y * ba.x - p.x * ba.y);
}

vec4 shape(vec2 uv) {
  float n = clamp(floor(p_count + 0.5), 3.0, 8.0);
  float sSize = clamp(p_starSize, 0.0, 0.26);
  if (sSize <= 0.004) return vec4(0.0);

  vec2 q = rot2(p_tilt) * uv;
  float sq = clamp(p_squash, 0.16, 0.78);
  float rOrb = clamp(p_orbitR, 0.1, 0.68);
  float flatMask = step(EDGE, 0.2);

  float bestA = 0.0;
  float bestDepth = 2.0;
  vec3 bestCol = c0;
  float haloSum = 0.0;
  vec3 haloCol = vec3(0.0);

  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    if (fi < n) {
      float a = (p_phase + fi / n) * 6.2831853;
      // depth: -1 is front (nearest viewer, larger and brighter), +1 is back (behind the head).
      float depth = sin(a);
      float bob = p_wobble * 0.042 * sin(a * 2.0 + fi * 1.3);
      vec2 pos = vec2(cos(a) * rOrb, depth * rOrb * sq + bob);

      float depthScale = 1.0 - 0.19 * depth;
      float sr = max(sSize * depthScale, 2.0 * PIXEL);
      float selfSpin = (p_phase * 2.0 * p_spin + fi * 0.37) * 6.2831853;
      vec2 lp = rot2(selfSpin) * (q - pos);

      float d = sdStar5(lp, sr, 0.46);
      float inkScale = max(1.0, 0.125 / max(sr, 0.02));
      float fa = fillw(d, 0.16);

      // Crisp gilt shading: rich c0 star body, warm c1 centre highlight (kept vivid on flat themes), c2 depth contrast.
      float coreT = 1.0 - smoothstep(0.0, sr * 0.48, length(lp));
      float frontT = clamp(0.5 - 0.5 * depth, 0.0, 1.0);
      vec3 backTint = mix(c2, c0, mix(0.52, 0.74, flatMask));
      vec3 face = mix(backTint, c0, frontT);
      float hiAmt = mix(0.42 + 0.36 * frontT, 0.28 + 0.22 * frontT, flatMask);
      face = mix(face, c1, coreT * hiAmt);
      vec3 scol = inked(face, d * inkScale);

      // Front stars paint over back stars when silhouettes overlap.
      if (fa > 0.05 && (depth < bestDepth || bestA < 0.05)) {
        bestCol = scol;
        bestA = fa;
        bestDepth = depth;
      }

      float ha = EDGE * (0.42 + 0.2 * frontT) * halo(max(d, 0.0), sr * 0.62 + 0.024);
      if (ha > haloSum) {
        haloSum = ha;
        haloCol = mix(c2, c0, frontT);
      }
    }
  }

  float a = max(bestA, haloSum);
  vec3 col = mix(haloCol, bestCol, smoothstep(0.05, 0.45, bestA));
  return vec4(col, a);
}`,
});

/**
 * A tilted elliptical dizzy orbit ring with bright comet-wake segments trailing behind each star.
 * c0 is the main orbit band, c1 is the brighter comet wake accent, c2 is the wake-head highlight.
 */
export const stunRing = defineShape({
  name: 'stun-orbit-ring',
  about: 'A tilted elliptical halo track with trailing comet arcs locked behind each orbiting stun star.',
  params: { count: 5, phase: 0, tilt: 0.22, squash: 0.38, orbitR: 0.56, width: 0.048, wake: 0.65 },
  thin: 'width',
  glsl: `vec4 shape(vec2 uv) {
  float wBase = clamp(p_width, 0.0, 0.18);
  if (wBase <= 0.002) return vec4(0.0);

  float px = max(PIXEL, 0.006);
  vec2 q = rot2(p_tilt) * uv;
  float rOrb = clamp(p_orbitR, 0.1, 0.68);
  vec2 e = vec2(rOrb, rOrb * clamp(p_squash, 0.16, 0.78));

  // Gradient-normalized distance to the tilted ellipse.
  vec2 pn = q / e;
  float k0 = length(pn);
  float k1 = length(pn / e);
  float dEll = k0 * (k0 - 1.0) / max(k1, 1e-4);

  // Periodic wake trailing behind each of the n stars along the ellipse.
  float n = clamp(floor(p_count + 0.5), 3.0, 8.0);
  float ang = atan(q.y / e.y, q.x / e.x);
  float behind = fract((p_phase - ang / 6.2831853) * n);
  float wakeSpan = clamp(p_wake, 0.25, 0.95);
  float wakeT = clamp(1.0 - behind / wakeSpan, 0.0, 1.0);
  float wakeCurve = pow(wakeT, 1.5);

  // Slightly bolder along the front arc (q.y < 0) than the back arc, staying continuous all round.
  float frontT = clamp(0.5 - 0.5 * (q.y / max(e.y, 0.05)), 0.0, 1.0);
  float w = wBase * (0.64 + 0.56 * wakeCurve) * (0.82 + 0.28 * frontT);
  float halfW = max(w * 0.5, 0.78 * PIXEL);
  float d = abs(dEll) - halfW;

  float inkScale = max(1.0, 0.13 / max(halfW, 0.012));
  float solidA = stroke(dEll, halfW) * step(0.58 * px, w * 0.5);
  float haloA = EDGE * 0.52 * (0.42 + 0.58 * wakeCurve) * halo(max(d, 0.0), wBase * 1.65 + 0.028);
  float a = max(solidA, haloA);

  float wakeMix = EDGE > 0.2 ? wakeCurve * 0.8 : smoothstep(0.4, 0.55, wakeCurve);
  vec3 bandCol = mix(c0, c1, wakeMix);
  bandCol = mix(bandCol, c2, pow(wakeT, 3.8) * (EDGE > 0.2 ? 0.5 : 0.28) * frontT);
  return vec4(inked(bandCol, d * inkScale), a);
}`,
});
