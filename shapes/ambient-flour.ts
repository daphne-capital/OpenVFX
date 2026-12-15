// Shapes for the flour dot grid: a swept stone, a grid of dots that land one after another, and two fingertips
// pinching. Colours come only from c0, c1 and c2 (the layer's colour roles).
import { defineShape } from '../core/define.ts';

/**
 * A swept stone slab: a rounded panel with broom streaks, wiped on from the left.
 * hw and hh are the panel's half-size in units; the quad's half-size must be at least the larger of them.
 * c0 is the stone, c1 the broom streaks and grain.
 */
export const sweptStone = defineShape({
  name: 'swept-stone',
  about: 'A rounded stone slab with broom streaks. c0 the stone, c1 the streaks. hw, hh in units; sweep 0..1 wipes it on from the left and clear 0..1 wipes it off again; marks is the streak count.',
  params: { hw: 1.2, hh: 1.2, sweep: 1, clear: 0, marks: 4, corner: 0.25, bend: 0.12 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE.x;
  vec2 b = vec2(p_hw, p_hh);
  float cr = min(p_corner, min(b.x, b.y) - 0.01);
  vec2 e = abs(q) - (b - cr);
  float dU = (length(max(e, 0.0)) + min(max(e.x, e.y), 0.0) - cr) / SIZE.x;
  // The wipe: a front that crosses the slab from the left, wavering like a broom's reach.
  float run = q.x / max(b.x, 0.01) * 0.5 + 0.5;
  float front = p_sweep * 1.2 - 0.1 + 0.05 * sin(q.y * 5.0 + 1.3);
  float away = p_clear * 1.25 - 0.1 + 0.05 * sin(q.y * 4.0 + 0.7);
  float wipe = step(run, front) * step(away, run);
  // Broom streaks: gently curved bands across the slab.
  float yy = q.y / max(b.y, 0.01) + p_bend * sin(q.x * 1.9 + PLAY * 6.283) * 2.0;
  float lines = abs(fract(yy * p_marks * 0.5 + 0.17) - 0.5);
  float streak = (1.0 - smoothstep(0.03, 0.09, lines)) * step(0.5, p_marks);
  float grain = vnoise(q * 11.0 + PLAY * 17.0);
  float mixc = clamp(streak * 0.55 + smoothstep(0.55, 0.85, grain) * 0.3, 0.0, 0.8);
  vec3 rgb = mix(c0 * 0.6, c1, mixc);
  return vec4(inked(rgb, dU), fill(dU) * wipe);
}`,
});

/**
 * A grid of flour dots that land one after another along a snaking path, row by row from the top.
 * Each dot lands exactly on its mark. c0 the flour, c1 the shadow under it, c2 the little ring as it lands.
 */
export const flourGrid = defineShape({
  name: 'flour-grid',
  about: 'A cols by rows grid of dots, gap units apart, landing in order as shown rises from 0 to cols*rows. c0 flour, c1 shadow, c2 landing ring; melt 1 shrinks them all away.',
  params: { cols: 5, rows: 5, gap: 0.5, dot: 0.12, shown: 0, melt: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float S = SIZE.x;
  vec2 q = uv * S;
  vec2 half_ = vec2(p_cols - 1.0, p_rows - 1.0) * 0.5;
  vec2 cell = clamp(floor(q / p_gap + half_ + 0.5), vec2(0.0), half_ * 2.0);
  vec2 ctr = (cell - half_) * p_gap;
  float r = p_rows - 1.0 - cell.y;
  float c = mod(r, 2.0) < 0.5 ? cell.x : p_cols - 1.0 - cell.x;
  float k = r * p_cols + c;
  float t = clamp(p_shown - k, 0.0, 1.0);
  float live = step(0.0001, t);
  // Lands with a little overshoot, then settles to its true size.
  float sz = t * (2.0 - t) * (1.0 + 2.0 * t * (1.0 - t));
  float rad = p_dot * sz * (1.0 - p_melt);
  vec2 d2 = q - ctr;
  float dDot = (length(d2) - rad) / S;
  float dShade = (length(d2 - vec2(0.022, -0.034)) - rad * 1.12) / S;
  float smallR = rad / S;
  float aDot = fillw(dDot, smallR * 2.0) * live;
  float aShade = fillw(dShade, smallR * 2.0) * live * 0.6;
  // A thin ring spreads from the dot as it lands.
  float ringW = 0.03 * (1.0 - t) * (1.0 - p_melt);
  float ringR = rad * 1.25 + 0.05 + 0.1 * t;
  float aRing = stroke((length(d2) - ringR) / S, ringW / S) * live * step(0.012, ringW) * step(t, 0.999);
  float ink = dDot * max(1.0, 0.1 / max(smallR, 1e-4));
  vec3 under = mix(c1, c2, aRing / (aRing + aShade + 1e-4));
  vec3 rgb = mix(under, inked(c0, ink), aDot);
  return vec4(rgb, max(aDot, max(aShade, aRing)));
}`,
});

/**
 * Two fingertips pinching, coming in from the upper right. The pinch point is the centre. open is how far apart the
 * tips are, in units. c0 the fingers, c1 the nail ends, c2 a grain of flour between the tips.
 */
export const pinchTips = defineShape({
  name: 'pinch-tips',
  about: 'Thumb and forefinger coming from the upper right, meeting at the centre. c0 fingers, c1 tips, c2 the grain between them; open is the gap between the tips in units; reach is how long the fingers are.',
  params: { open: 0.2, reach: 0.7, thick: 0.1 },
  glsl: `float sdSeg(vec2 p, vec2 a, vec2 b, float ra, float rb, out float h) {
  vec2 pa = p - a, ba = b - a;
  h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h) - mix(ra, rb, h);
}
vec4 shape(vec2 uv) {
  float S = SIZE.x;
  vec2 q = uv * S;
  // Turn so the fingers come from the upper right.
  q = rot2(0.6) * q;
  float o = p_open * 0.5;
  float th = p_thick;
  float h1, h2;
  float d1 = sdSeg(q, vec2(p_reach, o + 0.28 * p_reach), vec2(0.0, o + th * 0.6), th * 1.1, th * 0.6, h1);
  float d2 = sdSeg(q, vec2(p_reach, -o - 0.18 * p_reach), vec2(0.0, -o - th * 0.6), th * 1.0, th * 0.55, h2);
  float d = min(d1, d2);
  float hh = d1 < d2 ? h1 : h2;
  float duv = d / S;
  float tip = smoothstep(0.8, 0.9, hh);
  float grain = fillw((length(q) - 0.045 * step(0.02, p_open)) / S, 0.1);
  float inkD = duv * max(1.0, 0.1 / max(th / S, 1e-4));
  vec3 body = mix(c0, c1, tip);
  float aFing = fillw(duv, 0.2);
  vec3 rgb = mix(inked(body, inkD), c2, grain * (1.0 - aFing));
  return vec4(rgb, max(aFing, grain));
}`,
});
