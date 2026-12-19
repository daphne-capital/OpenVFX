import { defineShape } from '../core/define.ts';

/** A sheared flake with a snapped heel, two fracture planes and a polished ridge. */
export const frostFlake = defineShape({
  name: 'frost-flake',
  about: 'A broken ice wedge with a glint travelling down its bevel.',
  params: { facing: 1, cut: 0.25, shine: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x * p_facing;
  float y = uv.y;
  float top = min(0.78 - 0.11 * x, 0.16 + (0.94 - x) * (0.68 + p_cut));
  float base = max(-0.77 - 0.08 * x, 0.16 - (0.94 - x) * (0.56 + 0.44 * p_cut));
  float heel = max(-0.86 - x - 0.28 * y, -0.76 - x + (0.4 + p_cut) * y);
  float d = max(heel, max(y - top, base - y));
  float ridge = y - 0.16 + (0.94 - x) * (0.24 - p_cut * 0.5);
  float split = x + 0.26 + y * (0.5 + p_cut);
  vec3 face = mix(c1, c0, step(0.0, ridge));
  face = mix(face, mix(c2, c1, step(0.0, ridge)), 0.68 * step(split, 0.0));
  float edge = max(fillw(top - y - 0.13, 0.15), fillw(abs(ridge) - 0.046, 0.08));
  float glint = fillw(abs(x + 0.27 * y - p_shine) - 0.11, 0.12);
  face = mix(face, c2, max(edge, 0.76 * glint));
  return vec4(inked(face, d), fillw(d, 0.45));
}`,
});
