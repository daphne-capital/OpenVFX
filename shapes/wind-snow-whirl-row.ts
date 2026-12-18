import { defineShape } from '../core/index.ts';

// Fold the six arms onto the positive x axis. Each arm carries a pair of barbs.
export const whirlCrystal = defineShape({
  name: 'whirl-crystal',
  about: 'A small ice crystal with a hexagonal heart and six forked tips.',
  params: { width: 0.085 },
  glsl: `vec4 shape(vec2 uv) {
  float angle = mod(atan(uv.y, uv.x + 0.00001) + 0.523599, 1.047198) - 0.523599;
  vec2 q = 1.38 * length(uv) * vec2(cos(angle), abs(sin(angle)));
  float stem = length(q - vec2(min(q.x, 0.84), 0.0));
  vec2 b = q - vec2(0.42, 0.0);
  vec2 twig = vec2(0.19, 0.24);
  float fork = length(b - twig * clamp(dot(b, twig) / dot(twig, twig), 0.0, 1.0));
  float d = min(min(stem, fork) - p_width, q.x - 0.21);
  return vec4(inked(mix(c1, c0, smoothstep(0.12, 0.55, q.x)), d), fillw(d, 0.16));
}`,
});
