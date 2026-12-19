import { defineShape } from '../core/define.ts';

// Stroke ends cross at the corners, as if the artist lifted the chalk a little late.
export const chalkSquare = defineShape({
  name: 'chalk-square-sequence',
  about: 'Four dry chalk strokes with crossed ends, or a rubbed patch of diagonal hatching.',
  params: { tooth: 0.7, weight: 0.14, salt: 0, patch: 0, heat: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv + p_salt;
  float grit = hash21(floor(q * 53.0));
  float pressure = vnoise(q * 8.0);
  vec2 wobble = vec2(vnoise(q.yx * vec2(5.0, 1.0)), vnoise(q * vec2(6.0, 1.0))) - 0.5;
  vec2 a = abs(uv + p_tooth * (0.085 * wobble + 0.022 * (grit - 0.5)));
  float grain = p_tooth * (0.58 * grit + 0.42 * pressure);
  float halfNib = max(PIXEL * 0.62, p_weight * (0.38 + grain * 0.35));
  float upright = max(abs(a.x - 0.68) - halfNib, a.y - 0.82 + 0.055 * uv.x);
  float across = max(abs(a.y - 0.68) - halfNib, a.x - 0.83 - 0.06 * uv.y);
  float d = min(upright, across);
  float rub = min(abs(a.x - 0.68), abs(a.y - 0.68));
  vec3 pigment = mix(c0, c1, smoothstep(0.01, halfNib + 0.012, rub + grain * 0.05));
  pigment = mix(pigment, c2, p_heat * (0.55 + 0.4 * grit));
  if (p_patch > 0.5) {
    float diagonal = uv.y - uv.x * 0.72 + 0.09 * wobble.x;
    float streak = abs(fract(diagonal * 5.0 + p_salt) - 0.5);
    d = max(a.x, a.y) - 0.575 + 0.09 * (pressure - 0.5);
    d = max(d, (streak - 0.36 - grain * 0.13) * 0.16 - PIXEL * 0.3);
    pigment = mix(c0, c1, smoothstep(0.1, 0.5, streak + 0.16 * grit));
    pigment = mix(pigment, c2, p_heat * (0.3 + 0.55 * pressure));
  }
  float chalk = PIXEL > 0.0 ? 1.0 : smoothstep(0.015, 0.22, 1.0 - p_tooth + grain);
  return vec4(inked(pigment, d * 3.0), fillw(d, 0.13) * chalk);
}`,
});
