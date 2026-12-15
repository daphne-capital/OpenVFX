// Shapes for the cuttlefish skin wave: a side-on cuttlefish (mantle, head, arms, a frilled fin), a dark wave that
// runs over it from head to tail, and a striped patch for the pebble and for the pattern that rolls off onto the sand.
//
// Along the animal, `a` runs from 0 at the head (+x) to 1 at the tail (-x). The stripes show only between two edges
// that the effect moves along it: the pattern is taken from the head down to `take`, and shed from the head down to
// `shed`. Every moving term reads a parameter the effect animates or U times a whole number, so a looping layer has
// no seam. Nothing here reads T or SEED.
import { defineShape } from '../core/define.ts';

/** GLSL shared by the skin and the wave, so both cut the same silhouette. */
const BODY = `
float cuttleSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h);
}
float cuttleSmin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}
float cuttleArm(vec2 uv, float L, float H, float k, float ph) {
  float y0 = (k - 1.0) * 0.34 * H;
  vec2 a = vec2(0.86 * L, y0);
  vec2 b = vec2(1.07 * L + 0.025 * sin(ph + k * 2.1), y0 * 2.2 + 0.16 * H * sin(ph + k * 1.7));
  return cuttleSeg(uv, a, b) - 0.04;
}
// Signed distance to the silhouette (negative inside): mantle with a rippling fin frill, a head, three arms.
float cuttleBody(vec2 uv, float L, float H, float fin) {
  float ph = U * 6.2831853;
  vec2 q = (uv - vec2(-0.2 * L, 0.0)) / vec2(0.8 * L, H);
  float dm = (length(q) - 1.0) * H;
  float rim = pow(clamp(abs(uv.y) / H, 0.0, 1.0), 3.0);
  dm -= fin * rim * (0.5 + 0.5 * sin(uv.x / L * 16.0 - ph * 8.0));
  vec2 h = (uv - vec2(0.62 * L, 0.0)) / vec2(0.34 * L, 0.64 * H);
  float dh = (length(h) - 1.0) * 0.64 * H;
  float d = cuttleSmin(dm, dh, 0.12 * H);
  float arms = min(cuttleArm(uv, L, H, 0.0, ph * 4.0), min(cuttleArm(uv, L, H, 1.0, ph * 4.0), cuttleArm(uv, L, H, 2.0, ph * 4.0)));
  return cuttleSmin(d, arms, 0.04);
}
`;

export const cuttleSkin = defineShape({
  name: 'cuttle-skin',
  about:
    'A side-on cuttlefish, head to +x: c0 the mantle, c1 and c2 the stripes it has taken, in turn, c2 also its eye. The stripes show between ' +
    '`shed` and `take`, both positions along the body from head 0 to tail 1.',
  params: { len: 0.8, hgt: 0.32, fin: 0.035, count: 5, stripe: 0.45, slant: 0.5, take: 0, shed: 0, tilt: 0.1 },
  thin: '',
  glsl: `${BODY}
vec4 shape(vec2 uv) {
  float L = p_len;
  float H = p_hgt;
  float d = cuttleBody(uv, L, H, p_fin);
  float span = 1.96 * L;
  float a = (0.96 * L - uv.x) / span;
  float cnt = max(1.0, floor(p_count + 0.5));
  // Stripes bow a little and lean with the slant, so the skin reads as a living pattern and not a barcode.
  float ph = a * cnt + p_slant * uv.y / H * 0.22 + 0.18 * sin(uv.y / H * 2.0);
  float f = abs(fract(ph + 0.5) - 0.5);
  float sd = (f - 0.5 * p_stripe) * span / cnt;
  float a2 = a + p_tilt * uv.y / H;
  float win = fill(-min(a2 - p_shed, p_take - a2) * span);
  float stripes = fillw(sd, 0.12) * win;
  vec3 band = mix(c1, c2, mod(floor(ph + 0.5), 2.0));
  // Countershading: the belly is the deeper colour, and a thin line of the third runs round the edge of the mantle.
  vec3 skin = mix(c0, mix(c0, c1, 0.6), smoothstep(0.15 * H, -0.7 * H, uv.y));
  skin = mix(skin, c2, (1.0 - fillw(d + 0.045, 0.1)) * fill(d));
  vec3 rgb = mix(skin, band, stripes);
  vec2 e = uv - vec2(0.66 * L, 0.2 * H);
  rgb = mix(rgb, c2, fillw(length(e) - 0.2 * H, 0.08));
  rgb = mix(rgb, c1 * 0.3, fillw(length(e) - 0.09 * H, 0.05));
  float cover = max(fillw(d, 0.25), EDGE * 0.25 * halo(max(d, 0.0), 0.08));
  return vec4(inked(rgb, d), cover);
}`,
});

export const cuttleWave = defineShape({
  name: 'cuttle-wave',
  about:
    'The dark wave over the cuttlefish skin, cut to the same silhouette: a band across the body at `wave` (head 0, tail 1), ' +
    '`band` wide as a share of the body, c0 its deep colour, c1 its lit edge.',
  params: { len: 0.8, hgt: 0.32, fin: 0.035, wave: -1, band: 0.14, tilt: 0.1 },
  thin: '',
  glsl: `${BODY}
vec4 shape(vec2 uv) {
  float L = p_len;
  float H = p_hgt;
  float d = cuttleBody(uv, L, H, p_fin);
  float span = 1.96 * L;
  float a = (0.96 * L - uv.x) / span + p_tilt * uv.y / H;
  float bw = p_band * span;
  float bd = abs(a - p_wave) * span - 0.5 * bw;
  float cover = fillw(max(d + 0.02, bd), 0.25);
  float lit = smoothstep(0.0, 1.0, 1.0 - clamp(-bd / max(0.5 * bw, 1e-4), 0.0, 1.0));
  vec3 rgb = mix(c0 * 0.4, c1, pow(lit, 3.0) * 0.7);
  return vec4(rgb, cover);
}`,
});

export const stripePatch = defineShape({
  name: 'stripe-patch',
  about:
    'A rough round patch crossed by stripes: c0 its ground (when `base` is 1) and c1 and c2 the stripes, in turn. With `base` 0 only the ' +
    'stripes are drawn, as a pattern laid on sand. `phase` slides the stripes across it.',
  params: { radius: 0.8, count: 5, stripe: 0.45, slant: 0.5, base: 1, phase: 0 },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  float ang = atan(uv.y, uv.x);
  float rr = p_radius * (1.0 + 0.08 * sin(ang * 3.0 + PLAY * 6.2831853) + 0.05 * sin(ang * 5.0 + PLAY * 17.0));
  float d = length(uv) - rr;
  float cnt = max(1.0, floor(p_count + 0.5));
  float ph = uv.x / (2.0 * p_radius) * cnt + p_slant * uv.y / p_radius * 0.3 + p_phase;
  float f = abs(fract(ph + 0.5) - 0.5);
  float sd = (f - 0.5 * p_stripe) * 2.0 * p_radius / cnt;
  float stripes = fillw(sd, 0.2);
  float base = step(0.5, p_base);
  vec3 rgb = mix(c0, mix(c1, c2, mod(floor(ph + 0.5), 2.0)), stripes);
  float cover = fill(d) * max(base, stripes);
  float dInk = mix(max(d, sd), d, base);
  return vec4(inked(rgb, dInk), cover);
}`,
});
