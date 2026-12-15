// Shapes for a loom: woven cloth that climbs a row at a time, bare warp threads, a cloth beam and a shuttle.
import { defineShape } from '../core/define.ts';

/**
 * Woven cloth whose rows are laid one by one. Every pass of the shuttle (`passes` of them over the layer's period, an
 * even number so the direction comes round) lays one weft row at the fell, from the side the shuttle starts on; then a
 * quick beat lifts the whole cloth by one row. Rows come in a pattern of eight (two stacked four-row diamonds), so a
 * multiple of eight passes per period makes the layer loop exactly. All sizes are fractions of the quad's half-height
 * (and of its half-width for the columns).
 */
export const wovenCloth = defineShape({
  name: 'ambient-west-african-textiles-woven-cloth',
  about: 'Rows of diamond-patterned weft laid by a shuttle and beaten up one row per pass: c0 and c1 the two body shades, c2 the diamond centres.',
  params: { passes: 8, beat: 0.18, row: 0.13, fell: -0.45, top: 0.8, cols: 8, gap: 1, span: 0.9 },
  glsl: `vec4 shape(vec2 uv) {
  float x = U * p_passes;
  float n = floor(x);
  float f = x - n;
  float rise = clamp(f / p_beat, 0.0, 1.0);
  rise = 1.0 - pow(1.0 - rise, 3.0);
  float sc = f < p_beat ? n - 1.0 + rise : n;
  float prog = clamp((f - p_beat) / (1.0 - p_beat), 0.0, 1.0);
  float q = (uv.y - p_fell) / p_row - sc;
  float k = floor(q);
  float fy = q - k;
  // Rows from the one being laid upward are cloth. The row being laid shows only as far as the shuttle has come.
  // The cloth spans the span share of the quad's width either side, leaving a margin so its sides are not cut by the quad.
  float ux = uv.x / p_span;
  float xf = -1.0 + 2.0 * prog;
  float laid = mod(n, 2.0) < 0.5 ? step(ux, xf) : step(-xf, ux);
  float done = step(-n - 0.5, k);
  float lay = step(abs(k + n + 1.0), 0.5);
  float shown = (done + lay * (1.0 - done) * laid) * step(uv.y, p_top) * step(abs(ux), 1.0);

  float kk = mod(k, 8.0);
  float mr = mod(kk, 4.0);
  float par = mod(floor(kk / 4.0), 2.0);
  float cu = (ux + 1.0) * 0.5 * p_cols;
  float ci = floor(cu);
  float fx = cu - ci;
  float flip = mod(par + floor(ci / 4.0), 2.0);
  float dd = abs(mod(ci, 4.0) - 1.5) + abs(mr - 1.5);
  vec3 col = dd < 1.5 ? c2 : (dd < 2.5 ? (flip < 0.5 ? c0 : c1) : (flip < 0.5 ? c1 : c0));
  // Each weft run is a little round: lighter along the middle of the row, darker where it meets the next.
  float bulge = 1.0 - abs(fy - 0.5) * 2.0;
  col *= 0.78 + 0.3 * bulge + 0.06 * (1.0 - abs(fx - 0.5) * 2.0);

  float cw = 2.0 / p_cols;
  // The quad is not square: measure across the row in the same units as along it (the quad's half-height).
  float wide = SIZE.x * p_span / SIZE.y;
  float d = max(((abs(fx - 0.5) - 0.5) * cw + p_gap * cw * 0.05) * wide, (abs(fy - 0.5) - 0.5) * p_row + p_gap * p_row * 0.1);
  float a = fillw(d, p_row) * shown;
  return vec4(col, a);
}`,
});

/** Bare warp threads: thin upright lines that shimmer one after another, drawn between two heights. */
export const warpThreads = defineShape({
  name: 'warp-threads',
  about: 'Evenly spaced upright threads between a bottom and a top height, c0 where they catch the light and c1 where they do not.',
  params: { ends: 12, width: 0.012, top: 0.8, bottom: -0.8, span: 0.9 },
  glsl: `vec4 shape(vec2 uv) {
  float ux = uv.x / p_span;
  float cu = (ux + 1.0) * 0.5 * p_ends;
  float ci = floor(cu);
  float fx = cu - ci - 0.5;
  float line = stroke(fx * 2.0 / p_ends * p_span, max(p_width, 0.0)) * step(abs(ux), 1.0);
  float s = 0.5 + 0.5 * sin(6.2831853 * (U * 2.0 + hash21(vec2(ci, 3.0))));
  float span = fillw(max(uv.y - p_top, p_bottom - uv.y), 0.1);
  return vec4(mix(c1, c0, s), line * span);
}`,
});

/** A horizontal roller, as the beam the cloth winds onto: a lit capsule with cord wound round it, turning `turn` times a period. */
export const loomBeam = defineShape({
  name: 'loom-beam',
  about: 'A horizontal round beam: c0 the lit top, c1 the shaded underside, c2 three cords wound round it that turn with the layer.',
  params: { turn: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  float r = SIZE.y * 0.84;
  float d = length(vec2(max(abs(q.x) - (SIZE.x * 0.94 - r), 0.0), q.y)) - r;
  float t = clamp(q.y / r * 0.5 + 0.5, 0.0, 1.0);
  vec3 col = mix(c1, c0, smoothstep(0.1, 0.9, t));
  float cord = 0.0;
  for (int j = 0; j < 3; j++) {
    float ang = 6.2831853 * U * p_turn + float(j) * 2.0943951;
    cord = max(cord, stroke(q.y / r - sin(ang), 0.1) * step(0.0, cos(ang)));
  }
  col = mix(col, c2, cord);
  float e = d / SIZE.y;
  return vec4(inked(col, e), fill(e));
}`,
});

/** A weaver's shuttle: a pointed boat with a band of thread wound round its middle. Points along +x. */
export const shuttle = defineShape({
  name: 'shuttle',
  about: 'A pointed wooden shuttle along x: c0 the wood, c1 the wound thread, c2 the metal tips.',
  params: { belly: 0.72 },
  glsl: `vec4 shape(vec2 p) {
  // A margin all round, so neither tip nor its ink outline reaches the quad's edge.
  vec2 uv = p * 1.14;
  float h = p_belly * pow(max(1.0 - uv.x * uv.x, 0.0), 0.75);
  float d = max(abs(uv.y) - h, abs(uv.x) - 1.0);
  vec3 col = c0;
  float band = step(abs(uv.x + 0.05), 0.3) * step(abs(uv.y), h * 0.8);
  col = mix(col, c1, band);
  float tip = step(0.8, abs(uv.x)) * step(abs(uv.y), h + 0.02);
  col = mix(col, c2, tip);
  return vec4(inked(col, d), fill(d));
}`,
});
