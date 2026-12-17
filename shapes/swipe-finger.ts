import { defineShape } from '../core/define.ts';

export const swipeFinger = defineShape({
  name: 'swipe-finger',
  about: 'A pointing index, folded fingers and thumb for a touch gesture.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = uv + vec2(0.24, 0.0);
  float finger = length(p - vec2(0.0, clamp(p.y, -0.28, 0.73))) - 0.14;
  vec2 palm = p - vec2(0.29, -0.36);
  float d = min(finger, length(max(abs(palm) - vec2(0.11, 0.17), 0.0)) - 0.32);
  vec2 a = p - vec2(-0.12, -0.51);
  vec2 b = vec2(-0.34, 0.44);
  d = min(d, length(a - b * clamp(dot(a,b)/dot(b,b), 0.0, 1.0)) - 0.14);
  float seam = 1.0;
  for (int i = 0; i < 3; ++i) {
    float x = 0.23 + 0.226 * float(i);
    float y = 0.11 - 0.09 * float(i);
    d = min(d, length(p - vec2(x, clamp(p.y, -0.32, y))) - 0.126);
    seam = min(seam, length(p - vec2(x - 0.113, clamp(p.y, y - 0.16, y + 0.05))));
  }
  vec3 col = mix(c1, c0, smoothstep(-0.86, 0.24, p.y));
  col = mix(col, c1, fillw(seam - 0.022, 0.045));
  col = mix(col, c2, fillw(length((p - vec2(0.0, 0.65)) * vec2(1.28, 0.87)) - 0.097, 0.12));
  return vec4(inked(col,d), fillw(d, 0.22));
}`,
});
