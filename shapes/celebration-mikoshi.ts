// Shapes for a portable festival shrine carried on poles: the shrine, the poles, the bearers, the lanterns on the
// roof and the light round them. Every shape lays itself out from `hw`, `hh` and `cy` (the quad's half-size and
// centre in effect units, side view, x forward) and not from the quad's own size, so a layer that shrinks to close
// shrinks the whole picture.
import { defineShape } from '../core/define.ts';

const HELPERS = `
float sdSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0));
}
float sdBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 over(vec4 t, vec4 b) {
  float a = t.a + b.a * (1.0 - t.a);
  return vec4((t.rgb * t.a + b.rgb * b.a * (1.0 - t.a)) / max(a, 1e-4), a);
}
float fl(float d) { return fillw(d, 0.16); }
float softness() { return clamp((EDGE - 0.2) * 1.5, 0.0, 1.0); }
vec2 turnBy(vec2 d, float a) {
  float c = cos(a), s = sin(a);
  return vec2(c * d.x + s * d.y, -s * d.x + c * d.y);
}
// The rock: the whole shrine tips forward and back about its pivot once for each chant, a whole number to the cycle.
float rockAngle(float share) { return share * p_sway * sin(6.2831853 * p_chant * U); }
vec2 world(vec2 uv) { return uv * vec2(p_hw, p_hh) + vec2(0.0, p_cy); }
`;

const LAYOUT = { chant: 3, sway: 0.1, hw: 2.8, hh: 1.7, cy: 0.5, pivot: 0.28 };

/** The shrine: a gilded roof with curled eaves, a lacquered body with a door and pillars, a base and a finial. c0 gold, c1 lacquer, c2 shine. */
export const mikoshiShrine = defineShape({
  name: 'mikoshi-shrine',
  about: 'A portable shrine in side view, rocking about its base: base, body, pillars, door, curled roof and finial.',
  params: { ...LAYOUT, base: 0.3, bodyH: 0.7, roofH: 0.5, ew: 1.2, eave: 1, bw: 0.68 },
  glsl: `${HELPERS}
vec4 shape(vec2 uv) {
  vec2 l = turnBy(world(uv) - vec2(0.0, p_pivot), rockAngle(1.0)) + vec2(0.0, p_pivot);
  float k = 1.0 / p_hh;
  float soft = softness();
  float yb0 = p_base, yb1 = p_base + p_bodyH;
  float ym = 0.5 * (yb0 + yb1);
  float dBase = sdBox(l - vec2(0.0, yb0 - 0.05), vec2(p_bw + 0.2, 0.07), 0.03) * k;
  float dBody = sdBox(l - vec2(0.0, ym), vec2(p_bw, p_bodyH * 0.5), 0.03) * k;
  float ax = abs(l.x);
  float t = ax / p_ew;
  float low = yb1 + 0.04 + p_eave * 0.16 * t * t;
  float top = low + p_roofH * pow(max(1.0 - t, 0.0), 0.75) + 0.06;
  float dRoof = max(max(l.y - top, low - l.y) * 0.8, ax - p_ew) * k;
  float peak = yb1 + 0.1 + p_roofH;
  float dFin = (length(l - vec2(0.0, peak + 0.15)) - 0.09) * k;
  float dStem = sdSeg(l, vec2(0.0, peak - 0.04), vec2(0.0, peak + 0.08)) * k;
  float dDoor = sdBox(l - vec2(0.0, ym - 0.02), vec2(0.2, p_bodyH * 0.34), 0.02) * k;
  float px = p_bw - 0.1;
  float dPil = min(sdSeg(l, vec2(px, yb0), vec2(px, yb1)), sdSeg(l, vec2(-px, yb0), vec2(-px, yb1))) * k;
  vec4 col = vec4(inked(c0, dBase), fl(dBase));
  col = over(vec4(inked(c1, dBody), fl(dBody)), col);
  col = over(vec4(c0, stroke(dPil, 0.03 * k) * step(dBody, 0.0)), col);
  col = over(vec4(c2, fl(dDoor) * mix(0.5, 0.35, soft)), col);
  col = over(vec4(c0, stroke(abs(dDoor), 0.018 * k)), col);
  col = over(vec4(c0, stroke(dStem, 0.025 * k)), col);
  col = over(vec4(inked(c0, dRoof), fl(dRoof)), col);
  float ridge = stroke(abs(l.y - top) * 0.8 * k, 0.014 * k) * step(dRoof, -0.012 * k);
  col = over(vec4(c2, ridge * mix(0.9, 0.7, soft)), col);
  col = over(vec4(inked(c2, dFin), fl(dFin)), col);
  return col;
}`,
});

