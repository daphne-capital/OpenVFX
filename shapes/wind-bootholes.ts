// A trail of boot holes in a flooded road: each is stamped at the front of a marching column, fills with water and is
// slowly closed by the seep as the column leaves it behind.
import { defineShape } from '../core/define.ts';

/**
 * The strip of road behind the head of a column. The quad's right edge is 0.5 units past the column's front, which is
 * at the effect's origin, and the road runs to the left for `length` units. Holes sit a fixed `gap` apart and slide back
 * from the front, `pace` of them each period (an even number, so the feet alternate and the layer loops exactly). A hole
 * is stamped dark and deep, fills with water as it ages (a ripple turning in it) and shrinks shut before the end of
 * the road. Sizes are in units, measured against the quad's nominal half-width `hw` and half-height `hh` (so the layer can shrink whole); `depth` is how dark the freshest hole is.
 */
export const bootHoles = defineShape({
  name: 'boot-holes',
  about: 'Boot holes sliding back from the front of a column and closing: c0 the water, c1 the mud round each hole, c2 the ripples in it.',
  params: { pace: 6, length: 4, gap: 0.5, hole: 0.2, narrow: 0.12, lane: 0.2, depth: 1, hw: 2.5, hh: 0.6 },
  glsl: `vec4 shape(vec2 uv) {
  float s = U * p_pace;
  float fs = fract(s);
  // Distance behind the front, in units, and the hole nearest to it.
  float t = p_length * 0.5 - uv.x * p_hw;
  float q = t / p_gap - fs;
  float j = floor(q + 0.5);
  if (j < 0.0) return vec4(0.0);
  float tj = (j + fs) * p_gap;
  float age = tj / p_length;
  // Which hole it is, counted so that it stays the same one as the others slide past: the feet alternate with it.
  float id = mod(j + floor(s), p_pace);
  float side = mod(id, 2.0) < 0.5 ? 1.0 : -1.0;
  float grow = smoothstep(0.0, 0.05, age) * (1.0 - smoothstep(0.7, 1.0, age));
  float hx = p_hole * grow;
  float hy = p_narrow * grow;
  if (hx < 0.004) return vec4(0.0);
  vec2 l = vec2(t - tj, uv.y * p_hh - side * p_lane);
  float e = length(vec2(l.x / hx, l.y / hy));
  float unit = hy / p_hh;
  float mud = fillw((e - 1.3) * unit, 0.12);
  float water = fillw((e - 1.0) * unit, 0.1);
  float fill = smoothstep(0.0, 0.7, age);
  float pr = 1.0 - 0.8 * fill;
  float pit = fillw((e / pr - 1.0) * unit * pr, 0.1);
  float dark = clamp(p_depth * (1.0 - fill) * 0.85, 0.0, 0.9);
  vec3 col = mix(c1, c0, water);
  col = mix(col, c0 * 0.25, pit * dark);
  // A ripple, one every second, spreading in the water once the hole has begun to fill.
  float rr = fract(U * 3.0 + fract(id * 0.37));
  float ring = stroke((e - 0.9 * rr) * unit, 0.12 * unit) * (1.0 - rr) * smoothstep(0.1, 0.4, age) * water;
  col = mix(col, c2, ring);
  return vec4(col, mud);
}`,
});
