// A tide line with amber on it, drawn as three shapes that read one layout: `tideSheet` is the sea (a band of water with
// a lacy foam edge that a layer moves up and down the beach), `amberLumps` is a row of rounded lumps lying on the tide
// line, and `amberGlints` is the four-pointed glints that catch the low sun on each lump in turn. Give the lumps and
// the glints the same lump count, size, sun and show so each glint sits on its lump.
//
// The row is laid out in the quad's own units (SIZE), one lump to a cell of the row, so lumps keep their real size
// whatever the width of the row. Only the cell of a pixel and its two neighbours are looked at.
import { defineShape } from '../core/define.ts';

/** Parameters the lumps and the glints both read. */
const ROW = {
  /** Lumps along the row. Rounded to a whole number. */
  n: 7,
  /** Size of the lumps as a share of the usual size. */
  scale: 1,
  /** How many of the lumps the sea has brought in, 0 none to 1 all: they arrive one by one, in no order. */
  show: 1,
  /** Angle to the sun in radians, 0 along +x: the side of each lump that catches the light. */
  sun: 2.4,
};

const ROW_GLSL = `
struct Lump { vec2 c; float r; float v; float h; };
Lump lumpAt(float i) {
  Lump l;
  float n = max(1.0, floor(p_n + 0.5));
  float cw = 1.76 * SIZE.x / n;
  float h1 = hash21(vec2(i, 3.1 + PLAY * 7.0));
  float h2 = hash21(vec2(i, 9.7 + PLAY * 5.0));
  float h3 = hash21(vec2(i, 17.3 + PLAY * 3.0));
  l.c = vec2(-0.88 * SIZE.x + (i + 0.5) * cw + (h1 - 0.5) * cw * 0.5, (h2 - 0.5) * 0.1 * SIZE.y);
  l.r = p_scale * 0.6 * min(cw, 0.5) * (0.5 + 0.5 * h3);
  l.v = clamp((p_show - 0.5 * h1) / 0.5, 0.0, 1.0);
  l.h = h3;
  return l;
}`;

