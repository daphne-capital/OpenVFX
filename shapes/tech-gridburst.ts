// A round blast cut out of a fixed pixel grid: square cells that stay on their grid squares, snap through colours,
// shrink in at the front of the blast and out at its back, and vanish one row at a time, top row first.
//
// Everything animated is passed in as a parameter (front, back, sweep), so the effect decides the timing. The
// cells read U only for their colour snaps, and PLAY (fixed for the whole play) for per-cell variety.
import { defineShape } from '../core/define.ts';

export const gridBurst = defineShape({
  name: 'grid-burst',
  about:
    'Square cells on a fixed grid, kept in a round blast: c0, c1 and c2 are the colours each cell snaps between. ' +
    'front and back are the blast\'s outer and inner radius as a share of the quad half-size, sweep is the row ' +
    'dissolve (rows vanish from the top as it grows from 0).',
  params: {
    /** Cells across the whole quad (it is the grid; cells stay on it). */
    cells: 16,
    /** Outer radius of the blast, 0..1 of the quad half-size. */
    front: 0.8,
    /** Inner radius: cells nearer the centre than this are gone, 0 for a filled disc. */
    back: 0,
    /** How ragged the blast's edge is, in cells. */
    rag: 1,
    /** Row dissolve: 0 keeps every row, 1 and over has none left. */
    sweep: 0,
    /** Colour snaps over the layer's life. */
    flips: 4,
    /** Gap between cells, 0..0.5 of a cell. */
    gap: 0.12,
  },
  glsl: `vec4 shape(vec2 uv) {
  float n = max(p_cells, 2.0);
  vec2 q = uv * (n * 0.5);
  vec2 c = floor(q) + 0.5;
  vec2 l = q - c;
  float cw = 2.0 / n;
  float r = length(c) * cw + (hash21(c + 3.0) - 0.5) * p_rag * cw;
  // Shrinks in where the front passes, out where the back comes up, and out row by row as the sweep goes down.
  float grow = clamp((p_front - r) / (cw * 0.8), 0.0, 1.0);
  float leave = clamp((r - p_back) / (cw * 0.8), 0.0, 1.0);
  float rowT = 0.5 - c.y / n;
  float rows = clamp((rowT - p_sweep) * n * 0.7, 0.0, 1.0);
  float s = min(min(grow, leave), rows);
  float hs = 0.5 * (1.0 - p_gap) * s;
  float d = (max(abs(l.x), abs(l.y)) - hs) * cw;
  float k = floor(U * p_flips + hash21(c + 11.0 * PLAY));
  float pick = hash21(c * 1.37 + k * 5.11 + PLAY * 7.0);
  vec3 col = pick < 0.4 ? c0 : (pick < 0.75 ? c1 : c2);
  float inkD = d * max(1.0, 0.2 / cw);
  return vec4(inked(col, inkD), fillw(d, cw * 0.5) * step(0.03, s));
}`,
});
