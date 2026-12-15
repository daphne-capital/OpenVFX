// Bespoke WGSL-portable shapes for ambient.silk-bolt-unroll-caravan-bazaar:
// 1. bazaarTableLip: carved caravan merchant counter ledge with brass corner inlay where the silk slides over the lip.
// 2. wrappedSilkBolt: turning wrapped silk cylinder on its wooden core dowel with spiral fold lines and gliding sheen.
import { defineShape } from '../core/define.ts';

const HELPERS = `
float sbBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
float sbEllipse(vec2 p, vec2 r) {
  vec2 k = p / max(r, vec2(1e-4));
  return (length(k) - 1.0) * min(r.x, r.y);
}
vec4 sbOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
`;

export const bazaarTableLip = defineShape({
  name: 'bazaar-table-lip',
  about:
    'A carved merchant stall counter ledge (c0 wood body, c1 upper bevel, c2 inlaid brass lip trim) over which a silk bolt unrolls.',
  params: {
    /** Opening/closing scale 0..1. */
    open: 1,
    /** 1 for flat themes (crisp inked counter plank), 0 for soft themes. */
    solid: 0,
  },
  thin: '',
  glsl: `${HELPERS}
vec4 shape(vec2 uv) {
  const float FIT = 1.24;
  float S = clamp(p_solid, 0.0, 1.0);
  float O = clamp(p_open, 0.0, 1.0);
  if (O <= 0.005) return vec4(0.0);

  vec2 p = (uv * FIT) / max(O, 0.05);
  vec4 col = vec4(0.0);

  // 1. Thick carved wooden counter slab and recessed stall apron beneath in c0.
  float dApron = sbBox(p - vec2(-0.08, -0.22), vec2(0.72, 0.14), 0.04) / FIT;
  float dSlab = sbBox(p - vec2(-0.04, 0.02), vec2(0.84, 0.18), 0.055) / FIT;
  float grain = 0.5 + 0.5 * sin(p.y * 28.0 + sin(p.x * 5.0) * 1.2);
  vec3 apronRgb = mix(c0, c1, 0.06 * grain);
  col = sbOver(vec4(inked(apronRgb, dApron * 1.2), fill(dApron) * mix(0.85, 1.0, S)), col);

  vec3 woodRgb = mix(c0, c1, 0.16 * grain);
  float slabA = max(fill(dSlab), (1.0 - S) * EDGE * 0.28 * halo(max(dSlab, 0.0), 0.06));
  col = sbOver(vec4(inked(woodRgb, dSlab), slabA), col);

  // 2. Warm sunlit counter top bevel strip in c1.
  float dBevel = sbBox(p - vec2(-0.04, 0.13), vec2(0.80, 0.048), 0.025) / FIT;
  col = sbOver(vec4(c1, fillw(dBevel, 0.16) * fill(dSlab) * mix(0.75, 0.95, S)), col);

  // 3. Inlaid bazaar brass trim strip and right-hand lip cap in c2 (accent).
  float dInlay = sbBox(p - vec2(-0.04, -0.02), vec2(0.76, 0.042), 0.015) / FIT;
  float brassPattern = 0.72 + 0.28 * step(0.35, fract(p.x * 7.0));
  col = sbOver(vec4(c2 * brassPattern, fillw(dInlay, 0.16) * fill(dSlab)), col);

  // Rounded brass corner lip guard on the right where the silk cascades downward.
  float dLipCap = sbBox(p - vec2(0.74, 0.02), vec2(0.085, 0.165), 0.045) / FIT;
  col = sbOver(vec4(inked(c2, dLipCap * 1.35), fillw(dLipCap, 0.18)), col);

  return col;
}`,
});

