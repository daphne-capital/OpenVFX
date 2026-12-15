// A spider thread hanging from a rafter: the rafter, the thread itself (two fibres winding round each other, with a bead
// of light at each crossing) and the spider at its end. All three share one quad and one set of parameters, so they
// agree on where the thread ends. Sizes are in units: SIZE is the quad's half-size in units, the thread hangs from
// 0.45 units under the quad's top, `len` units long. Time runs on a 2 second round (T plus `off`), so a layer that
// loops every 2 seconds joins up; `spin` is a whole number of turns per round. No colour is written here: the layer's
// c0, c1 and c2 colour everything.
import { defineShape } from '../core/define.ts';

const COMMON_PARAMS = {
  len: 3, coil: 1.6, amp: 0.07, width: 0.04, spin: 1, sway: 1, off: 0, bloom: 1, mode: 0, size: 1, wide: 1.5, glint: 1,
};

const COMMON = `
float swayX(float yd) {
  float ph = 6.2831853 * (T + p_off) * 0.5;
  return p_sway * 0.14 * sin(ph) * (yd / 3.0);
}
float sdSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h);
}
`;

/** The thread: two fibres winding round each other, or (mode 1) only the beads of light at their crossings. */
export const spiderThread = defineShape({
  name: 'spider-thread',
  about: 'A silk thread hanging down from 0.45 units under the quad top: two fibres winding round each other (mode 0) or the beads of light where they cross (mode 1).',
  params: COMMON_PARAMS,
  glsl: `${COMMON}
vec4 shape(vec2 uv) {
  vec2 pu = uv * SIZE;
  float yd = SIZE.y - 0.45 - pu.y;
  if (yd < 0.0 || yd > p_len) return vec4(0.0);
  float x = pu.x - swayX(yd);
  float spin = 6.2831853 * p_spin * (T + p_off) * 0.5;
  float ang = 6.2831853 * p_coil * yd - spin;
  float a = p_amp * sin(ang);
  float w = p_width;
  float soft = clamp(EDGE * 2.0, 0.0, 1.0);
  float front = step(0.0, cos(ang));
  float lead = smoothstep(0.0, 0.2, yd);
  float tail = 1.0 - 0.6 * smoothstep(p_len - 0.5, p_len, yd);
  if (p_mode > 0.5) {
    float k = floor(ang / 3.14159265 + 0.5);
    float yN = (k * 3.14159265 + spin) / (6.2831853 * p_coil);
    float dn = length(vec2(x, yd - yN));
    float shimmer = 0.5 + 0.5 * sin(6.2831853 * (T + p_off) + k * 1.7);
    float r = (0.03 * p_glint + 0.6 * w) * (0.85 + 0.75 * shimmer * (0.5 + 0.5 * hash21(vec2(k, 3.0))));
    r = min(r, 0.15 / p_coil);
    float bead = fillw(dn - r, 0.1) * lead * tail * step(0.1, yd) * step(yN, p_len);
    float star = soft * 0.55 * p_bloom * halo(dn, 0.2 * p_glint) * (0.4 + 0.6 * shimmer) * lead * tail;
    return vec4(c0, max(bead, star));
  }
  float da = abs(x - a);
  float db = abs(x + a);
  float ca = stroke(da, w) * lead * tail;
  float cb = stroke(db, w) * lead * tail;
  float wa = ca * (0.4 + 0.6 * front);
  float wb = cb * (1.0 - 0.6 * front);
  vec3 rgb = mix(c2, c0, clamp(wa / max(wa + wb, 0.0001), 0.0, 1.0));
  float hi = max(stroke(da, w * 0.35) * front, stroke(db, w * 0.35) * (1.0 - front)) * lead * tail;
  rgb = mix(rgb, c1, hi * 0.8);
  float glowing = soft * 0.4 * p_bloom * halo(min(da, db), 0.16) * lead * tail * (0.6 + 0.4 * sin(6.2831853 * (T + p_off) * 0.5 + yd));
  return vec4(rgb, max(max(ca, cb), glowing));
}`,
});

/** The spider at the end of the thread. */
export const spiderBody = defineShape({
  name: 'spider-body',
  about: 'A small spider hanging at the lower end of the thread (`len`), swaying with it: body in c0, legs in c0, a stripe and eyes in c2 and c1.',
  params: COMMON_PARAMS,
  glsl: `${COMMON}
vec4 shape(vec2 uv) {
  vec2 pu = uv * SIZE;
  float yd = SIZE.y - 0.45 - pu.y;
  float s = max(p_size, 0.001);
  vec2 c = vec2(swayX(p_len), SIZE.y - 0.45 - p_len - 0.2 * s);
  vec2 q = (pu - c) / s;
  float dAb = (length((q - vec2(0.0, -0.07)) / vec2(0.1, 0.13)) - 1.0) * 0.1;
  float dHd = length(q - vec2(0.0, 0.1)) - 0.065;
  float dBody = min(dAb, dHd) * s;
  vec2 qa = vec2(abs(q.x), q.y);
  float dl = 9.0;
  float beat = 6.2831853 * (T + p_off);
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    float wig = 0.012 * sin(beat + fi * 1.3);
    vec2 b = vec2(0.04, 0.09 - 0.045 * fi);
    vec2 k = vec2(0.17 + 0.02 * fi, 0.17 - 0.07 * fi + wig);
    vec2 f = vec2(0.26 + 0.04 * fi, 0.0 - 0.12 * fi - wig);
    dl = min(dl, min(sdSeg(qa, b, k), sdSeg(qa, k, f)));
  }
  dl *= s;
  float legW = 0.014 * s;
  float body = fillw(dBody, 0.1);
  float legs = stroke(dl, legW);
  float stripe = step(abs(q.x), 0.022) * step(q.y, 0.0) * step(-0.16, q.y);
  float eyes = step(length(vec2(abs(q.x) - 0.028, q.y - 0.12)), 0.016);
  vec3 rgb = mix(c0, c2, stripe);
  rgb = mix(rgb, c1, eyes);
  float live = step(0.05, p_size) * step(0.05, p_len);
  return vec4(inked(rgb, dBody), max(body, legs) * live);
}`,
});

/** The rafter the thread hangs from. */
export const rafterBeam = defineShape({
  name: 'rafter-beam',
  about: 'A short wooden beam across the top of the quad, `wide` units long, with grain in c0 and a lit top edge in c1.',
  params: COMMON_PARAMS,
  glsl: `vec4 shape(vec2 uv) {
  vec2 pu = uv * SIZE;
  vec2 q = pu - vec2(0.0, SIZE.y - 0.45 + 0.1);
  vec2 hb = vec2(p_wide * 0.5, 0.1 * min(1.0, p_wide / 0.4));
  if (p_wide < 0.05) return vec4(0.0);
  float r = 0.05;
  vec2 e = abs(q) - hb + r;
  float d = length(max(e, 0.0)) + min(max(e.x, e.y), 0.0) - r;
  float grain = step(0.8, fract(q.y * 9.0 + 0.4 * sin(q.x * 4.0)));
  float edge = smoothstep(0.03, 0.09, q.y);
  vec3 rgb = mix(mix(c0, c0 * 0.7, grain), c1, 0.55 * edge);
  return vec4(inked(rgb, d), fillw(d, 0.1));
}`,
});
