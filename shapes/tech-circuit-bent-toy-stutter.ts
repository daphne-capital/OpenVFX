// Bespoke bare PCB solder pad with radiating copper trace stubs and thermal contact glow for tech.circuit-bent-toy-stutter.
import { defineShape } from '../core/define.ts';

/**
 * Circular bare solder pad with a central drill via hole and three short PCB trace stubs extending outward.
 * `p_heat` warms the pad brightly at contact (mixing toward c2/c0) before cooling back to its recessed metallic c1 shade.
 * All geometry stays inside uv [-0.78, 0.78] so glow halos never clip on quad edges.
 */
export const solderPad = defineShape({
  name: 'solder-pad',
  about: 'A bare circular PCB solder pad with central via hole, three short trace stubs, and thermal contact glow.',
  params: {
    radius: 0.44,
    hole: 0.14,
    heat: 0.8,
    bloom: 0.9,
  },
  glsl: `float segDist(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h);
}

vec4 shape(vec2 uv) {
  float r = length(uv);
  // Bare metallic solder ring around the central drill hole.
  float dPad = max(r - p_radius, p_hole - r);

  // Three asymmetric PCB trace stubs leaving the pad (left, lower-left, lower-right) inside [-0.74, 0.74].
  float traceW = 0.055;
  float dT1 = segDist(uv, vec2(-p_radius * 0.85, 0.0), vec2(-0.72, 0.0)) - traceW;
  float dT2 = segDist(uv, vec2(-p_radius * 0.6, -p_radius * 0.6), vec2(-0.56, -0.56)) - traceW * 0.9;
  float dT3 = segDist(uv, vec2(p_radius * 0.65, -p_radius * 0.55), vec2(0.64, -0.54)) - traceW * 0.9;
  float dTraces = min(dT1, min(dT2, dT3));

  // Keep trace stubs from filling the central via hole.
  float dAll = max(min(dPad, dTraces), p_hole - r);
  float aBody = fill(dAll);

  // Thermal contact glow halo radiating off the heated solder pad on soft themes.
  float heatGlow = clamp(p_heat, 0.0, 1.4);
  float aHalo = 0.0;
  if (EDGE > 0.2) {
    aHalo = EDGE * 0.55 * p_bloom * clamp(heatGlow, 0.0, 1.0) * halo(max(dPad, 0.0), 0.22 + 0.12 * heatGlow);
  }
  float a = max(aBody, aHalo);

  // Pad cools from hot contact glow (c2/c0) down to dull cooled metallic substrate (shaded c1),
  // with a smooth radial thermal gradient across the pad and halo so no hard crease appears in the soft glow.
  float onPad = smoothstep(p_radius * 1.18, p_radius * 0.82, r);
  float radialHeat = clamp(1.0 - r / max(p_radius * 1.25, 0.01), 0.0, 1.0);
  vec3 coolMetal = c1 * (0.74 + 0.16 * onPad);
  vec3 warmPad = mix(c0, c2, 0.45 + 0.45 * radialHeat);
  float tracePulse = clamp(heatGlow * (0.45 + 0.55 * onPad), 0.0, 1.0);
  vec3 padCol = mix(coolMetal, warmPad, tracePulse);
  // Subtle heated edge shine around the via hole.
  float viaRim = stroke(r - p_hole, 0.035) * clamp(heatGlow, 0.2, 1.0);
  vec3 col = mix(padCol, c2, 0.6 * viaRim);

  float inkD = dAll * max(1.0, 0.1 / max(traceW, 1e-4));
  return vec4(inked(col, inkD), a);
}`,
});
