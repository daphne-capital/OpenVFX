// Shapes for the nacre cutaway: a window cut through a shell, showing staggered polygonal tablets held by thin film,
// and bands of light that pass over each layer in turn. All three read the same numbers, so they line up.
import { defineShape } from '../core/define.ts';

const HASH = `float hsh(float n) { return fract(sin(n * 91.3458) * 47453.5453); }`;

/** Bands of light: `bands` of them at once, each crossing the window `passes` times every period, top to bottom. */
const BANDS = `float bandLit(float y) {
  float s = 0.0;
  for (int k = 0; k < 3; k++) {
    float i = float(k);
    float yb = 1.4 - 2.8 * fract(U * p_passes * (1.0 - p_hold) + 0.3 + i / max(p_bands, 1.0));
    float x = (y - yb) / 0.2;
    s += step(i + 0.5, p_bands) * exp(-x * x);
  }
  return min(s, 1.0);
}`;

/**
 * The brick pattern. Rows run `layers` to the window; the pattern slides up `drift` x 2 rows every period, and the
 * tablet colours repeat every 2 rows and 7 tablets, so the loop closes. Returns x: the distance to the tablet's edge
 * (negative inside); y: where the row's middle is on screen; z: a random number for the tablet; w: height in the row.
 */
const CELL = `vec4 cell(vec2 uv) {
  float rowH = 1.8 / p_layers;
  float bw = p_wide;
  float sc = p_drift * 2.0 * rowH * U;
  float yy = uv.y + sc + 1000.0 * rowH;
  float r = floor(yy / rowH);
  float ly = yy / rowH - r - 0.5;
  float mid = (r + 0.5) * rowH - sc - 1000.0 * rowH;
  float rr = mod(r, 2.0);
  float xo = uv.x + rr * 0.5 * bw + 100.0 * bw;
  float c = floor(xo / bw);
  float lx = xo / bw - c - 0.5;
  float h = hsh(mod(c, 7.0) + 11.0 * rr + 3.0);
  float gap = max(p_mortar * rowH, 1.6 * PIXEL);
  vec2 q = vec2(lx * bw, ly * rowH);
  float hx = bw * 0.5 - gap * 0.5;
  float hy = rowH * 0.5 - gap * 0.5;
  float ch = p_chamfer * min(hx, hy) * 2.0;
  float d = max(max(abs(q.x) - hx, abs(q.y) - hy), (abs(q.x) + abs(q.y) - (hx + hy - ch)) * 0.7071);
  return vec4(d, mid, h, ly);
}`;

/** The rounded window the slice is seen through; negative inside. */
const WINDOW = `float windowD(vec2 uv) { return length(max(abs(uv) - vec2(0.82), 0.0)) - 0.08; }`;

const PARAMS = { layers: 5, wide: 0.36, mortar: 0.07, chamfer: 0.2, drift: 1, passes: 1, bands: 2, shine: 1, hold: 0 };

/** The tablets: polygonal bricks in two or three shades, iridescent where the light is. */
export const nacreTablets = defineShape({
  name: 'nacre-tablets',
  about: 'A rounded window of staggered polygonal tablets (c0 and c1 by tablet, c2 where light passes), sliding up by drift x 2 rows every period.',
  params: PARAMS,
  glsl: `${HASH}
${BANDS}
${WINDOW}
${CELL}
vec4 shape(vec2 uv) {
  vec4 c = cell(uv);
  float lit = bandLit(c.y + (c.z - 0.5) * 0.06) * p_shine;
  vec3 base = mix(c0, c1, c.z);
  float iri = 0.5 + 0.5 * sin(6.2831853 * (c.z * 3.0 + U * 2.0 + uv.x * 0.8));
  vec3 col = mix(base, c2, clamp(0.22 * iri + lit * 0.6, 0.0, 1.0));
  col *= 0.85 + 0.3 * (c.w + 0.5);
  float dw = windowD(uv);
  float a = fillw(c.x, 0.05) * fillw(dw, 0.05);
  return vec4(inked(col, max(c.x, dw)), a);
}`,
});

/** The thin film between tablets. */
export const nacreFilm = defineShape({
  name: 'nacre-film',
  about: 'The seams between the tablets of nacre-tablets, in c0 shading to c1, brightening where the light passes.',
  params: PARAMS,
  glsl: `${HASH}
${BANDS}
${WINDOW}
${CELL}
vec4 shape(vec2 uv) {
  vec4 c = cell(uv);
  float lit = bandLit(c.y) * p_shine;
  float dw = windowD(uv);
  float seam = 1.0 - fillw(c.x, 0.05);
  float shimmer = 0.5 + 0.5 * sin(6.2831853 * (uv.x * 1.3 + uv.y * 0.9 + U));
  float soft = step(0.2, EDGE);
  float a = seam * fillw(dw, 0.05) * mix(1.0, 0.55 + 0.3 * shimmer + 0.4 * lit, soft);
  return vec4(mix(c0, c1, shimmer * (1.0 - lit)), clamp(a, 0.0, 1.0));
}`,
});

/** The bands of light themselves. */
export const nacreLight = defineShape({
  name: 'nacre-light',
  about: 'Soft bands of light crossing the window of nacre-tablets, c0 in the middle and c1 at the edge; a thin line in a flat style.',
  params: PARAMS,
  glsl: `${HASH}
${BANDS}
${WINDOW}
vec4 shape(vec2 uv) {
  float dw = windowD(uv);
  float soft = step(0.2, EDGE);
  float s = 0.0;
  float line = 0.0;
  for (int k = 0; k < 3; k++) {
    float i = float(k);
    float yb = 1.4 - 2.8 * fract(U * p_passes * (1.0 - p_hold) + 0.3 + i / max(p_bands, 1.0));
    float on = step(i + 0.5, p_bands);
    line = max(line, on * stroke(uv.y - yb, max(0.035, 1.2 * PIXEL)));
  }
  s = mix(line, 0.5 * bandLit(uv.y) * p_shine, soft);
  return vec4(mix(c1, c0, soft * bandLit(uv.y)), s * fillw(dw, 0.05));
}`,
});
