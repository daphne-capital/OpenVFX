// Shapes for a handheld camera leaning in on a face: viewfinder corners, a pair of nervous eyes and a lens haze.
import { defineShape } from '../core/define.ts';

/**
 * Viewfinder corners: four L-shaped brackets round a square of half-size `half`, each with arms `arm` long and `thick`
 * wide (all in uv), and a small plus at the middle that shows focus has locked. c0 the brackets, c1 the plus.
 */
export const viewfinder = defineShape({
  name: 'viewfinder',
  about: 'Four corner brackets round a square, with a small focus plus at the middle. c0 the brackets, c1 the plus.',
  params: { half: 0.8, arm: 0.28, thick: 0.05, plus: 1 },
  thin: 'thick',
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv);
  float h = p_half;
  float t = p_thick * 0.5;
  float dh = max(abs(q.y - h) - t, max(h - p_arm - q.x, q.x - h - t));
  float dv = max(abs(q.x - h) - t, max(h - p_arm - q.y, q.y - h - t));
  float dB = min(dh, dv);
  float a = p_arm * 0.32;
  float dP = min(max(q.x - a, q.y - t * 0.8), max(q.y - a, q.x - t * 0.8));
  float cB = fillw(dB, 0.05);
  float cP = fillw(dP, 0.04) * step(0.001, p_plus);
  vec3 col = cB >= cP ? inked(c0, dB) : c1;
  return vec4(col, max(cB, cP));
}`,
});

/**
 * A pair of eyes with worried brows. `look` slides the pupils sideways, -1 to 1; `lid` (0 open to 1 shut) lowers the
 * upper lids; `brow` lifts the inner ends of the brows. Sizes are in uv. c0 the whites, c1 the pupils, c2 the brows.
 */
export const nervousEyes = defineShape({
  name: 'nervous-eyes',
  about: 'Two eyes and brows: the pupils slide sideways with look, the upper lids close with lid, the brows knit with brow.',
  params: { gap: 0.42, rx: 0.3, ry: 0.22, pupil: 0.11, look: 0, lid: 0.25, brow: 0.5, thick: 0.05 },
  thin: 'thick',
  glsl: `vec4 shape(vec2 uv) {
  float side = uv.x < 0.0 ? -1.0 : 1.0;
  vec2 q = vec2(uv.x - side * p_gap, uv.y);
  float dW = (length(q / vec2(p_rx, p_ry)) - 1.0) * p_ry;
  // The upper lid: a straight cut across the eye that comes down.
  float lidY = p_ry * (1.0 - 2.0 * p_lid);
  dW = max(dW, q.y - lidY);
  vec2 pc = vec2(p_look * (p_rx - p_pupil * 1.1), min(0.0, lidY - p_pupil * 0.9));
  float dP = max(length(q - pc) - p_pupil, dW);
  // Brows: a slanted bar over each eye, the inner end higher.
  vec2 lq = vec2(q.x * side, q.y);
  float by = p_ry + 0.14;
  vec2 b0 = vec2(-p_rx * 0.9, by + p_brow * 0.1);
  vec2 b1 = vec2(p_rx * 0.9, by - p_brow * 0.05);
  vec2 pa = lq - b0;
  vec2 ba = b1 - b0;
  float hh = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  float dBrow = length(pa - ba * hh) - p_thick;
  float cW = fill(dW);
  float cB = fillw(dBrow, 0.06);
  vec3 col = cW >= cB ? mix(inked(c0, dW), c1, fillw(dP, 0.08)) : c2;
  return vec4(col, max(cW, cB));
}`,
});

/**
 * A soft haze closing in from the edges of the picture round the effect, the blur a long lens makes of everything but the
 * face. `inner` is the radius, in effect units, inside which the picture stays clear; `soft` how far past it the haze
 * takes to reach full strength. c0 the haze at its thinnest, c1 at its thickest.
 */
export const lensHaze = defineShape({
  name: 'liquid-mockumentary-lens-haze',
  about: 'Whole-screen haze that leaves a clear round hole round the effect: inner is the clear radius, soft the width of the feather.',
  params: { inner: 2, soft: 1.5, strength: 0.6 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0) / max(UNIT, 0.00001);
  float r = length(q);
  float a = smoothstep(p_inner, p_inner + max(p_soft, 0.01), r);
  return vec4(mix(c0, c1, a), a * p_strength);
}`,
});
