import { defineShape } from '../core/define.ts';

export const cuppedPetal = defineShape({
  name: 'cupped-petal',
  about: 'A tapered flower petal with a cleft lip, a turned under edge and a pale central rib.',
  params: { side: 1, cup: 0.2 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x * p_side;
  float t = clamp(0.5 + 0.55 * x, 0.0, 1.0);
  float bow = p_cup * (x*x - 0.36);
  float y = (uv.y - bow) / (0.56 + 0.36 * t);
  // A narrow cut in the broad end separates two round lobes.
  float cut = max(0.0, 0.26 - abs(y - 0.04) * 0.89);
  float d = length(vec2(x + cut * smoothstep(0.2, 0.62, x), y)) - 0.9;
  float fold = y + 0.13 * (1.0 - x*x) - 0.04;
  vec3 face = mix(c1, c0, smoothstep(-0.72, 0.54, x + y * 0.45));
  face = mix(face, c1, 0.77 * fillw(fold + 0.18, 0.32));
  face = mix(face, c2, 0.68 * smoothstep(0.14, 0.78, y + x * 0.23));
  float rib = abs(fold) - (0.018 + 0.042 * (1.0 - t));
  face = mix(face, c2, fillw(rib, 0.12) * (1.0 - smoothstep(0.1, 0.64, x)));
  return vec4(inked(face, d), fill(d));
}`,
});
