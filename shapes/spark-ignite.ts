// Radiant ignited glow bloom with shimmering starlight rays: in soft themes a lush luminous radial pool with
// breathing light rays; in flat themes a crisp inked radiant orb with sleek alternating gleam rays.
// Three colour tiers: c0 outer glow pool and mantle, c1 vibrant inner corona and rays, c2 hot bright heart.
import { defineShape } from '../core/define.ts';

export const sparkIgniteGlow = defineShape({
  name: 'spark-ignite-glow',
  about:
    'Radiant ignited glow bloom with shimmering light rays: c0 outer glow pool and mantle, ' +
    'c1 luminous inner corona and rays, c2 hot bright heart. Animate bloom from 0 up and back to 0.',
  params: {
    /** Overall bloom size, 0..1. 0 draws nothing. */
    bloom: 0.85,
    /** Number of major radiant corona rays (4..14, rounded to a whole number). */
    rays: 8,
    /** Liveliness of the breathing shimmer and starlight ray extension (0.1..1.4). */
    flicker: 0.65,
    /** Angular drift and shimmer speed; keep low for reduced motion. */
    spin: 1,
    /** Soft outer aura weight on glowing themes; 0 on flat themes. */
    halo: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  float b = clamp(p_bloom, 0.0, 1.0);
  float visible = step(0.015, b);
  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  float seedPh = fract(PLAY * 17.13) * 6.2831853;
  float rays = clamp(floor(p_rays + 0.5), 4.0, 14.0);

  float rotAng = ang + seedPh + U * 0.85 * p_spin;
  float cMajor = 0.5 + 0.5 * cos(rotAng * rays);
  float cMinor = 0.5 + 0.5 * cos(rotAng * rays + 3.14159265);
  float shimmer = 0.5 + 0.5 * sin(rotAng * max(2.0, floor(rays * 0.5)) - U * 6.4 * p_spin + seedPh * 1.4);
  float breath = 1.0 + 0.065 * p_flicker * sin(U * 11.5 * p_spin + seedPh);

  float edgeFade = 1.0 - smoothstep(0.84, 0.98, max(abs(uv.x), abs(uv.y)));

  // Soft-theme luminous radial pool + ethereal alternating starlight rays.
  float softPoolR = max(0.94 * b * breath, 0.01);
  float poolNorm = clamp(1.0 - r / softPoolR, 0.0, 1.0);
  float poolA = pow(poolNorm, 1.48) * (0.92 + 0.08 * shimmer);

  float softRays = (pow(cMajor, 3.2) + 0.55 * pow(cMinor, 4.6)) * (0.64 + 0.36 * shimmer);
  float raySpan = max((0.64 + 0.28 * p_flicker) * b * breath, 0.01);
  float rayFade = pow(clamp(1.0 - r / raySpan, 0.0, 1.0), 1.28);
  float softRayA = softRays * rayFade * (0.55 + 0.45 * clamp(p_flicker, 0.0, 1.4));

  float softCore = pow(clamp(1.0 - r / max(0.32 * b * breath, 0.01), 0.0, 1.0), 1.5);
  float softCover = clamp(max(poolA * 1.15, softRayA * 0.98) * (0.35 + 0.65 * p_halo), 0.0, 1.0) * edgeFade * visible;

  float softMidW = clamp(pow(poolNorm, 1.95) * 0.72 + softRayA * 0.95, 0.0, 1.0);
  vec3 softCol = mix(c0, c1, softMidW);
  softCol = mix(softCol, c2, clamp(softCore * 1.15, 0.0, 1.0));

  // Flat-theme crisp stylized radiant orb with sleek alternating gleam rays (zero semi-transparent ghosting).
  float flatOrbR = 0.48 * b * breath;
  float sleekMajor = pow(cMajor, 5.2) * (0.76 + 0.24 * shimmer);
  float sleekMinor = pow(cMinor, 6.2) * 0.46;
  float flatRayExt = (0.15 + 0.22 * p_flicker) * b * (sleekMajor + sleekMinor);
  float dFlat = r - (flatOrbR + flatRayExt);
  float flatCover = fill(dFlat) * edgeFade * visible;

  float flatMidR = flatOrbR * 0.68 + flatRayExt * 0.55;
  float flatCoreR = flatOrbR * 0.30;
  float inFlatMid = 1.0 - smoothstep(-0.006, 0.006, r - flatMidR);
  float inFlatCore = 1.0 - smoothstep(-0.006, 0.006, r - flatCoreR);
  vec3 flatCol = mix(c0, c1, inFlatMid);
  flatCol = mix(flatCol, c2, inFlatCore);
  flatCol = inked(flatCol, dFlat);

  float isSoft = smoothstep(0.12, 0.35, EDGE);
  float cover = mix(flatCover, softCover, isSoft);
  vec3 finalCol = mix(flatCol, softCol, isSoft);
  return vec4(finalCol, cover);
}`,
});
