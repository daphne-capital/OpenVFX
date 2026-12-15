// Shapes for a marquee: a plate edged with a lit stripe, and rows of bulbs on it that swell and dim as a wave runs
// along. Both are drawn on quads of the marquee's own proportions, so they work in units: SIZE is the quad's
// half-width and half-height, and a distance is divided by SIZE.y to get the uv units fill() wants.
import { defineShape } from '../core/define.ts';

/**
 * Rows of round bulbs in one quad. `count` bulbs per row, `rows` rows, each `rowh` units tall (the quad is exactly
 * `rows x rowh` high and as wide as the bulbs need, plus `mar` units all round that stay clear). A wave at `pos` (0 is the left end, 1 the right end of the bulbs)
 * lifts the bulbs under it: they swell, warm to the hot colour and glow; the rest sit dim, down to `lo` of the full
 * light. Each row is `lag` behind the one under it. Bulbs alternate c0 and c2; c1 is the hot centre.
 */
export const marqueeBulbs = defineShape({
  name: 'marquee-bulbs',
  about: 'Rows of bulbs a wave swells along: c0 and c2 alternate bulb to bulb, c1 is the hot centre; pos is the wave, width its reach, lo the dim level.',
  params: { count: 8, rows: 2, rowh: 0.75, mar: 0.12, pos: 0, width: 0.3, lo: 0.25, swell: 1, lag: 0.1, size: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  vec2 hs = SIZE - vec2(p_mar);
  float pitch = 2.0 * hs.x / p_count;
  float ci = clamp(floor((q.x + hs.x) / pitch), 0.0, p_count - 1.0);
  float cj = clamp(floor((q.y + hs.y) / p_rowh), 0.0, p_rows - 1.0);
  vec2 ctr = vec2((ci + 0.5) * pitch - hs.x, (cj + 0.5) * p_rowh - hs.y);
  float bx = (ci + 0.5) / p_count;
  float x = (bx - (p_pos - cj * p_lag)) / max(p_width, 0.02);
  float b = max(1.0 - x * x, 0.0);
  b = b * b * (3.0 - 2.0 * b);
  float level = p_lo + (1.0 - p_lo) * b;
  float cell = min(pitch, p_rowh);
  float rs = cell * min(0.34 * p_size, 0.36);
  float r = min(rs * mix(0.62, 1.0, level) * (1.0 + 0.3 * p_swell * b), cell * 0.49);
  float dist = length(q - ctr);
  float d = (dist - r) / SIZE.y;
  float s = r / SIZE.y;
  // Alternate bulbs take c0 and c2 (a checker across the rows); unlit glass is the same colour turned toward ink.
  vec3 tint = mod(ci + cj, 2.0) < 0.5 ? c0 : c2;
  vec3 glass = mix(INK, tint, 0.3 + 0.7 * smoothstep(0.0, 0.75, level));
  // The bulb's holder: a thin collar round it that is always there.
  float dc = (abs(dist - rs * 1.22) - rs * 0.1) / SIZE.y;
  float hot = smoothstep(0.3, 0.95, level);
  float dh = (dist - r * 0.52 * hot) / SIZE.y;
  float body = fillw(d, s);
  float centre = fillw(dh, s * 0.5) * step(0.01, hot);
  vec3 col = mix(glass, c1, centre);
  float a = body;
  // Soft light round a lit bulb, kept inside its own cell so no seam shows between neighbours.
  float room = max(cell * 0.5 - r, 0.001);
  float light = EDGE * 0.6 * level * level * halo(max(dist - r, 0.0), room);
  float collar = fillw(dc, s * 0.4) * (1.0 - body);
  vec3 outc = collar > 0.0 ? glass : tint;
  a = max(a, max(collar * 0.9, light * (1.0 - body)));
  col = body > 0.01 ? inked(col, d) : outc;
  return vec4(col, a);
}`,
});

/**
 * The marquee's plate: a rounded board in c0 with a lit stripe inset along its rim in c1, which turns c2 where the
 * wave is. `pad` is how far the plate reaches past the bulbs, `round` its corner radius, both in units.
 */
export const marqueePlate = defineShape({
  name: 'marquee-plate',
  about: 'A rounded board in c0 with a stripe inset along the rim: c1 at rest, c2 under the wave (pos, width, lag, rows as the bulbs).',
  params: { pad: 0.4, round: 0.3, pos: 0, width: 0.3, lag: 0.1, rows: 2, line: 0.05 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  vec2 w = abs(q) - SIZE + vec2(p_round);
  float d = length(max(w, 0.0)) + min(max(w.x, w.y), 0.0) - p_round;
  float inner = SIZE.x - p_pad;
  float bx = (q.x + inner) / (2.0 * inner);
  float shift = q.y > 0.0 ? (p_rows - 1.0) * p_lag : 0.0;
  float x = (bx - (p_pos - shift)) / max(p_width, 0.02);
  float b = max(1.0 - x * x, 0.0);
  float stripeD = (abs(d + p_pad * 0.45) - p_line) / SIZE.y;
  float body = fill(d / SIZE.y);
  float stripe = fillw(stripeD, p_line / SIZE.y);
  vec3 col = mix(mix(INK, c0, 0.5), mix(c1, c2, b * b), stripe);
  return vec4(inked(col, d / SIZE.y), body);
}`,
});
