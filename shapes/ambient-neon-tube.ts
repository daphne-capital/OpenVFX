// A row of glass neon letters that light one after another, and the pool of colour they spill on the ground: the
// shapes of ambient.americana. The quad is as wide as the whole sign, so one layer draws every letter.
import { defineShape } from '../core/define.ts';

/**
 * What every letter's clock tells, as GLSL shared by both shapes. `lit(i)` is how far letter i has struck and
 * bloomed: x the thin hot line (0 to 1, stuttering with p_flick until the tube catches), y the bloom into full colour
 * (0 to 1), both shimmering with the hum. Letter i strikes p_gap seconds after letter i - 1; the layer's time T is the
 * seconds since the first strike.
 */
const CLOCK = `vec2 lit(float i) {
  float s = T - i * p_gap;
  if (s <= 0.0) return vec2(0.0);
  float on = smoothstep(0.0, 0.18, s);
  float stutter = (s < 0.45 && fract(s * 9.0 + i * 0.37) < 0.4) ? 1.0 - p_flick : 1.0;
  float strike = s > 0.45 ? 1.0 : on * stutter;
  float x = clamp((s - 0.25) / 0.5, 0.0, 1.0);
  float bloom = 1.0 - (1.0 - x) * (1.0 - x) * (1.0 - x);
  float shimmer = 1.0 - 0.14 * p_hum * (0.5 + 0.5 * sin(T * 38.0 + i));
  return vec2(strike * shimmer, bloom);
}
float letterCell(float x) {
  return clamp(floor(x / p_pitch + 0.5 * p_count), 0.0, p_count - 1.0);
}
float letterX(float i) {
  return (i - 0.5 * (p_count - 1.0)) * p_pitch;
}`;

/**
 * The sign: p_count block letters (O I E L T N, in the order a sign might spell) p_pitch units apart, each a tube of
 * p_width (a share of the letter's half-height p_q, in units) with a halo p_spread wide. flip turns the row upside
 * down for its reflection in a wet pavement; wet breaks that reflection into streaks. hot is how far the thin line
 * burns toward white, 0 over a light backdrop where white would vanish.
 */
