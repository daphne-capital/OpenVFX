// Shapes for a laboratory fume hood seen from the front: the glass sash, the sheet of air under it and the bars
// along the bench and the exhaust slot. All three are drawn in the same square quad, so a hood is described once:
// the opening runs from x = -hw to hw and from y = -hh (the bench) to hh (the lintel), in the quad's -1..1
// coordinates, and every animated term reads U (the layer's time 0..1) a whole number of times per period, never T
// or SEED, so a looping layer shows no jump at its seam. Per-play variety comes from PLAY, which stays fixed.
import { defineShape } from '../core/define.ts';

export const hoodSash = defineShape({
  name: 'hood-sash',
  about:
    'A glass pane hanging from the lintel of an opening, with a bright rail on its lower edge, a glint that sweeps ' +
    'across it and the two tracks it slides in. c0 rail and tracks, c1 glint, c2 frame and tint. drop is how far it ' +
    'has come down, 0 to 1 of the opening height.',
  params: {
    /** Half width and half height of the opening, in quad coordinates. */
    hw: 0.83,
    hh: 0.67,
    /** How far the pane has come down: 0 is fully raised (nothing drawn), 1 reaches the bench. */
    drop: 0.55,
    /** Strength of the see-through tint; soft styles only. */
    tint: 1,
    /** Passes of the glint per period. Rounded to a whole number; 0 for none. */
    sweep: 1,
    /** Thickness of the rail, in quad coordinates. */
    rail: 0.05,
  },
  thin: 'rail',
  glsl: `
vec4 hoodOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 rgb = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(rgb, a);
}
vec4 shape(vec2 uv) {
  float hw = p_hw;
  float hh = p_hh;
  float drop = clamp(p_drop, 0.0, 1.0);
  float bottom = hh - 2.0 * hh * drop;
  float ph = hh - bottom;
  vec4 outc = vec4(0.0);
  // The two tracks the pane slides in: full height, just outside the opening.
  float tx = abs(abs(uv.x) - (hw + 0.035)) - 0.012;
  float trk = fillw(max(tx, abs(uv.y) - hh - 0.02), 0.03);
  outc = hoodOver(vec4(c0, trk), outc);
  if (ph < 0.006) return outc;
  vec2 cen = vec2(0.0, 0.5 * (hh + bottom));
  vec2 dd = abs(uv - cen) - vec2(hw, 0.5 * ph);
  float d = length(max(dd, 0.0)) + min(max(dd.x, dd.y), 0.0);
  // Glass: a faint tint in soft styles. Flat styles have no see-through paint, so they get the frame and the glint.
  float tint = fill(d) * clamp(EDGE, 0.0, 1.0) * 0.16 * p_tint;
  outc = hoodOver(vec4(c2, tint), outc);
  // Glint: a diagonal pair of bars that crosses the pane, clipped to it.
  float passes = floor(p_sweep + 0.5);
  float sd = (uv.x + uv.y) * 0.7071;
  float at = -1.4 + 2.8 * fract(U * passes);
  float t = sd - at;
  float bars = max(fillw(abs(t) - 0.05, 0.04), fillw(abs(t - 0.13) - 0.016, 0.03));
  float glint = bars * fill(d + 0.02) * step(0.5, passes);
  outc = hoodOver(vec4(c1, glint), outc);
  // Frame line round the pane, then the rail along its lower edge.
  float fr = stroke(d + 0.014, 0.014);
  outc = hoodOver(vec4(c2, fr), outc);
  float rh = min(p_rail, 0.45 * ph);
  float rd = max(abs(uv.x) - hw, abs(uv.y - (bottom + rh)) - rh);
  outc = hoodOver(vec4(inked(c0, rd), fill(rd)), outc);
  return outc;
}`,
});

