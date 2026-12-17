import { defineShape } from '../core/define.ts';

export const wetTimber = defineShape({
  name: 'wet-timber',
  about: 'Curved planks with a moving reflection split by wood grain and water beads.',
  params: { boards: 3, bow: 0.1, spread: 0.54, grain: 4.5, beadSize: 1, travel: 1, pass: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float arch = p_bow * x * x;
  float h = 0.82 - arch * 0.73;
  float y = (uv.y - arch + p_bow * 0.39) / h;
  float row = (y + 1.0) * 0.5 * p_boards;
  float n = floor(row);
  float f = fract(row);
  float seed = hash21(vec2(n + 7.0, PLAY * 31.0));
  float edge = abs(x) - 0.96 + 0.075 * seed;
  float seam = (abs(f - 0.5) - 0.476) * 2.0 * h / p_boards;
  float d = max(max(edge, seam), (abs(y) - 1.0) * h);
  float mask = fillw(d, 0.13);

  // Growth lines divide around an elliptical knot and meet again downstream.
  float phase = seed * 18.0;
  float ripple = 0.038 * sin(x * 8.0 + phase) + 0.019 * sin(x * 19.0 - phase);
  vec2 knot = vec2((x - 1.28 * (seed - 0.5)) * 2.7, f - 0.48 - ripple);
  float radius = length(knot);
  float grain = f + ripple + 0.19 * knot.y / (radius + 0.055) * exp(-radius * 3.0);
  float lines = cos(6.2831853 * p_grain * grain + sin(phase + 3.0 * x));
  lines = mix(lines, cos(radius * 47.0), 1.0 - smoothstep(0.13, 0.33, radius));
  float ridge = smoothstep(0.33, 0.94, lines);
  float bevel = smoothstep(0.87, 0.94, f);
  float rail = smoothstep(0.91, 0.95, y);
  float wave = cos(6.2831853 * U - 2.95 * x - 0.58 * y - 0.19 * sin(phase) + ripple * 3.0);
  float beam = exp(-(1.0 - wave) / (2.6 * p_spread * p_spread));
  beam = mix(0.65 - 0.42 * x * x, beam, p_travel);

  if (p_pass < 0.5) {
    vec3 wood = mix(c0, c1, 0.08 + ridge * 0.48 + bevel * 0.36);
    wood *= (0.23 + 0.18 * seed + 0.19 * f + 0.18 * beam + 0.16 * ridge);
    wood *= 0.48 + 0.52 * smoothstep(0.0, 0.16, radius);
    float wetEdge = max(0.68 * rail, 0.38 * bevel + 0.14 * ridge);
    return vec4(inked(mix(wood, c2, wetEdge), d), mask);
  }
  if (p_pass < 1.5) {
    float streak = ridge * (0.6 + 0.4 * sin(x * 11.0 + phase + f * 6.0));
    float shine = beam * (0.68 + 0.52 * streak + 0.52 * bevel);
    vec3 tint = mix(c2, c0, smoothstep(0.12, 0.7, shine));
    tint = mix(tint, c1, smoothstep(0.54, 1.0, shine));
    float coverage = EDGE > 0.2 ? min(shine, 1.0) : fillw((0.45 - shine) * 0.15, 0.04);
    return vec4(tint, mask * coverage);
  }
  vec2 cell = vec2((x + 1.0) * 6.0, row * 2.0);
  float r = hash21(floor(cell) + PLAY * 19.0);
  vec2 bead = fract(cell) - vec2(0.26 + 0.49 * r, 0.36 + 0.3 * fract(11.0 * r));
  bead.y *= max(0.9, 6.0 * h / p_boards);
  float size = (0.065 + r * r * 0.185) * p_beadSize;
  float drop = (length(bead) - size) / 6.0;
  float glint = smoothstep(0.56, 0.95, -bead.x / size) + smoothstep(0.1, 0.7, bead.y / size);
  float rim = smoothstep(0.62, 0.93, length(bead) / size);
  vec3 water = mix(c0, c1, rim) * (0.28 + 0.6 * rim);
  water = mix(water, c2, min(1.0, glint) * (0.45 + 0.55 * beam));
  return vec4(water, mask * fillw(drop, 0.035));
}`,
});