/** The carrying poles with their cross bars and capped ends; they tip a little less than the shrine. c0 wood, c1 caps. */
export const mikoshiPoles = defineShape({
  name: 'mikoshi-poles',
  about: 'Two long carrying poles in side view with cross bars and capped ends, tipping with the rock.',
  params: { ...LAYOUT, pivot: 0, len: 2.45, thick: 0.07, cross: 0.6 },
  glsl: `${HELPERS}
vec4 shape(vec2 uv) {
  vec2 l = turnBy(world(uv), rockAngle(0.35));
  float k = 1.0 / p_hh;
  float dPole = sdBox(l, vec2(p_len, p_thick), p_thick) * k;
  float dBar = min(sdBox(l - vec2(p_cross, 0.1), vec2(0.05, 0.13), 0.02), sdBox(l - vec2(-p_cross, 0.1), vec2(0.05, 0.13), 0.02)) * k;
  float dCap = min(length(l - vec2(p_len, 0.0)), length(l - vec2(-p_len, 0.0))) - p_thick * 1.8;
  dCap *= k;
  vec4 col = vec4(inked(c1, dCap), fl(dCap));
  col = over(vec4(inked(c0, dPole), fl(dPole)), col);
  col = over(vec4(inked(c0, dBar), fl(dBar)), col);
  return col;
}`,
});

/** The bearers: a head and shoulders each under the poles, spaced along them, each dipping a little with the chant. c0 coat, c1 head, c2 headband. */
export const mikoshiBearers = defineShape({
  name: 'mikoshi-bearers',
  about: 'A row of carriers under the poles, each a head and shoulders, bobbing with the chant.',
  params: { ...LAYOUT, pivot: 0, bearers: 4, reach: 2.2 },
  glsl: `${HELPERS}
vec4 shape(vec2 uv) {
  vec2 w = world(uv);
  float n = p_bearers;
  float pitch = 2.0 * p_reach / n;
  float i = clamp(floor((w.x + p_reach) / pitch), 0.0, n - 1.0);
  float cx = -p_reach + (i + 0.5) * pitch;
  float bob = 0.045 * sin(6.2831853 * p_chant * U + i * 0.7);
  vec2 q = vec2(w.x - cx, w.y - bob);
  float k = 1.0 / p_hh;
  float hw = min(0.19, pitch * 0.4);
  float dTorso = sdBox(q - vec2(0.0, -0.58), vec2(hw, 0.46), hw * 0.8) * k;
  float dHead = (length(q - vec2(0.0, 0.21)) - 0.17) * k;
  float dBand = sdBox(q - vec2(0.0, 0.27), vec2(0.18, 0.03), 0.01) * k;
  vec4 col = vec4(inked(c0, dTorso), fl(dTorso));
  col = over(vec4(inked(c1, dHead), fl(dHead)), col);
  col = over(vec4(c2, fl(dBand) * step(dHead, -0.005 * k)), col);
  return col;
}`,
});

/**
 * Paper lanterns hung along the roof's eave. A wave of swing rolls from the front (+x) to the back; each lantern
 * glows from the centre. c0 paper, c1 the light inside, c2 the string and caps.
 */