export const hoodAir = defineShape({
  name: 'hood-air',
  about:
    'A sheet of air falling between the sash rail and the bench: lanes of bright dashes that stream downward over a ' +
    'faint pale body (soft styles). c0 body of each dash, c1 its leading end, c2 every other lane. span is the sheet ' +
    'height in quad coordinates, measured up from the bench.',
  params: {
    hw: 0.83,
    hh: 0.67,
    /** Height of the sheet above the bench, in quad coordinates. 0 draws nothing. */
    span: 0.6,
    /** Lanes across the opening. Rounded to a whole number. */
    lanes: 14,
    /** Half width of a lane, in quad coordinates. */
    lane: 0.016,
    /** Dash length as a share of its pitch. */
    dash: 0.4,
    /** Pitch of the dashes along a lane, in quad coordinates. */
    pitch: 0.5,
    /** Pitches the dashes travel per period. Rounded to a whole number; lanes move at this or one more. */
    flow: 3,
    /** Strength of the pale body behind the lanes; soft styles only. */
    body: 1,
  },
  thin: 'lane',
  glsl: `
vec4 shape(vec2 uv) {
  float yb = -p_hh;
  float yt = yb + max(p_span, 0.0);
  if (p_span <= 0.003) return vec4(0.0);
  // Inside the sheet: between the bench and its top, across the opening.
  float inside = fillw(max(uv.y - yt, max(yb - uv.y, abs(uv.x) - p_hw)), 0.03);
  float lanes = max(floor(p_lanes + 0.5), 1.0);
  float xx = clamp(uv.x / p_hw * 0.5 + 0.5, 0.0, 0.9999);
  float cell = floor(xx * lanes);
  float fx = fract(xx * lanes) - 0.5;
  float r1 = hash21(vec2(cell, floor(PLAY * 17.0)));
  float r2 = hash21(vec2(cell + 31.0, floor(PLAY * 17.0)));
  float cellw = 2.0 * p_hw / lanes;
  float m = floor(p_flow + 0.5) + floor(r2 * 2.0);
  float pitch = p_pitch;
  float ph = fract((uv.y + U * m * pitch) / pitch + r1);
  float dl = clamp(p_dash, 0.1, 0.9);
  float dy = (abs(ph - dl * 0.5) - dl * 0.5) * pitch;
  float dx = abs(fx) * cellw - p_lane;
  vec2 q = vec2(dx, dy);
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
  float a = fillw(d, 0.03) * inside;
  float head = smoothstep(dl, 0.0, ph);
  vec3 body = r1 > 0.5 ? c2 : c0;
  vec3 col = mix(body, c1, head);
  // A soft pale body so the lanes read as one sheet where a soft style can draw it.
  float soft = clamp(EDGE, 0.0, 1.0);
  float vf = smoothstep(yb, yb + 0.12, uv.y) * smoothstep(yt + 0.001, yt - 0.14, uv.y);
  float sheet = inside * soft * 0.11 * p_body * (0.55 + 0.45 * vf);
  float oa = a + sheet * (1.0 - a);
  vec3 rgb = (col * a + c0 * sheet * (1.0 - a)) / max(oa, 1e-4);
  return vec4(rgb, oa);
}`,
});

export const hoodSlot = defineShape({
  name: 'hood-slot',
  about:
    'A horizontal bar with a bright glint running along it, and optional slats: the bench edge or the exhaust slot ' +
    'of a hood. c0 bar, c1 glint, c2 slats. y is its height and len its half length, in quad coordinates; flow ' +
    'is the glint passes per period (negative runs toward the middle).',
  params: {
    y: -0.67,
    len: 0.85,
    thick: 0.03,
    /** Slats across the bar. Rounded to a whole number; 0 for none. */
    slats: 0,
    /** Glint passes per period, outward from the middle; negative runs inward. Rounded. */
    flow: 2,
    /** Width of the glint, as a share of the half length. */
    glint: 0.16,
    /** Strength of the light that gathers over the bar; soft styles only. */
    gather: 1,
  },
  thin: 'thick',
  glsl: `
vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(0.0, p_y);
  vec2 dd = abs(q) - vec2(p_len, p_thick);
  float d = length(max(dd, 0.0)) + min(max(dd.x, dd.y), 0.0);
  float body = fill(d);
  float passes = floor(p_flow + (p_flow < 0.0 ? -0.5 : 0.5));
  float run = abs(q.x) / max(p_len, 0.001);
  float g = fract(run - U * passes);
  float gl = smoothstep(p_glint, 0.0, g) * step(0.5, abs(passes));
  vec3 col = mix(c0, c1, gl);
  // Slats: short ticks across the bar, drawn in the accent.
  float n = floor(p_slats + 0.5);
  float tick = 0.0;
  if (n > 0.5) {
    float cw = 2.0 * p_len / n;
    float fx = (fract((q.x + p_len) / cw) - 0.5) * cw;
    float td = max(abs(fx) - 0.012, abs(q.y) - p_thick * 0.8);
    tick = fillw(td, 0.03) * body;
  }
  col = mix(col, c2, tick);
  // Light gathering above the bar, where the air goes: soft styles only.
  float halo1 = clamp(EDGE, 0.0, 1.0) * 0.32 * p_gather * halo(max(d, 0.0), p_thick * 2.0 + 0.07) * (1.0 - body);
  float a = body + halo1;
  vec3 rgbOut = d < 0.0 ? inked(col, d) : col;
  return vec4(rgbOut, clamp(a, 0.0, 1.0));
}`,
});
