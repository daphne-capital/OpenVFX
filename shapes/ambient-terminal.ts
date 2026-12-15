// Shapes for a terminal command line: a block cursor, a row of blocky glyph cells and the prompt chevron.
// They work in "height units" (the quad is 2 high, so q = uv * (ASPECT, 1) is round) and draw no outline on the
// glyph pixels themselves, so a flat theme's ink never fills a 3 by 5 pixel letter.
import { defineShape } from '../core/define.ts';

/** One glyph pixel pitch in height units: five rows and a margin fill a quad of height 2. */
const PITCH = '(2.0 / 5.8)';

/**
 * A solid block cursor that fills `fit` of its quad (the rest is room for the theme's edge). c0 is the block, c1 the
 * hot middle of it.
 */
export const termBlock = defineShape({
  name: 'term-block',
  about: 'A solid block cursor with a hot middle. fit is the share of the quad it fills; the rest is room for the edge.',
  params: { fit: 0.82, heat: 0.6 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(ASPECT, 1.0);
  vec2 b = abs(q) - vec2(p_fit * ASPECT, p_fit);
  float d = max(b.x, b.y);
  float mid = 1.0 - smoothstep(0.0, 0.85, max(abs(uv.x), abs(uv.y)) / max(p_fit, 0.001));
  float a = fill(d);
  return vec4(inked(mix(c0, c1, p_heat * mid), d), a);
}`,
});

/** The glyph pixel at (col, row) of cell k: a stable pseudo-random bit, so a row of cells reads as typed characters. */
const GLYPH_BIT = `
float bitOf(float k, float col, float row, float seed) {
  // Letters lean on their middle column and on a top and a bottom bar, and the two outer columns mostly mirror each
  // other, so a cell reads as a character and not as noise.
  float edge = abs(col - 1.0);
  float h = hash21(vec2(k * 7.31 + seed * 3.7 + 0.5, edge * 5.0 + row + 0.5));
  float bar = step(row, 0.5) + step(3.5, row);
  float need = mix(0.42, 0.62, edge) - 0.2 * bar * (1.0 - edge);
  return step(need, h);
}`;

/**
 * A row of glyph cells: \`cells\` slots across the quad, of which the first \`shown\` are drawn as three by five pixel
 * letters. c0 is the letters in even cells, c1 in odd ones.
 */
export const termGlyphs = defineShape({
  name: 'term-glyphs',
  about: 'A row of blocky 3 by 5 pixel letters in cells across the quad; cells slots, the first shown of them drawn.',
  params: { cells: 6, shown: 6, seed: 0, gap: 0.97 },
  glsl: `${GLYPH_BIT}
vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(ASPECT, 1.0);
  float pp = ${PITCH};
  float cw = 2.0 * ASPECT / max(p_cells, 1.0);
  float gx = q.x + ASPECT;
  float k = floor(gx / cw);
  float lx = gx - (k + 0.5) * cw;
  float col = floor(lx / pp + 1.5);
  float row = floor(2.5 - q.y / pp);
  vec2 centre = vec2((col - 1.0) * pp, (2.0 - row) * pp);
  vec2 b = abs(vec2(lx, q.y) - centre) - vec2(pp * 0.5 * p_gap);
  float d = max(b.x, b.y);
  float inGrid = step(0.0, col) * step(col, 2.0) * step(0.0, row) * step(row, 4.0);
  float live = step(0.0, k) * step(k + 0.5, p_cells) * step(k + 0.5, p_shown);
  float on = inGrid * live * bitOf(k, col, row, p_seed);
  vec3 ink = mix(c0, c1, mod(k, 2.0));
  return vec4(ink, fillw(d, 0.1) * on);
}`,
});

/** The prompt: one cell holding a ">" chevron of the same 3 by 5 pixels. c0 is the chevron. */
export const termPrompt = defineShape({
  name: 'term-prompt',
  about: 'A single ">" prompt chevron drawn as 3 by 5 pixels, centred in the quad.',
  params: { gap: 0.97 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(ASPECT, 1.0);
  float pp = ${PITCH};
  float col = floor(q.x / pp + 1.5);
  float row = floor(2.5 - q.y / pp);
  vec2 centre = vec2((col - 1.0) * pp, (2.0 - row) * pp);
  vec2 b = abs(q - centre) - vec2(pp * 0.5 * p_gap);
  float d = max(b.x, b.y);
  float inGrid = step(0.0, col) * step(col, 2.0) * step(0.0, row) * step(row, 4.0);
  float lit = step(abs(col - min(row, 4.0 - row)), 0.5);
  return vec4(c0, fillw(d, 0.1) * inGrid * lit);
}`,
});
