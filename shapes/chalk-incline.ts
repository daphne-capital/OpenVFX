import { defineShape } from '../core/define.ts';

/** The lip is below the deck in projection, not an offset along its normal. */
export const chalkIncline = defineShape({
  name: 'chalk-incline',
  about: 'A foreshortened ramp with scored planks, inset rivets and a striped front lip.',
  params: { rise: 0.4, depth: 0.24, open: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float h = p_depth;
    float y = (uv.y - uv.x * p_rise) / h;
    float edge = clamp(y, -0.62, 0.62);
    float x = uv.x - edge * 0.14;
    float d = max(abs(x) - 0.88 * p_open, max(y - 0.62, -1.06 - y) * h);
    float grain = hash21(floor(uv * vec2(151.0, 215.0)) + PLAY * 23.0);
    float panel = (x + 0.88) / 0.22;
    float seam = abs(fract(panel + 0.5) - 0.5);
    float groove = fillw((seam - 0.026) * 0.22, 0.02);
    float rim = fillw((abs(abs(y) - 0.56) - 0.036) * h, 0.02);
    float bolt = length(vec2((seam - 0.13) * 0.22, (abs(y) - 0.42) * h));
    vec3 deck = mix(c0, c1, 0.09 + 0.09 * grain + 0.06 * fract(panel));
    deck *= 0.51 - 0.18 * groove;
    deck = mix(deck, c1, 0.53 * rim + 0.44 * fillw(bolt - 0.011, 0.014));
    float stripe = step(0.56, fract(9.0 * x - 1.2 * y));
    vec3 lip = mix(c0 * 0.32, c2 * 0.62, stripe * step(-0.99, y) * step(y, -0.69));
    vec3 paint = mix(lip, deck, step(-0.62, y));
    return vec4(inked(paint, d), fillw(d, 0.18));
  }`,
});
