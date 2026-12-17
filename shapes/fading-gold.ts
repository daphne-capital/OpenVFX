import { defineShape } from '../core/index.ts';

// One aperture, or a grid of them. Measure the blur in the space of the whole
// light so neighbouring panes share a penumbra without blurring their seams.
export const fadingGold = defineShape({
  name: 'fading-gold',
  about: 'A rounded luminous aperture with a soft penumbra and optional window divisions.',
  params: { wide: 0.55, tall: 0.55, roundness: 1, columns: 1, rows: 1, blur: 0.3, band: 0, focus: 0.5, offset: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 bounds = vec2(p_wide, p_tall);
  vec2 cells = vec2(p_columns, p_rows);
  vec2 halfCell = bounds / cells;
  vec2 index = clamp(floor((uv / bounds + 1.0) * 0.5 * cells), vec2(0.0), cells - 1.0);
  vec2 local = uv - ((index * 2.0 + 1.0) * halfCell - bounds);
  vec2 box = halfCell * mix(vec2(1.0), vec2(0.91), step(vec2(1.5), cells));
  float radius = min(box.x, box.y) * p_roundness;
  vec2 q = abs(local) - box + radius;
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
  vec2 pos = local / halfCell;
  float heat = length(pos - vec2((2.0 * PLAY - 1.0) * p_offset, -0.12));
  float alternate = mod(index.x + index.y, 2.0);
  vec3 base = mix(c0, c1, alternate);
  float soft = max(0.001, p_blur);
  if (p_band < 0.5) {
    float haze = halo(max(0.0, d), soft);
    return vec4(base * (EDGE > 0.2 ? 1.0 : 0.82), EDGE > 0.2 ? haze * (1.0 - smoothstep(soft * 0.6, soft, d)) : fill(d - soft * 0.36));
  }
  float hot = 1.0 - smoothstep(0.0, p_focus, heat);
  if (p_band < 1.5) {
    float body = EDGE > 0.2 ? 1.0 - smoothstep(-soft, soft, d) : fill(d);
    float tint = EDGE > 0.2 ? hot : step(0.36, hot);
    return vec4(mix(base, c2, tint * 0.68), body);
  }
  float pool = heat / p_focus;
  float centre = EDGE > 0.2 ? 1.0 - smoothstep(0.0, 0.94, pool) : fill((pool - 0.49) * min(box.x, box.y));
  float bright = 1.0 - smoothstep(0.0, 0.7, pool);
  return vec4(mix(base, c2, bright) * (1.0 + 0.78 * bright), centre * fillw(d, 0.1));
}`,
});
