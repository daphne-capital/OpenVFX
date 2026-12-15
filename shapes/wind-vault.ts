// The glass vault's shapes (wind.worlds-fairs): a pool of afternoon sun on the floor, and the comb of shadows the iron
// ribs cast across it. Both are laid in the same turned frame, so they stay together at any sun angle. uv is -1..1; the
// frame is turned by `angle` radians and the pool is a box of half sizes (0.78, 0.56) times `span`, its near edge at
// the left and its far wall at the right. Everything that moves reads U and repeats a whole number of times a period.
import { defineShape } from '../core/define.ts';

/** The turned frame shared by both shapes: q is uv turned by -angle, h the pool's half sizes, a 0 at its near edge and 1 at the far wall. */
const FRAME = `float box(vec2 p, vec2 c, vec2 h) {
  vec2 e = abs(p - c) - h;
  return length(max(e, 0.0)) + min(max(e.x, e.y), 0.0);
}
float combD(vec2 q, vec2 h, float a) {
  float s = q.y / p_spacing + U * floor(p_drift + 0.5);
  float w = p_width * (1.0 - smoothstep(p_reach - 0.12, p_reach + 0.08, a));
  float dTooth = (abs(fract(s) - 0.5) - 0.5 * w) * p_spacing;
  float sw = max(p_spine, 0.0) * smoothstep(0.02, 0.12, p_width);
  float dSpine = box(q, vec2(-h.x + sw, 0.0), vec2(sw, h.y));
  return min(dTooth, mix(1.0, dSpine, step(1e-4, sw)));
}
`;

/**
 * The pool of sunlight on the marble. c0 is the light at the near edge, c1 the band it warms through in the middle, c2 the deeper colour along the
 * far wall. In a soft style it is see-through and fades toward the far wall; in a flat style it is solid. `glare` is how
 * strong the light is.
 */
export const vaultLight = defineShape({
  name: 'vault-light',
  about: 'A pool of sunlight on a floor, turned by angle (radians), spanning span of the quad. c0 near light, c1 middle band, c2 far-wall colour. glare 0..1 is its strength; soft styles fade it toward the far wall.',
  params: { angle: 0.25, span: 0.85, glare: 0.7, spacing: 0.2, width: 0.5, reach: 0.8, drift: 1, spine: 0.05 },
  glsl: `${FRAME}
vec4 shape(vec2 uv) {
  float ca = cos(p_angle), sa = sin(p_angle);
  vec2 q = vec2(ca * uv.x + sa * uv.y, -sa * uv.x + ca * uv.y);
  vec2 h = vec2(0.78, 0.56) * p_span;
  float a = clamp((q.x + h.x) / (2.0 * h.x), 0.0, 1.0);
  float d = box(q, vec2(0.0), h - 0.07) - 0.07;
  vec3 rgb = mix(c0, c1, smoothstep(0.15, 0.55, a));
  rgb = mix(rgb, c2, smoothstep(0.5, 1.0, a));
  float soft = mix(1.0, 0.85 * p_glare * (1.0 - 0.7 * smoothstep(0.6, 1.0, a)), EDGE);
  float body = max(fill(d), EDGE * 0.3 * halo(max(d, 0.0), 0.12));
  // Light never falls where a rib shadows the floor: the comb is cut out of the pool, so it reads in styles that only add light.
  float gap = 1.0 - fill(combD(q, h, a));
  body *= gap;
  return vec4(inked(rgb, d), body * soft);
}`,
});

/**
 * The comb: a spine of iron along the pool's near edge and one tooth of shadow for every rib, reaching toward the far wall
 * and thinning to nothing before it, sliding slowly across the floor as the sun crosses. c0 is the shadow. `spacing` is the
 * distance between ribs in uv units, `width` the share of it that is shadow, `reach` how far toward the far wall the teeth
 * go before they thin away, `drift` the ribs' spacings they slide by each period (a whole number, 0 holds them still).
 */
export const vaultComb = defineShape({
  name: 'vault-comb',
  about: 'A comb of shadow bars over the sun pool of vaultLight (same angle and span): spine at the near edge, teeth toward the far wall that thin away. c0 shadow. spacing between ribs, width share 0..1, reach 0..1, drift whole spacings per period.',
  params: { angle: 0.25, span: 0.85, glare: 0.7, spacing: 0.2, width: 0.5, reach: 0.8, drift: 1, spine: 0.05 },
  glsl: `${FRAME}
vec4 shape(vec2 uv) {
  float ca = cos(p_angle), sa = sin(p_angle);
  vec2 q = vec2(ca * uv.x + sa * uv.y, -sa * uv.x + ca * uv.y);
  vec2 h = vec2(0.78, 0.56) * p_span;
  float a = clamp((q.x + h.x) / (2.0 * h.x), 0.0, 1.0);
  float dPool = box(q, vec2(0.0), h - 0.07) - 0.07;
  float d = max(combD(q, h, a), dPool);
  float soft = mix(1.0, 0.95, EDGE);
  return vec4(c0, fill(d) * soft);
}`,
});
