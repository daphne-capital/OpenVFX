import { defineShape } from '../core/define.ts';

export const stutterBubble = defineShape({
  name: 'stutter-bubble',
  about: 'A rounded speech box with a swept tail and a two-tone lip.',
  params: { ratio: 2.4, rim: 0.08, tail: -0.5 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x * p_ratio, uv.y - 0.15);
  vec2 corner = abs(q) - vec2(0.94 * p_ratio - 0.19, 0.47);
  float box = length(max(corner, vec2(0.0))) + min(max(corner.x, corner.y), 0.0) - 0.19;
  float drop = -q.y - 0.55;
  float side = abs(q.x - p_tail * p_ratio + 0.46 * drop) - 0.29 + drop * 0.58;
  float tail = max(side, max(-drop, drop - 0.49));
  float d = min(box, tail);
  vec3 lip = mix(c2, c1, smoothstep(-0.5, 0.15, q.y + 0.22 * uv.x));
  float fold = smoothstep(-0.52, -0.32, q.y + 0.21 * uv.x);
  vec3 paper = mix(c2, c0, fold) * (0.72 + 0.18 * (q.y + 0.66));
  vec3 col = mix(lip, paper, fillw(d + p_rim, 0.08));
  return vec4(inked(col, 1.8 * d), fillw(d, 0.14));
}`,
});
