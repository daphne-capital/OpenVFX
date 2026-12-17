import { defineShape } from '../core/define.ts';

/** A pair of swept forewings, smaller scalloped hindwings and a tapered abdomen. Faces up. */
export const lampMoth = defineShape({
  name: 'lamp-moth',
  about: 'A moth banking with its wings folded in projection and paired spots near the tips.',
  params: { spread: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(abs(uv.x) / p_spread, uv.y);
  float front = length(vec2(q.x - 0.44, (q.y - 0.45 * q.x) * 1.55)) - 0.46;
  float back = length(vec2(q.x - 0.33, (q.y + 0.25) * 1.12)) - 0.32;
  float wing = min(front, back) * p_spread;
  float body = length(vec2(uv.x, (uv.y + 0.05) * 0.26)) - 0.135;
  float head = length(uv - vec2(0.0, 0.4)) - 0.155;
  float d = min(wing, min(body, head));
  vec3 paint = mix(c1, c0, smoothstep(-0.24, 0.28, q.y));
  paint = mix(c2, paint, smoothstep(0.08, 0.13, length(q - vec2(0.63, 0.31))));
  paint = mix(paint, c1, fill(min(body, head)));
  return vec4(inked(paint, d), fill(d));
}`,
});

export const globePost = defineShape({
  name: 'globe-post',
  about: 'A flared brass socket and a slender post with a stepped foot.',
  params: { stem: 0.7 },
  glsl: `vec4 shape(vec2 uv) {
  uv *= 1.2;
  uv.y = (uv.y + 1.0) * 2.0 / p_stem - 1.0;
  float x = abs(uv.x);
  float w = 0.2 + 0.54 * smoothstep(0.59, 0.9, uv.y) + 0.48 * smoothstep(0.72, 0.98, -uv.y);
  w += 0.14 * (1.0 - smoothstep(0.04, 0.07, abs(uv.y - 0.61)));
  float d = max(x - w, abs(uv.y) - 0.96);
  vec3 metal = mix(c1, c0, smoothstep(-0.75, 0.9, uv.y) * 0.65);
  metal = mix(metal, c2, 0.8 * (1.0 - smoothstep(0.04, 0.17, abs(uv.x + w * 0.46))));
  return vec4(inked(metal, d), fill(d));
}`,
});
