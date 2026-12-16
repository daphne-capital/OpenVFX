// Shapes for stone inlay: a polished marble tile, and the petal cut into it.
import { defineShape } from '../core/define.ts';

/**
 * A square of marble with a pietra dura inlaid border, corner lozenges and fine veins, filling most of its quad.
 * c0 is the marble face, c1 its inlaid border and veins, and c2 its inner accent trim and warm tint.
 * `veins` is how strongly the veins show (0 none).
 */
export const marbleTile = defineShape({
  name: 'marble-tile',
  about: 'A rounded marble tile with an inlaid border, corner lozenges and veins: c0 the stone, c1 the border and veins, c2 the accent trim and tint.',
  params: { veins: 1, round: 0.14 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv) - vec2(0.86 - p_round);
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - p_round;
  float aa = max(EDGE * 0.018, 0.004);
  float n = fbm(uv * 2.6 + vec2(PLAY * 7.0, 3.0));
  float vein = 1.0 - smoothstep(0.0, 0.042, abs(n - 0.5));
  float soft = 0.5 + 0.5 * fbm(uv * 4.5 + 11.0);
  vec3 stone = mix(c0, c2, 0.22 + 0.16 * soft);
  vec3 col = mix(stone, c1, clamp(vein * p_veins, 0.0, 1.0) * (0.62 + 0.38 * soft));
  float outerBand = 1.0 - smoothstep(0.045 - aa, 0.045 + aa, abs(-d - 0.105));
  float innerTrim = 1.0 - smoothstep(0.022 - aa, 0.022 + aa, abs(-d - 0.195));
  vec2 cp = abs(uv) - vec2(0.55);
  float corner = 1.0 - smoothstep(-aa, aa, abs(cp.x) + abs(cp.y) - 0.095);
  col = mix(col, c1, outerBand * 0.88);
  col = mix(col, c2, clamp(innerTrim + corner, 0.0, 1.0) * 0.9);
  return vec4(inked(col, d), fillw(d, 0.3));
}`,
});

/**
 * A petal-shaped inlay seen from above, pointed at both ends and drawn in one of four ways by mode. 0 the hollow cut
 * for it: an empty recess, darker toward its upper-left wall (c0). 1 the stone: banded jasper (c0 its body, c1 its dark
 * bands, c2 its highlights), with a gloss streak at sweep once flush is above 0. 2 the hairline seam round the
 * stone, with a glint of c0 travelling round it at sweep (lit 0 for none). 3 a plain soft shadow of the shape (c0).
 * grow widens the hollow past the stone by the seam, in the quad's own units.
 */
export const petalInlay = defineShape({
  name: 'petal-inlay',
  about: 'A petal-shaped inlay: mode 0 the empty hollow, 1 the banded stone with a gloss streak, 2 the hairline seam with a travelling glint, 3 a shadow.',
  params: { mode: 1, grow: 0.04, sweep: 0, lit: 0, flush: 0, grain: 3 },
  glsl: `float petal(vec2 p) {
  float d1 = length(p - vec2(-0.55, -0.05)) - 0.95;
  float d2 = length(p - vec2(0.42, -0.05)) - 0.88;
  return max(d1, d2);
}
vec4 shape(vec2 uv) {
  vec2 p = uv * 1.12;
  float d = petal(p);
  float dh = d - p_grow;
  if (p_mode < 0.5) {
    float wall = smoothstep(0.0, 0.3, -dh);
    float side = 0.5 + 0.5 * dot(normalize(p + vec2(0.001)), vec2(0.6, -0.8));
    vec3 col = c0 * mix(0.1, 0.34, wall * (0.5 + 0.5 * side));
    return vec4(inked(col, dh), fill(dh));
  }
  if (p_mode > 2.5) {
    float s = 1.0 - smoothstep(-0.32, 0.08, d);
    return vec4(c0, mix(fill(d), s * 0.65, step(0.2, EDGE)));
  }
  if (p_mode > 1.5) {
    float a = atan(p.y, p.x) * 0.15915494 + 0.5;
    float da1 = fract(a - p_sweep + 0.5) - 0.5;
    float da2 = fract(a - p_sweep + 1.0) - 0.5;
    float g1 = exp(-(da1 * da1) * 30.0);
    float g2 = exp(-(da2 * da2) * 30.0);
    float g = max(g1, 0.75 * g2) * p_lit;
    float coreDot = max(exp(-(da1 * da1) * 120.0), 0.75 * exp(-(da2 * da2) * 120.0)) * p_lit;
    float lw = max(p_grow * 0.65, 0.035) * (1.0 + mix(1.35 * g, 0.45 * g, step(0.2, EDGE)));
    float dist = abs(d - p_grow * 0.45);
    float line = dist - lw;
    float edgeMask = fillw(line, 0.1);
    float body = edgeMask * (0.35 * p_lit + 0.95 * g);
    float bloom = EDGE * 1.15 * halo(max(dist, 0.0), 0.24) * (0.25 * p_lit + g);
    float flatMask = step(0.22, g) * edgeMask;
    float al = mix(flatMask, clamp(body + bloom, 0.0, 1.0), step(0.2, EDGE));
    vec3 col = mix(c1, c0, clamp(coreDot * 1.3 + 0.25 * g, 0.0, 1.0));
    return vec4(col, al);
  }
  vec2 w = p * p_grain + vec2(PLAY * 9.0, 2.0);
  float v = fbm(w + 1.4 * vec2(fbm(w * 0.7), fbm(w * 0.7 + 5.0)));
  float bands = smoothstep(0.32, 0.68, sin(v * 9.0 + p.y * 2.2) * 0.5 + 0.5);
  vec3 col = mix(c0, c1, bands * 0.8);
  float midrib = (1.0 - smoothstep(0.0, 0.06, abs(p.x + 0.06))) * smoothstep(-0.55, 0.1, -abs(p.y + 0.05));
  col = mix(col, c1, midrib * 0.45);
  float spot = smoothstep(0.6, 0.7, fbm(w * 2.3 + 3.0));
  col = mix(col, c2, spot * 0.45);
  float lightSide = clamp(dot(normalize(p + vec2(0.001)), vec2(-0.6, 0.8)), 0.0, 1.0);
  float rim = smoothstep(-0.2, 0.0, d) * lightSide;
  col = mix(col, c2, rim * 0.75);
  float gl = 1.0 - smoothstep(0.0, 0.18, abs(dot(p, vec2(0.7071, 0.7071)) - (p_sweep * 2.6 - 1.3)));
  col = mix(col, c2, gl * 0.9 * p_flush);
  return vec4(inked(col, d), fill(d));
}`,
});
