import { defineShape } from '../core/define.ts';

export const scoreTile = defineShape({
  name: 'score-tile',
  about: 'A beveled point tile with a plus inset and a travelling glint.',
  params: { shine: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv) - 0.61;
  float d = length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - 0.17;
  float crossD = max(max(abs(uv.x), abs(uv.y)) - 0.40, min(abs(uv.x), abs(uv.y)) - 0.125);
  vec3 rim = mix(c1, c2, smoothstep(-0.35, 0.25, uv.y - uv.x * 0.35));
  vec3 face = mix(c0, c1, 0.45 * smoothstep(0.1, 0.6, -uv.y));
  float shine = 1.0 - smoothstep(0.06, 0.25, abs(uv.x - 0.42 * uv.y - p_shine));
  vec3 col = mix(rim, mix(face, c2, 0.48 * shine), fill(d + 0.13));
  return vec4(inked(mix(col, c2, fill(crossD)), d), fill(d));
}`,
});

export const scorePanel = defineShape({
  name: 'score-panel',
  about: 'A framed seven segment digit for a score transfer.',
  params: { digit: 8 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv) - vec2(0.74, 0.62);
  float d = length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - 0.17;
  vec2 p = abs(uv);
  float h = max(p.x - 0.41, min(abs(p.y - 0.48), p.y) - 0.083);
  float v = max(abs(p.x - 0.34) - 0.085, p.y - 0.45);
  if (p_digit == 9.0) v = max(v, min(-uv.x, -uv.y - 0.05));
  vec3 panel = mix(c0, c1, fill(d + 0.14));
  return vec4(inked(mix(panel, c2, fill(min(h, v) * 3.0)), d), fill(d));
}`,
});
