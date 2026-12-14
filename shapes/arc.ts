// A held electric arc between two electrodes at (-len/2, 0) and (+len/2, 0) in quad-local effect units.
// Draw with `main: 1, branch: 0` for the primary channel, `main: 0, branch: 1` for dying side branches,
// or with a different `offset` seed for a thin companion filament. Uses U (periodic 0..1) and PLAY so
// looping / reactive effects wrap seamlessly without jumping.
import { defineShape } from '../core/define.ts';

export const electricArc = defineShape({
  name: 'electric-arc',
  about: 'A jagged crackling electric arc pinned between two endpoints with optional dying side branches and a snap-open close.',
  params: {
    /** Quad half-width and half-height in effect units. */
    hw: 2.4,
    hh: 1.5,
    /** Span between the two endpoints, in effect units. */
    len: 3.4,
    /** Channel half-width in effect units. */
    width: 0.1,
    /** Sideways kink amplitude in effect units. */
    jag: 0.42,
    /** Periodic wandering bow amplitude in effect units. */
    bow: 0.24,
    /** Integer path redraws per period (0 holds a calm steady path). */
    hops: 12,
    /** Extra seed offset so companion filaments follow a distinct path. */
    offset: 0,
    /** 1 draws the main channel between the endpoints, 0 hides it. */
    main: 1,
    /** Branch activity (0 off, 1 occasional, 2.5 frequent long forks). */
    branch: 0,
    /** Soft glow reach in effect units. */
    halo: 0.55,
    /** Glow strength multiplier. */
    glow: 1,
    /** 1 keeps the arc whole; lowering toward 0 tears a snap gap outward from the middle. */
    keep: 1,
  },
  glsl: `float arcKink(float x, float s) {
  float i = floor(x);
  return mix(hash21(vec2(i, s)), hash21(vec2(i + 1.0, s)), x - i) * 2.0 - 1.0;
}
float arcSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0));
}
// Sideways displacement of the held arc at s in 0..1, pinned cleanly to 0 at both electrodes.
float arcOffset(float s, float jag, float bow, float phase, float s1, float s2) {
  float endPin = min(1.0, min(s, 1.0 - s) * 14.0);
  float bell = sin(s * 3.14159265);
  float drift = bow * sin(phase) * bell;
  float kinks = (0.72 * arcKink(s * 6.0, s1) + 0.34 * arcKink(s * 16.0, s2)) * jag * endPin * (0.42 + 0.58 * bell);
  return drift + kinks;
}
// Distance from p to a jagged line spanning x in [-len/2, +len/2].
// Returns x = exact fine-kink distance, y = smoother big-kink distance for soft glow.
vec2 arcMainDist(vec2 p, float len, float jag, float bow, float phase, float s1, float s2, out float sOut) {
  sOut = clamp((p.x + len * 0.5) / max(len, 0.05), 0.0, 1.0);
  float fine = floor(sOut * 16.0);
  float big = floor(sOut * 6.0);
  vec2 d = vec2(1e3);
  vec2 fa = vec2(0.0), ba = vec2(0.0);
  for (int j = -1; j <= 2; j++) {
    float sf = clamp((fine + float(j)) / 16.0, 0.0, 1.0);
    float sb = clamp((big + float(j)) / 6.0, 0.0, 1.0);
    vec2 fb = vec2((sf - 0.5) * len, arcOffset(sf, jag, bow, phase, s1, s2));
    float bPin = min(1.0, min(sb, 1.0 - sb) * 14.0) * (0.42 + 0.58 * sin(sb * 3.14159265));
    vec2 bb = vec2((sb - 0.5) * len, bow * sin(phase) * sin(sb * 3.14159265) + 0.72 * arcKink(sb * 6.0, s1) * jag * bPin);
    if (j > -1) d = min(d, vec2(arcSeg(p, fa, fb), arcSeg(p, ba, bb)));
    fa = fb;
    ba = bb;
  }
  return d;
}
// Distance to a short jagged branch starting at (0, 0) along +x for length blen.
float arcBranchDist(vec2 q, float blen, float bjag, float sb, out float tb) {
  tb = clamp(q.x / max(blen, 0.05), 0.0, 1.0);
  float seg = floor(tb * 6.0);
  float d = 1e3;
  vec2 a = vec2(0.0);
  for (int j = -1; j <= 2; j++) {
    float t = clamp((seg + float(j)) / 6.0, 0.0, 1.0);
    float pin = min(1.0, t * 6.0);
    vec2 b = vec2(t * blen, pin * bjag * arcKink(t * 6.0, sb));
    if (j > -1) d = min(d, arcSeg(q, a, b));
    a = b;
  }
  return d;
}
vec4 shape(vec2 uv) {
  vec2 p = vec2(uv.x * p_hw, uv.y * p_hh);
  float hops = floor(p_hops + 0.5);
  float hop = hops > 0.5 ? mod(floor(U * hops), hops) : 0.0;
  float hopU = hops > 0.5 ? fract(U * hops) : U;
  // Keep hash seeds small and periodic over U so loops join seamlessly and GPU precision stays sharp.
  float baseSeed = 7.0 + fract(PLAY * 19.3 + p_offset * 0.37) * 53.0;
  float s1 = mod(baseSeed + hop * 3.17, 91.0) + 1.0;
  float s2 = mod(baseSeed + 29.0 + hop * 7.43, 91.0) + 1.0;
  float phase = U * 6.2831853 + PLAY * 6.2831853 + p_offset * 1.9;

  // Sharpen edge softness so a thin electric core stays crisp on neon while keeping flat themes solid.
  const float K = 4.2;
  float body = 0.0;
  float inner = 0.0;
  float core = 0.0;
  float rim = 9.0;
  float glowA = 0.0;

  // ---- Main crackling channel between (-len/2, 0) and (+len/2, 0).
  float s;
  vec2 dd = arcMainDist(p, p_len, p_jag, p_bow, phase, s1, s2, s);
  if (p_main > 0.5) {
    // On stop, p_keep drops 1 -> 0: the snapped ends narrow to sharp glowing tips retracting toward both electrodes,
    // while the soft glow fades gently around the opening gap so there is never a hard vertical slice.
    float midDist = abs(s - 0.5) * 2.0;
    float gapEdge = 1.0 - p_keep;
    float tipTaper = p_keep >= 0.999 ? 1.0 : smoothstep(gapEdge, gapEdge + 0.16, midDist) * smoothstep(0.0, 0.12, p_keep);
    float glowFade = p_keep >= 0.999 ? 1.0 : smoothstep(max(0.0, gapEdge - 0.12), gapEdge + 0.22, midDist) * smoothstep(0.0, 0.16, p_keep);
    float w = p_width * (0.76 + 0.24 * sin(s * 3.14159265)) * tipTaper;
    float d = dd.x;
    float live = step(0.004, w);
    body = fill((d - w) * K) * live;
    inner = fill((d - w * 0.68) * K) * live;
    core = fill((d - w * 0.36) * K) * live;
    rim = d - w + (1.0 - live) * 9.0;
    glowA = halo(max(dd.y - w, 0.0), p_halo) * glowFade;
  }

  // ---- Occasional dying side branches rooted directly on the main arc's path.
  if (p_branch > 0.01) {
    for (int k = 0; k < 3; k++) {
      float fk = float(k);
      float bh = mod(hop + fk * 2.0, max(hops, 1.0));
      float hChance = hash21(vec2(baseSeed + 13.0 + fk * 5.0, bh + 1.0));
      // Higher branchRate raises how often each slot fires and how far the fork reaches.
      float thresh = clamp(p_branch * 0.38, 0.0, 0.94);
      float on = step(hChance, thresh) * smoothstep(0.0, 0.15, p_keep);
      // Branch darts out rapidly at the start of its hop, then tapers cleanly to 0 width before the hop ends.
      float life = smoothstep(0.0, 0.16, hopU) * (1.0 - smoothstep(0.48, 0.94, hopU));
      float grow = smoothstep(0.0, 0.34, hopU);
      float hPos = hash21(vec2(baseSeed + 31.0 + fk * 9.0, bh + 3.0));
      float hAng = hash21(vec2(baseSeed + 47.0 + fk * 11.0, bh + 5.0));
      float rootS = 0.18 + 0.64 * hPos;
      vec2 root = vec2((rootS - 0.5) * p_len, arcOffset(rootS, p_jag, p_bow, phase, s1, s2));
      float side = mod(fk + floor(hPos * 4.0), 2.0) < 0.5 ? 1.0 : -1.0;
      float dirAng = side * (0.65 + 0.55 * hAng) + (hPos - 0.5) * 0.35;
      vec2 bDir = vec2(cos(dirAng), sin(dirAng));
      vec2 q = p - root;
      vec2 lq = vec2(dot(q, bDir), dot(q, vec2(-bDir.y, bDir.x)));
      float blen = max(0.2, p_len * (0.18 + 0.12 * min(p_branch, 2.0)) * (0.65 + 0.35 * hAng) * grow);
      float tb;
      float df = arcBranchDist(lq, blen, p_jag * 0.42, mod(s2 + 19.0 + fk * 13.0, 89.0) + 1.0, tb);
      float wf = p_width * 0.78 * (1.0 - 0.58 * tb) * life * on;
      float bLive = step(0.004, wf) * (1.0 - smoothstep(0.75, 1.0, tb));
      body = max(body, fill((df - wf) * K) * bLive);
      inner = max(inner, fill((df - wf * 0.65) * K) * bLive);
      core = max(core, fill((df - wf * 0.32) * K) * bLive);
      rim = min(rim, df - wf + (1.0 - bLive) * 9.0);
      glowA = max(glowA, halo(max(df - wf, 0.0), p_halo * 0.65) * on * life * 0.75);
    }
  }

  float b = max(body, 1e-4);
  vec3 hot = mix(c2, mix(c1, c0, clamp(core / b, 0.0, 1.0)), clamp(inner / b, 0.0, 1.0));
  // Keep cartoon ink outlines crisp and slender (about a quarter of the channel width) so thin strands and
  // branches keep a vivid bright fill inside their ink border instead of turning solid ink.
  float inkMult = 0.14 / max(p_width, 0.04);
  hot = inked(hot, rim * inkMult);
  // Soft light halo on glowing themes only; flat themes stay crisp and solid with zero dithered checkerboard or peach haze.
  float outA = EDGE * glowA * p_glow;
  vec3 outRgb = mix(c2, c1, clamp(glowA * 1.35, 0.0, 1.0));
  float a = body + outA * (1.0 - body);
  vec3 rgb = (hot * body + outRgb * outA * (1.0 - body)) / max(a, 1e-4);
  return vec4(rgb, a);
}`,
});
