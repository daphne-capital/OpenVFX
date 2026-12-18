import { defineShape } from '../core/define.ts';

export const wallRefraction = defineShape({
  name: 'wall-refraction',
  about: 'Pulls the scene into a travelling sinusoidal crease around the light.',
  warp: true,
  params: { turn: 7, phase: 0, height: 0.25, back: 0, front: 1, bend: 0.2, span: 0.8 },
  glsl: `vec2 warp(vec2 uv) {
  vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0) / p_span;
  float s = 0.5 + 0.5 * q.x;
  float a = s * p_turn + p_phase;
  float d = q.y - p_height * sin(a);
  float w = smoothstep(p_back - 0.08, p_back + 0.14, s)
          * (1.0 - smoothstep(p_front - 0.14, p_front + 0.08, s));
  float pull = exp(-13.0 * d * d) * w * p_bend;
  return vec2(0.33 * cos(a) - 0.95 * d, 0.63 * sin(a) + 1.25 * d) * pull * (0.5 * p_span);
}`,
});
