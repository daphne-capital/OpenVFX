import { defineShape } from '../core/define.ts';

/** Fold the crystal into twelve sectors, so opposite pairs of branches share one cut. */
export const frostRosette = defineShape({
  name: 'frost-rosette',
  about: 'A six-armed snow crystal with paired barbs, a hexagonal collar and a faceted heart.',
  params: { width: 0.055, branch: 0.23 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv);
  vec2 axis = vec2(0.5, 0.8660254);
  vec2 arm = vec2(dot(q, axis), abs(dot(q, vec2(axis.y, -axis.x))));
  if (arm.x > q.x) q = arm;
  float w = max(p_width, min(0.115, PIXEL * 0.53));
  float shaft = max(q.y - w, q.x + q.y * 0.7 - 0.81);
  vec2 fork = q - vec2(0.42, 0.0);
  vec2 dir = vec2(0.64, 0.768375);
  float branch = length(fork - dir * clamp(dot(dir, fork), 0.0, p_branch * 1.28)) - w * 0.81;
  float collar = abs(dot(q, vec2(0.8660254, 0.5)) - 0.265) - w * 0.72;
  float d = min(min(shaft, branch), min(collar, q.x - 0.155));
  float face = smoothstep(-w, 0.0, d);
  vec3 ice = mix(c0, c1, face);
  ice = mix(ice, c2, smoothstep(0.63, 0.8, q.x) + 1.0 - smoothstep(0.07, 0.16, q.x));
  float a = max(fillw(d, w * 1.5), EDGE * 0.33 * halo(max(d, 0.0), w * 2.1));
  return vec4(inked(ice, d * 2.8), a);
}`,
});
