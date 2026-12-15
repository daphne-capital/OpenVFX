// A perspective grid floor lit by a seam that sweeps from the viewer toward the horizon. Every shape here draws in the
// same quad with the same floor: the horizon sits at `horizon` (quad units, -1 the bottom edge, 1 the top), `rows`
// lines run across the floor and `cols` lines run toward the vanishing point. A line is lit once the seam, at height
// `seam`, has passed it, and is retired by a second front at `gone` that follows the first. Colours come from the
// layer's c0, c1 and c2; no colour is written here.
import { defineShape } from '../core/define.ts';

/** The floor geometry shared by every shape in this file: needs p_horizon, p_rows, p_cols. */
const FLOOR = `
float gridH0() { return p_horizon + 1.0; }
// Rows sit at distances that grow evenly with depth, so they bunch toward the horizon; the last one is 0.2 under it.
float gridQ() { return (gridH0() / 0.2 - 1.0) / max(p_rows - 1.0, 1.0); }
float gridRowY(float n) { return p_horizon - gridH0() / (1.0 + n * gridQ()); }
// x: distance to the nearest row line, y: its number.
vec2 gridRow(vec2 uv) {
  float h = max(p_horizon - uv.y, 0.002);
  float nf = (gridH0() / h - 1.0) / gridQ();
  float best = 9.0;
  float idx = 0.0;
  for (int i = 0; i < 2; i++) {
    float n = clamp(floor(nf) + float(i), 0.0, p_rows - 1.0);
    float d = abs(uv.y - gridRowY(n));
    if (d < best) { best = d; idx = n; }
  }
  return vec2(best, idx);
}
// x: distance to the nearest column line, y: its number.
vec2 gridCol(vec2 uv) {
  float h = max(p_horizon - uv.y, 0.002);
  float sp = 2.7 / max(p_cols - 1.0, 1.0) * h / gridH0();
  float mid = (p_cols - 1.0) * 0.5;
  float j = clamp(floor(uv.x / sp + mid + 0.5), 0.0, p_cols - 1.0);
  float xj = (j - mid) * sp;
  float slope = xj / h;
  return vec2(abs(uv.x - xj) / sqrt(1.0 + slope * slope), j);
}
// In pixel art, rows packed closer than a few art pixels would melt into a slab, so the far ones are left out.
float gridRoom(float n) { return step(0.5, n) * (PIXEL > 0.0 ? step(2.6 * PIXEL, gridRowY(n + 1.0) - gridRowY(n)) : 1.0); }
// Every third row, and the middle column, are the accent colour (c2) and a little bolder.
float gridMajorRow(float n) { return step(abs(mod(n, 3.0) - 1.0), 0.5); }
// The patch fades out at its sides and bottom by thinning, never by transparency, so flat styles stay clean.
float gridEdge(vec2 uv) { return (1.0 - smoothstep(0.72, 0.98, abs(uv.x))) * smoothstep(-1.0, -0.84, uv.y); }
// Lines are thinner the further they are.
float gridFar(float h) { return mix(0.45, 1.0, clamp(h / gridH0(), 0.0, 1.0)); }
`;

const COMMON = { horizon: 0.3, rows: 14, cols: 9, width: 0.011, seam: -1.2, gone: -1.4, after: 0.16, bloom: 1 };

/** The lines that run across the floor. */
export const gridRows = defineShape({
  name: 'grid-rows',
  about: 'The cross lines of a perspective floor, lit once a seam at `seam` has passed them and retired behind `gone`.',
  params: COMMON,
  glsl: `${FLOOR}
vec4 shape(vec2 uv) {
  float h = p_horizon - uv.y;
  if (h < 0.004) return vec4(0.0);
  vec2 r = gridRow(uv);
  float yc = gridRowY(r.y);
  float edge = gridEdge(uv);
  float ret = smoothstep(p_gone, p_gone + 0.3, yc);
  float heat = exp(-max(p_seam - yc, 0.0) / p_after);
  float lit = step(yc, p_seam);
  float major = gridMajorRow(r.y);
  float w = p_width * gridFar(p_horizon - yc) * (0.75 + 0.9 * heat) * (1.0 + 0.5 * major) * ret * edge;
  float soft = clamp(EDGE * 2.0, 0.0, 1.0);
  float vis = lit * step(0.25 * p_width, w) * gridRoom(r.y);
  float line = stroke(r.x, w) * vis;
  float glowing = soft * 0.5 * p_bloom * halo(r.x, 0.05 + 0.07 * heat) * (0.2 + 0.8 * heat) * lit * ret * edge;
  float a = max(line * mix(1.0, mix(0.6, 1.0, heat), soft), glowing);
  return vec4(mix(mix(c0, c2, major), c1, heat * heat), a);
}`,
});

