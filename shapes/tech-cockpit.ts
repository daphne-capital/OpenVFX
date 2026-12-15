// A cockpit seen from the seat, drawn as three shapes that share one window: `cockpitPanel` is a row of lit readouts
// (bar gauges and round dials); flipped and drawn faintly it is also the reflection of the panel in the glass, with a
// second, fainter image beside it as a thick bubble gives; `glassArch` is the windshield's frame and tint; and
// `glassGlare` is the streaks of light that cross its inner glass.
//
// All three work in effect units (`SIZE` is the quad's half-size in units). Everything that moves reads U only, with
// whole cycles per layer period, so a looping layer closes: nothing reads T or SEED.
import { defineShape } from '../core/define.ts';

export const cockpitPanel = defineShape({
  name: 'cockpit-panel',
  about:
    'A row of lit instrument cells: bar gauges and round dials with a needle, in frames of c1, lit in c0 (c2 on some). ' +
    'flip 1 turns it upside down as a reflection; dbl adds a fainter second image beside it. Units are effect units: ' +
    'give the layer size [halfWidth, halfHeight].',
  params: {
    /** Number of cells in the row, rounded. */
    cells: 6,
    /** Strength of the lit parts, 0 draws the frames only. */
    lit: 1,
    /** 1 upright, -1 turned over as a reflection. */
    flip: 1,
    /** Offset of the second, fainter image, units; 0 for none. */
    dbl: 0,
    /** Frame line strength, 0..1. */
    frame: 1,
  },
  glsl: `float segDist(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h);
}
float boxD(vec2 p, vec2 b, float r) {
  vec2 d = abs(p) - b + r;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
}
// x: frame coverage, y: lit coverage, z: 1 where the cell is lit in c2.
vec3 panelAt(vec2 q) {
  float hw = SIZE.x - 0.2 - p_dbl;
  float hh = max(0.1, SIZE.y - 0.16 - 0.5 * p_dbl);
  float cells = max(1.0, floor(p_cells + 0.5));
  float cw = 2.0 * hw / cells;
  float ix = clamp(floor((q.x + hw) / cw), 0.0, cells - 1.0);
  float h1 = hash21(vec2(ix + 1.0, 3.0 + PLAY * 7.0));
  float h2 = hash21(vec2(ix + 1.0, 9.0 + PLAY * 5.0));
  vec2 l = q - vec2(-hw + (ix + 0.5) * cw, 0.0);
  vec2 b = vec2(cw * 0.46, hh);
  float px = 1.0 / SIZE.y;
  float dbox = boxD(l, b, min(b.x, b.y) * 0.3);
  float frame = stroke(dbox * px, 0.045 * px);
  float lvl = 0.3 + 0.6 * h2 + 0.07 * sin(6.2831853 * (2.0 * U + h1));
  float isBar = step(h1, 0.6);
  float yb = -b.y * 0.62;
  float yt = yb + b.y * 1.24 * lvl;
  float dbar = boxD(l - vec2(0.0, 0.5 * (yb + yt)), vec2(b.x * 0.55, 0.5 * (yt - yb)), 0.03);
  float bar = fill(dbar * px) * isBar;
  float rr = min(b.x, b.y) * 0.62;
  vec2 dc = vec2(0.0, b.y * 0.05);
  float ang = -0.9 + 1.8 * h2 + 0.25 * sin(6.2831853 * (U + h1));
  vec2 tip = dc + rr * 0.85 * vec2(sin(ang), cos(ang));
  float dial = (stroke(abs(length(l - dc) - rr) * px, 0.035 * px) + stroke(segDist(l, dc, tip) * px, 0.04 * px)) * (1.0 - isBar);
  float lit = max(bar, min(dial, 1.0));
  return vec3(frame, lit, step(0.55, h2));
}
vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  q.y *= p_flip;
  vec3 a = panelAt(q);
  if (p_dbl > 0.0) {
    vec3 b = panelAt(q + vec2(p_dbl, -0.5 * p_dbl));
    a = vec3(max(a.x, b.x * 0.6), max(a.y, b.y * 0.55), a.y >= b.y * 0.55 ? a.z : b.z);
  }
  vec3 litCol = mix(c0, c2, a.z);
  vec3 col = mix(c1, litCol, a.y / (a.x * p_frame + a.y + 0.0001));
  return vec4(col, max(a.x * p_frame, a.y * p_lit));
}`,
});

// The window: a flat-bottomed arch whose top corners round off by `curve`.
const ARCH = `
float arch(vec2 q, float shrink) {
  vec2 b = vec2(SIZE.x * 0.93, SIZE.y * 0.9) - shrink;
  float r = q.y > 0.0 ? b.y * (0.15 + 0.8 * p_curve) : b.y * 0.12;
  vec2 d = abs(q) - b + r;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
}`;

export const glassArch = defineShape({
  name: 'glass-arch',
  about:
    'The frame of a cockpit windshield: a band of c0 round an arch, a thin line of c1 on its inner edge, and (in soft ' +
    'themes) a faint tint of c2 that deepens toward the frame. Units are effect units: give the layer size ' +
    '[halfWidth, halfHeight].',
  params: {
    /** How round the top corners are, 0 square to 1 a dome. */
    curve: 0.5,
    /** Width of the frame band, units. */
    frame: 0.16,
    /** Strength of the tint, 0..1. */
    tint: 0.6,
  },
  glsl: `${ARCH}
vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  float px = 1.0 / SIZE.y;
  float d0 = arch(q, 0.0);
  float d1 = arch(q, p_frame);
  float band = fill(d0 * px) * (1.0 - fill(d1 * px));
  float line = stroke((d1 + 0.04) * px, 0.03 * px) * fill(d0 * px);
  float soft = smoothstep(0.2, 0.3, EDGE);
  float tint = p_tint * (0.1 + 0.3 * smoothstep(-1.4, 0.0, d1)) * fill(d1 * px) * soft;
  float aF = max(band, line);
  vec3 col = mix(c2, mix(c0, c1, line), aF);
  return vec4(col, max(aF, tint * (1.0 - aF)));
}`,
});

export const glassGlare = defineShape({
  name: 'glass-glare',
  about:
    'Two slanting streaks of c0 light that cross the inside of the same arch once per layer period and leave it. ' +
    'Same curve and frame as glassArch keeps them inside the window.',
  params: {
    /** How round the top corners are. */
    curve: 0.5,
    /** Width of the frame band, units. */
    frame: 0.16,
    /** Width of the main streak, units. */
    width: 0.2,
  },
  thin: '',
  glsl: `${ARCH}
vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  float px = 1.0 / SIZE.y;
  float inside = fill(arch(q, p_frame + 0.06) * px);
  float x = dot(q, vec2(0.866, 0.5)) - mix(-1.0, 1.0, U) * SIZE.x * 1.3;
  float a = stroke(x * px, p_width * px) + 0.6 * stroke((x + p_width * 3.5) * px, 0.35 * p_width * px);
  return vec4(c0, min(a, 1.0) * inside);
}`,
});
