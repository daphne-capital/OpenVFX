// A clock escapement drawn in three pieces: a brass dial plate, the crown wheel with the pallet anchor that rocks
// against it, and the thin shadow each release throws across the plate.
//
// Every animated term reads U (the layer's time, 0..1) and runs a whole number of ticks per period, an even number so
// the anchor is back on the side it started from, and the wheel turns a whole number of teeth, which looks the same
// as where it started. So a loop shows no jump at its seam. Nothing here reads T or SEED.
import { defineShape } from '../core/define.ts';

/** GLSL shared by the three shapes: one tick's eased snap, and a capsule's distance. */
const COMMON = `
float clkSnap(float p) {
  float d = 9.0 - 3.0 * p_recoil;
  return 1.0 - exp(-d * p) * cos(p * (10.0 + 14.0 * p_recoil));
}
float clkSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h);
}
// Straight-alpha "top over under".
vec4 clkOver(vec4 t, vec4 u) {
  float a = t.a + u.a * (1.0 - t.a);
  return vec4((t.rgb * t.a + u.rgb * u.a * (1.0 - t.a)) / max(a, 1e-4), a);
}`;

export const clockEscapement = defineShape({
  name: 'clock-escapement',
  about:
    'A toothed crown wheel with spokes (c0) and the pallet anchor rocking over it (c1). Each tick the anchor swings to the ' +
    'other side, the wheel snaps on by one tooth and a spark (c2) flashes where the pallet let go.',
  params: {
    /** Ticks in one period. An even whole number. */
    ticks: 6,
    /** Teeth on the wheel. A whole number. */
    teeth: 14,
    /** Spokes on the wheel. A whole number. */
    spokes: 5,
    /** Anchor swing either side of centre, in radians. */
    swing: 0.3,
    /** How hard each snap bounces, 0..1. */
    recoil: 0.5,
  },
  glsl: `${COMMON}
vec4 shape(vec2 uv) {
  float tk = U * p_ticks;
  float k = floor(tk);
  float p = tk - k;
  float side = mod(k, 2.0) < 0.5 ? 1.0 : -1.0;
  float theta = p_swing * side * (2.0 * clkSnap(p) - 1.0);
  float wheelAdvance = k + clkSnap(clamp((p - 0.07) / 0.93, 0.0, 1.0));

  // The crown wheel: a ring of ratchet teeth, spokes and a hub.
  vec2 C = vec2(0.0, -0.2);
  vec2 c = uv - C;
  float r = length(c);
  float ang = atan(c.y, c.x) + wheelAdvance * 6.2831853 / max(p_teeth, 3.0);
  float s = fract(ang / 6.2831853 * p_teeth);
  float h = s < 0.8 ? s / 0.8 : (1.0 - s) / 0.2;
  float dRing = max((r - (0.46 + 0.1 * h)) * 0.6, 0.34 - r);
  float a2 = abs(fract(ang / 6.2831853 * p_spokes + 0.5) - 0.5) * 6.2831853 / max(p_spokes, 2.0);
  float dSpoke = max(r * a2 - 0.024, r - 0.36);
  float dW = min(min(dRing, dSpoke), r - 0.1);
  vec4 res = vec4(inked(c0, dW), fillw(dW, 0.08));

  // The anchor: two arms from a pivot above the wheel to a pallet on each side, a crutch rod and the pivot.
  vec2 piv = vec2(0.0, 0.62);
  vec2 q = piv + rot2(theta) * (uv - piv);
  vec2 pl = C + vec2(-0.4794, 0.8776) * 0.51;
  vec2 pr = C + vec2(0.4794, 0.8776) * 0.51;
  float dArms = min(clkSeg(q, piv, pl), clkSeg(q, piv, pr)) - 0.03;
  float dPal = min(clkSeg(q, pl, pl + normalize(C - pl) * 0.075), clkSeg(q, pr, pr + normalize(C - pr) * 0.075)) - 0.05;
  float dRod = clkSeg(q, piv, piv + vec2(0.0, 0.22)) - 0.02;
  float dA = min(min(dArms, dPal), min(dRod, length(q - piv) - 0.065));
  res = clkOver(vec4(inked(c1, dA), fillw(dA, 0.08)), res);

  // The spark where the released pallet lets go of its tooth.
  float g = exp(-p * 9.0);
  vec2 gp = vec2(-side * 0.245, 0.255);
  float dG = length(uv - gp) - (0.025 + 0.05 * g);
  float ga = max(fillw(dG, 0.05), EDGE * 0.8 * halo(max(dG, 0.0), 0.12)) * clamp(g * 1.3, 0.0, 1.0);
  res = clkOver(vec4(c2, ga), res);
  return res;
}`,
});

export const clockDial = defineShape({
  name: 'tech-clockpunk-clock-dial',
  about: 'A round dial plate (c0) with a ring of marks (c1) inside a broad bezel band (c2).',
  params: {
    /** Marks round the dial. A whole number. */
    marks: 12,
    ticks: 6,
    recoil: 0.5,
  },
  glsl: `${COMMON}
vec4 shape(vec2 uv) {
  float r = length(uv);
  float dP = r - 0.95;
  float ang = atan(uv.y, uv.x);
  float a2 = abs(fract(ang / 6.2831853 * p_marks + 0.5) - 0.5) * 6.2831853 / max(p_marks, 2.0);
  float dM = max(r * a2 - 0.024, max(0.7 - r, r - 0.8));
  float dB = 0.81 - r;
  vec3 col = c0;
  col = mix(col, c1, fillw(dM, 0.04));
  col = mix(col, c2, fillw(dB, 0.06));
  return vec4(inked(col, dP), fill(dP));
}`,
});

export const tickShadow = defineShape({
  name: 'tick-shadow',
  about: 'A thin slanted shadow that sweeps across the dial each tick and thins to nothing before the next, in a darkened c0.',
  params: {
    ticks: 6,
    recoil: 0.5,
    /** Width of the shadow, as a multiple of the usual. */
    width: 1,
  },
  glsl: `${COMMON}
vec4 shape(vec2 uv) {
  float tk = U * p_ticks;
  float k = floor(tk);
  float p = tk - k;
  float side = mod(k, 2.0) < 0.5 ? 1.0 : -1.0;
  float e = 1.0 - pow(1.0 - clamp(p * 1.7, 0.0, 1.0), 3.0);
  vec2 nrm = vec2(cos(0.3 * side), sin(0.3 * side));
  float off = side * (-0.92 + 1.84 * e);
  float w = 0.04 * p_width * (1.0 - p);
  float d = max(abs(dot(uv, nrm) - off) - w, length(uv) - 0.93);
  return vec4(c0 * 0.18, fillw(d, 0.05));
}`,
});
