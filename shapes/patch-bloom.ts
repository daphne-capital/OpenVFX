import { defineShape } from '../core/define.ts';

/** A softly torn edge shared by the outer haze and the two hotter strata of a patch. */
export const patchBloom = defineShape({
  name: 'patch-bloom',
  about: 'A bank of light with wind-combed edges and shallow pools of brighter colour.',
  params: { grain: 0.3, phase: 0, heat: 1, mist: 0, flat: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(2.8, 2.1) + vec2(p_phase, PLAY * 8.0);
  float fold = vnoise(q) - 0.5;
  float wisp = vnoise(q * 2.8 + vec2(1.5, 2.0)) - 0.5;
  vec2 pt = vec2(uv.x, uv.y + p_grain * (fold + 0.3 * wisp));
  float r = length(pt) + p_grain * (fold + 0.48 * wisp);
  float edge = length(uv);
  float d = max(r - 0.62, edge - 0.87);
  float warmth = 1.0 - smoothstep(0.06, 0.76, r);
  if (p_flat > 0.5) {
    float band = 0.4 * step(0.22, warmth) + 0.6 * step(0.66, warmth);
    vec3 paint = mix(c0, c1, band * p_heat) * (0.45 + 0.55 * p_heat);
    return vec4(inked(paint, d * 2.0), fill(d));
  }
  // Keep the outer bank in its own colour as the brighter patch opens over it.
  vec3 tint = mix(c0, c1, warmth * p_heat * (1.0 - 0.85 * p_mist));
  float veil = halo(max(0.0, r - 0.28), 0.62);
  float body = 1.0 - smoothstep(0.13, 0.86, r);
  float a = mix(body, veil, p_mist) * (1.0 - smoothstep(0.73, 0.99, edge));
  return vec4(tint, a);
}`,
});
