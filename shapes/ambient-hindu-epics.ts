// Shapes of ambient.hindu-epics: a plain wooden arrow, and the cool flame that climbs its shaft one step at a time.
import { defineShape } from '../core/define.ts';

/**
 * A plain wooden arrow lying along +x, point to the right, in the layer's own units (the quad's half-size is
 * `SIZE`): the shaft in c0, the head and the nock in c1, the fletching in c2. The point is at x = 1.45, the tail at
 * x = -1.5, so the arrow is about 3 units long and the quad's half-width must be at least 1.55.
 */
export const arrowShaft = defineShape({
  name: 'ambient-hindu-epics-arrow-shaft',
  about: 'A plain wooden arrow pointing along +x: wooden shaft, a leaf-shaped head, a nock and three-barb fletching.',
  params: { base: 0 },
  glsl: `vec4 lay(vec4 base, vec3 c, float a) {
  float na = a + base.a * (1.0 - a);
  return vec4((c * a + base.rgb * base.a * (1.0 - a)) / max(na, 0.0001), na);
}
vec4 shape(vec2 uv) {
  vec2 P = uv * SIZE + vec2(0.0, p_base);
  float XT = 1.45;
  float XS = -1.5;
  vec4 acc = vec4(0.0);
  // Fletching: a feather that widens from the tail, barbs slanting back in alternate shades.
  float fx = P.x - XS;
  float hf = 0.22 * smoothstep(0.0, 0.2, fx) * (1.0 - smoothstep(0.42, 0.6, fx) * 0.7);
  float dF = max(abs(P.y) - hf, max(-fx + 0.02, fx - 0.62));
  float barb = step(0.5, fract((fx - abs(P.y) * 0.9) * 4.5));
  acc = lay(acc, inked(mix(c2, c2 * 0.62, barb), dF), fillw(dF, 0.25));
  // The shaft, with a darker line of grain along it.
  float dS = max(abs(P.y) - 0.07, max(XS + 0.05 - P.x, P.x - (XT - 0.3)));
  vec3 wood = c0 * (0.8 + 0.3 * smoothstep(-0.07, 0.07, P.y));
  wood = mix(wood, c0 * 0.55, step(abs(P.y + 0.02), 0.012) * step(0.4, fract(P.x * 1.7 + 0.2)));
  acc = lay(acc, inked(wood, dS), fillw(dS, 0.25));
  // The head: a leaf, wide a third of the way along and ending in a point.
  float hx = (P.x - (XT - 0.5)) / 0.5;
  float hh = 0.21 * (1.0 - hx) * (0.55 + 0.9 * hx) * 1.6;
  float dH = max(abs(P.y) - hh * 0.72, max(-hx, hx - 1.0) * 0.4);
  acc = lay(acc, inked(c1, dH), fillw(dH, 0.25));
  // The nock: a small bead at the very tail.
  float dN = length(P - vec2(XS + 0.02, 0.0)) - 0.06;
  acc = lay(acc, inked(c1, dN), fillw(dN, 0.2));
  return acc;
}`,
});

/**
 * Cool flame hugging an arrow's shaft from its point back to `front` of the way to the tail (0 not lit, 1 the whole
 * shaft). The tongues are taller at the point, where it first caught, and thin out toward the front; `height` is the
 * tongues' height in units, `tongues` how many there are along the shaft and `flick` how fast they dance (0 holds
 * them still). The body is c0, the hot root of every tongue c1 and the tips c2. Same units and place as the arrow:
 * `base` is the layer's own offset up from the arrow's shaft, which is at y = 0.
 */
export const climbingFlame = defineShape({
  name: 'climbing-flame',
  about: 'Flame tongues along an arrow shaft from its point back to a moving front, hot at the root, tipped in a third colour.',
  params: { base: 0.5, front: 0, height: 0.4, tongues: 5, flick: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 P = uv * SIZE + vec2(0.0, p_base);
  float XT = 1.45;
  float XS = -1.5;
  float frontX = XT - p_front * (XT - XS);
  float ramp = smoothstep(0.0, 0.7, P.x - frontX) * step(frontX, P.x + 0.05);
  float cap = 1.0 - smoothstep(XT - 0.05, XT + 0.2, P.x);
  float tt = T * p_flick;
  float ph = P.x * p_tongues * 2.0 + tt * 7.0;
  float wob = ph + 0.8 * sin(P.x * 5.0 - tt * 5.0);
  // Pointed tongues with rounded gaps between them, each of its own height.
  float m = pow(1.0 - abs(sin(wob * 0.5)), 1.4) * (0.6 + 0.4 * hash21(vec2(floor(wob / 6.2831853), 3.0)));
  float tip = 1.0 + 0.8 * exp(-(XT - P.x) * 1.8);
  float top = p_height * ramp * cap * (0.2 + 0.8 * m) * tip * step(0.001, p_front);
  float dT = top > 0.03 ? max(P.y - top, -P.y - 0.25 * top - 0.025 * min(1.0, top / 0.12)) : 1.0;
  // The first flame, a ball at the point where the arrow caught.
  float rb = p_height * 0.42 * smoothstep(0.0, 0.08, p_front);
  float dB = length(P - vec2(XT - 0.1, 0.05)) - rb;
  float d = min(dT, dB);
  float rel = clamp(P.y / max(top, 0.02), -0.3, 1.0);
  vec3 rgb = mix(c1, c0, smoothstep(0.0, 0.45, rel));
  rgb = mix(rgb, c2, smoothstep(0.62, 0.98, rel));
  float ball = 1.0 - smoothstep(0.0, 1.0, length(P - vec2(XT - 0.1, 0.05)) / max(rb, 0.01));
  rgb = mix(rgb, mix(c0, c1, ball), step(dB, dT));
  float a = max(fillw(d, 0.3), EDGE * 0.55 * halo(max(d, 0.0), 0.3) * step(0.001, p_front));
  return vec4(inked(rgb, d), a);
}`,
});
