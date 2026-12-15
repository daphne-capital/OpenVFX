// Shapes for a parchment map warmed by a lamp: the sheet itself, the warm pool of lamplight on it and the crisp
// cross that marks where the treasure lies. The paper is a box in uv (x to 0.9, y to 0.65) with a torn edge, and the
// lamplight is cut off at it. Flat styles get solid bands instead of see-through paint.
import { defineShape } from '../core/define.ts';

const PAPER = `
float paperD(vec2 uv) {
  vec2 q = abs(uv) - vec2(0.9, 0.65) + 0.06;
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.06;
  return d + 0.03 * (vnoise(uv * 9.0 + 3.0) - 0.5);
}
`;

/** The sheet: cream paper with age stains, a scorched edge and a warm patch near the lamp. */
export const parchmentSheet = defineShape({
  name: 'parchment-sheet',
  about:
    'A sheet of old paper, wider than tall: c0 the paper, c1 the scorched edge and age stains, c2 the warmth of the lamp. ' +
    'The paper fills about 0.9 by 0.65 of the quad.',
  params: {
    /** 0..1.2: how warm the paper has gone near the lamp. */
    warm: 0,
    /** Age stains, 0..1.5; 0 is clean paper. */
    mottle: 0.7,
    /** Where the lamp stands, in uv. */
    lx: -0.5,
    ly: 0.4,
    /** 1 for flat styles: stains and warmth come in solid steps. */
    solid: 0,
  },
  glsl: `${PAPER}
vec4 shape(vec2 uv) {
  float d = paperD(uv);
  float n = fbm(uv * 2.4 + 4.0);
  float stain = smoothstep(0.42, 0.78, n) * clamp(p_mottle, 0.0, 1.5);
  stain = mix(stain, step(0.3, stain) * 0.8, p_solid);
  float h = 1.0 - smoothstep(0.0, mix(1.5, 2.0, p_solid), length(uv - vec2(p_lx, p_ly)));
  h = mix(h * h, floor(h * 3.0) / 3.0, p_solid);
  vec3 col = mix(c0, c1, clamp(stain * 0.5, 0.0, 1.0));
  col = mix(col, c2, clamp(h * p_warm * mix(0.5, 0.9, p_solid), 0.0, 1.0));
  float burn = smoothstep(-0.12, -0.01, d) * (0.35 + 0.35 * clamp(p_mottle, 0.0, 1.5));
  burn = mix(burn, step(0.4, burn) * 0.8, p_solid);
  col = mix(col, c1, burn);
  return vec4(inked(col, d), fillw(d, 0.2));
}`,
});

/** The pool of lamplight on the paper. */
export const lampPool = defineShape({
  name: 'ambient-pirates-lamp-pool',
  about: 'A warm pool of light lying on the paper: c0 its edge, c1 its hot middle. Cut off at the paper\'s edge.',
  params: {
    cx: -0.5,
    cy: 0.4,
    /** Radius in uv. */
    r: 0.8,
    /** 0..1 strength. Flat styles shrink the pool instead of fading it. */
    amt: 1,
    solid: 0,
  },
  glsl: `${PAPER}
vec4 shape(vec2 uv) {
  float dd = length(uv - vec2(p_cx, p_cy));
  float r = p_r * mix(1.0, p_amt, p_solid);
  float x = clamp(1.0 - dd / max(r, 1e-3), 0.0, 1.0);
  float soft = pow(x, 1.5) * 0.7 * p_amt;
  float band = step(dd, r * 0.8) * step(0.001, r * p_amt);
  vec3 col = mix(c0, c1, mix(x * x, step(dd, r * 0.5), p_solid));
  float a = mix(soft, band, p_solid) * fillw(paperD(uv), 0.3);
  return vec4(col, a);
}`,
});

/** A crisp cross. */
export const treasureCross = defineShape({
  name: 'treasure-cross',
  about: 'An X drawn with a brush: c0 the ink (darkened), c1 a lighter line along each stroke. grow is the length 0..1 and dark the boldness.',
  params: {
    /** How much of each stroke is drawn, 0..1. */
    grow: 1,
    /** Boldness, 0..1: the strokes thicken and darken. */
    dark: 1,
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float s = 0.70711;
  vec2 p = uv + 0.02 * vec2(vnoise(uv * 4.0 + 1.0) - 0.5, vnoise(uv * 4.0 + 7.0) - 0.5);
  float a = dot(p, vec2(s, s));
  float b = dot(p, vec2(s, -s));
  float len = 0.72 * clamp(p_grow, 0.0, 1.0);
  float w = (0.06 + 0.07 * clamp(p_dark, 0.0, 1.0)) * (1.0 - 0.15 * abs(b / 0.72));
  float w2 = (0.06 + 0.07 * clamp(p_dark, 0.0, 1.0)) * (1.0 - 0.15 * abs(a / 0.72));
  float d1 = max(abs(a) - w, abs(b) - len);
  float d2 = max(abs(b) - w2, abs(a) - len);
  float d = min(d1, d2);
  float line = min(abs(a), abs(b)) - 0.012;
  vec3 col = mix(c0 * 0.4, c1, fillw(line, 0.05) * 0.45);
  float a0 = fillw(d, 0.25) * mix(0.5 + 0.5 * p_dark, 1.0, p_solid);
  return vec4(inked(col, d), a0);
}`,
});
