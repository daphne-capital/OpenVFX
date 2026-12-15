// A flat honeycomb of hexagons that a slow wave runs through from the middle outward: each cell lights its outline
// as the front passes and dims back to a faint grid behind it. One fragment program draws the grid and the lit cells,
// so every cell shares one lattice and one wave.
//
// Every animated term reads U (layer time 0..1) and repeats a whole number of times per layer period (a wave front is
// fract(U + i / waves) and is dark at the wrap), so a looping layer shows no jump at the seam. It never reads T or SEED.
import { defineShape } from '../core/define.ts';

/**
 * A region of hexagonal cells, `rx` by `ry` units, centred on the quad's middle (the quad is `hw` by `hh` units: pass
 * both, at least `rx` and `ry` plus one cell). Only whole cells whose centre is inside the region are drawn, so its edge
 * is a ragged honeycomb edge. `waves` fronts (up to 3) travel from the middle to `reach` units each period, `band`
 * units thick; a cell lights while a front is on it. `show` 1 draws the outlines (the faint grid, and the bright lit
 * outline with its soft glow), `show` 2 draws only the lit cells' fill, so a game can colour them apart.
 * Lines: c0 the white-hot outline of a lit cell, c1 the outline of a cell the front is leaving, c2 the faint grid.
 * Fill: c0 a hot touch at the peak, c1 the cell's body, c2 toward its edge. The soft glow is c2.
 */
export const hexField = defineShape({
  name: 'hex-field',
  about: 'A honeycomb panel with a wave of light that runs out from its middle: lit cell outlines and fills over a faint grid.',
  params: {
    hw: 3, hh: 2.2, rx: 2.2, ry: 1.5, cell: 0.5, width: 0.035, waves: 1, reach: 2.6, band: 0.45, grid: 0.3, glow: 1, show: 0,
  },
  // Its thickness is its line: a flat theme thins the lines in place as the layer fades (ShapeDef.thin).
  thin: 'width',
  glsl: `// Hexagon lattice, pointy top, flat-to-flat width 1: returns the point's place in its cell and the cell's centre.
vec2 hxCell(vec2 p, out vec2 cen) {
  const vec2 r = vec2(1.0, 1.7320508);
  vec2 a = mod(p, r) - r * 0.5;
  vec2 b = mod(p - r * 0.5, r) - r * 0.5;
  vec2 g = dot(a, a) < dot(b, b) ? a : b;
  cen = p - g;
  return g;
}
vec4 shape(vec2 uv) {
  vec2 p = uv * vec2(p_hw, p_hh);
  vec2 cen;
  vec2 g = hxCell(p / p_cell, cen);
  vec2 q = abs(g);
  // Distance to the nearest edge of this cell in units: 0 on the edge, half a cell at the middle.
  float e = (0.5 - max(dot(q, vec2(0.5, 0.8660254)), q.x)) * p_cell;
  vec2 c = cen * p_cell;
  vec2 n = c / vec2(p_rx, p_ry);
  float nn = dot(n, n);
  float inc = step(nn, 1.0);
  float rc = length(c);
  const float K = 4.0;
  float hard = 1.0 - smoothstep(0.1, 0.3, EDGE);

  // How lit this cell is: the strongest of the fronts, each dark at the wrap and widest in the middle of its trip.
  float lit = 0.0;
  for (int i = 0; i < 3; i++) {
    float live = float(i) < p_waves - 0.5 ? 1.0 : 0.0;
    float fu = fract(U + float(i) / max(floor(p_waves + 0.5), 1.0));
    float amp = smoothstep(0.0, 0.1, fu) * (1.0 - smoothstep(0.78, 1.0, fu));
    float x = (rc - fu * p_reach) / p_band;
    lit = max(lit, live * amp * exp(-x * x));
  }
  // Soft styles fade the panel out toward its edge; flat ones keep whole cells.
  float vig = 1.0 - EDGE * 0.6 * smoothstep(0.45, 1.0, nn);
  lit *= vig;

  if (p_show > 1.5) {
    // The lit cell's body: a see-through wash in soft styles; in flat ones a solid hexagon that grows with the light.
    float fd = mix(-e, 0.16 * (1.0 - lit) - e, hard);
    float fa = fill(fd * K) * inc * mix(lit * 0.5, step(0.25, lit), hard);
    // c1 at the middle of the cell, c2 toward its edge, a hot touch at the peak.
    vec3 rgb = mix(mix(c1, c2, 1.0 - smoothstep(0.0, 0.3 * p_cell, e)), c0, 0.5 * smoothstep(0.6, 1.0, lit));
    return vec4(rgb, fa);
  }

  // Lines: thin and faint at rest (flat styles keep them thin instead of faint), thick and hot while lit.
  float lwBase = p_width * mix(1.0, 0.5, hard);
  float lw = max(lwBase + p_width * 1.1 * lit, PIXEL * p_hh * 0.6);
  float lineD = e - lw;
  float lineA = fill(lineD * K) * inc;
  // At rest: faint in soft styles; in flat ones, which have no faint, only a share of the cells keep their outline.
  float rest = mix(p_grid, step(hash21(cen + vec2(3.7, 9.1)), p_grid * 1.4 + 0.05), hard);
  float seen = mix(rest, 1.0, smoothstep(0.0, 0.5, lit));
  vec3 rgb = mix(mix(c2, c1, smoothstep(0.0, 0.5, lit)), c0, smoothstep(0.5, 1.0, lit));
  // Soft light hugging the lit outline, on the inside of the cell.
  float glowA = EDGE * p_glow * 0.7 * lit * halo(max(lineD, 0.0), 0.16) * inc;
  float a = max(lineA * seen, glowA);
  vec3 outRgb = mix(rgb, c2, (1.0 - lineA) * 0.9);
  return vec4(outRgb, a);
}`,
});
