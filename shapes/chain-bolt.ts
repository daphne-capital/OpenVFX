// A pinned horizontal lightning hop: a jagged, forked electric channel connecting (-halfLen, 0) to (+halfLen, 0)
// in effect units (read from SIZE), with both ends pinned cleanly to their target points, up to three branching
// forks, live crackle, and clean thin-out for flat themes.
import { defineShape } from '../core/define.ts';

/**
 * One segment of chain lightning pinned to both endpoints (-halfLen, 0) and (+halfLen, 0) in effect units.
 * `c0` is the white-hot core, `c1` the bright electric body (`primary`), and `c2` the rim, outer glow and cooled
 * afterglow (`secondary`). Setting `width` below 0.022 on flat themes (or 0.005 on soft themes) draws nothing so
 * flat themes end cleanly with no thin ink worms or popping 1-pixel bars.
 */
export const chainBolt = defineShape({
  name: 'chain-bolt',
  about: 'A jagged, forked lightning hop pinned cleanly to both endpoints with crackle, branching forks and glow.',
  params: {
    /** Half the segment length between two hop points, in effect units. */
    halfLen: 0.9,
    /** Half-width of the main bolt channel, in effect units. */
    width: 0.09,
    /** Sideways jagged displacement amplitude, in effect units. */
    jag: 0.24,
    /** Number of short side forks sprouting off the hop, 0..3. */
    forks: 2,
    /** Re-randomisation rate for fine kinks in Hz; 0 holds still (reduced motion). */
    crackle: 18,
    /** Leader reach from start (0) to far endpoint (1). */
    reach: 1,
    /** Soft glow intensity multiplier, 0..1.5. */
    glow: 1,
    /** Fork visibility multiplier, 0..1. */
    forkFade: 1,
    /** Cooling shift toward c2 as the bolt fades, 0..1. */
    cool: 0,
    /** Constant per-hop random seed, 0..1. */
    seed: 0.5,
    /** 1 on flat themes (crisp solid body + proportional ink, clean cutoff), 0 on soft themes. */
    flat: 0,
  },
  glsl: `float cKink(float x, float s) {
  float i = floor(x);
  return mix(hash21(vec2(i, s)), hash21(vec2(i + 1.0, s)), x - i) * 2.0 - 1.0;
}

float cSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0));
}

// Sideways kink offset along a pinned hop t in [0, 1]: guaranteed 0 at both endpoints t = 0 and t = 1.
float cPath(float t, float jag, float s1, float s2) {
  float pin = min(1.0, t * 10.0) * min(1.0, (1.0 - t) * 10.0);
  return pin * jag * (cKink(t * 4.0, s1) + 0.42 * cKink(t * 10.0, s2));
}

// Distance in effect units from p to the jagged hop [-halfLen, +halfLen] along x.
// x: fine jagged segments (10 steps); y: coarse backbone (4 steps) for smooth outer halo.
vec2 cBoltDist(vec2 p, float halfLen, float jag, float s1, float s2, out float t) {
  float len = max(2.0 * halfLen, 0.05);
  t = clamp((p.x + halfLen) / len, 0.0, 1.0);
  float fine = floor(t * 10.0);
  float big = floor(t * 4.0);
  vec2 d = vec2(1e3);
  vec2 fa = vec2(0.0), ba = vec2(0.0);
  for (int j = -1; j <= 2; j++) {
    float tf = clamp((fine + float(j)) / 10.0, 0.0, 1.0);
    float tb = clamp((big + float(j)) / 4.0, 0.0, 1.0);
    vec2 fb = vec2((tf - 0.5) * len, cPath(tf, jag, s1, s2));
    float pinB = min(1.0, tb * 10.0) * min(1.0, (1.0 - tb) * 10.0);
    vec2 bb = vec2((tb - 0.5) * len, pinB * jag * cKink(tb * 4.0, s1));
    if (j > -1) d = min(d, vec2(cSeg(p, fa, fb), cSeg(p, ba, bb)));
    fa = fb;
    ba = bb;
  }
  return d;
}

vec4 shape(vec2 uv) {
  float minW = p_flat > 0.5 ? 0.022 : 0.005;
  if (p_width < minW) return vec4(0.0);
  vec2 p = uv * SIZE;
  float sy = max(SIZE.y, 1e-4);
  float halfLen = max(p_halfLen, 0.05);
  float len = 2.0 * halfLen;

  // Keep hash inputs small for GPU precision.
  float s1 = 5.0 + fract(p_seed) * 89.0;
  float tick = p_crackle > 0.5 ? floor(min(T, 0.65) * p_crackle) : 0.0;
  float s2 = s1 + 19.0 + 3.0 * mod(tick, 31.0);

  // Main pinned hop channel.
  float t;
  vec2 dd = cBoltDist(p, halfLen, p_jag, s1, s2, t);
  float w = max(p_width * (0.86 + 0.14 * sin(t * 3.1415926)), PIXEL * sy * 0.5);
  float lit = p_reach >= 0.999 ? 1.0 : smoothstep(p_reach + 0.04, p_reach - 0.08, t);

  // Convert distances to uv.y units so fillw(), inked() and PIXEL work cleanly across all themes.
  float dMain = (dd.x - w) / sy;
  float dInner = (dd.x - w * 0.68) / sy;
  float dCore = (dd.x - w * 0.36) / sy;

  float body = fillw(dMain, 0.25) * lit;
  float inner = fillw(dInner, 0.22) * lit;
  float core = fillw(dCore, 0.2) * lit;
  float rim = dMain + (1.0 - step(0.02, lit)) * 9.0;

  float haloR = (w * 4.8 + 0.2) / sy;
  float edgeFade = (1.0 - smoothstep(0.84, 1.0, abs(uv.y))) * (1.0 - smoothstep(0.9, 1.0, abs(uv.x)));
  float glowA = halo(max(dd.y - w, 0.0) / sy, haloR) * lit * edgeFade;

  // Up to 3 jagged side forks sprouting off the main channel (fixed 3 steps, no early break for D3D derivatives).
  for (int k = 0; k < 3; k++) {
    float fk = float(k);
    float live = fk < p_forks ? 1.0 : 0.0;
    float h0 = hash21(vec2(s1 + 4.0, fk * 9.0 + 1.0));
    float h1 = hash21(vec2(s1 + 13.0, fk * 9.0 + 2.0));
    float tb = 0.2 + 0.27 * fk + 0.1 * (h0 - 0.5);
    vec2 root = vec2((tb - 0.5) * len, cPath(tb, p_jag, s1, s2));
    float side = mod(fk + floor(p_seed * 2.0), 2.0) < 0.5 ? 1.0 : -1.0;
    float ang = side * (0.58 + 0.44 * h1);
    vec2 fdir = vec2(cos(ang), sin(ang));
    vec2 q = p - root;
    vec2 lq = vec2(dot(q, fdir), dot(q, vec2(-fdir.y, fdir.x)));
    float flen = clamp(len * (0.36 + 0.18 * h1), 0.32, 1.15);
    float tf = clamp(lq.x / flen, 0.0, 1.0);
    // 3-segment fork kink pinned to root (tf = 0) and tapering toward tip (tf = 1).
    float k1 = p_jag * 0.48 * cKink(1.3 + fk, s2 + 37.0);
    float k2 = p_jag * 0.42 * cKink(2.7 + fk, s1 + 53.0);
    vec2 p0 = vec2(0.0, 0.0);
    vec2 p1 = vec2(flen * 0.48, k1);
    vec2 p2 = vec2(flen, k2);
    float df = min(cSeg(lq, p0, p1), cSeg(lq, p1, p2));
    float forkVis = p_flat > 0.5 ? step(0.35, p_forkFade) : p_forkFade;
    float wf = max(w * 0.65 * (1.0 - 0.52 * tf) * mix(1.0, p_forkFade, p_flat), PIXEL * sy * 0.45);
    float sf = live * forkVis * step(tb, p_reach + 0.02) * (1.0 - 0.45 * (1.0 - p_flat) * smoothstep(0.68, 1.0, tf));
    float dF = (df - wf) / sy;
    body = max(body, fillw(dF, 0.22) * sf);
    inner = max(inner, fillw((df - wf * 0.65) / sy, 0.2) * sf);
    core = max(core, fillw((df - wf * 0.34) / sy, 0.18) * sf);
    rim = min(rim, dF + (1.0 - step(0.02, sf)) * 9.0);
    glowA = max(glowA, halo(max(df - wf, 0.0) / sy, haloR * 0.7) * sf * 0.78 * edgeFade);
  }

  // Hot white core (c0) -> electric primary (c1) -> cooled secondary rim (c2).
  // Scale ink distance inversely when thin so toon bolts keep bright colour inside a crisp ink border.
  float b = max(body, 1e-4);
  vec3 hot = mix(c2, mix(c1, c0, clamp(core / b, 0.0, 1.0)), clamp(inner / b, 0.0, 1.0));
  hot = mix(hot, mix(c2, c1, 0.35), p_cool);
  float inkScale = max(1.0, 0.095 / max(w / sy, 1e-4));
  hot = inked(hot, rim * inkScale);

  float softGlow = EDGE * glowA * p_glow;
  vec3 outRgb = mix(c2, c1, clamp(glowA * 1.4 - p_cool, 0.0, 1.0));
  float a = body + softGlow * (1.0 - body);
  vec3 rgb = (hot * body + outRgb * softGlow * (1.0 - body)) / max(a, 1e-4);
  return vec4(rgb, clamp(a, 0.0, 1.0));
}`,
});
