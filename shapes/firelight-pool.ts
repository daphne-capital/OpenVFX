import { defineShape } from '../core/define.ts';

// A stationary receiving surface. Only the projected light and the direction of its raking shadows move.
export const firelightPool = defineShape({
  name: 'firelight-pool',
  about: 'A moving pool of light with a feathered penumbra and relief from plaster or woven pile.',
  params: { layer: 0, flare: 0, lean: 0, lift: 0, feather: 0.32, focus: 0.44, grain: 1, relief: 1, weave: 0, flat: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 wall = uv + vec2(8.1, 4.2) * PLAY;
  vec2 q = uv - vec2(p_lean, p_lift);
  float rough = vnoise(wall * 6.0 + vec2(p_lean * 5.0, p_lift * 3.0)) - 0.5;
  float d = length(q) + rough * 0.055 - p_flare * (0.09 + q.y * 0.04);
  float edge = 0.82 - p_feather * 0.35;
  float l = 1.0 - smoothstep(edge - p_feather, edge + p_feather * 0.36, d);
  float heat = 1.0 - smoothstep(-0.06, 0.84, d);
  float flatEdge = d - edge + 0.33 * p_feather;
  if (p_layer < 0.5) {
    float bounce = 1.0 - smoothstep(0.0, 0.31, abs(d - 0.36));
    vec3 tint = mix(c0, c1, 0.72 * bounce);
    vec3 col = tint * (0.61 + 0.30 * heat + p_flare * 0.13);
    if (p_flat > 0.5) {
      col = tint * (0.49 + floor(heat * 4.0) * 0.12 + 0.10 * p_flare);
      return vec4(inked(col, flatEdge * 3.0), fill(flatEdge));
    }
    return vec4(col, l * (0.43 + 0.41 * heat + 0.12 * p_flare));
  }
  if (p_layer < 1.5) {
    float r = length(q - vec2(p_lean, -0.072 + p_lift)) + rough * 0.065;
    float radius = p_focus * (1.0 + p_flare * 0.26);
    float beam = 1.0 - smoothstep(0.0, radius * 1.3, r);
    vec3 col = mix(c0, c1, 0.12 + 0.53 * beam);
    if (p_flat > 0.5) {
      float band = r - radius * 0.69;
      return vec4(mix(c0, c1, 0.19 + 0.33 * fillw(band + radius * 0.35, 0.2)), fillw(band, 0.3));
    }
    return vec4(col, beam * (0.63 + 0.21 * p_flare));
  }
  vec2 z = wall * p_grain;
  float grit = vnoise(z * 57.0);
  float ridge = vnoise(z * vec2(9.0, 15.0) + 1.8 * grit);
  float chip = vnoise(z * 24.0 + ridge * 0.52);
  float plaster = (chip - 0.5) * 1.8 + (grit - 0.5) * 0.65 + (ridge - 0.5) * 0.6;
  vec2 loom = z * vec2(3.2, 2.7);
  vec2 tile = abs(fract(loom) - 0.5);
  float knot = tile.x + tile.y;
  float braid = 1.0 - smoothstep(0.035, 0.085, abs(knot - 0.35));
  float pile = 0.33 * sin(loom.y * 44.0 + grit) + 0.55 * (grit - 0.5);
  float rug = pile + 1.2 * braid - 0.62 * smoothstep(0.52, 0.58, knot) + 0.62 * (1.0 - smoothstep(0.07, 0.14, knot));
  float h = mix(plaster, rug, p_weave) + p_lean * (ridge - 0.5) * 3.0;
  vec3 tint = mix(c0 * (0.22 + heat * 0.14), mix(c1, c2, 0.52), step(0.0, h));
  float a = abs(h) * p_relief;
  if (p_flat > 0.5) return vec4(tint, fillw(max(flatEdge + 0.018, 0.54 - a), 0.06));
  return vec4(tint, min(0.82, a * mix(0.39, 0.71, p_weave)) * l * (0.53 + 0.47 * heat));
}`,
});
