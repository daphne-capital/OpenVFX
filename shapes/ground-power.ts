// Ground-power shapes: angular floor fractures that glow faintly, and horizontal rising heat-shimmer waves.
// All patterns anchor to PLAY and integer cycles of U so looping layers have no seam.
import { defineShape } from '../core/define.ts';

/**
 * Radiating angular floor fractures around a charging character. Use with `space: 'ground'`.
 * c0 is the glowing fissure, c1 its bright inner line, c2 the darker fractured stone lip.
 */
export const groundCracks = defineShape({
  name: 'ground-power-ground-cracks',
  about: 'Sharp angular floor cracks radiating from beneath a character with a faint inner glow, for ground-power charges.',
  params: {
    /** Outer reach of the cracks as a fraction of the quad half-size. */
    radius: 0.88,
    /** Number of main radiating fracture lines; rounded to a whole number. */
    rays: 7,
    /** Half-width of the main cracks in uv units. */
    width: 0.017,
    /** Growth progress 0..1: animate outward on open. */
    reach: 1,
    /** Pulse boost 0..1 synced to the ground beat. */
    pulse: 0,
    /** Faint glow strength on glowing themes. */
    glow: 0.6,
    /** Radius of the cracked inner perimeter under the character, as a share of `radius`. */
    ring: 0.32,
    /** Per-play angle offset, in turns 0..1. */
    phase: 0,
  },
  glsl: `float triWave(float x) {
  return abs(fract(x) - 0.5) * 4.0 - 1.0;
}
vec4 shape(vec2 uv) {
  if (p_width <= 0.0005 || p_reach <= 0.02) return vec4(c0, 0.0);
  float r = length(uv);
  float ang = atan(uv.y, uv.x) + p_phase * 6.2831853;
  float rays = max(3.0, floor(p_rays + 0.5));
  float cell = 6.2831853 / rays;
  float baseIdx = floor(ang / cell + 0.5);
  float playS = floor(fract(PLAY) * 97.0);
  float d = 10.0;

  for (int i = -1; i <= 1; i++) {
    float k = baseIdx + float(i);
    float idx = mod(k + rays * 8.0, rays);
    float h1 = hash21(vec2(idx + 1.3, playS + 7.1));
    float h2 = hash21(vec2(idx + 19.7, playS + 3.9));
    float ca = k * cell + (h1 - 0.5) * cell * 0.44;
    float da = mod(ang - ca + 3.14159265, 6.2831853) - 3.14159265;

    float rMin = p_ring * p_radius * (0.75 + 0.25 * h1);
    float rMax = p_radius * p_reach * (0.68 + 0.32 * h2);
    // Sharp angular zigzag fracture segments rather than smooth wavy curves.
    float zig = triWave(r * (3.2 + 1.5 * h1) + h2 * 3.0) * 0.095
      + triWave(r * (7.5 + 2.0 * h2) + h1 * 5.0) * 0.032;
    float dSide = abs(da - zig * smoothstep(rMin, rMin + 0.18, r)) * max(r, 0.1);
    float t = clamp((r - rMin) / max(rMax - rMin, 0.01), 0.0, 1.0);
    float w = p_width * (1.0 - 0.85 * t * t);
    float dRay = max(dSide - w, max(rMin - r, r - rMax));
    d = min(d, dRay);

    // One sharp forked splinter branching off partway out.
    float rFork = mix(rMin, rMax, 0.42 + 0.18 * h1);
    float forkLen = (rMax - rFork) * 0.72;
    float fSign = h2 > 0.5 ? 1.0 : -1.0;
    float rf = max(r - rFork, 0.0);
    float zigF = triWave(rFork * (3.2 + 1.5 * h1) + h2 * 3.0) * 0.095;
    float forkAng = zigF * smoothstep(rMin, rMin + 0.18, rFork) + fSign * (rf / max(r, 0.16)) * 0.55;
    float dForkSide = abs(da - forkAng) * max(r, 0.12);
    float tf = clamp(rf / max(forkLen, 0.01), 0.0, 1.0);
    float wf = p_width * 0.58 * (1.0 - 0.9 * tf);
    float dFork = max(dForkSide - wf, max(rFork - r, r - (rFork + forkLen)));
    d = min(d, dFork);
  }

  // Broken polygonal pressure ring where the earth splits around the character's feet.
  float segAng = atan(uv.y, uv.x) + p_phase * 6.2831853;
  float ringJag = triWave(segAng * (rays / 6.2831853) + 0.35) * 0.045;
  float ringR = p_ring * p_radius * p_reach + ringJag;
  float gap = max(0.0, 0.42 - vnoise(vec2(cos(segAng) * 2.5 + 3.0, sin(segAng) * 2.5 + playS * 0.19))) * 0.16;
  float dRing = abs(r - ringR) - p_width * 0.65 + gap;
  d = min(d, dRing);

  // Clean shut-off when width drops near zero, and single-art-pixel minimum width while open in pixel themes.
  float shut = smoothstep(0.0005, 0.004, p_width);
  float dPix = d - max(0.0, 0.45 * PIXEL - p_width) * shut;
  float crack = fillw(dPix, 0.12);
  float lip = fillw(dPix - p_width * 0.45, 0.16);
  float edgeFade = 1.0 - smoothstep(0.86, 0.99, r);
  float bloom = EDGE * p_glow * (0.28 + 0.24 * p_pulse) * halo(max(d, 0.0), p_width * 3.8 + 0.045) * edgeFade;

  float hot = clamp(-d / max(p_width * 0.7, 0.002), 0.0, 1.0) * (0.4 + 0.45 * p_pulse);
  vec3 crackRgb = mix(c0, c1, hot);
  float bodyA = clamp(max(crack, lip * mix(0.82, 0.38, EDGE)), 0.0, 1.0);
  float a = clamp(max(bodyA, bloom), 0.0, 1.0) * shut;

  vec3 bodyRgb = mix(c2, crackRgb, clamp(crack / max(bodyA, 0.001), 0.0, 1.0));
  vec3 rgb = mix(c0, bodyRgb, clamp(bodyA / max(a, 0.001), 0.0, 1.0));
  return vec4(rgb, a);
}`,
});

