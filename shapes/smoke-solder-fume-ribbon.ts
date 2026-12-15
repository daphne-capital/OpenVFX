import { defineShape } from '../core/define.ts';

/**
 * Angled soldering iron resting on a bench cradle stand, with internal tip heat-up incandescence.
 * c0: incandescent hot tip glow, c1: cool metal barrel & bench stand, c2: hottest inner tip core & highlight.
 */
export const solderIron = defineShape({
  name: 'solder-iron',
  about: 'An angled soldering iron on a bench cradle stand whose tip glows from within as it heats.',
  thin: '',
  params: {
    heat: 0.5,
    peak: 1.0,
    bloom: 1,
  },
  glsl: `float sdSeg(vec2 p, vec2 a, vec2 b, float r0, float r1) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h) - mix(r0, r1, h);
}

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / max(k, 1e-4), 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

vec4 shape(vec2 uv) {
  // Bench stand base and angled cradle fork holding the iron barrel.
  float base = sdSeg(uv, vec2(-0.60, -0.58), vec2(0.36, -0.58), 0.095, 0.095);
  float strut = sdSeg(uv, vec2(-0.18, -0.54), vec2(-0.08, -0.10), 0.070, 0.062);
  float stand = smin(base, strut, 0.06);

  // Soldering iron handle grip (lower-left) -> metal heating shank -> tapered conical tip (upper-right at +0.56, +0.38).
  float handle = sdSeg(uv, vec2(-0.70, -0.34), vec2(-0.22, -0.06), 0.17, 0.145);
  float collar = sdSeg(uv, vec2(-0.22, -0.06), vec2(-0.08, 0.02), 0.155, 0.13);
  float barrel = sdSeg(uv, vec2(-0.10, 0.01), vec2(0.26, 0.21), 0.105, 0.088);
  float tip = sdSeg(uv, vec2(0.24, 0.20), vec2(0.56, 0.38), 0.085, 0.028);

  float iron = min(min(handle, collar), smin(barrel, tip, 0.035));
  float d = min(stand, iron);

  float cov = fillw(d, 0.44);

  // Distance along the heated front section toward the pointed tip (0.56, 0.38).
  float tipDist = length(uv - vec2(0.42, 0.30));
  float heatStrength = clamp(p_heat * p_peak, 0.0, 1.8);
  // Internal incandescence climbs from inside the tapered tip backward down the barrel as heat rises.
  float heatZone = smoothstep(0.58 + 0.20 * heatStrength, 0.04, tipDist) * clamp(heatStrength, 0.0, 1.0);
  float coreHot = smoothstep(0.34 + 0.08 * heatStrength, 0.03, tipDist) * clamp((heatStrength - 0.18) * 1.15, 0.0, 1.0);
  // Warm thermal glow halo radiating specifically off the heated tip on soft themes.
  float glowA = EDGE * 0.62 * p_bloom * clamp(heatStrength, 0.0, 1.2) * halo(max(tip, 0.0), 0.18 + 0.10 * clamp(heatStrength, 0.0, 1.0));
  float a = max(cov, glowA);

  // Base metallic shading on barrel, handle and stand.
  float isStand = step(stand, iron - 0.005);
  float metalShade = clamp(0.42 - uv.y * 0.45 + isStand * 0.22, 0.0, 1.0);
  vec3 coolMetal = mix(c1, mix(c1, c2, 0.30), 1.0 - metalShade);
  // Handle collar band accent.
  float collarMask = step(collar, min(handle, barrel) + 0.01) * (1.0 - isStand);
  coolMetal = mix(coolMetal, c0, collarMask * 0.36);

  // Blend internal incandescence (c0) and bright peak tip core (c2) over the heated metal.
  vec3 col = mix(coolMetal, c0, heatZone * 0.94 * (1.0 - isStand));
  col = mix(col, c2, coreHot * 0.86 * (1.0 - isStand));

  vec3 haloCol = mix(c0, c2, clamp(coreHot + 0.28, 0.0, 1.0));
  return vec4(mix(haloCol, inked(col, d), cov), a);
}`,
});

/**
 * Radiant thermal heat shimmer halo blooming around the heated iron tip.
 * c0: warm outer radiance, c1: thermal ripple band, c2: hot inner core.
 */
export const tipHeatHalo = defineShape({
  name: 'tip-heat-halo',
  about: 'A radiant heat bloom and crisp rising thermal arc around a heated soldering tip.',
  thin: '',
  params: {
    heat: 0.5,
    radius: 0.68,
    bloom: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float h = clamp(p_heat, 0.0, 1.4);
  float rad = p_radius * (0.46 + 0.54 * clamp(h, 0.0, 1.0));
  // Soft themes get a smooth radial thermal bloom; flat themes get a crisp solid heat-wave arc above the tip.
  float isSoft = smoothstep(0.12, 0.32, EDGE);
  float softA = smoothstep(rad, 0.0, r) * (0.62 + 0.36 * clamp(h, 0.0, 1.0));
  softA = pow(clamp(softA, 0.0, 1.0), 1.25) * p_bloom;

  // Flat-theme crisp curved thermal heat arc sitting just above the tip.
  float ang = atan(uv.y, uv.x);
  float arcMask = step(0.12, uv.y) * step(abs(ang - 1.5707963), 1.12);
  float ringD = abs(r - rad * 0.66) - 0.105 * clamp(h, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float flatA = fillw(ringD, 0.45) * arcMask * step(0.6 * px, 0.105 * clamp(h, 0.0, 1.0));

  float a = mix(flatA, softA, isSoft);
  float inner = smoothstep(rad * 0.78, 0.0, r);
  vec3 softCol = mix(c1, mix(c0, c2, inner * 0.72), clamp(inner * 1.3, 0.0, 1.0));
  vec3 flatCol = inked(mix(c0, c2, 0.45), ringD * 1.35);
  return vec4(mix(flatCol, softCol, isSoft), a);
}`,
});
