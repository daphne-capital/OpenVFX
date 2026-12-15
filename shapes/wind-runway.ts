// A runway seen from the threshold of its far end toward the viewer, in perspective: a horizon, a surface that widens
// toward the bottom of the quad and rows of lights equally spaced along the ground, so they crowd together in the
// distance. One shape draws the surface, the centreline, the edge rows or the threshold bar (`mode`), so each is a part
// a game can restyle. Everything animated is an input; the pulse of light is a function of `phase`.
import { defineShape } from '../core/define.ts';

export const runwayLights = defineShape({
  name: 'runway-lights',
  about:
    'A runway in perspective with a pulse of light running toward the viewer. mode 0 the centreline lamps, 1 the two ' +
    'edge rows, 2 the threshold bar across the far end, 3 the bare surface with its dashed marking. c0 an unlit lamp ' +
    '(and the surface), c1 a lit lamp (and the marking), c2 the glow round a lit lamp.',
  params: {
    mode: 0,
    /** Height of the horizon in the quad, -1 bottom to 1 top. The near edge of the ground is at -0.95. */
    hy: 0.55,
    /** Half-width of the runway at the near edge, in uv units. */
    hw: 0.8,
    /** Depth between two lamps, in units of the near distance. */
    spacing: 0.9,
    /** Radius of a lamp at the near edge, in uv units. */
    lamp: 0.1,
    /** Radius of the glow round a lit lamp, as a multiple of the lamp's. */
    glow: 1,
    /** Brightness of a lamp between pulses, 0 to 1. */
    base: 0.3,
    /** Where the pulses are in their run, 0 (far end) to 1 (near end). */
    phase: 0,
    /** Pulses running at once, rounded, 1 to 3. */
    pulses: 1,
    /** Half-length of a pulse, in the same depth units as the spacing. */
    plen: 1.2,
    /** Depth a pulse starts at and ends at, past both ends of the visible runway. */
    dfar: 15,
    dnear: -1,
  },
  glsl: `
float pulseAt(float dc) {
  float b = 0.0;
  float n = floor(p_pulses + 0.5);
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    if (fi < n) {
      float dp = mix(p_dfar, p_dnear, fract(p_phase + fi / n));
      float x = (dc - dp) / p_plen;
      b = max(b, exp(-x * x));
    }
  }
  return b;
}
// Furthest the lights are drawn: depth 10 is a tenth of the way down from the horizon.
const float DMAX = 10.0;
// Depth of the nearest lamp, so its halo stays inside the quad.
const float D0 = 1.4;
vec4 shape(vec2 uv) {
  float H = p_hy + 0.95;
  float v = (p_hy - uv.y) / H;
  float d = 1.0 / max(v, 1e-3);
  float fade = 1.0 - smoothstep(0.6 * DMAX, DMAX, d);
  float ex = p_hw * v;

  // The bare surface: a little wider than the edge rows, with a dashed marking down the middle.
  if (p_mode > 2.5) {
    float dEdge = (abs(uv.x) - 1.12 * ex) * 0.6;
    float dTop = (-v + 0.05) * H * 0.6;
    float dBot = (v - 1.1) * H * 0.6;
    float ds = max(dEdge, max(dTop, dBot));
    float dash = step(fract(d / (2.0 * p_spacing)), 0.5) * step(abs(uv.x), 0.012 + 0.06 * ex) * step(d, 0.8 * DMAX) * step(1.3, d);
    float rim = step(abs(abs(uv.x) - 1.04 * ex), 0.012 + 0.055 * ex) * step(0.08, v);
    vec3 col = mix(c0 * 0.55, c1 * 0.85, max(dash, rim));
    return vec4(inked(col, ds), fill(ds) * mix(0.35 + 0.3 * smoothstep(0.0, 0.5, v), 1.0, 1.0 - smoothstep(0.15, 0.25, EDGE)) * step(0.05, v));
  }

  float s = max(p_spacing, 0.1);
  float k = max(floor((d - D0) / s + 0.5), 0.0);
  float side = uv.x < 0.0 ? -1.0 : 1.0;
  float dc = D0 + k * s;
  float r0 = p_lamp;
  vec2 lamp = vec2(0.0);
  float b = 0.0;
  float glowA = 0.0;
  if (p_mode < 1.5) {
    bool edge = p_mode > 0.5;
    // The lamp row: this lamp for the body, and two neighbours either side for the halo, so a halo is never cut at the
    // boundary between two lamps' share of the ground.
    for (int i = 0; i < 5; i++) {
      float kk = k + float(i) - 2.0;
      if (kk >= 0.0) {
        float dk = D0 + kk * s;
        float vk = 1.0 / dk;
        vec2 pk = vec2(edge ? side * p_hw * vk : 0.0, p_hy - vk * H);
        float bk = edge ? 0.5 * p_base + (1.0 - 0.5 * p_base) * 0.55 * pulseAt(dk) : p_base + (1.0 - p_base) * pulseAt(dk);
        float rk = r0 * (edge ? 0.95 : 1.0) * pow(vk, 0.75) * (0.8 + 0.5 * bk);
        float dd = length(uv - pk) - rk;
        glowA = max(glowA, bk * halo(max(dd, 0.0), min(rk * (1.0 + 1.2 * p_glow), 0.28)));
        if (i == 2) {
          lamp = pk;
          b = bk;
        }
      }
    }
  } else {
    // The threshold bar: a row across the far end that flashes as a pulse sets off.
    dc = DMAX * 0.92;
    float vc = 1.0 / dc;
    float pitch = 2.2 * p_hw * vc / 8.0;
    float kx = clamp(floor(uv.x / pitch + 0.5), -4.0, 4.0);
    lamp = vec2(kx * pitch, p_hy - vc * H);
    b = p_base + (1.0 - p_base) * pulseAt(dc);
    r0 *= 1.1;
    float rb = r0 * pow(vc, 0.75) * (0.8 + 0.5 * b);
    glowA = b * halo(max(length(uv - lamp) - rb, 0.0), min(rb * (1.0 + 1.2 * p_glow), 0.28));
  }
  float vc = 1.0 / dc;
  float bin = 0.5 * H * (1.0 / max(dc - 0.5 * s, 0.5) - 1.0 / (dc + 0.5 * s));
  float r = r0 * (p_mode > 0.5 && p_mode < 1.5 ? 0.95 : 1.0) * pow(vc, 0.75) * (0.8 + 0.5 * b);
  if (p_mode < 1.5) r = min(r, 0.8 * bin);
  r = max(r, max(0.004, 1.5 * PIXEL));
  float dl = length(uv - lamp) - r;
  float on = fade * step(0.05, v) * step(dc, DMAX);
  float cover = fillw(dl, 2.0 * r);
  float a = max(cover, EDGE * 0.6 * glowA) * on;
  vec3 body = mix(c0 * 0.55, c1, clamp(b * 1.1, 0.0, 1.0));
  float core = cover;
  vec3 rgb = mix(c2, inked(body, dl), core);
  return vec4(rgb, a);
}`,
});
