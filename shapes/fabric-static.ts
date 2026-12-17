import { defineShape } from '../core/define.ts';

/** Interlaced yarns on a bowed strip, with loose ends beyond both selvedges. */
export const staticWeave = defineShape({
  name: 'static-weave',
  about: 'A draped swatch with alternating warp and weft, a raised hem and a travelling sheen.',
  params: { threads: 18, bend: 0.14, shine: 0.45, reveal: 1, sweep: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y - p_bend * sin(4.2 * x + 0.45) - 0.11 * x;
  vec2 cloth = vec2(x + 0.055 * y, y);
  vec2 cell = cloth * vec2(p_threads, p_threads * 0.51);
  vec2 yarn = abs(fract(cell) - 0.5);
  float over = mod(floor(cell.x) + floor(cell.y), 2.0);
  float across = mix(yarn.x, yarn.y, over);
  float along = mix(yarn.y, yarn.x, over);
  float twist = 1.0 - smoothstep(0.03, 0.49, across);
  float ply = 1.0 - smoothstep(0.18, 0.48, along);
  float hem = abs(abs(y) - 0.52);
  float seam = 1.0 - smoothstep(0.017, 0.036, hem);
  float stitch = seam * (1.0 - smoothstep(0.28, 0.42, yarn.x));
  float fringe = hash21(vec2(floor(cell.y), 13.0 + sign(x)));
  float edge = max(abs(cloth.x) - 0.82, abs(y) - 0.615);
  float end = max(abs(cloth.x) - 0.835 - 0.09 * fringe, (yarn.y - 0.23) / (p_threads * 0.51));
  float d = min(edge, max(end, abs(y) - 0.59));
  float wipe = abs(x * 0.89 + y * 0.14) + 0.046 * fringe - p_reveal;
  d = max(d, wipe);
  float fold = 0.64 + 0.28 * cos(7.6 * x + y * 0.6) + 0.08 * sin(13.0 * x);
  float sheen = max(0.0, 1.0 - 2.7 * abs(x + 0.19 * y - p_sweep));
  vec3 thread = mix(c0, c1, 0.15 + 0.68 * over);
  vec3 rgb = thread * (0.35 + 0.49 * twist + 0.16 * ply) * fold;
  rgb = mix(rgb, c2, 0.68 * stitch + p_shine * sheen * twist * (1.0 - stitch));
  return vec4(inked(rgb, 3.0 * d), fillw(d, 0.05));
}`,
});
