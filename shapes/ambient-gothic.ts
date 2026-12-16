// Shapes for the ivy-through-the-hall scene: a slanted pool of moonlight cut into panes, patched over by leaves one
// after another until only a few round coins of light are left, and the jagged crack the ivy comes through.
import { defineShape } from '../core/define.ts';

/**
 * A slanted pool of window light on the floor, in two modes. Mode 0 draws the pool: a parallelogram cut into panes by
 * bars, shaded by leaf patches that grow over it as `cover` rises 0 to 1 (c0 the light, c1 its cooler edge, c2 the
 * green of light that comes through a leaf). Mode 1 draws only the coins: the cells that the leaves leave a round hole
 * in, shrinking from the whole cell to a small disc as `cover` rises (c0 the coin, c1 its hot middle, c2 its rim).
 * `w` and `h` are the pool's half-size as shares of the quad, `slant` how far the pool leans per unit of height,
 * `coins` how many of its twelve cells keep a coin, `flat` 1 for a style with no see-through paint.
 */
export const moonPool = defineShape({
  name: 'moon-pool',
  about: 'A slanted pane-cut pool of light that leaves patch over until round coins of light are left (mode 1 draws the coins).',
  params: { mode: 0, w: 0.48, h: 0.58, slant: 0.4, cover: 0, coins: 4, coinR: 0.07, bars: 1, flat: 0, gain: 1 },
  thin: '',
  glsl: `float sdRound(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec2 turned(vec2 p, float a) {
  float c = cos(a);
  float s = sin(a);
  return vec2(c * p.x - s * p.y, s * p.x + c * p.y);
}
vec4 shape(vec2 uv) {
  vec2 hs = vec2(p_w, p_h);
  vec2 q = vec2(uv.x - p_slant * uv.y, uv.y);
  vec2 cs = vec2(hs.x * 0.5, hs.y * 0.6666667);
  float play = floor(PLAY * 12.0);
  float cover = p_cover;
  // The cell grid, four across and three down. Each cell has a leaf patch that grows over it.
  vec2 g = (q + hs) / cs;
  vec2 ia = floor(g);
  vec2 ib = floor(g + 0.5);
  vec2 ja = vec2(hash21(ia + 3.1), hash21(ia + 7.7)) - 0.5;
  vec2 ca = (ia + 0.5) * cs - hs + ja * cs * 0.22;
  if (p_mode > 0.5) {
    // Up to 8 round coins of light in distinct cells of the 4x3 grid, computed over all active coins so none clip at cell walls.
    float soft = step(0.2, EDGE);
    float close = smoothstep(0.45, 0.95, cover);
    float radSoft = mix(min(cs.x, cs.y) * 0.44, p_coinR, close);
    float radFlat = p_coinR * smoothstep(0.25, 0.72, cover);
    float rad = mix(radFlat, radSoft, soft);
    float d = 10.0;
    for (int i = 0; i < 8; i++) {
      float fi = float(i);
      if (fi < p_coins - 0.5) {
        float idx = mod(fi * 5.0 + play, 12.0);
        vec2 cell = vec2(mod(idx, 4.0), floor(idx / 4.0));
        vec2 jc = vec2(hash21(cell + 3.1), hash21(cell + 7.7)) - 0.5;
        vec2 cc = (cell + 0.5) * cs - hs + jc * cs * 0.22;
        vec2 at = vec2(cc.x + p_slant * cc.y, cc.y);
        d = min(d, length(uv - at) - rad);
      }
    }
    float r = clamp((d + rad) / max(rad, 1e-4), 0.0, 1.0);
    vec3 body = mix(c1, c0, smoothstep(0.0, 0.8, r));
    body = mix(body, c2, smoothstep(0.65, 0.95, r));
    float shown = smoothstep(0.25, 0.7, cover);
    float aFlat = fill(d) * step(0.26, cover);
    float aSoft = fill(d) * shown + EDGE * 0.5 * halo(max(d, 0.0), 0.055) * shown * close;
    return vec4(inked(body, d), mix(aFlat, aSoft, soft));
  }
  float dPool = sdRound(q, hs, 0.025);
  // Window bars: two upright and one across, dark gaps in the light.
  float bar = min(min(abs(q.x - hs.x * 0.34), abs(q.x + hs.x * 0.34)) - 0.012 * p_bars, abs(q.y - hs.y * 0.08) - 0.011 * p_bars);
  float lit = fillw(dPool, 0.05) * (1.0 - p_bars * fillw(bar, 0.02));
  // Leaf patches: a rounded square tilted a little in each cell, in two grids half a cell apart so the corners close.
  float ga = smoothstep(0.0, 0.4, cover - hash21(ia + 1.3) * 0.55);
  vec2 pa = turned(q - ca, (hash21(ia + 5.2) - 0.5) * 0.7);
  float da = sdRound(pa, cs * 0.5 * (1.12 * ga), cs.x * 0.16 * ga);
  float sa = fillw(da, 0.05) * step(0.01, ga);
  vec2 jb = vec2(hash21(ib + 9.1), hash21(ib + 2.4)) - 0.5;
  vec2 cb = ib * cs - hs + jb * cs * 0.18;
  float gb = smoothstep(0.0, 0.4, cover - (0.2 + hash21(ib + 4.4) * 0.45));
  vec2 pb = turned(q - cb, (hash21(ib + 8.8) - 0.5) * 0.7);
  float db = sdRound(pb, cs * 0.5 * (1.12 * gb), cs.x * 0.16 * gb);
  float sb = fillw(db, 0.05) * step(0.01, gb);
  float shade = max(sa, sb);
  // A little leaf-lit tint shows through each patch where the pool is, only on a soft style.
  float tint = shade * lit * 0.12 * step(0.2, EDGE);
  // Light is stronger toward the window end (top), fading smoothly across the floor panes.
  float ny = clamp((q.y + hs.y) / max(2.0 * hs.y, 1e-4), 0.0, 1.0);
  float nx = clamp((q.x + hs.x) / max(2.0 * hs.x, 1e-4), 0.0, 1.0);
  float lean = mix(1.0, 0.68 + 0.32 * ny, step(0.2, EDGE));
  float level = mix(1.0, 0.64, step(0.2, EDGE)) * p_gain * lean;
  float a = lit * (1.0 - shade);
  float alpha = (a + tint) * level;
  // Smooth moonlight gradient across the panes: bright c0 near the skylight, c1 through the middle, c2 toward the floor.
  float paneCol = step(-hs.x * 0.34, q.x) + step(hs.x * 0.34, q.x);
  float paneRow = step(hs.y * 0.08, q.y);
  float paneShift = (paneCol * 0.08 - 0.08) + (1.0 - paneRow) * 0.1;
  float grad = clamp((1.0 - ny) * 0.78 + nx * 0.22 + paneShift, 0.0, 1.0);
  vec3 rgb = mix(c0, c1, smoothstep(0.05, 0.55, grad));
  rgb = mix(rgb, c2, smoothstep(0.45, 0.95, grad));
  rgb = mix(rgb, c2, tint / max(a + tint, 1e-4));
  return vec4(inked(rgb, dPool), clamp(alpha, 0.0, 1.0));
}`,
});