export const tideSheet = defineShape({
  name: 'tide-sheet',
  about:
    'A band of sea water with a lacy foam edge. c0 the water, c1 the foam, c2 the deep water at the bottom of the band. front is the height of the edge ' +
    'in the quad (-1 bottom, 1 top), amp how much the edge wanders, foam the width of the lace, depth the band\'s thickness.',
  params: { front: -1, amp: 0.05, foam: 0.12, depth: 0.9 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 pw = uv * SIZE;
  float ph = PLAY * 6.2831853;
  float wob = 0.6 * sin(pw.x * 1.9 + ph) + 0.4 * sin(pw.x * 4.3 + ph * 2.3) + 0.25 * sin(pw.x * 8.1 + ph * 3.7);
  float d = uv.y - (p_front + p_amp * wob);
  // The band's floor never reaches the quad's bottom, and its ends stop short of the quad's sides.
  float bot = max(p_front - p_depth, -0.84) + 0.04 * sin(pw.x * 1.3 + ph * 1.7) + 0.025 * sin(pw.x * 3.1 + ph);
  float dSide = (abs(uv.x) - 0.95) * SIZE.x / SIZE.y;
  float dBand = max(max(d, bot - uv.y), dSide);
  vec3 body = mix(c0, c2, smoothstep(0.05, 0.9, clamp(-d / p_depth, 0.0, 1.0)));
  // Lace: foam where the noise is above a line that rises away from the edge.
  float lace = vnoise(vec2(pw.x * 3.0, uv.y * 14.0) + PLAY * 40.0) * 0.6 + vnoise(vec2(pw.x * 7.0, uv.y * 30.0) + PLAY * 9.0) * 0.4;
  float thr = mix(0.2, 1.0, clamp(-d / max(p_foam, 0.01), 0.0, 1.0));
  float lacy = fillw((thr - lace) * 0.4, 0.15) * step(d, 0.0);
  float lip = fillw(abs(d + 0.02) - 0.03, 0.2);
  float foam = max(lacy, lip);
  return vec4(inked(mix(body, c1, foam), dBand), fillw(dBand, 0.3) * mix(1.0, 0.85, EDGE));
}`,
});

export const amberLumps = defineShape({
  name: 'amber-lumps',
  about:
    'A row of rounded amber lumps lying along the middle of the quad, each lit on the side that faces the sun: c0 the amber, ' +
    'c1 its darker far side, c2 the pale highlight. show brings the lumps in one by one.',
  params: ROW,
  glsl: `${ROW_GLSL}
vec4 shape(vec2 uv) {
  vec2 pw = uv * SIZE;
  float n = max(1.0, floor(p_n + 0.5));
  float cell = floor((pw.x + 0.88 * SIZE.x) / (1.76 * SIZE.x / n));
  float best = 1000.0;
  float bi = 0.0;
  for (int k = -1; k <= 1; k++) {
    float i = cell + float(k);
    float ok = step(0.0, i) * step(i, n - 1.0);
    Lump l = lumpAt(i);
    vec2 p = pw - l.c;
    float ang = atan(p.y, p.x);
    float rr = l.r * l.v * (1.0 + 0.15 * sin(3.0 * ang + l.h * 6.28) + 0.08 * sin(5.0 * ang + l.h * 9.0));
    float d = mix(1000.0, length(vec2(p.x, p.y * 1.3)) - rr, ok);
    bi = d < best ? i : bi;
    best = min(best, d);
  }
  Lump l = lumpAt(bi);
  vec2 nrm = (pw - l.c) / max(l.r * l.v, 0.001);
  vec2 sd = vec2(cos(p_sun), sin(p_sun));
  float dUv = best / SIZE.y;
  vec3 col = mix(c1, c0, smoothstep(-0.9, 0.7, dot(nrm, sd)));
  float spot = smoothstep(0.55, 1.0, dot(normalize(nrm + vec2(0.0001)), sd)) * smoothstep(0.35, 0.85, length(nrm));
  col = mix(col, c2, spot * 0.55);
  return vec4(inked(col, dUv), fillw(dUv, 0.3));
}`,
});

export const amberGlints = defineShape({
  name: 'amber-glints',
  about:
    'Four-pointed glints on the sun side of each lump, each flaring and going out in its own moment of the layer: c0 the hot ' +
    'centre, c1 the points. Same row parameters as amberLumps.',
  params: { ...ROW, glint: 1 },
  glsl: `${ROW_GLSL}
vec4 shape(vec2 uv) {
  vec2 pw = uv * SIZE;
  float n = max(1.0, floor(p_n + 0.5));
  float cell = floor((pw.x + 0.88 * SIZE.x) / (1.76 * SIZE.x / n));
  vec2 sd = vec2(cos(p_sun), sin(p_sun));
  float best = 1000.0;
  vec2 bq = vec2(1.0);
  for (int k = -1; k <= 1; k++) {
    float i = cell + float(k);
    float ok = step(0.0, i) * step(i, n - 1.0);
    Lump l = lumpAt(i);
    float ph = 0.08 + 0.72 * hash21(vec2(i, 7.7 + PLAY * 11.0));
    float g = clamp(1.0 - abs(U - ph) / 0.11, 0.0, 1.0);
    g = g * g * (3.0 - 2.0 * g) * step(0.5, l.v);
    float s = max(p_glint * g * (0.2 + 0.25 * l.h) * p_scale, 0.001);
    vec2 q = (pw - (l.c + sd * 0.55 * l.r)) / s;
    float ast = (sqrt(abs(q.x) + 0.0001) + sqrt(abs(q.y) + 0.0001) - 1.0) * s * 0.35;
    float d = max(min(ast, (length(q) - 0.25) * s), (length(q) - 3.0) * s);
    d = mix(1000.0, d, ok * step(0.01, g));
    bq = d < best ? q : bq;
    best = min(best, d);
  }
  float dUv = best / SIZE.y;
  vec3 col = mix(c0, c1, smoothstep(0.1, 0.9, length(bq)));
  float a = max(fillw(dUv, 0.15), EDGE * 0.5 * halo(max(dUv, 0.0), 0.2));
  return vec4(col, a);
}`,
});
