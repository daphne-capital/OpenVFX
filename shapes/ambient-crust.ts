// A wind-packed snow crust that a line of hooves breaks through, drawn as three modes of one shape so the layers share
// one set of numbers and the cracks, pits and crust always agree:
//   mode 0  the cracks: dark splits that spread from each pit, branch, and link the pits into a network;
//   mode 1  the pits: the holes the forefeet punch, with a broken lip of crust round each;
//   mode 2  the crust: the pale packed surface the pits and cracks sit in, with wind ripples and drifted edges.
//
// Everything is measured in half-widths of the quad (the quad is wide and low, so the y axis uses the same unit):
// a scaled effect stays the same picture. The pits break in turn, one every `step` seconds, read from T, and
// the network keeps growing from then on. T keeps counting across periods of a looping layer, so the picture
// holds still once everything has spread. `life` shrinks pits and cracks shut: the effect closes it over the release.
import { defineShape } from '../core/define.ts';

export const crustBreak = defineShape({
  name: 'crust-break',
  about:
    'A snow crust broken by a row of pits. mode 0 draws the cracks (c0 the split, c1 its lit lip), mode 1 the pits ' +
    '(c0 the hole, c1 the broken lip, c2 loose slabs), mode 2 the packed crust (c0 its body, c1 its ripples, c2 pale crests). Sizes are in half-widths of the quad.',
  params: {
    mode: 0,
    holes: 5,
    gap: 0.2,
    snap: 0.16,
    step: 0.5,
    hole: 0.06,
    reach: 0.16,
    spread: 0.9,
    wobble: 0.5,
    branch: 0.6,
    rays: 5,
    net: 0.7,
    width: 0.008,
    life: 1,
    padx: 0.9,
    pady: 0.4,
  },
  thin: 'life',
  glsl: `const float TAUV = 6.2831853;
float h1(float i, float k, float s) { return hash21(vec2(i * 3.17 + k * 1.31 + s * 0.57, fract(PLAY * 7.13) * 23.0 + s * 5.0)); }
float segD(vec2 q, vec2 a, vec2 b) {
  vec2 pa = q - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 0.000001), 0.0, 1.0);
  return length(pa - ba * h);
}
float prog(float t0, float dur) {
  float x = clamp((T - t0) / max(dur, 0.01), 0.0, 1.0);
  return 1.0 - (1.0 - x) * (1.0 - x) * (1.0 - x);
}
vec2 holeAt(int i) {
  float f = float(i);
  float side = mod(f, 2.0) * 2.0 - 1.0;
  float n = floor(p_holes + 0.5);
  return vec2((f - 0.5 * (n - 1.0)) * p_gap, side * 0.3 * p_gap);
}
float holeTime(int i) { return float(i) * p_step; }
// A two-piece crack a, b, c grown to g (0..1), a little narrower out at its tip. 1000 while it has not started.
float crackD(vec2 q, vec2 a, vec2 b, vec2 c, float g, float w) {
  if (g <= 0.0) return 1000.0;
  float g1 = clamp(g * 2.0, 0.0, 1.0);
  float d = segD(q, a, a + (b - a) * g1) - w * (1.0 - 0.3 * g1);
  if (g > 0.5) d = min(d, segD(q, b, b + (c - b) * clamp(g * 2.0 - 1.0, 0.0, 1.0)) - w * 0.62);
  return d;
}
// A crack linking pit a to pit b: it grows from both ends and meets in a kinked middle.
float linkD(vec2 q, vec2 a, vec2 b, float l, float seed, float w) {
  vec2 ab = b - a;
  float len = length(ab);
  if (l <= 0.0 || segD(q, a, b) > 0.45 * len + w * 4.0) return 1000.0;
  vec2 dir = ab / max(len, 0.0001);
  vec2 nrm = vec2(-dir.y, dir.x);
  vec2 m = (a + b) * 0.5 + nrm * (h1(seed, 1.0, 11.0) - 0.5) * 0.3 * len;
  vec2 ka = mix(a, m, 0.5) + nrm * (h1(seed, 2.0, 11.0) - 0.5) * 0.22 * len;
  vec2 kb = mix(b, m, 0.5) + nrm * (h1(seed, 3.0, 11.0) - 0.5) * 0.22 * len;
  float hr = p_hole * p_life * 0.9;
  return min(crackD(q, a + dir * hr, ka, m, l, w), crackD(q, b - dir * hr, kb, m, l, w));
}
float crackField(vec2 q) {
  float d = 1000.0;
  float n = floor(p_holes + 0.5);
  float rays = floor(p_rays + 0.5);
  float hr = p_hole * p_life;
  float w = p_width * p_life;
  float lim = p_reach * 1.5 + hr * 2.0 + w * 4.0;
  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    vec2 c = holeAt(i);
    vec2 rel = q - c;
    if (fi < n && dot(rel, rel) < lim * lim) {
      float g = prog(holeTime(i) + 0.05, p_spread);
      float spin = h1(fi, 9.0, 3.0) * TAUV;
      for (int k = 0; k < 8; k++) {
        float fk = float(k);
        if (fk < rays) {
          float a = spin + (fk + (h1(fi, fk, 4.0) - 0.5) * 0.6) / rays * TAUV;
          float len = p_reach * (0.6 + 0.8 * h1(fi, fk, 5.0));
          vec2 d1 = vec2(cos(a), sin(a));
          float a2 = a + (h1(fi, fk, 6.0) - 0.5) * 2.0 * p_wobble;
          vec2 d2 = vec2(cos(a2), sin(a2));
          vec2 pa = c + d1 * hr * 0.9;
          vec2 pb = pa + d1 * len * 0.5;
          vec2 pc = pb + d2 * len * 0.5;
          d = min(d, crackD(q, pa, pb, pc, g, w));
          if (p_branch > 0.02) {
            float a3 = a2 + (step(0.5, h1(fi, fk, 7.0)) * 2.0 - 1.0) * (0.6 + 0.5 * h1(fi, fk, 8.0));
            vec2 pe = pb + vec2(cos(a3), sin(a3)) * len * 0.45 * p_branch;
            d = min(d, crackD(q, pb, pb + (pe - pb) * 0.5, pe, g * 2.0 - 1.0, w * 0.6));
          }
        }
      }
    }
  }
  if (p_net > 0.02) {
    for (int i = 0; i < 7; i++) {
      if (float(i) + 1.0 < n) {
        float l = prog(holeTime(i + 1) + 0.12, p_spread * 1.1);
        d = min(d, linkD(q, holeAt(i), holeAt(i + 1), l, float(i), w));
      }
    }
    for (int i = 0; i < 6; i++) {
      if (float(i) + 2.0 < n && p_net > 0.3 + 0.65 * h1(float(i), 5.0, 13.0)) {
        float l = prog(holeTime(i + 2) + 0.3, p_spread * 1.3);
        d = min(d, linkD(q, holeAt(i), holeAt(i + 2), l, float(i) + 20.0, w * 0.75));
      }
    }
  }
  return d;
}
vec4 pits(vec2 q) {
  float n = floor(p_holes + 0.5);
  float pit = 0.0;
  float rim = 0.0;
  float slab = 0.0;
  float inner = 1.0;
  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    vec2 c = holeAt(i);
    vec2 rel = q - c;
    float r = length(rel);
    if (fi < n && r < p_hole * 3.2 + 0.01) {
      float x = clamp((T - holeTime(i)) / max(p_snap, 0.02), 0.0, 1.0);
      // A hard crunch: the pit snaps out past its size and settles.
      float pop = x <= 0.0 ? 0.0 : (x < 0.6 ? (1.0 + 0.18 * step(p_snap, 0.3)) * (1.0 - pow(1.0 - x / 0.6, 3.0)) : 1.0 + 0.18 * step(p_snap, 0.3) * (1.0 - (x - 0.6) / 0.4));
      float sz = p_hole * p_life * (0.85 + 0.3 * h1(fi, 0.0, 14.0)) * pop;
      float ang = atan(rel.y, rel.x);
      float ph = h1(fi, 1.0, 15.0) * TAUV;
      float rj = sz * (1.0 + 0.16 * sin(ang * 3.0 + ph) + 0.09 * sin(ang * 5.0 + ph * 2.3));
      vec2 on = vec2(cos(ang), sin(ang)) * 1.9 + fi * 7.3;
      float lip = rj * (1.2 + 0.4 * vnoise(on));
      pit = max(pit, sz > 0.0 ? fillw(r - rj, 0.04) : 0.0);
      float rimA = sz > 0.0 ? fillw(r - lip, 0.04) : 0.0;
      rim = max(rim, rimA);
      inner = min(inner, rimA > 0.0 ? smoothstep(0.0, 1.0, r / max(rj, 0.0001)) : 1.0);
      slab = max(slab, rimA * step(0.55, vnoise(rel / max(sz, 0.0001) * 1.3 + fi * 7.3)));
    }
  }
  vec3 col = mix(mix(c1, c2, slab), c0 * (0.5 + 0.5 * inner), step(0.5, pit));
  return vec4(col, max(rim, pit));
}
vec4 crust(vec2 q) {
  vec2 e = vec2(p_padx, p_pady) * p_life;
  vec2 qq = q;
  float drift = (fbm(q * 5.0 + PLAY * 9.0) - 0.5) * 0.14;
  vec2 dd = abs(qq) - e + 0.12;
  float d = length(max(dd, 0.0)) + min(max(dd.x, dd.y), 0.0) - 0.12 + drift;
  float rip = 0.5 + 0.5 * sin(q.y * 38.0 + fbm(q * vec2(3.0, 9.0) + 2.0) * 7.0 + q.x * 3.0);
  float sheen = fbm(q * 7.0 + 11.0);
  vec3 col = mix(c0, c1, clamp(0.3 + 0.5 * rip * sheen + 0.4 * (sheen - 0.4), 0.0, 1.0));
  col = mix(col, c2, smoothstep(0.4, 0.7, 0.4 * rip + sheen * 0.7) * 0.85);
  return vec4(inked(col, d), fillw(d, 0.25));
}
vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, uv.y * SIZE.y / SIZE.x);
  if (p_mode > 1.5) return crust(q);
  if (p_mode > 0.5) return pits(q);
  float d = crackField(q);
  float w = p_width * p_life;
  float core = fillw(d, 0.03);
  float lip = fillw(d - w * 1.6, 0.03) * mix(1.0, 0.6, clamp(EDGE * 2.0, 0.0, 1.0));
  return vec4(mix(c1, c0 * 0.8, core), max(core, lip));
}`,
});
