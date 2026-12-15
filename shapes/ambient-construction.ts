// Shapes for a building site: lattice girders (a crane's mast and jib), plain boxes and an unfinished building frame.
// Each works in the quad's own units, where the quad is 2 high and 2 x ASPECT wide, so a thin member keeps one thickness
// along a long, narrow quad.
import { defineShape } from '../core/define.ts';

/**
 * A lattice girder lying along x: a chord top and bottom (c0), zig-zag braces alternating c1 and c2 along its length,
 * and end posts (c1). Turn it for a mast. `chord` and `brace` are the members' half-thicknesses as shares of the
 * quad's half-height.
 */
export const truss = defineShape({
  name: 'truss',
  about: 'A lattice girder along x: chords (c0), zig-zag braces alternating c1 and c2, end posts (c1). cells is how many brace pairs run along its length.',
  params: { cells: 8, chord: 0.14, brace: 0.07 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = vec2(uv.x * ASPECT, uv.y);
  float hl = 0.8 * ASPECT;
  float hh = 0.74;
  float cw = 2.0 * hl / max(p_cells, 1.0);
  float cell = floor((p.x + hl) / cw);
  float tri = abs(fract((p.x + hl) / cw) - 0.5) * 2.0;
  float inner = hh - p_chord;
  float m = 4.0 * inner / cw;
  float dChord = abs(abs(p.y) - inner) - p_chord;
  float dBrace = abs(p.y - (tri * 2.0 - 1.0) * inner) / sqrt(1.0 + m * m) - p_brace;
  float post = 1.6 * p_brace;
  float dPost = abs(abs(p.x) - (hl - post)) - post;
  vec2 q = abs(p) - vec2(hl, hh);
  float d = max(min(min(dChord, dBrace), dPost), max(q.x, q.y));
  vec3 braceCol = mix(c1, c2, mod(cell, 2.0));
  vec3 col = dChord < min(dBrace, dPost) ? c0 : (dBrace < dPost ? braceCol : c1);
  float thin = max(p_brace, 0.0001);
  return vec4(inked(col, d * max(1.0, 0.1 / thin)), fillw(d, clamp(thin * 2.0, 0.03, 1.0)));
}`,
});

/**
 * A box with softened corners. With `hole` it is only a frame that thick (c0); with `band` it has that many stripes
 * across it, alternate ones in c1.
 */
export const slab = defineShape({
  name: 'slab',
  about: 'A box, c0 with c1 stripes (band of them across its height). hole above 0 leaves only a frame of that thickness.',
  params: { w: 0.9, h: 0.9, round: 0.08, hole: 0, band: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = vec2(uv.x * ASPECT, uv.y);
  vec2 hb = vec2(p_w * ASPECT, p_h) * 0.72 - p_round;
  vec2 q = abs(p) - hb;
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - p_round;
  float t = max(p_hole, 0.0);
  if (t > 0.0) {
    vec2 qi = abs(p) - (vec2(p_w * ASPECT, p_h) - t);
    float di = max(qi.x, qi.y);
    d = max(d, -di);
  }
  float stripe = p_band > 0.5 ? step(0.5, fract((p.y / p_h * 0.5 + 0.5) * p_band)) : 0.0;
  vec3 col = mix(c0, c1, stripe);
  float edge = t > 0.0 ? 0.04 : clamp(p_round + 0.05, 0.03, 1.0);
  return vec4(inked(col, d * max(1.0, 0.06 / max(t > 0.0 ? t : 1.0, 0.0001))), fillw(d, edge));
}`,
});

/**
 * A building under construction: floor slabs (c0) stacked on columns (c1), with columns (rebar, c2) sticking up above the top slab, and no walls.
 */
export const frame = defineShape({
  name: 'frame',
  about: 'An unfinished building frame: floors slabs (c0) on columns (c1), the top storey bare columns with c2 rebar tips.',
  params: { floors: 3, cols: 3, slab: 0.07, post: 0.05 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = vec2(uv.x * ASPECT, uv.y);
  float n = max(floor(p_floors + 0.5), 1.0);
  float cn = max(floor(p_cols + 0.5), 2.0);
  float hl = 0.92 * ASPECT;
  float sh = 1.84 / n;
  float k = clamp(floor((p.y + 0.92 - p_slab) / sh + 0.5), 0.0, n - 1.0);
  float ys = -0.92 + p_slab + k * sh;
  float dSlab = max(abs(p.y - ys) - p_slab, abs(p.x) - hl);
  float cs = 2.0 * (hl - p_post) / (cn - 1.0);
  float j = clamp(floor((p.x + hl - p_post) / cs + 0.5), 0.0, cn - 1.0);
  float xj = -hl + p_post + j * cs;
  float top = -0.92 + (n - 1.0) * sh + p_slab;
  float lean = mod(j, 2.0) * 0.18 * 1.84 / n;
  float dPost = max(abs(p.x - xj) - mix(p_post, p_post * 0.5, step(top, p.y)), max(p.y - (0.92 - lean), -0.92 - p.y));
  float d = min(dSlab, dPost);
  vec3 col = dSlab < dPost ? c0 : (p.y > top ? c2 : c1);
  float thin = max(min(p_slab, p_post), 0.0001);
  return vec4(inked(col, d * max(1.0, 0.1 / thin)), fillw(d, clamp(thin * 2.0, 0.03, 1.0)));
}`,
});
