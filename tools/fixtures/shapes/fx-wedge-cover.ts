// FIXTURE for the gate's tests, not an effect: deliberately broken. Checked only inside a throwaway mirror of the
// repository (tools/lib/test-kit.mjs); it must never be copied into shapes/.
// A shape for the fx-corner-wedge fixture: an iris cover whose wavy edge keeps its full depth while the circle is wide
// open, so with a wave its troughs reach into the screen's corners on the first and last frames.
import { defineShape } from '../core/define.ts';

export const fxWedgeCover = defineShape({
  name: 'fx-wedge-cover',
  about: 'Fixture shape: an iris cover whose wavy edge reaches into the screen corners when it is open.',
  params: { open: 1, soft: 1, wave: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0);
  float r = p_open * length(vec2(ASPECT, 1.0) * (1.0 + abs(ANCHOR)));
  if (p_wave > 0.0) r *= 1.0 + p_wave * sin(atan(q.y, q.x + 1e-5) * 7.0 + T * 1.5);
  float cover = fillw(r - length(q), 0.5 * min(1.0, p_open * 6.0) * p_soft);
  if (p_open <= 0.001) cover = 1.0;
  vec3 colour = distance(c0, c1) < 0.004 ? c1 : mix(INK, c1, 0.25);
  return vec4(colour, cover);
}`,
});
