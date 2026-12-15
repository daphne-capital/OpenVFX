// Shapes for a slice through a leaf: tall palisade cells that light runs down, and the round cells of the layer below.
import { defineShape } from '../core/define.ts';

/**
 * A row of tall rounded cells under a thin cuticle, seen in section, with light running down them one column after
 * the next. Work in units: the quad's middle is the middle of the block of cells, `height` units tall and `width`
 * units wide, `n` cells across. `time` is the seconds into a five second period; the light enters the first column at
 * 0, reaches column j at j / `rate` seconds and takes `travel` seconds to run down a cell; `k` leans the front
 * (the light's angle): each cell's bottom is reached k columns later than its top. c0 is the cell, c1 the hot head of
 * the light, c2 the cuticle and the cell walls' tint. `base` is the glow a cell keeps between pulses and `flash` how
 * much brighter the pulse is.
 */
export const palisadeCells = defineShape({
  name: 'palisade-cells',
  about: 'A row of tall glass-like cells with a pulse of light running down each column in turn, under a thin cuticle.',
  params: { n: 10, width: 3, height: 1, time: 0, rate: 8, travel: 0.5, base: 0.25, flash: 1, k: 0.3, fill: 0.84 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 P = uv * SIZE;
  float cw = p_width / p_n;
  float i = clamp(floor((P.x + 0.5 * p_width) / cw), 0.0, p_n - 1.0);
  float cx = -0.5 * p_width + (i + 0.5) * cw;
  float bx = cw * 0.5 * p_fill;
  float by = 0.5 * p_height;
  float r = bx * 0.9;
  vec2 dq = abs(vec2(P.x - cx, P.y)) - vec2(bx, by) + r;
  float d = length(max(dq, 0.0)) + min(max(dq.x, dq.y), 0.0) - r;
  float depth = clamp((by - P.y) / p_height, 0.0, 1.0);
  // The light arrives later further along, and later down a cell; leaned, the bottom of a cell is reached k columns
  // after its top.
  float age = p_time - (i + depth * p_k) / p_rate - depth * p_travel;
  float pulse = age < 0.0 ? 0.0 : min(1.0, 1.7 * (1.0 - exp(-age * 18.0)) * exp(-age * 1.8));
  float lit = clamp(p_base + p_flash * pulse, 0.0, 1.0);
  float hot = smoothstep(0.45, 1.0, pulse * min(p_flash, 1.0));
  float axis = 1.0 - clamp(abs(P.x - cx) / max(bx, 0.01), 0.0, 1.0);
  vec3 col = c0 * (0.35 + 0.65 * lit);
  col = mix(col, c0, 0.35 * lit * axis);
  col = mix(col, c1, hot * (0.55 + 0.35 * axis));
  // The cell wall, a little tinted.
  col = mix(col, c2, 0.5 * smoothstep(-0.035, -0.005, d));
  // The cuticle over the top.
  float dCut = max(abs(P.x) - 0.5 * p_width - 0.04, abs(P.y - (by + 0.03)) - 0.025);
  float du = d / max(SIZE.y, 0.05);
  float dc = dCut / max(SIZE.y, 0.05);
  float cell = fill(du);
  float cut = fill(dc);
  float halo1 = EDGE * 0.3 * lit * halo(max(du, 0.0), 0.12);
  float a = max(max(cell, cut), halo1);
  vec3 rgb = mix(col, c2, clamp(cut / max(a, 1e-4), 0.0, 1.0) * step(cell, cut));
  return vec4(rgb, a);
}`,
});

/**
 * The loose, round cells of the layer below, in staggered rows, that take the light after the columns above and glow
 * softly. Same units and timing as palisadeCells (their middle is the middle of this block). c0 is the cell, c1 the
 * hot light, c2 the bright inside.
 */
export const spongyCells = defineShape({
  name: 'spongy-cells',
  about: 'Staggered rows of round cells that light up softly after the light has run down the columns above.',
  params: { n: 10, width: 3, height: 0.9, time: 0, rate: 8, travel: 0.5, base: 0.2, flash: 1, cell: 0.28 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 P = uv * SIZE;
  float rh = p_cell * 0.9;
  float cwid = p_cell * 1.1;
  float row = floor((P.y + 0.5 * p_height) / rh);
  float odd = mod(row, 2.0);
  float k = floor(P.x / cwid - 0.5 * odd + 0.5);
  float cx = (k + 0.5 * odd) * cwid;
  float cy = (row + 0.5) * rh - 0.5 * p_height;
  float h = hash21(vec2(k, row) + PLAY * 7.0);
  float rad = p_cell * (0.3 + 0.1 * h);
  float d = length(vec2(P.x - cx, P.y - cy)) - rad;
  // Kept to the block: a cell is only whole when its centre is inside it.
  float inside = step(abs(cx), 0.5 * p_width) * step(abs(cy), 0.5 * p_height);
  float col0 = (cx + 0.5 * p_width) / (p_width / p_n);
  float below = clamp((0.5 * p_height - cy) / p_height, 0.0, 1.0);
  // The light reaches them once the columns above are lit, and fills each cell more slowly than it fills a column.
  float age = p_time - (col0 / p_rate + p_travel + 0.15 + 0.35 * (1.0 - below));
  float pulse = age < 0.0 ? 0.0 : min(1.0, 1.6 * (1.0 - exp(-age * 7.0)) * exp(-age * 1.2));
  float lit = clamp(p_base + p_flash * pulse, 0.0, 1.0);
  float du = d / max(SIZE.y, 0.05);
  float inner = 1.0 - smoothstep(0.0, rad, length(vec2(P.x - cx, P.y - cy)));
  vec3 col = c0 * (0.4 + 0.6 * lit);
  col = mix(col, c2, lit * inner * 0.6);
  col = mix(col, c1, pulse * inner * 0.45);
  float a = max(fill(du), EDGE * 0.35 * lit * halo(max(du, 0.0), 0.15)) * inside;
  return vec4(col, a);
}`,
});