/**
 * Horizontal undulating heat-shimmer ripples drifting upward in a column above hot or charged ground.
 * Repeats seamlessly over U when `cycles` is a whole number (0 holds gently in place for reduced motion).
 */
export const heatRipples = defineShape({
  name: 'heat-ripples',
  about: 'Delicate horizontal undulating heat-shimmer waves rising continuously in a column above hot or charged ground.',
  params: {
    /** Number of rising shimmer waves, 2..5. */
    waves: 4,
    /** Vertical wave undulation amplitude in uv units. */
    amp: 0.045,
    /** Half-thickness of each ripple wave in uv units. */
    width: 0.02,
    /** Overall visibility 0..1. */
    strength: 1,
    /** Whole upward travel cycles per period U; 0 holds gently for reduced motion. */
    cycles: 2,
    /** Per-play phase offset 0..1. */
    phase: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  if (p_strength <= 0.001 || p_width <= 0.0005) return vec4(c0, 0.0);
  float count = clamp(floor(p_waves + 0.5), 2.0, 5.0);
  float cyc = floor(p_cycles + 0.5);
  float playS = floor(fract(PLAY) * 89.0);
  float bestLine = 0.0;
  float bestHalo = 0.0;

  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    float on = step(fi, count - 0.5);
    float h1 = hash21(vec2(fi + 3.1, playS + 7.3));
    float h2 = hash21(vec2(fi + 15.7, playS + 2.9));
    float slot = fi / count;
    float scroll = cyc > 0.5 ? fract(U * cyc + slot + p_phase) : (0.15 + 0.72 * (fi + 0.5) / count);
    float env = cyc > 0.5 ? sin(scroll * 3.14159265) : (0.6 + 0.35 * sin((U + slot) * 6.2831853));
    float cy = mix(-0.78, 0.78, scroll);
    float halfW = 0.44 + 0.24 * h1;
    float cx = (h2 - 0.5) * 0.36;
    float vx = (uv.x - cx) / halfW;
    float inSpan = step(abs(vx), 1.12) * on;
    float taper = clamp(1.0 - vx * vx, 0.0, 1.0);
    float ripple = sin(vx * 5.6 + scroll * 6.2831853 + fi * 1.9) * p_amp * (0.55 + 0.45 * taper);
    float dy = abs(uv.y - (cy + ripple));
    float w = p_width * taper * env;
    float d = dy - max(w, 0.42 * PIXEL * step(0.005, w));
    float line = fillw(d, 0.16) * smoothstep(0.003, 0.01, w) * inSpan;
    float soft = EDGE * halo(max(dy - w, 0.0), p_width * 3.6 + 0.04) * taper * env * inSpan;
    bestLine = max(bestLine, line);
    bestHalo = max(bestHalo, soft);
  }

  float mask = (1.0 - smoothstep(0.78, 0.98, abs(uv.x))) * (1.0 - smoothstep(0.78, 0.98, abs(uv.y)));
  float vis = mix(bestLine * 0.85, max(bestLine * 0.42, bestHalo * 0.46), EDGE) * mask * p_strength;
  vec3 rgb = mix(c0, c1, clamp(bestLine * 0.65 + 0.2, 0.0, 1.0));
  return vec4(rgb, clamp(vis, 0.0, 1.0));
}`,
});
