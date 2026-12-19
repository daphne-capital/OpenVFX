import { defineShape } from '../core/define.ts';

// The two passes share the same paper tooth and contact edge. Coordinates are in ring radii.
export const chalkRub = defineShape({
  name: 'chalk-rub',
  about: 'A dry chalk line and the ridges of pigment dragged out by a passing cloth.',
  params: { front: -1.4, width: 0.14, tooth: 0.7, slope: 0.2, drag: 0.44, grain: 0, rub: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv * 1.72;
    vec2 paper = q + vec2(p_grain, -p_grain);
    float fleck = hash21(floor(paper * 110.0));
    float row = q.y + 0.036 * sin(4.0 * q.x + 2.0 * q.y + p_grain);
    vec2 cloth = vec2(paper.x, row - p_grain);
    float fibre = vnoise(cloth * vec2(5.0, 85.0));
    float swipe = q.x + p_slope * q.y + 0.07 * sin(q.y * 5.0 + p_grain);
    float past = p_front - swipe + 0.12 * (fibre - 0.5) + 0.06 * (fleck - 0.5);
    if (p_rub < 0.5) {
      float r = length(q) - 1.0 + 0.048 * (vnoise(paper * 4.0) - 0.5);
      float nick = vnoise(paper * 32.0);
      float grit = (nick + fleck - 1.0) * p_tooth;
      float d = abs(r) - p_width * (0.52 + 0.48 * grit);
      float cut = max(d, past);
      float ridge = smoothstep(-0.47, 0.14, r / p_width + grit);
      vec3 chalk = mix(c1, c0, ridge);
      chalk = mix(chalk, c2, smoothstep(0.18, 0.5, grit + 0.22 * sin(135.0 * r)));
      return vec4(inked(chalk, cut * 2.5), fillw(cut / 1.72, 0.045));
    }
    // Each row of fibres pulls a different length of the two sides of the circle.
    float edge = sqrt(max(0.0, 1.0 - q.y * q.y));
    float bristles = vnoise(cloth * vec2(2.8, 48.0));
    float reach = p_drag * (0.54 + 0.8 * bristles + 0.19 * fibre);
    float pull = min(abs(q.x - 0.5 * reach - edge), abs(q.x - 0.5 * reach + edge));
    float band = max(pull - 0.5 * reach - 0.38 * p_width, abs(q.y) - 1.0 - 0.38 * p_width);
    float window = max(-past - 0.065, past - 0.7);
    float wear = bristles * 0.46 + fibre * 0.32 + fleck * 0.22 - 0.26 - max(past, 0.0) * 0.72;
    float dust = max(max(band, window), -wear * 0.2);
    vec3 pigment = mix(c1, c0, smoothstep(0.0, 0.35, wear));
    pigment = mix(pigment, c2, 0.78 * (1.0 - smoothstep(0.0, 0.19, past)));
    return vec4(pigment, fillw(dust / 1.72, 0.035));
  }`,
});
