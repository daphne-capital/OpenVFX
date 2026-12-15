// Shapes for a growth chart on a wooden doorframe: the board with its grain, and a column of pencil ticks and
// handwritten labels. Sizes are in effect units, read through sx and sy (the quad's full half-size, so a shrinking quad shrinks what is on it); both quads are the same, so they line up.
import { defineShape } from '../core/define.ts';

/**
 * A wooden board standing on its end: c0 the wood, c1 the grain, c2 the rim. `age` 0 is pale new wood with faint grain,
 * 1 is old wood with thick dark grain; `grain` is how many grain lines run down it (0 for plain wood).
 */
export const woodBoard = defineShape({
  name: 'wood-board',
  about: 'A tall wooden board: c0 wood, c1 grain lines, c2 the rim. hw and hh are half its width and height in units; age darkens the grain.',
  params: { hw: 0.75, hh: 1.8, grain: 1, age: 0.4, corner: 0.08, sx: 0.81, sy: 1.8 },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = uv * vec2(p_sx, p_sy);
  vec2 e = abs(p) - (vec2(p_hw, p_hh) - p_corner);
  float du = length(max(e, 0.0)) + min(max(e.x, e.y), 0.0) - p_corner;
  float d = du / max(p_sx, p_sy);
  float px = PIXEL * p_sy;
  // Grain: wavy lines down the board, warped by noise so no two boards match.
  float warp = fbm(vec2(p.x * 2.0 + PLAY * 17.0, p.y * 0.35)) * 1.6 + 0.5 * sin(p.y * 1.3 + PLAY * 6.0);
  float gx = p.x * (3.0 + 5.0 * p_grain) + warp;
  float s = abs(fract(gx) - 0.5) * 2.0;
  float w = 0.1 + 0.2 * p_age;
  float line = (1.0 - smoothstep(w - 0.05, w + 0.05, s));
  line = EDGE < 0.2 ? step(s, w) : line;
  float vein = step(0.45, vnoise(vec2(p.x * 7.0 + PLAY * 9.0, p.y * 0.9)));
  line *= (0.45 + 0.55 * p_age) * (0.6 + 0.4 * vein) * step(0.001, p_grain);
  vec3 col = c0 * (1.0 - 0.25 * p_age);
  col = mix(col, c1, line);
  // The rim: a band just inside the edge.
  float rim = stroke(du + max(0.08, 1.5 * px), max(0.05, 1.0 * px));
  col = mix(col, c2, rim);
  return vec4(inked(col, d), fill(d));
}`,
});

/**
 * Pencil ticks climbing a board, one every `sp` units from y0, each drawn left to right as `reveal` passes it, the last
 * one thicker and in c1. With mode 1 it draws the small handwritten year beside each tick instead, in c2.
 */
export const tickColumn = defineShape({
  name: 'tick-column',
  about: 'n pencil ticks sp apart from y0, drawn as reveal goes 0..1 (c0, the newest in c1); mode 1 draws a scribbled year by each in c2.',
  params: { n: 6, sp: 0.5, y0: 0.4, cy: 1.8, sx: 0.81, sy: 1.8, x0: -0.63, len: 0.55, thick: 0.045, reveal: 1, mode: 0, lx: 0.02, ls: 0.15, ysc: 1 },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = uv * vec2(p_sx, p_sy) + vec2(0.0, p_cy);
  float px = PIXEL * p_sy;
  float fi = clamp(floor((p.y - p_y0) / p_sp + 0.5), 0.0, p_n - 1.0);
  float yi = p_y0 + fi * p_sp;
  float prog = clamp(p_reveal * p_n - fi, 0.0, 1.0);
  if (prog <= 0.0) return vec4(0.0);
  float last = step(p_n - 1.5, fi);
  float h1 = hash21(vec2(fi, floor(PLAY * 97.0)));
  float th = max(p_thick * (1.0 + 0.5 * last), 1.1 * px);
  float d;
  vec3 col;
  if (p_mode < 0.5) {
    float x1 = p_x0 + p_len * (0.9 + 0.2 * h1);
    float xe = p_x0 + (x1 - p_x0) * prog;
    vec2 q = vec2(p.x, p.y - yi - (h1 - 0.5) * 0.06 * (p.x - p_x0) / max(x1 - p_x0, 0.01));
    float tx = clamp(q.x, p_x0, xe);
    d = length(vec2(q.x - tx, q.y)) - th;
    col = mix(c0, c1, last);
  } else {
    float wr = clamp((prog - 0.6) / 0.4, 0.0, 1.0);
    if (wr <= 0.0) return vec4(0.0);
    d = 1.0;
    float tw = max(0.55 * p_thick, 1.0 * px);
    for (int k = 0; k < 4; k++) {
      float fk = float(k);
      float hk = hash21(vec2(fi * 4.0 + fk, floor(PLAY * 53.0)));
      float hh = (0.045 + 0.065 * hk) * wr * p_ysc;
      float cx = p_lx + fk * p_ls;
      float sl = (hk - 0.5) * 0.07;
      vec2 a = vec2(cx - sl, yi - hh);
      vec2 b = vec2(cx + sl, yi + hh);
      vec2 pa = p - a;
      vec2 ba = b - a;
      float t = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
      d = min(d, length(pa - ba * t) - tw);
    }
    col = c2;
  }
  float dn = d / max(p_sx, p_sy);
  return vec4(col, fillw(dn, 0.04));
}`,
});
