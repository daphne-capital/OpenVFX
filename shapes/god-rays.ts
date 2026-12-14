// God-rays shape: soft slanted shafts of light fanning down from a top opening and fading before the floor.
import { defineShape } from '../core/define.ts';

/**
 * Four to seven wide, slanted shafts of light fanning down from the top of an area, each a different width,
 * slowly brightening and dimming out of step over a seamless loop, and fading before reaching the floor.
 * Uses branchless loop accumulation so GPU screen-space derivatives remain valid on all platforms.
 */
export const godRays = defineShape({
  name: 'god-rays',
  about: 'Soft slanted shafts of sunlight fanning down from the top of an area and fading before the floor.',
  params: {
    beams: 5,
    angle: 0.42,
    strength: 1.0,
    width: 0.13,
    fan: 0.28,
    reach: 0.88,
    calm: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  // Normalized vertical drop: 0 near the top opening, 1 near the floor.
  float down = clamp((0.90 - uv.y) / 1.80, 0.0, 1.0);
  // Soft fade near side and vertical quad borders so the quad edge never clips any shaft.
  float edgeX = 1.0 - smoothstep(0.72, 0.96, abs(uv.x));
  float edgeY = (1.0 - smoothstep(0.74, 0.96, uv.y)) * smoothstep(-0.96, -0.70, uv.y);

  float nBeams = clamp(floor(p_beams + 0.5), 1.0, 7.0);
  float seedKey = floor(PLAY * 97.0) + 0.5;
  float softMix = clamp(EDGE * 1.2, 0.0, 1.0);
  float isPixel = PIXEL > 0.0 ? 1.0 : 0.0;
  float isCalm = step(0.5, p_calm);

  float sumA = 0.0;
  float coreSum = 0.0;
  float accentSum = 0.0;

  for (int i = 0; i < 7; i++) {
    float fi = float(i);
    float on = step(fi, nBeams - 0.5);
    float slot = (fi + 0.5) / nBeams - 0.5;

    // Fixed per-beam variation from PLAY so the 6 s loop closes with zero jump.
    float r0 = hash21(vec2(fi * 3.17 + 1.1, seedKey));
    float r1 = hash21(vec2(fi * 5.71 + 2.3, seedKey + 1.0));
    float r2 = hash21(vec2(fi * 7.13 + 3.7, seedKey + 2.0));

    // Organic staggered top entry and reach so shafts feel like a window or canopy, never a cropped horizontal bar.
    float startD = 0.02 + 0.10 * r2;
    float topFade = smoothstep(startD, startD + 0.22, down);
    float beamReach = clamp(p_reach * (0.86 + 0.18 * r1), 0.3, 0.98);
    float lenFade = 1.0 - smoothstep(beamReach * 0.36, beamReach, down);

    // Shift top origins upwind by half the slant so the whole fan stays centered in the quad.
    float spreadX = mix(1.16, 1.28, isPixel);
    float topX = slot * spreadX + (r0 - 0.5) * 0.11 - p_angle * 0.44;
    float slope = p_angle + slot * p_fan;
    float cx = topX + slope * down * 1.24;

    // Each beam has a distinct width and widens gently as it fans downward.
    // Pixel themes keep slightly narrower shafts so gaps between beams stay clearly readable.
    float baseW = p_width * (0.54 + 0.92 * r1) * mix(1.0, 0.72, isPixel);
    float halfW = baseW * (0.58 + 0.68 * down);

    // Slow out-of-step brightening and dimming (integer cycles per period for seamless looping).
    float cyc = mix(1.0 + step(0.45, r2), 1.0, isCalm);
    float wave = 0.5 + 0.5 * sin(6.2831853 * (U * cyc + r0 + fi * 0.27));
    float dim = mix(mix(0.32, 1.0, wave), mix(0.68, 0.92, wave), isCalm);

    float dx = abs(uv.x - cx);
    float normX = dx / max(halfW, 0.008);
    float softProf = exp(-2.4 * normX * normX);
    float flatProf = 1.0 - smoothstep(0.68, 1.04, normX);
    float prof = mix(flatProf, softProf, softMix);

    float pxOk = PIXEL > 0.0 ? step(0.45 * PIXEL, halfW) : 1.0;
    float wOk = step(0.003, halfW);
    float b = prof * topFade * lenFade * dim * on * pxOk * wOk;

    sumA += b * mix(0.66, 0.58, softMix);
    // Hot bright spine along the upper core of each shaft.
    float spine = exp(-5.5 * normX * normX) * topFade * (1.0 - smoothstep(0.0, beamReach * 0.68, down));
    coreSum += spine * dim * on * pxOk * wOk * 0.78;
    accentSum += b * (0.25 + 0.55 * (slot + 0.5)) * 0.32;
  }

  float rawA = (1.0 - exp(-sumA * p_strength * 1.4)) * edgeX * edgeY;
  // In pixel art, let the brightest upper shaft cores cross 0.62 (solid) while lower tails dither cleanly into 0.2..0.6.
  float pxCore = isPixel * coreSum * p_strength * 0.42 * edgeX * edgeY;
  float cover = clamp(rawA * mix(mix(0.74, 0.9, isPixel), 0.86, softMix) + pxCore, 0.0, 0.94);
  if (cover <= 0.002) return vec4(c0, 0.0);

  float hot = clamp((coreSum * p_strength) / max(sumA * p_strength + 0.22, 0.1), 0.0, 1.0);
  float tint = clamp(accentSum / max(sumA + 0.2, 0.1) * 0.25, 0.0, 0.32);
  vec3 shaft = mix(c0, c2, tint);
  vec3 rgb = mix(shaft, c1, hot * (0.58 + 0.28 * softMix));
  return vec4(rgb, cover);
}`,
});
