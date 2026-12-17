import { defineShape } from '../core/define.ts';

export const draftLens = defineShape({
  name: 'draft-lens',
  about: 'A band of moving air that bends light vertically along its curved fronts.',
  params: { reach: 2, spread: 1, curl: 0.25, waves: 1.5, phase: 0, strength: 0.06 },
  warp: true,
  glsl: `vec2 warp(vec2 uv) {
  vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0) / max(UNIT, 0.00001);
  float x = q.x / max(p_reach, 0.001);
  float angle = 6.2831853 * (0.5 * (x + 1.0) * p_waves - p_phase);
  float y = (q.y - p_curl * sin(angle)) / max(p_spread, 0.001);
  float mask = max(0.0, 1.0 - x*x) * max(0.0, 1.0 - y*y);
  return vec2(0.25 * cos(angle), sin(angle - y)) * mask * p_strength * UNIT * 0.5;
}`,
});
