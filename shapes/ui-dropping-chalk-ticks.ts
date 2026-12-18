import { defineShape } from '../core/define.ts';

export const chalkTick = defineShape({
  name: 'chalk-tick',
  about: 'Two pressure strokes with a ragged powder edge and grooves along the chalk tip.',
  params: { weight: 0.15, grain: 0.7, draw: 1, bend: 0.03 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 a = vec2(-0.72, 0.04 + p_bend);
  vec2 b = vec2(-0.24 + p_bend, -0.53);
  vec2 c = vec2(0.73, 0.64);
  vec2 l = b - a;
  vec2 r = c - b;
  float left = clamp(dot(uv - a, l) / dot(l, l), 0.0, min(1.0, p_draw * 3.0));
  float right = clamp(dot(uv - b, r) / dot(r, r), 0.0, max(0.0, (p_draw * 3.0 - 1.0) * 0.5));
  vec2 dl = uv - a - l * left;
  vec2 dr = uv - b - r * right;
  float w = max(p_weight, PIXEL * 0.86);
  float shortSide = length(dl) - w * (0.82 + 0.26 * left);
  float longSide = length(dr) - w * (1.08 - 0.46 * right * right);
  if (p_draw < 0.333333) longSide = 2.0;
  float d = min(shortSide, longSide);
  float across = shortSide < longSide ? dot(dl, normalize(vec2(-l.y, l.x))) : dot(dr, normalize(vec2(-r.y, r.x)));
  float along = shortSide < longSide ? left : 1.0 + right * 2.0;
  vec2 salt = vec2(SEED, PLAY) * 21.0;
  float line = vnoise(vec2(along * 4.0, across * 54.0) + salt);
  float grit = hash21(floor(uv * 34.0 + salt));
  float tooth = p_grain * (PIXEL > 0.0 ? 0.34 : 1.0);
  d += w * tooth * (0.54 * (line - 0.5) + 0.68 * (grit - 0.5));
  float face = smoothstep(-0.68, 0.48, across / w + tooth * (line - 0.5));
  vec3 paint = mix(c1, c0, face);
  paint = mix(paint, c2, smoothstep(0.42, 0.79, line + 0.27 * (grit - 0.5)) * 0.86);
  float cover = fillw(d, w);
  return vec4(inked(paint, d * 1.9), cover);
}`,
});