export const neonSign = defineShape({
  name: 'neon-sign',
  about: 'A row of block letters bent from glowing tube that strike one at a time: a thin hot line that blooms into a wide coloured tube with a halo.',
  params: { count: 6, pitch: 0.8, q: 0.85, gap: 0.2, flick: 0.6, hum: 0.5, width: 0.1, spread: 1, flip: 0, wet: 0, hot: 1 },
  glsl: `${CLOCK}
float seg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h);
}
// Distance to letter number g, in units of the letter's half-height.
float glyphDist(vec2 p, float g) {
  float X = 0.36;
  float Y = 0.62;
  if (g < 0.5) return abs(length(p / vec2(X, Y)) - 1.0) * X;
  if (g < 1.5) return min(seg(p, vec2(0.0, -Y), vec2(0.0, Y)), min(seg(p, vec2(-0.22, Y), vec2(0.22, Y)), seg(p, vec2(-0.22, -Y), vec2(0.22, -Y))));
  if (g < 2.5) return min(min(seg(p, vec2(-X, -Y), vec2(-X, Y)), seg(p, vec2(-X, Y), vec2(X, Y))), min(seg(p, vec2(-X, 0.0), vec2(0.22, 0.0)), seg(p, vec2(-X, -Y), vec2(X, -Y))));
  if (g < 3.5) return min(seg(p, vec2(-X, Y), vec2(-X, -Y)), seg(p, vec2(-X, -Y), vec2(X, -Y)));
  if (g < 4.5) return min(seg(p, vec2(-X, Y), vec2(X, Y)), seg(p, vec2(0.0, Y), vec2(0.0, -Y)));
  return min(min(seg(p, vec2(-X, -Y), vec2(-X, Y)), seg(p, vec2(-X, Y), vec2(X, -Y))), seg(p, vec2(X, -Y), vec2(X, Y)));
}
// Which letter stands at place i: E O T I L N O E.
float glyphAt(float i) {
  float v = i < 3.5 ? 2041.0 : 3502.0;
  float j = i < 3.5 ? i : i - 4.0;
  return mod(floor(v / pow(10.0, 3.0 - j)), 10.0);
}
vec4 shape(vec2 uv) {
  vec2 p = uv * SIZE;
  p.y *= 1.0 - 2.0 * p_flip;
  float i0 = letterCell(p.x);
  float w = max(p_width, PIXEL * 1.5);
  float a = 0.0;
  vec3 col = c0;
  float inkD = 1.0;
  for (int k = -1; k <= 1; k++) {
    float i = i0 + float(k);
    float ok = (i < 0.0 || i > p_count - 1.0) ? 0.0 : 1.0;
    vec2 st = lit(clamp(i, 0.0, p_count - 1.0));
    // A flat style has no see-through paint: a letter is lit or it is not.
    st.x = ok * mix(step(0.5, st.x), st.x, step(0.2, EDGE));
    vec2 lp = (p - vec2(letterX(i), 0.0)) / p_q;
    float d = glyphDist(lp, glyphAt(mod(i, 8.0)));
    float bw = w * 0.5 * mix(0.4, 1.0, st.y);
    float body = fill(d - bw);
    float core = fill(d - bw * 0.5);
    float h = EDGE * 0.9 * halo(max(d - bw, 0.0), 0.17 * p_spread) * st.y;
    float ai = max(body, h) * st.x;
    float m = mod(i, 3.0);
    vec3 base = m < 0.5 ? c0 : (m < 1.5 ? c1 : c2);
    vec3 ci = mix(base, vec3(1.0), 0.7 * p_hot * core * (1.0 - 0.6 * st.y));
    if (ai > a) { a = ai; col = ci; inkD = (d - bw) * 2.4; }
  }
  // A wet pavement breaks the reflection into rippled streaks.
  float streak = vnoise(vec2(uv.x * 9.0 + PLAY * 9.0, uv.y * 26.0));
  a *= 1.0 - p_wet * mix(1.0, 0.55, step(0.2, EDGE)) * mix(step(0.62, streak), smoothstep(0.45, 0.75, streak), step(0.2, EDGE));
  return vec4(inked(col, inkD), a);
}`,
  thin: 'width',
});

/**
 * The colour the letters spill onto the ground: a soft oval of light under each letter in soft-light styles, a
 * flat solid oval in flat ones, brightening as its letter blooms. p_wide and p_high are the oval's half-size in units.
 */
export const neonPool = defineShape({
  name: 'neon-pool',
  about: 'A row of ovals of coloured light on the ground, one under each letter of a neon sign, brightening as its letter lights.',
  params: { count: 6, pitch: 0.8, gap: 0.2, flick: 0.6, hum: 0.5, wide: 1.4, high: 0.7 },
  glsl: `${CLOCK}
vec4 shape(vec2 uv) {
  vec2 p = uv * SIZE;
  float i0 = letterCell(p.x);
  float a = 0.0;
  vec3 col = c0;
  for (int k = -1; k <= 1; k++) {
    float i = i0 + float(k);
    float ok = (i < 0.0 || i > p_count - 1.0) ? 0.0 : 1.0;
    float b = ok * lit(clamp(i, 0.0, p_count - 1.0)).y;
    b = mix(step(0.3, b), b, step(0.2, EDGE));
    vec2 q = (p - vec2(letterX(i), 0.0)) / vec2(p_wide, p_high);
    float r = length(q);
    float soft = pow(clamp(1.0 - r, 0.0, 1.0), 1.7) * 0.9;
    float solid = fill((r - 0.8) * p_high);
    float ai = mix(solid, soft, clamp(EDGE * 1.2, 0.0, 1.0)) * b;
    float m = mod(i, 3.0);
    if (ai > a) { a = ai; col = m < 0.5 ? c0 : (m < 1.5 ? c1 : c2); }
  }
  return vec4(col, a);
}`,
  thin: '',
});
