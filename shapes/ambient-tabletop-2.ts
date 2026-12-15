// Shapes for the tabletop effect: a six-sided die seen face-on, and a rounded pad for a felt mat or a shadow.
import { defineShape } from '../core/define.ts';

/**
 * A die face: a rounded square with a rim and pips for the face number 1 to 6. `face` is rounded to a whole number.
 * c0 is the body, c1 the pips and c2 the rim. `glint` (0 to 1) lights the pips up and brightens the body a little.
 * `half` is the square's half-size and `round` its corner radius, both as shares of the quad's half-size.
 */
export const dieFace = defineShape({
  name: 'die-face',
  about: 'A die seen face-on: c0 body, c1 pips, c2 rim. face 1 to 6 picks the pips; glint 0 to 1 lights them.',
  params: { face: 1, half: 0.86, round: 0.22, pip: 1, glint: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv);
  float r = p_round * p_half;
  vec2 w = q - vec2(p_half - r);
  float d = length(max(w, 0.0)) + min(max(w.x, w.y), 0.0) - r;
  float n = floor(p_face + 0.5);
  float s = p_half * 0.5;
  float rp = p_half * 0.15 * p_pip;
  float pd = 1e3;
  if (mod(n, 2.0) > 0.5) pd = min(pd, length(uv) - rp);
  if (n > 1.5) pd = min(pd, min(length(uv - vec2(-s, s)) - rp, length(uv - vec2(s, -s)) - rp));
  if (n > 3.5) pd = min(pd, min(length(uv - vec2(s, s)) - rp, length(uv + vec2(s, s)) - rp));
  if (n > 5.5) pd = min(pd, min(length(uv - vec2(-s, 0.0)) - rp, length(uv - vec2(s, 0.0)) - rp));
  float rim = 1.0 - smoothstep(0.0, p_half * 0.36, -d);
  float lean = clamp((uv.x - uv.y) / (2.0 * p_half) + 0.5, 0.0, 1.0);
  vec3 col = mix(c0, c2, 0.7 * smoothstep(0.25, 0.9, lean));
  col = mix(col, c2, rim * 0.9);
  col = mix(col, c1, p_glint * 0.22);
  float lit = p_glint * EDGE * halo(max(pd, 0.0), p_half * 0.16);
  col = mix(col, c1, lit * 0.55);
  col = mix(col, c1, fillw(pd, 0.16));
  return vec4(inked(col, d), fill(d));
}`,
});

/**
 * A rounded rectangle: c0 fill, c1 trim along the edge and a little grain of c1 across it. `round` is the corner
 * radius and `trim` the width of the trim, as shares of the quad's half-size; `soft` blurs a halo past the edge in
 * styles with soft light (a shadow), `grain` speckles the fill with c1 (felt).
 */
export const roundPad = defineShape({
  name: 'round-pad',
  about: 'A rounded rectangle: c0 fill, c1 trim and grain. round, trim, soft and grain are shares of the quad.',
  params: { round: 0.2, trim: 0, soft: 0, grain: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = clamp(p_round, 0.02, 0.95);
  vec2 w = abs(uv) - vec2(0.95 - r);
  float d = length(max(w, 0.0)) + min(max(w.x, w.y), 0.0) - r;
  float g = vnoise(uv * SIZE * 7.0 + PLAY * 13.0);
  float edge = 1.0 - smoothstep(0.0, max(p_trim, 0.001), -d);
  vec3 col = mix(c0, c1, max(edge * step(0.001, p_trim), p_grain * step(0.62, g)));
  float a = max(fill(d), EDGE * p_soft * halo(max(d, 0.0), 0.35));
  return vec4(inked(col, d), a);
}`,
});
