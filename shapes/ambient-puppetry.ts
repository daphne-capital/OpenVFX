// A shape for the puppetry effect: the wooden cross a marionette hangs from.
import { defineShape } from '../core/define.ts';

/**
 * A marionette controller: a long bar with a shorter bar across it, a ring where the performer holds it and a pin at
 * each end of the long bar. c0 is the wood, c1 the pins and c2 the ring. `arm` is the long bar's half-length and
 * `stem` the cross bar's, as shares of the quad's half-size; `bar` is half the wood's thickness.
 */
export const controllerCross = defineShape({
  name: 'controller-cross',
  about: 'A wooden marionette controller: c0 wood, c1 pins, c2 ring. arm, stem and bar are shares of the quad.',
  params: { arm: 0.9, stem: 0.5, bar: 0.07 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 a = abs(uv);
  float longBar = length(vec2(max(a.x - p_arm + p_bar, 0.0), a.y)) - p_bar;
  float shortBar = length(vec2(a.x, max(a.y - p_stem + p_bar, 0.0))) - p_bar;
  float d = min(longBar, shortBar);
  float ringD = abs(length(uv - vec2(0.0, 0.0)) - p_bar * 1.9) - p_bar * 0.55;
  float pinD = length(vec2(a.x - (p_arm - p_bar), a.y)) - p_bar * 0.75;
  float ring = fillw(ringD, 0.1);
  float pin = fillw(pinD, 0.1);
  vec3 col = mix(c0, c2, ring);
  col = mix(col, c1, pin);
  return vec4(inked(col, d), max(fill(d), ring));
}`,
});
