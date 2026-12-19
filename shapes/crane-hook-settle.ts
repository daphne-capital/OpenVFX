import { defineShape } from '../core/define.ts';

export const craneSheave = defineShape({
  name: 'crane-sheave',
  about: 'Chamfered hoist cheeks with a striped safety band and recessed axle.',
  params: { stripes: 4, reflection: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv);
  float edge = max(max(q.x - 0.94, q.y - 0.71), (q.x + q.y - 1.37) * 0.707);
  float bevel = smoothstep(-0.14, -0.09, edge);
  vec3 paint = mix(c0, c1, bevel);
  float band = max(abs(uv.y + 0.32) - 0.17, edge + 0.11);
  float bars = fract((uv.x - 0.64 * uv.y) * (p_stripes * 0.59));
  vec3 tape = mix(c1, c2, smoothstep(0.45, 0.51, bars));
  paint = mix(paint, tape, fillw(band, 0.24));
  float rim = length(uv - vec2(0.0, 0.2));
  paint = mix(paint, c1, fillw(rim - 0.31, 0.3));
  paint = mix(paint, c2, fillw(rim - 0.22, 0.2));
  paint = mix(paint, c1, fillw(rim - 0.105, 0.12));
  float bolt = length(vec2(q.x - 0.61, uv.y - 0.2));
  paint = mix(paint, c1, fillw(bolt - 0.105, 0.13));
  paint = mix(paint, c2, fillw(bolt - 0.054, 0.08));
  float gloss = max(abs(uv.y - 0.585) - 0.029, q.x - 0.59);
  paint = mix(paint, c2, fillw(gloss, 0.06) * (0.7 + p_reflection * 0.3));
  return vec4(inked(paint, edge), fillw(edge, 0.35));
}`,
});
