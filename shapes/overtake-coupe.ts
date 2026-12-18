import { defineShape } from '../core/define.ts';

/** A low coupe viewed from overhead, nose along +x. Fold the body across its centreline. */
export const overtakeCoupe = defineShape({
  name: 'overtake-coupe',
  about: 'Flared wheel arches, wraparound glass, twin racing stripes and a raised tail wing.',
  params: { stripe: 0.14 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = abs(uv.y);
  float axle = abs(abs(x + 0.02) - 0.55);
  float arch = 1.0 - smoothstep(0.09, 0.31, axle);
  float side = 0.735 + 0.095 * arch;
  float nose = x - 0.92 + 0.32 * y * y;
  float tail = -x - 0.86 + 0.16 * y * y;
  float shell = max(max(nose, tail), y - side);
  float wing = max(abs(x + 0.84) - 0.065, y - 0.88);
  float plate = max(abs(x + 0.84) - 0.115, abs(y - 0.85) - 0.046);
  float lip = max(abs(nose - 0.015) - 0.032, y - 0.78);
  float d = min(min(shell, lip), min(wing, plate));

  vec3 trim = c1 * 0.22;
  float shoulder = smoothstep(0.38, 0.48, y + 0.13 * arch);
  float rearDeck = 1.0 - smoothstep(-0.69, -0.59, x);
  vec3 paint = mix(c0, c1, max(shoulder, rearDeck));
  float stripe = fillw(abs(y - p_stripe) - 0.58 * p_stripe, 0.08);
  paint = mix(paint, c2, stripe * 0.84);
  float sill = fillw(abs(y - side + 0.08) - 0.035, 0.04);
  paint = mix(paint, mix(c0, c2, 0.6), sill);
  float glass = max(y - 0.61, max(x - 0.41 + 0.34*y*y, -x - 0.55 + 0.38*y*y));
  float roof = max(y - 0.44, max(x - 0.105 + 0.12*y*y, -x - 0.295 + 0.16*y*y));
  float shine = smoothstep(0.02, 0.4, x) * (1.0 - smoothstep(0.32, 0.53, y));
  vec3 windowPaint = mix(trim, c2, 0.32 * shine);
  float brace = max(abs(x + 0.18) - 0.028, 0.38 - y);
  windowPaint = mix(windowPaint, c0, fillw(brace, 0.05));
  paint = mix(paint, windowPaint, fillw(max(glass, -roof), 0.14));
  float lamps = max(abs(nose + 0.09) - 0.048, abs(y - 0.53) - 0.14);
  float vents = max(abs(x - 0.54 + y * 0.12) - 0.055, abs(y - 0.42) - 0.12);
  paint = mix(paint, trim, fillw(min(vents, lip), 0.06));
  paint = mix(paint, c1, fillw(wing, 0.1));
  paint = mix(paint, c2, fillw(min(lamps, abs(x + 0.84) - 0.024), 0.05));
  paint = mix(paint, c1, fillw(plate, 0.07));
  return vec4(inked(paint, d), fillw(d, 0.19));
}`,
});
