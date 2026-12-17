// Shapes for light.round-light-blink-out: soft radial light halo, hero bright round light orb
// (which can blink, pinch out to a pinpoint, or fracture into round light specks), and a crisp star glint.
import { defineShape } from '../core/define.ts';

/**
 * Radial outer light halo behind the bright round light.
 * Soft themes draw a smooth luminous aura; flat themes draw clean stepped solid discs that shrink to zero.
 */
export const roundBlinkHalo = defineShape({
  name: 'round-blink-halo',
  about: 'Radial glow pool behind a blinking round light: c0 outer halo, c1 inner halo, c2 corona accent.',
  params: { radius: 0.88, level: 1, spread: 0.85, solid: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float lv = clamp(p_level, 0.0, 1.0);
  if (lv <= 0.01) return vec4(0.0);
  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  if (p_solid > 0.5 || EDGE < 0.2) {
    float rOuter = p_radius * (0.14 + 0.56 * lv) * (0.82 + 0.18 * clamp(p_spread, 0.4, 1.3));
    float minR = max(0.05, PIXEL * 1.5);
    if (rOuter < minR || lv < 0.10) return vec4(0.0);
    float dOuter = r - rOuter;
    float a = fill(dOuter);
    if (a <= 0.001) return vec4(0.0);
    // Outer band secondary (c0), visible inner corona accent (c2) around the orb, inner core primary (c1).
    vec3 col = mix(c0, c2, step(r, rOuter * 0.80));
    col = mix(col, c1, step(r, rOuter * 0.56));
    return vec4(inked(col, dOuter * 1.25), a);
  }
  float maxR = max(0.05, p_radius * (0.36 + 0.64 * lv));
  float x = clamp(1.0 - r / maxR, 0.0, 1.0);
  if (x <= 0.001) return vec4(0.0);
  float shimmer = 0.94 + 0.06 * sin(ang * 3.0 + SEED * 6.2831853);
  float falloff = pow(x, mix(2.2, 1.35, clamp(p_spread * 0.65, 0.0, 1.0)));
  vec3 col = mix(c0, c1, smoothstep(0.12, 0.58, x));
  col = mix(col, c2, smoothstep(0.48, 0.88, x) * 0.62);
  float a = falloff * shimmer * lv * (0.62 + 0.34 * lv);
  return vec4(col, clamp(a, 0.0, 0.94));
}`,
});

/**
 * Hero bright round light orb.
 * Supports smooth inward pinch blink-out and optional breakup into 8 distinct round light beads.
 */
export const roundBlinkOrb = defineShape({
  name: 'round-blink-orb',
  about: 'Bright round light orb: c0 main body, c1 outer rim, c2 hot core. Pinches cleanly out or fractures into round specks.',
  params: { radius: 0.58, bright: 1, pinch: 0, breakup: 0, solid: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float br = clamp(p_bright, 0.0, 1.0);
  float pin = clamp(p_pinch, 0.0, 1.0);
  float bk = clamp(p_breakup, 0.0, 1.0);
  if (br <= 0.01 && bk <= 0.05) return vec4(0.0);
  float flatMode = (p_solid > 0.5 || EDGE < 0.2) ? 1.0 : 0.0;
  float minR = max(0.028, PIXEL * 1.1);

  // Main continuous orb shrinks cleanly on blink-out, and dissolves faster when breaking into specks.
  float pinCurve = pow(pin, 0.85);
  float coreFade = clamp(1.0 - pinCurve * (1.02 + 0.65 * bk), 0.0, 1.0);
  float rad = p_radius * coreFade * (0.44 + 0.56 * br);
  float r = length(uv);
  float dMain = r - rad;
  float aMain = 0.0;
  vec3 colMain = c0;
  if (rad >= minR && br > 0.04) {
    float frac = clamp(r / max(rad, 1e-4), 0.0, 1.0);
    if (flatMode > 0.5) {
      aMain = fill(dMain);
      colMain = mix(c2, c0, step(0.54, frac));
      colMain = mix(colMain, c1, step(0.84, frac));
      colMain = inked(colMain, dMain * 1.15);
    } else {
      float body = fill(dMain);
      float bloom = EDGE * 0.62 * br * halo(max(dMain, 0.0), rad * 0.45 + 0.05);
      aMain = max(body, bloom);
      colMain = mix(c2, c0, smoothstep(0.28, 0.66, frac));
      colMain = mix(colMain, c1, smoothstep(0.72, 1.05, frac));
    }
  }

  // Optional fracturing round light beads detaching radially from the orb perimeter.
  float aBeads = 0.0;
  vec3 colBeads = c0;
  if (bk > 0.04) {
    float sep = clamp(pin * 1.15 + 0.14 * bk, 0.0, 1.0);
    float beadLife = clamp(1.0 - max(0.0, pin - 0.58) / 0.36, 0.0, 1.0);
    float beadVis = smoothstep(0.04, 0.24, bk) * beadLife;
    if (beadVis > 0.02) {
      float bestD = 9.0;
      float bestTier = 0.5;
      float seedBase = floor(SEED * 97.0);
      for (int i = 0; i < 8; i++) {
        float fi = float(i);
        float h1 = hash21(vec2(fi + 1.3, seedBase + 3.7));
        float h2 = hash21(vec2(fi + 7.1, seedBase + 11.3));
        float h3 = hash21(vec2(fi + 19.4, seedBase + 5.1));
        float a0 = (fi + 0.18 + 0.64 * h1) * 0.78539816 + SEED * 6.2831853;
        float dist = p_radius * (0.24 + (0.62 + 0.56 * h2) * sep * bk);
        vec2 cPos = vec2(cos(a0), sin(a0)) * dist;
        float bRad = p_radius * (0.14 + 0.11 * h3) * (0.48 + 0.52 * bk) * beadLife;
        if (bRad >= minR) {
          float db = length(uv - cPos) - bRad;
          if (db < bestD) {
            bestD = db;
            bestTier = h3;
          }
        }
      }
      if (bestD < 1.0) {
        if (flatMode > 0.5) {
          aBeads = fillw(bestD, 0.18);
          colBeads = mix(c0, c2, step(0.55, bestTier));
          colBeads = mix(colBeads, c1, step(bestTier, 0.25));
          colBeads = inked(colBeads, bestD * 1.45);
        } else {
          float bf = fillw(bestD, 0.18);
          float bh = EDGE * 0.48 * beadVis * halo(max(bestD, 0.0), 0.085);
          aBeads = max(bf, bh) * beadVis;
          colBeads = mix(c1, c0, smoothstep(0.15, 0.65, bestTier));
          colBeads = mix(colBeads, c2, smoothstep(0.55, 0.95, bestTier) * bf);
        }
      }
    }
  }

  float a = max(aMain, aBeads);
  if (a <= 0.001) return vec4(0.0);
  float wBead = aBeads / max(aMain + aBeads, 1e-4);
  vec3 col = mix(colMain, colBeads, step(aMain, aBeads) * (flatMode > 0.5 ? 1.0 : wBead));
  return vec4(col, a);
}`,
});

