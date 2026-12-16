// Shapes for electromagnetic pulses: a crackling expanding energy ring with leaping rim arcs, and brief horizontal
// screen-space interference bands. All colours come from c0, c1 and c2; no fixed colours.
import { defineShape } from '../core/define.ts';

/**
 * A thin expanding ring of crackling energy with jagged electric arcs leaping around its rim.
 * `radius` and `width` are fractions of the quad half-size; keep `radius` at or below 0.76 so outer arcs and halo
 * always fade cleanly before the quad border. `crackle` sets how many times a second the arcs snap to a new path
 * (0 holds still for reduced motion). c0 is the main electric colour, c1 the white-hot core, c2 the outer tint.
 */
export const empRing = defineShape({
  name: 'emp-ring',
  about: 'A thin crackling electromagnetic ring with jagged electric arcs leaping around its edge.',
  params: { radius: 0.65, width: 0.048, arcs: 1, crackle: 18, bloom: 1 },
  glsl: `float empKink(float t, float segs, float s) {
  float x = fract(t) * segs;
  float i = floor(x);
  float f = x - i;
  float i0 = mod(i, segs);
  float i1 = mod(i + 1.0, segs);
  return mix(hash21(vec2(i0, s)), hash21(vec2(i1, s)), f) * 2.0 - 1.0;
}
vec4 shape(vec2 uv) {
  float r = length(uv);
  float ang = atan(uv.y, uv.x) / 6.2831853;
  // Keep hash inputs small so mobile and desktop GPUs keep full precision.
  float s0 = 5.0 + floor(SEED * 89.0);
  float stepId = p_crackle > 0.01 ? mod(floor(T * p_crackle), 97.0) : 0.0;
  float s1 = s0 + stepId * 1.37;

  float w = max(p_width, 0.0);
  float wFade = smoothstep(0.0, 0.008, w);
  float arcAmt = max(p_arcs, 0.0);
  float dBase = r - p_radius;

  // Main crackling channel: fine high-frequency kinks tightly hugging the ring radius.
  float jMain = (empKink(ang + SEED, 28.0, s1) * 0.65 + empKink(ang + SEED * 2.1, 56.0, s1 + 7.0) * 0.35)
    * (0.016 + w * 0.55) * min(arcAmt, 2.0);
  float dMain = dBase + jMain;
  float mainA = stroke(dMain, w * 0.5);
  float coreA = stroke(dMain, w * 0.18);

  // Secondary leaping arcs: jagged electric filaments jumping in and out along intermittent pockets of the rim.
  float jArc = (empKink(ang + SEED * 1.7 + 0.23, 20.0, s1 + 19.0) * 0.72
    + empKink(ang + SEED * 0.9 + 0.51, 44.0, s1 + 31.0) * 0.28) * 0.068 * min(arcAmt, 2.4);
  float pocket = smoothstep(0.08, 0.48, empKink(ang + SEED * 0.6, 9.0, s1 + 43.0) * 0.5 + 0.5);
  float dArc = dBase - jArc;
  float arcA = stroke(dArc, max(w * 0.34, 0.007)) * pocket * smoothstep(0.02, 0.18, arcAmt);

  // Soft outer glow on glowing themes only; keep it tight around the filament so the pulse reads razor-sharp.
  float nearD = min(abs(dMain), mix(1.0, abs(dArc), pocket * step(0.05, arcAmt)));
  float glowA = EDGE * 0.44 * p_bloom * halo(max(nearD - w * 0.42, 0.0), w * 1.7 + 0.042);

  // Fade gently before the quad border so arcs and halo never clip into a straight box edge.
  float safe = 1.0 - smoothstep(0.84, 0.98, r);
  float body = max(mainA, arcA);
  float a = clamp(max(body, glowA), 0.0, 1.0) * wFade * safe;
  vec3 col = mix(c2, c0, clamp(mainA * 0.92 + glowA * 0.35, 0.0, 1.0));
  col = mix(col, c2, clamp(arcA * (1.0 - mainA * 0.75) * 0.85, 0.0, 1.0));
  col = mix(col, c1, clamp(coreA * mix(0.42, 0.88, EDGE) + arcA * 0.25 * EDGE, 0.0, 1.0));
  return vec4(col, a);
}`,
});

/**
 * Brief screen-space horizontal electromagnetic noise bands for fx.post.
 * Designed as sparse, rolling scanline interference at moderate opacity so it reads clearly without strobing past
 * WCAG flash limits. c0 is the main interference tint, c1 the brighter static highlights.
 */
export const empInterference = defineShape({
  name: 'emp-interference',
  about: 'Horizontal electromagnetic noise bands rolling briefly across the screen.',
  params: { strength: 1, bands: 20, drift: 0.45 },
  glsl: `vec4 shape(vec2 uv) {
  float str = max(p_strength, 0.0);
  if (str <= 0.001) return vec4(c0, 0.0);
  float s0 = 7.0 + floor(SEED * 83.0);
  float y = uv.y * 0.5 + 0.5;
  // Two gently rolling tiers of uneven horizontal bands (broad tear bands + fine high-voltage scanlines).
  float yWarp = y + 0.025 * sin(y * 19.0 + s0);
  float rowA = floor((yWarp + U * p_drift) * p_bands);
  float rowB = floor((y - U * p_drift * 1.45) * (p_bands * 2.7));
  float hA = hash21(vec2(mod(rowA, 64.0), s0));
  float hB = hash21(vec2(mod(rowB, 128.0), s0 + 23.0));
  float bandA = smoothstep(0.6, 0.7, hA);
  float bandB = smoothstep(0.74, 0.83, hB);
  // Horizontal grain along each active band so it reads as radio/EM static rather than a flat tint.
  float grainA = vnoise(vec2(uv.x * 12.0 + hA * 29.0 + U * 3.2, mod(rowA, 64.0) * 1.7));
  float grainB = vnoise(vec2(uv.x * 26.0 - hB * 19.0 - U * 5.2, mod(rowB, 128.0) * 2.3));
  float mask = max(bandA * (0.38 + 0.62 * grainA), bandB * (0.42 + 0.58 * grainB) * 0.88);
  // Subtle crisp scanline modulation inside active bands.
  float scan = 0.76 + 0.24 * sin((uv.y * 0.5 + 0.5) * p_bands * 12.566);
  float a = clamp(mask * scan * str * 0.24, 0.0, 0.48);
  vec3 col = mix(c0, c1, smoothstep(0.66, 0.96, max(grainA * bandA, grainB * bandB)));
  return vec4(col, a);
}`,
});
