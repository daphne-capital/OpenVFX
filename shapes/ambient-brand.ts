// Shapes for burnt marks pressed into a flat surface: a char ring that follows the grain, and the engraved face of
// the thing that made it. Both are drawn in the quad's own units: the effect makes the quad wider than it is high to
// give the board's grain, so the shapes stay plain circles in uv.
import { defineShape } from '../core/define.ts';

/**
 * A ring of char on a board. The band runs between two radii (`inner`, `outer`), its outer edge frays into fingers
 * along the grain (the x direction), and streaks of darker char run through it parallel to the grain. `depth` is how
 * deep the char bites: c1 (a light scorch) to c0 (deep char). `heat` lays the hot colour c2 over it while it is fresh.
 */
export const charRing = defineShape({
  name: 'char-ring',
  about: 'A band of char on wood: frayed along the grain, deepening from c1 to c0, with a hot c2 glow while fresh.',
  params: { inner: 0.5, outer: 0.7, depth: 0.7, grain: 0.7, heat: 0, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float seedy = PLAY * 17.0;
  // Streaks of the grain: constant along x, quick across it.
  float streak = vnoise(vec2(uv.x * 1.3 + seedy, uv.y * 13.0 + seedy * 0.7));
  float fine = vnoise(vec2(uv.x * 2.0 + seedy, uv.y * 31.0));
  // The char creeps further along a streak than across it.
  float fray = ((streak - 0.5) * 0.16 + (fine - 0.5) * 0.05) * p_grain;
  float outer = p_outer + fray * smoothstep(p_inner, p_outer, p_outer);
  float dOut = r - outer;
  float dIn = p_inner - r;
  float d = max(dOut, dIn);
  float band = clamp((r - p_inner) / max(outer - p_inner, 0.02), 0.0, 1.0);
  // Deeper char in the streaks, and toward the middle of the band where the heat sat longest.
  float rows = smoothstep(0.35, 0.8, streak) * p_grain;
  float deep = clamp(p_depth * (0.65 + 0.5 * rows) * (1.0 - 0.45 * band * band) + 0.15 * (streak - 0.5) * p_grain, 0.0, 1.0);
  vec3 col = mix(c1, c0, deep);
  float hot = clamp(p_heat * (1.0 - 0.55 * band) * (0.8 + 0.4 * (1.0 - streak)), 0.0, 1.0);
  col = mix(col, c2, hot);
  // A soft scorch past the edge where the surface is simply warm: soft themes only.
  float halo1 = EDGE * 0.4 * p_bloom * halo(max(dOut, 0.0), 0.1) * step(p_inner, r);
  float a = max(fill(d), halo1);
  return vec4(inked(col, d), a);
}`,
});

/**
 * The engraved face of a coin: a rim, a ring of pips, an inner ring and a star in the middle. It draws c0 lines, and
 * the centre star in c1, over nothing, so it reads as a mark in the surface or as the relief on the coin itself.
 */
export const coinFace = defineShape({
  name: 'coin-face',
  about: 'A coin face: rim, a ring of pips, an inner ring and a star. Lines in c0, the star in c1.',
  params: { radius: 0.6, line: 0.03, pips: 12, points: 5, turn: 0 },
  thin: 'line',
  glsl: `vec4 shape(vec2 uv) {
  float w = max(p_line, 1.3 * PIXEL);
  float r = length(uv);
  float a = atan(uv.y, uv.x) - p_turn;
  float dRim = abs(r - p_radius) - w;
  float dIn = abs(r - p_radius * 0.72) - w * 0.7;
  // Pips between the rim and the inner ring.
  float cell = 6.2831853 / max(p_pips, 1.0);
  float k = floor(a / cell + 0.5);
  float ca = k * cell + p_turn;
  vec2 pc = p_radius * 0.86 * vec2(cos(ca), sin(ca));
  float dPip = length(uv - pc) - w * 1.1;
  // A star in the middle: the radius swings between a point and a notch.
  float n = max(p_points, 3.0);
  float sw = pow(abs(cos(n * a * 0.5)), 1.6);
  float starR = p_radius * 0.5 * mix(0.38, 1.0, sw);
  float dStar = r - starR;
  float dLines = min(min(dRim, dIn), dPip);
  float line = fill(dLines);
  float star = fill(dStar);
  float cover = max(line, star);
  vec3 col = mix(c0, c1, step(line, star) * star);
  return vec4(col, cover);
}`,
});
