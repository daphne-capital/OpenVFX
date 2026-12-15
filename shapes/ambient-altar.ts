// A framed photograph behind glass, lit from below.
import { defineShape } from '../core/define.ts';

/**
 * A framed portrait seen square on, in a quad drawn square: a gold frame (c1) round a photograph whose paper is c0
 * and whose figure (head and shoulders) is c2, behind glass. Candle light comes from below and climbs: `lit` is how
 * far up the photograph it has reached (0 none, 1 the whole of it), `glow` how strong it is, `tint` how much of the
 * glass takes its colour (a wash of c0 over the picture) and `glare` how strong the sweep of reflection across it is.
 * In the dark the picture is nearly black, so only the lit part stands out. Flat styles take the light in bands.
 */
export const altarPortrait = defineShape({
  name: 'altar-portrait',
  about: 'A framed photograph behind glass, lit from below to a height `lit`, with a tint on the glass and a sweeping reflection.',
  params: { lit: 1, glow: 1, tint: 0.4, glare: 0.5, sweep: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 hb = vec2(0.62, 0.8);
  vec2 q = abs(uv) - hb;
  float dOut = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
  vec2 qi = abs(uv) - (hb - vec2(0.075));
  float dIn = length(max(qi, 0.0)) + min(max(qi.x, qi.y), 0.0);

  // How high up the photograph this is, 0 at the frame's foot and 1 at its head.
  float v = clamp((uv.y + hb.y) / (2.0 * hb.y), 0.0, 1.0);
  float reach = max(p_lit, 0.02);
  float b = pow(clamp(1.0 - v / reach, 0.0, 1.0), 1.2) * p_glow;
  float bands = 1.0 - smoothstep(0.1, 0.3, EDGE);
  b = mix(b, floor(b * 4.0 + 0.5) / 4.0, bands);
  b = clamp(b, 0.0, 1.0);

  // The figure: a head and a pair of shoulders, a little off the middle of the picture.
  float dHead = length((uv - vec2(0.0, 0.14)) * vec2(1.0, 0.92)) - 0.19;
  float dBody = length((uv - vec2(0.0, -0.4)) * vec2(0.8, 1.0)) - 0.36;
  float figure = fill(min(dHead, dBody));

  vec3 dark = c0 * 0.07;
  vec3 paper = mix(dark, c0 * 0.9, b);
  vec3 person = mix(dark * 0.5, c2 * 0.4, b * 0.9);
  vec3 col = mix(paper, person, figure);
  // Glass: a wash of the candle colour that is strongest where the light is, and a sweep of reflection.
  col += c0 * p_tint * 0.5 * b * (0.6 + 0.4 * v);
  float diag = uv.x * 0.75 + uv.y * 0.5 - (p_sweep * 2.6 - 1.3);
  float streak = exp(-diag * diag * 60.0) * b * p_glare;
  streak = mix(streak, step(0.35, streak) * 0.6, bands);
  col += mix(c0, vec3(1.0), 0.5) * streak;

  float warm = 0.25 + 0.75 * b;
  vec3 frame = c1 * warm * (0.8 + 0.4 * (1.0 - smoothstep(0.0, 0.14, abs(dIn + 0.0) )) );
  float inside = fill(dIn);
  vec3 rgb = mix(frame, col, inside);
  return vec4(inked(rgb, dOut), fill(dOut));
}`,
});
