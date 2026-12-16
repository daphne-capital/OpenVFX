// A drumhead seen from above, and the rings a stick strike sends across its skin. The rhythm is fixed here and
// shared by both shapes: up to four strikes in one 2 s period, at 0, 0.5, 0.75 and 1.25 s, each a different weight
// and a different spot on the skin. U is the looping layer's time 0..1, so the rings of a late strike run on into
// the start of the next period, and the loop joins up.
import { defineShape } from '../core/define.ts';

const STRIKES = `
float strikeAt(float i) { return i < 0.5 ? 0.0 : (i < 1.5 ? 0.75 : (i < 2.5 ? 1.35 : 0.35)); }
float strikeWeight(float i) { return i < 0.5 ? 1.0 : (i < 1.5 ? 0.85 : (i < 2.5 ? 0.75 : 0.6)); }
vec2 strikeSpot(float i) { return i < 0.5 ? vec2(0.12, 0.2) : (i < 1.5 ? vec2(-0.26, -0.14) : (i < 2.5 ? vec2(0.22, -0.24) : vec2(-0.14, 0.28))); }`;

/** The drumhead: a skin, its hoop and the laces stitched round it. c0 the skin, c1 the hoop, c2 the laces. */
export const dholHead = defineShape({
  name: 'dhol-head',
  about: 'A drumhead from above: skin, hoop and V-laced stitches round the rim. radius, hoop and lace are shares of the quad half-size.',
  params: { radius: 0.74, hoop: 0.055, lace: 0.18, laces: 16, slant: 0.7, fill: 0.45, line: 0.028 },
  glsl: `vec4 shape(vec2 uv) {
  float soft = smoothstep(0.1, 0.3, EDGE);
  float r = length(uv);
  float dDisc = r - p_radius;
  float ang = atan(uv.y, uv.x);
  float cell = 6.2831853 / max(p_laces, 1.0);
  float rOuter = p_radius + p_lace;
  float t = clamp((r - p_radius) / max(p_lace, 0.01), 0.0, 1.0);
  float arc = cell * max(r, 0.25);
  float s1 = ang / cell + p_slant * t;
  float s2 = ang / cell - p_slant * t;
  float w = max(p_line, PIXEL * 1.4);
  float dBand = max(p_radius - r, r - rOuter);
  float band = fillw(dBand, 0.05);
  float dL1 = max(abs(fract(s1) - 0.5) * arc - w * 0.5, dBand);
  float dL2 = max(abs(fract(s2) - 0.5) * arc - w * 0.5, dBand);
  float dLace = min(dL1, dL2);
  float lace = fillw(dLace, 0.05);
  float dHoop = abs(dDisc) - p_hoop * 0.5;
  float hoop = fillw(dHoop, 0.06);
  float dRim = abs(r - rOuter) - p_hoop * 0.32;
  float rim = fillw(dRim, 0.05);
  float skin = fill(dDisc) * mix(1.0, p_fill, soft);
  float collar = band * mix(1.0, 0.42, soft);
  float rimShade = smoothstep(0.42 * p_radius, p_radius, r);
  float grain = smoothstep(0.0, 0.85, r / max(p_radius, 0.01));
  vec3 skinCol = mix(c0 * mix(0.84, 0.96, soft), mix(c0, c1, 0.48), rimShade * 0.62);
  skinCol = mix(skinCol, c0 * 0.72, (1.0 - soft) * 0.25 * (1.0 - grain));
  vec3 collarCol = mix(c1 * 0.78, c0 * 0.55, 0.2);
  vec3 col = skinCol;
  float a = skin;
  col = mix(col, collarCol, band);
  a = max(a, collar);
  col = mix(col, c2, lace);
  a = max(a, lace);
  col = mix(col, inked(c1, dRim), rim);
  a = max(a, rim);
  col = mix(col, inked(c1, dHoop), hoop);
  a = max(a, hoop);
  return vec4(col, a);
}`,
});

/** The rings of the strikes, kept inside the skin. c0 the ring, c1 the hot core and spot struck, c2 the outer echo tint. */
export const dholRipples = defineShape({
  name: 'dhol-ripples',
  about: 'Bright rings spreading from each stick strike across a drumhead, clipped to the skin and fading as the sound does.',
  params: { radius: 0.74, power: 1, speed: 1, spread: 1, decay: 0.45, rings: 2, beats: 3, period: 2 },
  glsl: `${STRIKES}
vec4 shape(vec2 uv) {
  float soft = smoothstep(0.1, 0.3, EDGE);
  float tau = U * p_period;
  float inside = length(uv) - p_radius;
  vec4 acc = vec4(c0, 0.0);
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    float on = step(fi + 0.5, p_beats);
    float age = mod(tau - strikeAt(fi) + p_period, p_period);
    float amp = p_power * strikeWeight(fi);
    float strength = amp * exp(-age / max(p_decay, 0.05));
    float reach = p_spread * p_radius * (0.34 + 0.68 * clamp(amp, 0.0, 1.2));
    float rad = reach * (1.0 - exp(-age * p_speed * 3.0));
    vec2 q = uv - strikeSpot(fi) * p_radius;
    float rr = length(q);
    float hot = exp(-age * 6.5);
    for (int k = 0; k < 3; k++) {
      float fk = float(k);
      float onk = on * step(fk + 0.5, p_rings);
      float amk = strength * (1.0 - 0.25 * fk);
      float baseW = mix(0.068, 0.055, soft) + 0.032 * clamp(age, 0.0, 1.0);
      float wid = max(baseW * mix(clamp(amk * 1.4, 0.48, 1.0), 1.0, soft), max(PIXEL * 1.5, (1.0 - soft) * 0.036));
      float ringDist = abs(rr - rad * (1.0 - 0.28 * fk));
      float d = max(ringDist - wid * 0.5, inside);
      float lit = mix(step(0.12, amk), clamp(amk * 1.15, 0.0, 1.0), soft);
      float body = fillw(d, 0.06);
      float glowA = halo(max(d, 0.0), 0.055) * soft * 0.42 * step(inside, 0.0);
      float a = max(body, glowA) * lit * onk;
      float crest = 1.0 - smoothstep(0.0, wid * 0.45, ringDist);
      vec3 baseRing = mix(c0, c2, clamp(fk * 0.85, 0.0, 1.0));
      float coreMix = clamp(crest * mix(0.72, 0.55, soft) * (1.0 - 0.35 * fk) + hot * (0.75 - 0.3 * fk), 0.0, 1.0);
      vec3 rCol = mix(baseRing, c1, coreMix);
      if (a > acc.a) acc = vec4(rCol, a);
    }
    float dDot = max(rr - (0.045 + 0.06 * clamp(amp, 0.0, 1.2)) * (1.0 - smoothstep(0.0, 0.16, age)), inside);
    float ad = fillw(dDot, 0.05) * on * step(age, 0.16);
    if (ad > acc.a) acc = vec4(c1, ad);
  }
  return acc;
}`,
});