export const mikoshiLanterns = defineShape({
  name: 'mikoshi-lanterns',
  about: 'Paper lanterns hung along a roof edge, swinging in a wave that runs front to back, glowing from inside.',
  params: { ...LAYOUT, lanterns: 5, spread: 1, yb1: 1, ew: 1.2, eave: 1, swing: 0.5, wave: 1, glow: 1, drop: 0.28 },
  glsl: `${HELPERS}
vec4 shape(vec2 uv) {
  vec2 l = turnBy(world(uv) - vec2(0.0, p_pivot), rockAngle(1.0)) + vec2(0.0, p_pivot);
  float k = 1.0 / p_hh;
  float soft = softness();
  float m = p_lanterns;
  float spread = p_spread;
  float jf = floor((l.x + spread) / (2.0 * spread) * (m - 1.0) + 0.5);
  vec4 col = vec4(0.0);
  for (int o = -1; o <= 1; o++) {
    float j = jf + float(o);
    float valid = (j < -0.5 || j > m - 0.5) ? 0.0 : 1.0;
    j = clamp(j, 0.0, m - 1.0);
    float ax = (j / (m - 1.0) - 0.5) * 2.0 * spread;
    float t = abs(ax) / p_ew;
    vec2 a = vec2(ax, p_yb1 + 0.02 + p_eave * 0.16 * t * t);
    float ph = 6.2831853 * p_chant * U + p_wave * 1.3 * ax / spread + 1.0;
    float phi = p_swing * sin(ph);
    vec2 q = turnBy(l - a, phi);
    float rx = 0.105, ry = 0.14;
    vec2 c = vec2(0.0, -p_drop - ry);
    vec2 e = (q - c) / vec2(rx, ry);
    float dBody = (length(e) - 1.0) * rx;
    dBody *= k;
    float dStr = sdSeg(q, vec2(0.0, 0.0), vec2(0.0, -p_drop)) * k;
    float dCapT = sdBox(q - vec2(0.0, -p_drop + 0.005), vec2(0.05, 0.016), 0.005) * k;
    float dCapB = sdBox(q - vec2(0.0, -p_drop - 2.0 * ry - 0.005), vec2(0.04, 0.014), 0.005) * k;
    float lit = clamp(1.0 - length(e), 0.0, 1.0);
    float heat = clamp(lit * 1.6 * p_glow, 0.0, 1.0);
    vec3 paper = soft > 0.5 ? mix(c0, c1, heat * heat) : mix(c0, c1, step(0.55, lit) * clamp(p_glow, 0.0, 1.0));
    float halo1 = soft * 0.45 * p_glow * halo(max(dBody, 0.0), 0.16);
    vec4 one = vec4(c0, halo1);
    one = over(vec4(c2, stroke(dStr, 0.01 * k)), one);
    one = over(vec4(inked(paper, dBody), fl(dBody)), one);
    one = over(vec4(c2, fl(min(dCapT, dCapB))), one);
    one.a *= valid;
    col = over(one, col);
  }
  return col;
}`,
});

/** Warm light round the lanterns; in flat styles a solid pool on the ground under the bearers. */
export const mikoshiGlow = defineShape({
  name: 'mikoshi-glow',
  about: 'A warm glow round the shrine and its lanterns: soft light in soft styles, a solid pool on the street in flat ones.',
  params: { ...LAYOUT, power: 1, pool: -1.1, poolW: 2.4, lift: 1.2 },
  glsl: `${HELPERS}
vec4 shape(vec2 uv) {
  float soft = softness();
  vec2 w = world(uv);
  float x = clamp(1.0 - length((w - vec2(0.0, p_lift)) / vec2(2.4, 1.3)), 0.0, 1.0);
  float body = pow(x, 1.6) * 0.5 * p_power;
  vec2 pc = vec2(0.0, p_pool);
  float pd = (length((w - pc) / vec2(p_poolW, 0.11 + 0.04 * p_power)) - 1.0) * 0.11 / p_hh;
  float pa = fl(pd);
  vec3 poolRgb = inked(mix(c0, c1, step(0.0, -pd - 0.012 / p_hh)), pd);
  vec4 col = vec4(mix(c0, c1, x * x), body * soft);
  col = over(vec4(poolRgb, pa * mix(1.0, 0.5, soft)), col);
  return col;
}`,
});
