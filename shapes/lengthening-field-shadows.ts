import { defineShape } from '../core/define.ts';

export const duskField = defineShape({
  name: 'dusk-field',
  about: 'Tussocks in curved rows on an uneven patch of open ground.',
  params: { density: 21, dusk: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv + vec2(0.0, 0.12 + uv.x * 0.08);
  float undulation = vnoise(uv * 4.0 + PLAY * 7.0);
  float d = length(q * vec2(0.96, 1.33)) - 0.85 - 0.13 * (undulation - 0.5);
  vec2 cell = vec2(uv.x, (uv.y + 0.1 * uv.x * uv.x + 0.07 * undulation) * 1.32) * p_density;
  cell.x += 0.5 * floor(cell.y);
  float pick = hash21(floor(cell) + PLAY * 11.0);
  vec2 tip = fract(cell) - 0.5;
  tip.x -= tip.y * 0.4 + 0.26 * (pick - 0.5);
  tip.y += 0.32 * (pick - 0.5);
  float blade = max(abs(tip.x) + tip.y * 0.23 - 0.115, abs(tip.y) - 0.27);
  float sprig = 1.0 - smoothstep(-0.11, 0.11, blade);
  float sun = clamp(0.55 + 0.45 * uv.y - 0.23 * uv.x + 0.45 * (undulation - 0.5) - 0.18 * p_dusk, 0.0, 1.0);
  vec3 turf = mix(mix(c1 * 0.66, c0, sun), c2, 0.3 * sun);
  vec3 grass = mix(turf, mix(c1, c2, smoothstep(0.37, 0.86, pick)), sprig * 0.73);
  d -= 0.013 * sprig;
  return vec4(inked(grass, d), fillw(d, 0.35));
}`,
});

export const duskPine = defineShape({
  name: 'dusk-pine',
  about: 'A tapered trunk with three tiers of branches, upright or projected along the ground.',
  params: { x: 0, y: 0, reach: 1, width: 0.15, seed: 0, slant: 0, shade: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 delta = uv - vec2(p_x, p_y);
  bool projected = p_shade > 0.0;
  float along = projected ? delta.x : delta.y;
  float side = projected ? delta.y + delta.x * p_slant : delta.x;
  float h = along / p_reach;
  float grain = vnoise(uv * 37.0 + p_seed * 19.0);
  float edge = abs(side) + (grain - 0.5) * 0.018;
  float d = max(abs(side) - p_width * 0.16, max(-along, along - p_reach * 0.48));
  float tier = 0.0;
  for (int i = 0; i < 3; i++) {
    float n = float(i);
    float start = 0.18 + n * 0.215;
    float spread = (1.0 - 0.18 * n) * p_width;
    float skirt = max(edge - spread * (1.0 - (h - start) / 0.39), (start - h) * p_reach);
    d = min(d, skirt);
    tier += fillw(skirt, 0.12) * 0.23;
  }
  vec3 leaves = mix(c1 * 0.24, c0 * 0.72, tier + 0.06 - 0.22 * side / p_width);
  leaves = mix(leaves, c2, 0.74 * smoothstep(0.05, 0.8, -side / p_width));
  vec3 shade = mix(c0, c1, 0.24 * grain) * (1.0 - p_shade);
  vec3 pigment = projected ? shade : leaves;
  return vec4(inked(pigment, d * 3.0), fillw(d, projected ? 0.25 : 0.08));
}`,
});
