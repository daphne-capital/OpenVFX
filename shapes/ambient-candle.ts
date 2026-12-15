// Votive candles drawn a whole row at a time: flames that lean in a draft, stubs of wax and their pools of light.
// One quad draws every candle of the row, so a long row costs one draw item, not one for each candle.
import { defineShape } from '../core/define.ts';

/*
 * A row of `n` candles, `gap` units apart and centred on the quad. The quad is `wq` units from its centre to its side,
 * and each cell's own picture is worked out in units, so the row's size never changes how soft or how inked an edge is.
 */

/**
 * A row of candle flames, each a teardrop standing on its wick. At layer time U every flame leans by `lean` (0 upright,
 * 1 pushed as far as a door-slam breeze does) from U = 0.1 to 0.17 together, and straightens one by one: the first
 * flame at `0.4`, the last `spread` of the layer's time later, with a small wobble as each one settles. `flicker` is how
 * much each sways by itself, in whole turns of the layer's time so a looping layer closes exactly. The flame is `h`
 * units tall about the centre of the quad; its hot centre is `c1`, the body `c0` and the fine tip `c2`.
 */
export const flameRow = defineShape({
  name: 'ambient-flame-row',
  about: 'A row of small candle flames that lean together in a draft and straighten one by one.',
  params: { n: 6, gap: 1.1, wq: 4, h: 1, lean: 0, flicker: 1, spread: 0.25, width: 0.3, bloom: 1 },
  thin: 'width',
  glsl: `float bendAt(float u, float s) {
  if (u < 0.1) return 0.0;
  if (u < 0.17) return (u - 0.1) / 0.07;
  if (u < s) return 1.0;
  if (u < s + 0.05) return mix(1.0, -0.18, (u - s) / 0.05);
  if (u < s + 0.1) return mix(-0.18, 0.06, (u - s - 0.05) / 0.05);
  if (u < s + 0.14) return mix(0.06, 0.0, (u - s - 0.1) / 0.04);
  return 0.0;
}
vec4 flameAt(vec2 f, float i) {
  float turn = 6.2831853;
  float phase = i * 1.9;
  float s = 0.4 + p_spread * (p_n > 1.0 ? i / (p_n - 1.0) : 0.0);
  float lean = p_lean * bendAt(U, s);
  float flutter = p_flicker * (0.5 * sin(turn * (U * 4.0) + phase) + 0.3 * sin(turn * (U * 7.0) + phase * 2.3));
  float hgt = 1.0 + 0.05 * flutter;
  float hh = (f.y + 0.75) / (1.6 * hgt);
  float t = clamp(hh, 0.0, 1.0);
  float cx = (0.5 * lean + 0.11 * flutter) * t * t;
  float w = p_width * pow(sin(3.14159265 * pow(t, 0.7)), 0.8) * (1.0 - 0.25 * t);
  float dx = abs(f.x - cx);
  float d = max(dx - w, max(-hh, hh - 1.0) * 1.6);
  float inner = clamp(1.0 - dx / max(w, 0.001), 0.0, 1.0);
  float heat = inner * (1.0 - 0.55 * t);
  vec3 rgb = mix(c0, c1, smoothstep(0.15, 0.85, heat));
  rgb = mix(rgb, c2, t * t * 0.55);
  float body = fill(d);
  float bloom = EDGE * 0.5 * p_bloom * halo(max(d, 0.0), 0.28) * (1.0 - smoothstep(0.65, 1.0, length(f)));
  return vec4(inked(rgb, d), max(body, bloom));
}
vec4 shape(vec2 uv) {
  float xu = uv.x * p_wq;
  float cell = floor(xu / p_gap + 0.5 * p_n);
  vec4 acc = vec4(0.0);
  for (int k = 0; k < 2; k++) {
    float i = cell - float(k);
    float on = step(0.0, i) * step(i, p_n - 1.0);
    float cxu = (i - 0.5 * (p_n - 1.0)) * p_gap;
    vec4 c = flameAt(vec2((xu - cxu) / (0.75 * p_h), uv.y), i);
    c.a *= on;
    acc = vec4(mix(acc.rgb, c.rgb, c.a / max(c.a + acc.a, 0.0001)), max(acc.a, c.a));
  }
  return acc;
}`,
});

/**
 * A row of wax stubs, each a rounded block `hq` units tall and 0.2 wide, shaded on one side (`c1`), warm from the flame
 * above it (`c2`) and cream in the light (`c0`). The quad's height is the stub's.
 */
export const waxRow = defineShape({
  name: 'ambient-wax-row',
  about: 'A row of short rounded candles of wax, lit warm at the top where each flame sits.',
  params: { n: 6, gap: 1.1, wq: 4, hq: 0.4, round: 0.35, warm: 0.6 },
  glsl: `vec4 shape(vec2 uv) {
  float xu = uv.x * p_wq;
  float cell = floor(xu / p_gap + 0.5 * p_n);
  float on = step(0.0, cell) * step(cell, p_n - 1.0);
  float cxu = (cell - 0.5 * (p_n - 1.0)) * p_gap;
  vec2 f = vec2((xu - cxu) / 0.2, uv.y);
  vec2 q = abs(f) - vec2(0.85, 0.9) + p_round;
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - p_round;
  float side = smoothstep(-0.8, 0.8, -f.x);
  vec3 rgb = mix(c1, c0, 0.25 + 0.75 * side);
  rgb = mix(rgb, c2, p_warm * smoothstep(0.1, 1.0, f.y));
  return vec4(inked(rgb, d), fill(d) * on);
}`,
});

/**
 * A row of pools of warm light, one round glow `r` units across at the height `at` above the quad's centre for every
 * candle, joining where they overlap. `c0` is the edge and `c1` the middle.
 */
export const glowRow = defineShape({
  name: 'ambient-glow-row',
  about: 'A row of soft round pools of light, one over every candle, that merge where they meet.',
  params: { n: 6, gap: 1.1, wq: 4, hq: 1, r: 1.1, power: 1.8 },
  glsl: `vec4 shape(vec2 uv) {
  float xu = uv.x * p_wq;
  float yu = uv.y * p_hq;
  float cell = floor(xu / p_gap + 0.5 * p_n);
  float clear = 1.0;
  float hot = 0.0;
  for (int k = -2; k <= 2; k++) {
    float i = cell + float(k);
    float on = step(0.0, i) * step(i, p_n - 1.0);
    float cxu = (i - 0.5 * (p_n - 1.0)) * p_gap;
    float x = clamp(1.0 - length(vec2(xu - cxu, yu)) / p_r, 0.0, 1.0);
    float a = pow(x, p_power) * on * (0.88 + 0.12 * sin(6.2831853 * 3.0 * U + i * 1.7));
    clear *= 1.0 - a;
    hot = max(hot, x * x * on);
  }
  return vec4(mix(c0, c1, hot), 1.0 - clear);
}`,
});