/** The lines that run toward the vanishing point. */
export const gridColumns = defineShape({
  name: 'grid-columns',
  about: 'The long lines of a perspective floor, lit up to the seam and brightest just behind it.',
  params: COMMON,
  glsl: `${FLOOR}
vec4 shape(vec2 uv) {
  float h = p_horizon - uv.y;
  if (h < 0.004) return vec4(0.0);
  vec2 c = gridCol(uv);
  float edge = gridEdge(uv);
  float ret = smoothstep(p_gone, p_gone + 0.3, uv.y);
  float heat = exp(-max(p_seam - uv.y, 0.0) / p_after);
  float lit = step(uv.y, p_seam);
  float mid = step(abs(c.y - floor((p_cols - 1.0) * 0.5)), 0.5);
  float w = p_width * gridFar(h) * (0.75 + 0.9 * heat) * (1.0 + 0.5 * mid) * ret * edge;
  float soft = clamp(EDGE * 2.0, 0.0, 1.0);
  float vis = lit * step(0.25 * p_width, w);
  float line = stroke(c.x, w) * vis;
  float glowing = soft * 0.5 * p_bloom * halo(c.x, 0.05 + 0.06 * heat) * (0.2 + 0.8 * heat) * lit * ret * edge;
  float a = max(line * mix(1.0, mix(0.6, 1.0, heat), soft), glowing);
  return vec4(mix(mix(c0, c2, mid), c1, heat * heat), a);
}`,
});

/** Dots where the lines cross, flaring as the seam passes them. */
export const gridNodes = defineShape({
  name: 'grid-nodes',
  about: 'A dot at every crossing of the floor lines that flares when the seam passes and settles to a small one.',
  params: COMMON,
  glsl: `${FLOOR}
vec4 shape(vec2 uv) {
  float h = p_horizon - uv.y;
  if (h < 0.004) return vec4(0.0);
  vec2 r = gridRow(uv);
  vec2 c = gridCol(uv);
  float yc = gridRowY(r.y);
  float edge = gridEdge(uv);
  float ret = smoothstep(p_gone, p_gone + 0.3, yc);
  float heat = exp(-max(p_seam - yc, 0.0) / p_after);
  float lit = step(yc, p_seam);
  float rad = p_width * gridFar(p_horizon - yc) * (1.3 + 2.6 * heat) * ret * edge;
  float d = length(vec2(r.x, c.x));
  float soft = clamp(EDGE * 2.0, 0.0, 1.0);
  float vis = lit * step(0.5 * p_width, rad) * gridRoom(r.y);
  float dot = fill(d - rad) * vis;
  float glowing = soft * 0.45 * p_bloom * halo(d, 0.04 + 0.1 * heat) * heat * lit * ret * edge;
  return vec4(mix(c0, c1, heat), max(dot, glowing));
}`,
});

/** The bright seam itself, with a thin echo behind it and a wash of light on the floor it has crossed. */
export const gridSeam = defineShape({
  name: 'grid-seam',
  about: 'A bright band across the floor at `seam` that narrows with distance, an accent echo behind it and a faint wash on the floor.',
  params: COMMON,
  glsl: `${FLOOR}
vec4 shape(vec2 uv) {
  float h = p_horizon - uv.y;
  if (h < 0.004) return vec4(0.0);
  float hs = clamp((p_horizon - p_seam) / gridH0(), 0.0, 1.0);
  float amp = smoothstep(0.0, 0.1, p_horizon - p_seam) * smoothstep(-1.08, -0.85, p_seam);
  float reach = 1.45 * h / gridH0();
  float across = 1.0 - smoothstep(reach * 0.7, reach, abs(uv.x));
  float edge = (1.0 - smoothstep(0.72, 0.98, abs(uv.x)));
  float soft = clamp(EDGE * 2.0, 0.0, 1.0);
  float wd = p_width * 1.5 * mix(0.45, 1.0, hs) * amp;
  float main = stroke(abs(uv.y - p_seam), wd) * step(0.3 * p_width, wd) * across * edge;
  float gap = 0.075 * mix(0.45, 1.0, hs);
  float echo = stroke(abs(uv.y - (p_seam - gap)), wd * 0.55) * step(0.3 * p_width, wd) * across * edge;
  float halo1 = soft * 0.8 * p_bloom * halo(abs(uv.y - p_seam), 0.1 * mix(0.5, 1.0, hs)) * across * edge * amp;
  float wash = soft * 0.22 * step(uv.y, p_seam) * exp(-(p_seam - uv.y) / (p_after * 0.7)) * across * edge * amp;
  vec3 rgb = mix(c1, c0, main);
  return vec4(rgb, max(max(main, echo), max(halo1, wash)));
}`,
});

/** The line of the horizon, which flashes when the seam arrives. */
export const gridHorizon = defineShape({
  name: 'grid-horizon',
  about: 'A line along the horizon of the floor, flashing as the seam reaches it, with a glow above it and an accent hairline.',
  params: { horizon: 0.3, width: 0.011, flash: 0, live: 1, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float dy = uv.y - p_horizon;
  float lateral = 1.0 - smoothstep(0.7, 0.98, abs(uv.x));
  float soft = clamp(EDGE * 2.0, 0.0, 1.0);
  float amp = p_flash * p_live * lateral;
  float wd = p_width * (0.5 + 1.5 * p_flash) * p_live * lateral * step(0.01, p_flash);
  float line = stroke(dy, wd) * step(0.25 * p_width, wd);
  float hair = stroke(dy - 0.055, wd * 0.5) * step(0.25 * p_width, wd);
  float up = dy > 0.0 ? 1.0 : 0.35;
  float glowing = soft * 0.9 * p_bloom * halo(abs(dy) / up, 0.28) * amp;
  vec3 rgb = mix(c1, c0, line);
  rgb = mix(rgb, c2, hair * (1.0 - line));
  return vec4(rgb, max(max(line, hair), glowing));
}`,
});