export const wrappedSilkBolt = defineShape({
  name: 'wrapped-silk-bolt',
  about:
    'A tightly wound silk bolt turning on a wooden core dowel: silk roll (c0), wooden core and end spiral (c1), ' +
    'and animated silk sheen highlight (c2).',
  params: {
    /** Cumulative rotation of the bolt in radians as the cloth unrolls. */
    turn: 0,
    /** Specular silk sheen intensity 0.25..1.85. */
    sheen: 1,
    /** How much of the outer cloth has peeled away 0..1 (slims the bolt slightly). */
    peel: 0,
    /** 1 for flat themes, 0 for soft themes. */
    solid: 0,
  },
  thin: '',
  glsl: `${HELPERS}
vec4 shape(vec2 uv) {
  const float FIT = 1.32;
  float S = clamp(p_solid, 0.0, 1.0);
  float W = clamp(p_sheen, 0.2, 2.0);
  float peel = clamp(p_peel, 0.0, 1.0);
  vec2 p = rot2(-0.18) * (uv * FIT);

  vec4 col = vec4(0.0);

  // 1. Protruding wooden core dowel at both ends of the bolt in c1.
  float dDowel = sbBox(p - vec2(0.0, 0.0), vec2(0.11, 0.74), 0.045) / FIT;
  col = sbOver(vec4(inked(c1, dDowel * 1.25), fillw(dDowel, 0.2)), col);

  // 2. Cylindrical wrapped silk roll body in c0 (slims gently as the cloth unrolls).
  float rx = 0.42 - 0.06 * peel;
  float dRoll = sbBox(p - vec2(0.0, 0.0), vec2(rx, 0.50), 0.11) / FIT;
  // Curved cylindrical shading + rotating woven silk bands synced to p_turn.
  float wrapBand = 0.5 + 0.5 * sin(p.x * 16.0 - p_turn * 3.5);
  float cylCurve = clamp(1.0 - abs(p.x) / max(rx, 0.1), 0.0, 1.0);
  vec3 rollRgb = mix(c0, c1, 0.28 * (1.0 - cylCurve));
  rollRgb = mix(rollRgb, c2, clamp(0.12 * wrapBand + pow(cylCurve, 2.2) * (0.32 + 0.24 * W), 0.0, 0.9));
  float rollA = max(fill(dRoll), (1.0 - S) * EDGE * 0.38 * halo(max(dRoll, 0.0), 0.09));
  col = sbOver(vec4(inked(rollRgb, dRoll), rollA), col);

  // 3. Top spiral end-face showing concentric wrapped silk layers turning around the wooden core.
  vec2 endP = p - vec2(0.0, 0.44);
  float dEnd = sbEllipse(endP, vec2(rx * 0.96, 0.15)) / FIT;
  float endR = length(endP / vec2(max(rx * 0.96, 0.1), 0.15));
  float endAng = atan(endP.y * 2.6, endP.x) + p_turn;
  float spiral = 0.5 + 0.5 * sin(endR * 18.0 - endAng);
  vec3 endRgb = mix(c1, c0, 0.45 + 0.4 * spiral);
  col = sbOver(vec4(inked(endRgb, dEnd * 1.4), fillw(dEnd, 0.2)), col);

  // Wooden core eye in the centre of the top spiral end-face.
  float dCore = sbEllipse(endP, vec2(0.12, 0.055)) / FIT;
  col = sbOver(vec4(inked(c1, dCore * 1.5), fillw(dCore, 0.18)), col);

  // 4. Gliding specular silk sheen streak running down the turning bolt face in c2.
  float sheenX = sin(p_turn * 1.4) * rx * 0.42;
  float dSheen = sbBox(p - vec2(sheenX, -0.02), vec2(0.065 + 0.025 * W, 0.36), 0.04) / FIT;
  float sheenA = max(fillw(dSheen, 0.2), (1.0 - S) * EDGE * 0.65 * halo(max(dSheen, 0.0), 0.09)) * fill(dRoll);
  col = sbOver(vec4(c2, clamp(sheenA * (0.55 + 0.25 * W), 0.0, 1.0)), col);

  return col;
}`,
});