/**
 * Crisp 4-point optical star glint with smaller diagonal secondary rays.
 * Exact Euclidean diamond SDF for jump-free anti-aliased and pixel-crisp rays.
 */
export const roundBlinkGlint = defineShape({
  name: 'round-blink-glint',
  about: 'Four-point star glint with diagonal rays: c0 main rays, c1 hot centre, c2 mid blend.',
  params: { reach: 0.85, thick: 0.09, level: 1, turn: 0, solid: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float lv = clamp(p_level, 0.0, 1.0);
  if (lv <= 0.02) return vec4(0.0);
  float flatMode = (p_solid > 0.5 || EDGE < 0.2) ? 1.0 : 0.0;
  float L = p_reach * (0.18 + 0.82 * lv);
  float W = p_thick * (0.28 + 0.72 * lv);
  if (flatMode > 0.5 && (L < max(0.08, PIXEL * 2.2) || W < max(0.02, PIXEL * 0.8))) {
    return vec4(0.0);
  }

  vec2 p = rot2(p_turn) * uv;
  vec2 q = abs(p);
  float n1 = max(length(vec2(W, L)), 1e-4);
  float dH = (q.x * W + q.y * L - L * W) / n1;
  float dV = (q.y * W + q.x * L - L * W) / n1;
  float dMain = min(dH, dV);

  vec2 p2 = rot2(0.78539816) * p;
  vec2 q2 = abs(p2);
  float L2 = L * 0.48;
  float W2 = W * 0.78;
  float n2 = max(length(vec2(W2, L2)), 1e-4);
  float dD1 = (q2.x * W2 + q2.y * L2 - L2 * W2) / n2;
  float dD2 = (q2.y * W2 + q2.x * L2 - L2 * W2) / n2;
  float d = min(dMain, min(dD1, dD2));

  float rFrac = clamp(length(p) / max(L, 1e-4), 0.0, 1.0);
  if (flatMode > 0.5) {
    float a = fillw(d, 0.22);
    if (a <= 0.001) return vec4(0.0);
    vec3 col = mix(c1, c2, step(0.16, rFrac));
    col = mix(col, c0, step(0.32, rFrac));
    return vec4(inked(col, d * 1.55), a);
  }
  float body = fillw(d, 0.2);
  float edgeFade = 1.0 - smoothstep(0.80, 0.96, max(abs(uv.x), abs(uv.y)));
  float glowA = EDGE * 0.58 * lv * halo(max(d, 0.0), W * 1.65 + 0.025) * edgeFade;
  float a = max(body, glowA) * lv;
  if (a <= 0.001) return vec4(0.0);
  vec3 col = mix(c1, c2, smoothstep(0.10, 0.34, rFrac));
  col = mix(col, c0, smoothstep(0.28, 0.68, rFrac));
  return vec4(col, clamp(a, 0.0, 1.0));
}`,
});
