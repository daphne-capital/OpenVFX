// Shapes for the datamosh effect: blocks of a picture's last moving frame, the streaks they leave along their motion
// vector, and torn scan bars. A patch of the picture is a grid of 6 by 4 cells of `s` units, centred on the origin.
// Each shape covers the whole patch in one quad, so one layer draws every block of a group: a block is a rectangle
// inside its cell, a group is a set of cells (two bit masks) that all move by the same displacement (dx, dy, in units).
// The shader looks each pixel up in the cell it came from (the pixel minus the displacement), so a block can travel
// far from its cell and snap back with no more layers. Colours are the layer's roles (c0, c1, c2); every pattern is cut
// hard (cells, stripes), so flat and pixel themes draw it as it is.
import { defineShape } from '../core/define.ts';

const BOX = `
float boxd(vec2 q, vec2 b) {
  vec2 e = abs(q) - b;
  return length(max(e, 0.0)) + min(max(e.x, e.y), 0.0);
}`;

// Distances are measured as if the quad were fitted to one block (its half-size is about 0.59 s), so edge softness and
// the ink outline are a share of the block, not of the whole patch.
const COMMON = `${BOX}
#define ISCALE (1.0 / (0.59 * p_s))
float cellOn(float id) {
  float m = id < 12.0 ? p_ma : p_mb;
  float b = id < 12.0 ? id : id - 12.0;
  return step(0.5, mod(floor(m / exp2(b)), 2.0));
}
vec2 cellAt(vec2 src) {
  return floor(src / p_s + vec2(3.0, 2.0));
}
float cellIn(vec2 c) {
  if (c.x < 0.0 || c.y < 0.0 || c.x > 5.5 || c.y > 3.5) return 0.0;
  return cellOn(c.x + c.y * 6.0);
}
vec2 cellHalf(vec2 c) {
  return vec2(p_s * 0.46 * (0.75 + 0.25 * hash21(c + 3.0)), p_s * 0.46);
}
vec2 cellCentre(vec2 c) {
  return (c + 0.5 - vec2(3.0, 2.0)) * p_s;
}
// Distance, in units, from the point src (a place in the patch) to the block of its cell, scaled by sz about the
// block's own centre: negative inside the block, 1000 where its cell holds no block of this group.
float blockD(vec2 src, float sz) {
  vec2 c = cellAt(src);
  if (cellIn(c) < 0.5) return 1000.0;
  float z = max(sz, 0.001);
  return boxd((src - cellCentre(c)) / z, cellHalf(c)) * z;
}`;

/**
 * A group of macroblocks carried away from their cells. c0 is the body, c1 the hot cells, c2 the off-colour cells and
 * the offset copy behind each block. With `hollow` above 0.5 it draws instead the empty cells they left (their c0
 * outline, `line` units wide), drawn while `sz` is 1 and not at all when it is 0.
 */
export const moshBlock = defineShape({
  name: 'mosh-block',
  about: 'A group of datamosh macroblocks, cut into cells of c0, c1 and c2 with an offset c2 copy behind each; hollow draws the outlines of the empty cells.',
  params: { s: 0.45, r: 3, ma: 0, mb: 0, dx: 0, dy: 0, sz: 1, grain: 0.5, k: 0, split: 0.14, hollow: 0, line: 0.05 },
  glsl: `${COMMON}
vec3 cellColour(vec2 src, float sz) {
  vec2 c = cellAt(src);
  vec2 hf = cellHalf(c);
  vec2 l = (src - cellCentre(c)) / max(sz, 0.001);
  float cells = floor(2.0 + p_grain * 4.0 + 0.5);
  vec2 g = floor((l / hf * 0.5 + 0.5) * cells);
  float h = hash21(g + c * 1.7 + vec2(fract(p_k * 0.37) * 41.0, fract(p_k * 0.61) * 17.0));
  return h > 0.8 ? c1 : (h > 0.5 ? c2 : c0);
}
vec4 shape(vec2 uv) {
  vec2 q = uv * p_r;
  if (p_hollow > 0.5) {
    float dh = blockD(q, 1.0) * ISCALE;
    return vec4(c0, stroke(dh, max(p_line * 0.5 * ISCALE, 0.75 * PIXEL * p_r * ISCALE)) * step(0.5, p_sz));
  }
  vec2 disp = vec2(p_dx, p_dy);
  vec2 s0 = q - disp;
  float d = blockD(s0, p_sz) * ISCALE;
  float dg = blockD(s0 - vec2(p_split * p_s, 0.0), p_sz) * ISCALE;
  vec3 body = inked(cellColour(s0, p_sz), d);
  vec3 ghost = inked(c2, dg);
  float a = max(fill(d), fill(dg));
  a = max(a, EDGE * 0.4 * halo(max(min(d, dg), 0.0), 0.05));
  return vec4(d < 0.0 ? body : ghost, a);
}`,
});

