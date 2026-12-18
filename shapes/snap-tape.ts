import { defineShape } from '../core/define.ts';

// Each strip runs from its torn lip at x = 0 to a pinned end at x = 1.
export const snapTape = defineShape({
  name: 'snap-tape',
  about: 'A striped tape end with a toothed tear, a rolled edge and a travelling buckle.',
  params: { side: 1, bend: 0, wave: 0, thick: 0.2, repeats: 4, tear: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * p_side;
  float x = (q.x + 0.88) / 1.76;
  float t = clamp(x, 0.0, 1.0);
  float mid = p_bend * (1.0 - t) * (1.0 - t) + p_wave * sin(6.2831853 * t);
  float w = max(0.001, p_thick * (1.0 - 0.22 * p_tear * (1.0 - t)));
  float y = (q.y - mid) / w;
  float teeth = abs(fract(y * 1.6 + 0.25) - 0.5) * 2.0;
  float lip = p_tear * (0.085 * teeth - 0.04 + 0.045 * y);
  float d = max(abs(q.y - mid) - w, max(lip - x, x - 1.0) * 1.76);
  float stripe = abs(fract((1.0 - x) * p_repeats + 0.19 * y + 0.12) - 0.5);
  vec3 dye = mix(c0, c1, fillw(stripe - 0.21, 0.1));
  dye = mix(dye, c2, fillw(0.69 - abs(y), 0.1));
  dye = mix(dye, c2, p_tear * fillw(x - lip - 0.06, 0.07));
  return vec4(inked(dye, d * 2.4), fillw(d, 0.16));
}`,
});
