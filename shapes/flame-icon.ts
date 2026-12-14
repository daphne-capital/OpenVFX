// A compact flickering status-icon flame: plump rounded base, licking central tip and two asymmetric side tongues,
// with a hot teardrop core inside. Seamless over U when `flicker` is a whole number; never reads T or SEED.
import { defineShape } from '../core/define.ts';

export const flameIcon = defineShape({
  name: 'flame-icon',
  about:
    'A compact three-tongued flame sign that flickers upward in an uneven harmonic rhythm: c2 outer tips, c0 body, ' +
    'c1 hot inner core, inked in flat themes and haloed in soft ones.',
  params: {
    /** Integer flicker cycles per loop period (0 holds still for reduced motion). */
    flicker: 2,
    /** Constant per-play phase offset in turns (0..1), or animated for a seamless intro hand-off. */
    phase: 0,
    /** How tall and restless the side tongues and tip motion are (0.25..1.75). */
    lick: 1,
    /** Width multiplier inside the quad (keep near 0.7..1.25; pair with quad aspect for wider ranges). */
    width: 1,
    /** Motion amplitude scale (1 normal, 0 calm still silhouette). */
    motion: 1,
    /** Outer glow strength on soft themes (0..1). */
    bloom: 1,
  },
  glsl: `float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / max(k, 1e-4), 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}
float tongue(vec2 p, vec2 a, vec2 b, float r0, float r1, float bend) {
  vec2 ab = b - a;
  float len2 = max(dot(ab, ab), 1e-4);
  float t = clamp(dot(p - a, ab) / len2, 0.0, 1.0);
  vec2 perp = vec2(-ab.y, ab.x) / sqrt(len2);
  vec2 c = a + ab * t + perp * (bend * t * (1.0 - 0.35 * t));
  float r = r0 * pow(max(1.0 - t, 1e-4), 0.72) + r1 * t;
  return length(p - c) - r;
}
vec4 shape(vec2 uv) {
  float spd = max(0.0, floor(p_flicker + 0.5));
  float ph = 6.2831853 * (U * spd + p_phase);
  // Coprime integer harmonics (2, 3, 5) produce a fast uneven flicker that still wraps seamlessly at U = 0 and 1.
  float w1 = sin(ph * 2.0 + 0.3) * 0.55 + sin(ph * 3.0 + 1.9) * 0.32 + sin(ph * 5.0 + 0.7) * 0.13;
  float w2 = sin(ph * 3.0 + 2.4) * 0.50 + sin(ph * 4.0 + 0.8) * 0.35 + sin(ph * 5.0 + 4.1) * 0.15;
  float w3 = sin(ph * 2.0 + 4.0) * 0.55 + sin(ph * 5.0 + 1.3) * 0.30 + sin(ph * 3.0 + 5.2) * 0.15;

  float w = clamp(p_width, 0.6, 1.24);
  float lk = clamp(p_lick, 0.2, 1.8);
  float amp = clamp(p_motion, 0.0, 1.5) * (0.45 + 0.55 * lk);

  // Main central tongue: plump teardrop base at y = -0.34, sharp licking tip surging and swaying above.
  vec2 mBase = vec2(0.0, -0.34);
  vec2 mTip = vec2(0.17 * amp * w1, 0.52 + 0.14 * amp * w2);
  float dMain = tongue(uv, mBase, mTip, 0.36 * w, 0.015, 0.13 * amp * w3);

  // Left side lick: curls outward and licks upward out of phase with the right tongue.
  vec2 lBase = vec2(-0.16 * w, -0.27);
  vec2 lTip = vec2(-0.31 * w - 0.06 * lk + 0.07 * amp * w3, 0.04 + 0.16 * lk + 0.11 * amp * w2);
  float dLeft = tongue(uv, lBase, lTip, 0.18 * w * (0.68 + 0.28 * lk), 0.012, -0.10 * (0.4 + 0.6 * lk));

  // Right side lick: slightly taller and counter-phased, keeping an asymmetric living silhouette.
  vec2 rBase = vec2(0.16 * w, -0.24);
  vec2 rTip = vec2(0.30 * w + 0.06 * lk + 0.07 * amp * w1, 0.12 + 0.17 * lk - 0.11 * amp * w3);
  float dRight = tongue(uv, rBase, rTip, 0.17 * w * (0.68 + 0.28 * lk), 0.012, 0.10 * (0.4 + 0.6 * lk));

  float d = smin(dMain, dLeft, 0.08);
  d = smin(d, dRight, 0.08);

  // Upward-travelling lick ripple along the upper flame edges.
  float upMask = smoothstep(-0.30, 0.55, uv.y);
  d += 0.022 * amp * upMask * sin(uv.y * 8.5 - ph * 2.0 + uv.x * 2.5);

  // Three-tone flame body: c2 outer tips/rim, c0 main body, c1 hot inner teardrop core.
  float dMid = d + 0.07 + 0.085 * upMask;
  vec2 cBase = vec2(0.0, -0.34);
  vec2 cTip = vec2(0.075 * amp * w1, 0.11 + 0.08 * amp * w2);
  float dCore = tongue(uv, cBase, cTip, 0.20 * w, 0.014, 0.055 * amp * w3);

  float midA = fillw(dMid, 0.45);
  float coreA = fillw(dCore, 0.42);
  vec3 body = mix(c2, c0, midA);
  body = mix(body, c1, coreA);

  // Soft outer halo only on glowing themes, fading cleanly to zero before the quad edge.
  float edgeMask = (1.0 - smoothstep(0.76, 0.94, abs(uv.x))) * (1.0 - smoothstep(0.76, 0.94, abs(uv.y)));
  float bodyA = fill(d);
  float haloA = EDGE * p_bloom * 0.48 * halo(max(d, 0.0), 0.16) * edgeMask;
  float cov = max(bodyA, haloA);
  vec3 haloCol = mix(c2, c0, 0.45);
  vec3 col = mix(haloCol, inked(body, d), clamp(bodyA / max(cov, 1e-4), 0.0, 1.0));
  return vec4(col, cov);
}`,
});
