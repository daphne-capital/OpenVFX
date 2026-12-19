import { defineShape } from '../core/define.ts';

/** Fold ten alternating facets onto the edge between a tip and the adjacent valley. */
export const drumStar = defineShape({
  name: 'drum-star',
  about: 'A five-pointed cut star with a raised rim and a small polished centre.',
  params: { valley: 0.43 },
  glsl: `vec4 shape(vec2 uv) {
  float turn = atan(uv.x, uv.y + 0.00001);
  float a = mod(turn + 0.62831853, 1.25663706) - 0.62831853;
  vec2 q = length(uv) * vec2(sin(abs(a)), cos(a));
  vec2 tip = vec2(0.0, 0.95);
  vec2 edge = p_valley * vec2(0.58778525, 0.80901699) - tip;
  vec2 n = normalize(vec2(-edge.y, edge.x));
  float d = dot(q - tip, n);
  float bevel = smoothstep(-0.095, -0.065, d);
  float shine = 0.5 + 0.5 * cos(turn - 0.7);
  vec3 face = mix(c0, c2, 0.14 + 0.6 * step(0.0, a) * shine);
  vec3 paint = mix(face, c1, bevel);
  paint = mix(paint, c2, 1.0 - smoothstep(-0.24, -0.215, d));
  return vec4(inked(paint, d), fillw(d, 0.3));
}`,
});
