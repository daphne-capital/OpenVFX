// Directional nozzle flame shapes for flamethrowers and fire jets: a flickering pilot flame at the nozzle mouth
// (`pilotFlame`) and a pressurized streaming inner flame spear (`flameJet`). Both point along +x so the effect can
// aim them live toward `fx.target`.
//
// Both animate strictly from U (0..1 per period) with whole-number flow cycles, never T or SEED, so loops stay seamless.
import { defineShape } from '../core/define.ts';

const PERIODIC_NOISE_GLSL = `
float ftNoise(vec2 p, vec2 per) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash21(mod(i, per));
  float b = hash21(mod(i + vec2(1.0, 0.0), per));
  float c = hash21(mod(i + vec2(0.0, 1.0), per));
  float d = hash21(mod(i + vec2(1.0, 1.0), per));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}`;

export const pilotFlame = defineShape({
  name: 'pilot-flame',
  about:
    'A small flickering pilot flame anchored near uv.x = -0.52 and pointing along +x: c1 hot core wrapped in c0 flame ' +
    'and c2 rim. Rotate with the nozzle aim and shrink on stop.',
  params: {
    /** Flame length factor, 0..1.2 (shrinks to 0 on nozzle cutoff). */
    length: 1,
    /** Half-width in uv units. */
    width: 0.34,
    /** Flicker cycles per period (whole number for seamless looping; 0 holds steady). */
    flow: 3,
    /** Constant per-play offset, 0..1. */
    phase: 0,
    /** 1 for opaque flat-theme cel bands; 0 for soft glowing flame. */
    solid: 0,
  },
  glsl: `${PERIODIC_NOISE_GLSL}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  if (p_length <= 0.02 || p_width <= 0.02) return vec4(0.0);

  float x0 = -0.52;
  float len = 1.08 * p_length;
  float s = clamp((uv.x - x0) / len, 0.0, 1.0);
  float nx = ((uv.x - x0) / len) * 2.0 - 1.0;

  float cycles = floor(p_flow + 0.5);
  float xOff = U * 4.0 * cycles;
  float ph = fract(p_phase) * 8.0;
  float flick = ftNoise(vec2(nx * 2.2 - xOff, ph + 1.3), vec2(4.0, 8.0)) - 0.5;
  float sway = flick * 0.16 * s * s;

  // Teardrop profile along +x: rounded base at nozzle, sharp licking tip ahead, well inside the quad border.
  float pinch = mix(1.12, 0.14, pow(s, 1.25));
  float localW = max(0.03, p_width * pinch * (1.0 + 0.18 * flick));
  float r = length(vec2(nx, (uv.y - sway) / localW));
  float d = (r - 1.0) * min(localW, len * 0.35);

  float border = (1.0 - smoothstep(0.72, 0.94, abs(uv.x))) * (1.0 - smoothstep(0.72, 0.94, abs(uv.y)));
  float body = fill(d) * mix(border, step(0.02, border), S);
  float haloA = (1.0 - S) * EDGE * 0.58 * halo(max(d, 0.0), 0.15) * border;
  float a = max(body, haloA);

  float inward = clamp(-d / max(p_width * 0.5, 0.04), 0.0, 1.0);
  vec3 softCol = mix(c2, c0, smoothstep(0.0, 0.35, inward));
  softCol = mix(softCol, c1, smoothstep(0.35, 0.85, inward + (1.0 - s) * 0.32));
  vec3 flatCol = mix(c2, c0, step(0.18, inward));
  flatCol = mix(flatCol, c1, step(0.48, inward + (1.0 - s) * 0.28));
  vec3 rgb = mix(softCol, flatCol, S);

  float inkD = d * max(1.0, 0.24 / max(localW, 0.04));
  return vec4(inked(rgb, inkD), clamp(a, 0.0, 1.0));
}`,
});

