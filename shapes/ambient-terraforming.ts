// Ridge pump towers: a row of tall narrow towers standing on a crater rim, each topped by a fan housing with
// a turning rotor and a lit vent. Every shape lays out the SAME row from the same numbers (n towers, spacing, height)
// and the same rim line, in one quad, so the rim, the towers and the fans always line up. SIZE is the quad's
// half-width and half-height in units; yc is the world height of the quad's middle, and y = 0 is the rim's baseline.
//
// Every animated term reads U (the layer's time 0..1) and repeats a whole number of times per period.
// solid = 1 draws with no see-through paint, for flat themes. life 1..0 retracts the towers when the effect ends.
import { defineShape } from '../core/define.ts';

const ROW = `
// The rim line the towers stand on: a gentle slope with a long wave in it.
float terraRim(float x) {
  return 0.06 * x + 0.14 * sin(1.7 * x + 0.9);
}
vec2 terraWorld(vec2 uv) {
  return vec2(uv.x * SIZE.x, uv.y * SIZE.y + p_yc);
}
float terraX(float i) {
  return (i - (p_n - 1.0) * 0.5) * p_spacing;
}
float terraOn(float i) {
  return step(i + 0.5, p_n);
}
// Height of tower i: each a little different, the same on every draw.
float terraH(float i) {
  return p_height * (0.88 + 0.24 * sin(i * 2.3 + 0.7)) * p_life;
}
float terraUv(float d) {
  return d / min(SIZE.x, SIZE.y);
}
float terraBox(vec2 p, vec2 c, vec2 h, float r) {
  vec2 q = abs(p - c) - h + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}`;

/** The crater rim: a slab of rock the towers stand on. */
export const pumpRim = defineShape({
  name: 'pump-rim',
  about: 'A long slab of crater rim with a wavy top edge: c0 the rock, c1 the lit top edge, c2 a deeper band below.',
  params: { n: 3, spacing: 1.7, height: 1.8, yc: 0.8, spin: 6, solid: 0, life: 1 },
  thin: '',
  glsl: `${ROW}
vec4 shape(vec2 uv) {
  vec2 w = terraWorld(uv);
  float top = terraRim(w.x);
  float reach = ((p_n - 1.0) * 0.5) * p_spacing + 0.95;
  float dy = max(w.y - top, top - 0.6 - w.y);
  float dx = abs(w.x) - reach * mix(1.0, 0.0, 1.0 - p_life);
  float d = terraUv(max(dy, dx + 0.1) * 0.9);
  float depth = clamp((top - w.y) / 0.6, 0.0, 1.0);
  vec3 col = mix(c1, c0, smoothstep(0.0, 0.25, top - w.y));
  col = mix(col, c2, smoothstep(0.35, 1.0, depth) * 0.6);
  return vec4(inked(col, d), fill(d));
}`,
});

/** The towers themselves: tapered bodies with panel lines, a fan housing on top and a lit vent. */
export const pumpTowers = defineShape({
  name: 'pump-towers',
  about:
    'A row of tall pump towers: c0 the tower body, c1 its panel lines and housing rim, c2 the lit vent under each housing. ' +
    'n towers, spacing apart, height tall.',
  params: { n: 3, spacing: 1.7, height: 1.8, yc: 0.8, spin: 6, solid: 0, life: 1, vent: 1 },
  thin: '',
  glsl: `${ROW}
vec4 shape(vec2 uv) {
  vec2 w = terraWorld(uv);
  float body = 9.0;
  float cap = 9.0;
  float slit = 9.0;
  float lines = 0.0;
  for (int k = 0; k < 8; k++) {
    float i = float(k);
    float on = terraOn(i);
    float x = terraX(i);
    float yb = terraRim(x) - 0.05;
    float yt = terraRim(x) + terraH(i);
    float t = clamp((w.y - yb) / max(yt - yb, 0.05), 0.0, 1.0);
    float half_ = mix(0.21, 0.12, t);
    float dBody = max(abs(w.x - x) - half_, max(yb - w.y, w.y - yt));
    // The housing the fan turns in: a flat drum on top of the shaft.
    float dCap = terraBox(w, vec2(x, yt + 0.04), vec2(0.26, 0.12), 0.07);
    float dSlit = terraBox(w, vec2(x, yt - 0.14), vec2(half_ + 0.02, 0.022), 0.01);
    body = min(body, mix(9.0, dBody, on));
    cap = min(cap, mix(9.0, dCap, on));
    slit = min(slit, mix(9.0, dSlit, on));
    float panel = step(0.82, fract((w.y - yb) / 0.38)) * step(dBody, 0.0) * step(abs(w.x - x), half_ * 0.9);
    lines = max(lines, panel * on);
  }
  float aBody = fillw(terraUv(body), 0.06);
  float aCap = fillw(terraUv(cap), 0.06);
  float aSlit = fillw(terraUv(slit), 0.03);
  vec3 col = mix(c0, c1, lines * 0.8);
  col = mix(col, mix(c0, c1, 0.7), aCap);
  col = mix(col, c2, aSlit * p_vent);
  float a = max(max(aBody, aCap), aSlit * p_vent);
  float d = min(min(terraUv(body), terraUv(cap)), terraUv(slit));
  return vec4(inked(col, d), a);
}`,
});

/** The fans: a turning three-bladed rotor on each tower, whole turns per period. */
export const pumpFans = defineShape({
  name: 'pump-fans',
  about: 'Three-bladed rotors turning on top of each tower: c0 the blades, c1 their lit edge, c2 the hub. spin is the whole number of turns per period.',
  params: { n: 3, spacing: 1.7, height: 1.8, yc: 0.8, spin: 6, solid: 0, life: 1, blade: 1 },
  thin: '',
  glsl: `${ROW}
vec4 shape(vec2 uv) {
  vec2 w = terraWorld(uv);
  float blades = 9.0;
  float hub = 9.0;
  float turns = floor(abs(p_spin) + 0.5) * sign(p_spin);
  for (int k = 0; k < 8; k++) {
    float i = float(k);
    float on = terraOn(i);
    float x = terraX(i);
    vec2 c = vec2(x, terraRim(x) + terraH(i) + 0.05);
    vec2 q = w - c;
    float a = 6.2831853 * turns * U + i * 0.9;
    q = mat2(cos(a), -sin(a), sin(a), cos(a)) * q;
    float ang = atan(q.y, q.x);
    float sector = 2.0943951;
    float f = mod(ang + sector * 0.5, sector) - sector * 0.5;
    vec2 q2 = length(q) * vec2(cos(f), sin(f));
    float L = 0.3 * p_blade * p_life;
    float dBlade = terraBox(q2, vec2(L * 0.55, 0.0), vec2(L * 0.5, 0.045 * p_blade), 0.03);
    float dHub = length(q) - 0.06;
    blades = min(blades, mix(9.0, dBlade, on));
    hub = min(hub, mix(9.0, dHub, on));
  }
  float aBlade = fillw(terraUv(blades), 0.04);
  float aHub = fillw(terraUv(hub), 0.03);
  vec3 col = mix(c0, c1, clamp(1.0 + blades / 0.04, 0.0, 1.0) * 0.6);
  col = mix(col, c2, aHub);
  float d = min(terraUv(blades), terraUv(hub));
  return vec4(inked(col, d), max(aBlade, aHub));
}`,
});
