// Poison shapes: a thin low-clinging organic haze on the floor, and an upright sickly body pulse for 1 s damage ticks.
// Both loop seamlessly over U, use PLAY (never SEED) for stable per-play variation, and paint strictly with c0, c1, c2.
import { defineShape } from '../core/define.ts';

/**
 * A thin, sickly haze clinging low around a character's feet (use with space: 'ground').
 * Soft themes draw an airy undulating mist collar; flat themes draw broken, organic billowing wisps of mist
 * (never a heavy solid ring), thinning cleanly to nothing as `lift` rises to 1 on stop.
 */
export const poisonHaze = defineShape({
  name: 'poison-haze',
  about: 'A thin, sickly organic haze clinging low around a character, drifting smoothly in a seamless loop.',
  params: {
    /** Outer reach of the haze wisps, as a share of the quad half-size. */
    radius: 0.78,
    /** Inner clear space where the character stands, as a share of `radius`. */
    inner: 0.4,
    /** Visibility and thickness of the haze, 0..2. */
    strength: 1,
    /** Lifting / closing progress, 0 while held to 1 as the haze lifts away on stop. */
    lift: 0,
    /** Opening progress, 0..1 (used in flat themes so the haze grows in cleanly without an alpha ghost). */
    grow: 1,
    /** Whole cycles of drift per period (0 for reduced motion). */
    drift: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  float str = clamp(p_strength, 0.0, 2.0);
  float open = clamp(1.0 - p_lift * 1.25, 0.0, 1.0) * clamp(p_grow, 0.0, 1.0);
  if (str < 0.005 || open < 0.01) return vec4(c0, 0.0);

  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  float cyc = 6.2831853 * U * floor(p_drift + 0.5);
  float ph = PLAY * 6.2831853;

  // Seamless looping domain-warped fbm using circular time coordinates.
  vec2 loopOff = vec2(cos(cyc + ph), sin(cyc + ph)) * 0.52 * step(0.5, p_drift);
  float n1 = fbm(uv * 3.5 + loopOff + vec2(fract(PLAY * 7.3) * 4.0, fract(PLAY * 13.7) * 4.0));
  float n2 = vnoise(vec2(ang * 2.5 - cyc * 0.5, r * 3.2) + vec2(fract(PLAY * 5.1) * 6.0));

  float rad = p_radius * (0.74 + 0.26 * p_grow) * (1.0 - 0.2 * p_lift);
  float lobe = 0.1 * sin(ang * 3.0 - cyc + ph)
             + 0.065 * sin(ang * 5.0 + cyc - ph * 1.4)
             + 0.035 * cos(ang * 7.0 - cyc + ph * 2.1);
  float outer = rad + lobe * open;
  float hole = rad * p_inner;

  float edgeFade = 1.0 - smoothstep(0.82, 0.96, r);

  // Soft themes: thin, airy translucent vapour clinging around the feet.
  if (EDGE > 0.2) {
    float ringBand = smoothstep(hole * 0.42, mix(hole, outer, 0.46), r)
                   * (1.0 - smoothstep(mix(hole, outer, 0.42), outer + 0.14, r));
    float wisp = smoothstep(0.26, 0.78, n1 * 0.74 + n2 * 0.26);
    float a = clamp(ringBand * mix(0.2, 1.0, wisp) * edgeFade * open * (0.24 + 0.22 * str), 0.0, 0.6);
    vec3 col = mix(c1, c0, smoothstep(0.34, 0.72, n1));
    // Catch the bubble colour on the inner bank of mist, leaving the outer wisps two-tone.
    col = mix(col, c2, 1.0 - smoothstep(0.24, 0.61, (r - hole) / max(outer - hole, 0.01)));
    return vec4(col, a);
  }

  // Flat themes (toon, pixel): organic billowing low mist wisps rather than a rigid broken ring.
  float puff = 0.5 + 0.5 * sin(ang * 3.0 - cyc + ph + (n1 - 0.5) * 2.2)
             + 0.22 * sin(ang * 6.0 + cyc - ph * 1.3);
  float wispMask = smoothstep(0.24, 0.74, puff);
  float halfW = (0.045 + 0.042 * min(str, 1.8)) * open * wispMask;
  float midR = mix(hole, outer, 0.56) + (n1 - 0.5) * 0.19 * open;
  float d = abs(r - midR) - halfW;
  d = max(d, r - 0.92);
  float minW = max(PIXEL * 0.55, 0.016);
  float cov = fill(d) * step(minW, halfW);
  float inkD = d * max(1.0, 0.12 / max(halfW, 1e-4));
  vec3 col = mix(c1, c0, smoothstep(0.36, 0.66, n1));
  return vec4(inked(col, inkD), cov);
}`,
});

/**
 * A sickly upright damage pulse in the 'bad' role that flickers over a character's body once per second.
 * Draws soft rising flickering wisps sweeping up the body silhouette (never a stiff outline tube) and opens/closes
 * cleanly via `open` (0..1) so flat themes show crisp flickering venom-contour wisps with zero ghosting.
 */
export const poisonPulse = defineShape({
  name: 'poison-pulse',
  about: 'A sickly upright shimmer of rising wisps that flickers over a poisoned character body on each damage tick.',
  params: {
    /** Envelope 0..1: 0 is completely gone, 1 is peak flicker. */
    open: 1,
    /** Strength of rising vertical wave distortion (0 for reduced motion). */
    ripple: 1,
    /** Thickness of the flickering body wisps. */
    band: 0.18,
  },
  glsl: `vec4 shape(vec2 uv) {
  float op = clamp(p_open, 0.0, 1.0);
  if (op < 0.01) return vec4(c0, 0.0);
  float ph = PLAY * 6.2831853;
  float scroll = U * 6.2831853 * p_ripple;

  // Softly tapered vertical body zone (broader across chest/hips, tapering cleanly at feet and head).
  float y01 = clamp(uv.y * 0.5 + 0.5, 0.0, 1.0);
  float bodyW = 0.42 + 0.16 * sin(y01 * 3.14159);
  float sway = p_ripple * (0.055 * sin(uv.y * 6.5 - scroll + ph) + 0.03 * sin(uv.y * 12.5 - scroll * 2.0 - ph));
  vec2 p = vec2((uv.x + sway) / bodyW, uv.y / 0.8);

  float capY = clamp(p.y, -0.32, 0.32);
  float r = length(vec2(p.x, p.y - capY));

  // Rising organic sickly shimmer bands sweeping up the torso.
  float streak = fbm(vec2(uv.x * 3.8 + fract(PLAY * 9.1) * 3.0, uv.y * 2.4 - U * 2.6 * p_ripple + fract(PLAY * 4.3) * 3.0));
  float rib = 0.5 + 0.5 * sin(uv.y * 10.5 - scroll * 1.5 + streak * 3.2 + ph);
  float edgeFade = 1.0 - smoothstep(0.82, 0.96, length(uv));

  if (EDGE > 0.2) {
    // Translucent flickering sickly veil over the body with rising wavy crests (no hard tube ring).
    float body = (1.0 - smoothstep(0.05, 0.92, r));
    float veil = body * mix(0.32, 1.0, streak * 0.65 + rib * 0.35);
    float edgeCrest = smoothstep(0.35, 0.72, r) * (1.0 - smoothstep(0.68, 0.96, r)) * (0.4 + 0.6 * streak);
    float a = clamp((veil * 0.68 + edgeCrest * 0.52) * op * edgeFade, 0.0, 0.82);
    vec3 col = mix(c0, c2, 0.2 * (1.0 - streak));
    col = mix(col, c1, clamp(edgeCrest * 0.48 + rib * body * 0.25, 0.0, 0.55));
    return vec4(col, a);
  }

  // Flat themes: broken flickering bad-role vertical contour wisps hugging the character silhouette.
  float ang = atan(p.y, p.x);
  float breakMask = smoothstep(0.16, 0.54, 0.5 + 0.5 * sin(ang * 3.0 + uv.y * 3.5 - scroll + ph) + (streak - 0.4) * 0.85);
  float w = p_band * 0.64 * op * breakMask;
  float targetR = 0.54 + 0.1 * op + (streak - 0.5) * 0.16 * p_ripple;
  float d = abs(r - targetR) - w;
  d = max(d, length(uv) - 0.92);
  float cov = fill(d) * step(max(PIXEL * 0.55, 0.016), w);
  float inkD = d * max(1.0, 0.12 / max(w, 1e-4));
  vec3 col = mix(c0, c1, step(0.65, streak) * 0.38);
  return vec4(inked(col, inkD), cov);
}`,
});