/**
 * The smear a group of blocks leaves on its way: a row of stamps of each block along the displacement, each stamp
 * keeping only some rows of the block and keeping fewer of them the nearer the cell, so the trail thins out toward its
 * source. `reach` (0 to 1) is how much of the way is smeared, `rows` how many rows a block is cut into, `on` 0 draws
 * nothing (a block that has not moved leaves no smear).
 */
export const moshSmear = defineShape({
  name: 'mosh-smear',
  about: 'Stamps of a group of blocks along their displacement, in broken rows of c0 and c1 that thin out toward the source; reach is the share of the way smeared.',
  params: { s: 0.45, r: 3, ma: 0, mb: 0, dx: 0, dy: 0, sz: 1, reach: 0.8, k: 0, rows: 4, on: 1 },
  glsl: `${COMMON}
vec4 shape(vec2 uv) {
  vec2 q = uv * p_r;
  vec2 disp = vec2(p_dx, p_dy);
  float rows = max(2.0, floor(p_rows + 0.5));
  float a = 0.0;
  vec3 col = c0;
  for (int i = 0; i < 8; i++) {
    float t = (float(i) + 1.0) / 8.0;
    vec2 src = q - disp * t;
    vec2 c = cellAt(src);
    float d = blockD(src, p_sz) * ISCALE;
    vec2 hf = cellHalf(c);
    float ry = ((src.y - cellCentre(c).y) / (max(p_sz, 0.001) * hf.y) * 0.5 + 0.5) * rows;
    float row = floor(clamp(ry, 0.0, rows - 0.001));
    float h = hash21(vec2(row + float(i) * 5.0, c.x + c.y * 6.0 + fract(p_k * 0.53) * 31.0));
    float keep = step(h, mix(0.2, 0.7, t)) * step(1.0 - p_reach, t) * step(0.14, fract(ry));
    float ai = fill(d) * keep;
    if (ai > a) {
      a = ai;
      col = h > 0.45 * mix(0.2, 0.7, t) ? c1 : c0;
    }
  }
  return vec4(col, a * step(0.01, length(disp)));
}`,
});

/**
 * Torn scan bars across the quad: up to six bars, each broken into segments of c0, c1 and c2 with some missing, each
 * flickering on twice for a moment at its own time in the layer's period. `n` is how many, `thick` a bar's half-height
 * as a share of the quad, `k` makes the bars their own.
 */
export const moshBars = defineShape({
  name: 'mosh-bars',
  about: 'Up to six torn scan bars broken into segments of c0, c1 and c2, each flickering on twice at its own moment of the period.',
  params: { n: 3, thick: 0.06, k: 0 },
  glsl: `${BOX}
vec4 shape(vec2 uv) {
  float a = 0.0;
  vec3 col = c0;
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    float h0 = hash21(vec2(fi, fract(p_k * 0.43) * 23.0));
    float h1 = hash21(vec2(fi + 9.0, fract(p_k * 0.71) * 13.0));
    float h2 = hash21(vec2(fi + 19.0, fract(p_k * 0.17) * 29.0));
    float st = 0.14 + fi * 0.1 + 0.04 * h0;
    float on = step(st, U) * step(U, st + 0.04) + step(st + 0.065, U) * step(U, st + 0.08);
    vec2 ctr = vec2((h1 - 0.5) * 0.4, (h2 * 2.0 - 1.0) * 0.8);
    vec2 hb = vec2(0.3 + 0.6 * h1, p_thick);
    float d = boxd(uv - ctr, hb);
    float seg = floor(((uv.x - ctr.x) / hb.x * 0.5 + 0.5) * (6.0 + fi));
    float h = hash21(vec2(seg, fi + fract(p_k * 0.43) * 23.0));
    float ai = fill(d) * step(0.25, h) * on * step(fi + 0.5, p_n);
    if (ai > a) {
      a = ai;
      col = inked(h > 0.85 ? c1 : (h > 0.6 ? c2 : c0), d);
    }
  }
  return vec4(col, a);
}`,
});
