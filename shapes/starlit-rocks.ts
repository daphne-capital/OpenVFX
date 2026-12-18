import { defineShape } from '../core/define.ts';

/** A fractured boulder. The sloping top catches a sweep of light before the front face does. */
export const starStone = defineShape({
  name: 'star-stone',
  about: 'A low angular rock with a chipped crown, split planes and a passing reflection.',
  params: { lean: 0, split: 0, gleam: 0, sweep: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x - p_lean * uv.y, uv.y);
  float top = q.y - 0.71 - q.x * 0.13;
  float west = -0.78*q.x + 0.62*q.y - 0.69;
  float east = 0.85*q.x + 0.53*q.y - 0.67;
  float foot = -q.y - 0.72 + q.x * 0.05;
  float d = max(max(top, foot), max(west, east));
  d = max(d, max(abs(q.x) - 0.87, abs(q.x * 0.68 - 0.07) - q.y * 0.73 - 0.86));
  float ridge = q.x - p_split - 0.25 * q.y;
  float crown = q.y - 0.19 - abs(ridge) * 0.36;
  float cleft = abs(ridge + 0.4) - (0.1 + 0.17*q.y);
  vec3 face = mix(c0, c1, ridge < 0.0 ? 0.44 : 0.13);
  if (cleft < 0.0 && q.y < 0.35) face = mix(c0, c1, 0.22);
  if (q.y < -0.47 + 0.24 * abs(q.x + 0.12)) face = mix(c0, face, 0.28);
  if (crown > 0.0) face = mix(c1, c2, 0.28 + 0.26 * p_gleam);
  float seam = min(abs(crown), abs(ridge) + max(crown, 0.0));
  float stripe = abs(q.x - q.y * 0.29 - p_sweep);
  float shine = (1.0 - smoothstep(0.0, 0.32, stripe)) * p_gleam;
  face = mix(face, c2, shine * (crown > 0.0 ? 0.93 : 0.46));
  face = mix(face, c2, (0.23 + 0.73 * p_gleam) * fillw(seam - 0.022, 0.1));
  return vec4(inked(face, d), fillw(d, 0.35));
}`,
});

/** A bright heart with four concave rays; the narrow rays stay legible on an art pixel grid. */
export const rockStar = defineShape({
  name: 'rock-star',
  about: 'A four-point star with a hot centre and a soft corona.',
  params: { waist: 0.23 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv);
  float a = max(q.x, q.y);
  float b = min(q.x, q.y);
  float d = b + a * p_waist / (0.88 - p_waist) - 0.88 * p_waist / (0.88 - p_waist);
  float r = length(uv);
  float body = fillw(d, 0.22);
  float air = EDGE * 0.62 * halo(r, 0.64);
  vec3 ray = mix(c1, c0, smoothstep(0.11, 0.51, r));
  return vec4(mix(c2, inked(ray, d * 1.9), body), max(body, air));
}`,
});
