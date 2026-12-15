// A warp for fx.post: the picture wobbles inside a soft oval that sits ahead of the effect's origin along +x,
// where a hot jet has just passed. width, height, reach, amount and grain are in effect units.
import { defineShape } from '../core/define.ts';

export const jetHaze = defineShape({
  name: 'jet-haze',
  about: 'Heat shimmer inside a soft oval ahead of the origin along +x: for a hot puff of gas that leaves a trembling patch of air.',
  params: { width: 1.4, height: 0.9, reach: 1.4, amount: 0.05, grain: 0.4, rise: 1.2 },
  warp: true,
  glsl: `vec2 warp(vec2 uv) {
  vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0) / max(UNIT, 0.00001) - vec2(p_reach, 0.0);
  float mask = halo(length(q / vec2(max(p_width, 0.001), max(p_height, 0.001))), 1.0);
  if (mask <= 0.0) return vec2(0.0);
  vec2 at = q / max(p_grain, 0.01) - vec2(T * p_rise, 0.0) + PLAY * 37.0;
  vec2 wobble = vec2(vnoise(at), vnoise(at + vec2(19.7, 7.3))) - 0.5;
  return wobble * vec2(0.8, 2.0) * mask * p_amount * UNIT * 0.5;
}`,
});