/**
 * A jagged crack running down the quad from its top, with a short branch: c0 the bright edge of the glass, c1 the
 * glow it lets through. `width` is its half-width as a share of the quad, `open` how far down it has split.
 */
export const glassCrack = defineShape({
  name: 'glass-crack',
  about: 'A jagged crack running down from the top of the quad with a short branch, lit from behind.',
  params: { width: 0.035, open: 1, jag: 1 },
  glsl: `float zig(float y, float seed) {
  float a = abs(fract(y * 2.2 + seed) - 0.5) * 2.0;
  float b = abs(fract(y * 5.3 + seed * 2.7) - 0.5) * 2.0;
  return (a - 0.5) * 0.14 + (b - 0.5) * 0.05;
}
vec4 shape(vec2 uv) {
  float seed = PLAY * 3.0;
  float top = 0.62;
  float end = top - 1.3 * p_open;
  float x = uv.x - zig(uv.y, seed) * p_jag;
  float wid = p_width * (0.45 + 0.55 * smoothstep(end, end + 0.9, uv.y));
  float d = (abs(x) - wid) * 0.8;
  d = max(d, max(uv.y - top, end - uv.y));
  // A branch leaves the crack part way down and runs off to one side.
  float by = top - 0.45;
  vec2 bq = uv - vec2(zig(by, seed) * p_jag, by);
  float dir = mix(-1.0, 1.0, step(0.5, fract(PLAY * 7.0)));
  float bl = (0.5 * p_open - 0.12) * 0.9;
  float bx = bq.x * dir;
  float bz = bx * -0.55 - bq.y + (abs(fract(bx * 6.0) - 0.5) - 0.25) * 0.06 * p_jag;
  float db = (abs(bz) - wid * 0.7) * 0.8;
  db = max(db, max(-bx, bx - max(bl, 0.001)));
  d = min(d, db);
  float a = max(fillw(d, 0.04), step(0.2, EDGE) * EDGE * 0.5 * halo(max(d, 0.0), min(p_width * 2.0, 0.1) + 0.02));
  return vec4(mix(c1, c0, step(d, 0.0)), a);
}`,
});