export const flameJet = defineShape({
  name: 'flame-jet',
  about:
    'A pressurized roaring flame spear anchored at uv.x = -0.88 shooting along +x: narrow and white-hot at the nozzle, ' +
    'flaring into turbulent tongues ahead to bridge smoothly into a puff cone.',
  params: {
    /** Stream length factor, 0..1.1 (drops to 0 when nozzle cuts off). */
    length: 1,
    /** Widening cone half-width at the far end, in uv units. */
    spread: 0.54,
    /** Turbulence strength along the licking front edge. */
    turb: 1,
    /** Outward scroll cycles per period (whole number; 0 holds steady). */
    flow: 4,
    /** Constant per-play offset, 0..1. */
    phase: 0,
    /** 1 for opaque flat-theme cel bands; 0 for glowing soft plasma jet. */
    solid: 0,
  },
  glsl: `${PERIODIC_NOISE_GLSL}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  if (p_length <= 0.02 || p_spread <= 0.02) return vec4(0.0);

  float x0 = -0.78;
  float len = 1.36 * p_length;
  float s = clamp((uv.x - x0) / len, 0.0, 1.0);
  float nx = ((uv.x - x0) / len) * 2.0 - 1.0;

  // Periodic outward-scrolling flame turbulence along +x (integer cycles of per.x = 4.0).
  float cycles = floor(p_flow + 0.5);
  float xOff = U * 4.0 * cycles;
  float ph = fract(p_phase) * 8.0;
  float n1 = ftNoise(vec2(nx * 2.1 - xOff, uv.y * 3.8 + ph), vec2(4.0, 8.0));
  float n2 = ftNoise(vec2(nx * 4.2 - xOff * 2.0, uv.y * 7.2 - ph * 0.7 + 1.9), vec2(8.0, 16.0));
  float ridge = pow(1.0 - abs(n1 * 2.0 - 1.0), 1.4);
  float turb = (0.62 * n1 + 0.38 * n2 - 0.45) * p_turb;

  // Cone widens from tight nozzle beam (s=0) into ragged forward-licking flame tongues (s=1).
  float sway = (ftNoise(vec2(nx * 1.4 - xOff, ph + 3.1), vec2(4.0, 8.0)) - 0.5) * 0.16 * p_turb * s;
  float y = uv.y - sway;
  float lick = min(0.32, (0.24 * ridge + 0.14 * max(0.0, turb)) * p_turb) * smoothstep(0.15, 0.9, s);
  float nxL = nx - lick;
  float sL = clamp(nxL * 0.5 + 0.5, 0.0, 1.0);

  float coneW = mix(0.12, p_spread, pow(sL, 0.72)) * (1.0 - 0.55 * pow(sL, 3.2));
  float sideLick = (0.28 * ridge - 0.1) * p_turb * smoothstep(0.08, 0.55, sL) * p_spread;
  float localW = max(0.035, coneW + sideLick);

  float r = length(vec2(nxL, y / localW));
  float d = (r - 1.0) * min(localW, len * 0.32);

  float border = (1.0 - smoothstep(0.76, 0.95, abs(uv.x))) * (1.0 - smoothstep(0.76, 0.95, abs(uv.y)));
  // Taper alpha gently at the far tip on soft themes so the jet melts smoothly into the puff sim.
  float tipBlend = mix(1.0 - smoothstep(0.68, 0.98, s), 1.0, S);
  float body = fill(d) * mix(border * tipBlend, step(0.02, border), S);
  float haloA = (1.0 - S) * EDGE * 0.52 * halo(max(d, 0.0), 0.16) * border * tipBlend;
  float a = max(body, haloA);

  float inward = clamp(-d / max(localW * 0.65, 0.05), 0.0, 1.0);
  float heat = clamp((1.0 - s * 0.85) * 0.72 + inward * 0.55 + 0.2 * (n2 - 0.4), 0.0, 1.0);

  vec3 softCol = mix(c2, c0, smoothstep(0.0, 0.36, heat));
  softCol = mix(softCol, c1, smoothstep(0.56, 0.96, heat));
  vec3 flatCol = mix(c2, c0, step(0.24, heat));
  flatCol = mix(flatCol, c1, step(0.62, heat));
  vec3 rgb = mix(softCol, flatCol, S);

  float inkD = d * max(1.0, 0.24 / max(localW, 0.04));
  return vec4(inked(rgb, inkD), clamp(a, 0.0, 1.0));
}`,
});
