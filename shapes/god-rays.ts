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
    flat: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  // Normalized vertical drop: 0 near the top opening, 1 near the floor.
  float down = clamp((0.90 - uv.y) / 1.80, 0.0, 1.0);
  // Soft fade near side and vertical quad borders so the quad edge never clips any shaft.
  float edgeX = 1.0 - smoothstep(0.72, 0.96, abs(uv.x));
  float edgeY = (1.0 - smoothstep(0.74, 0.96, uv.y)) * smoothstep(-0.96, -0.70, uv.y);

  float nBeams = clamp(floor(p_beams + 0.5), 1.0, 7.0);
  float seedKey = floor(PLAY * 97.0) + 0.5;
  float isFlat = max(step(0.5, p_flat), step(EDGE, 0.201));
  float isPixel = PIXEL > 0.0 ? 1.0 : 0.0;
  float isCalm = step(0.5, p_calm);
  float inBounds = step(abs(uv.x), 0.92) * step(abs(uv.y), 0.92);

  float sumA = 0.0;
  float coreSum = 0.0;
  float secSum = 0.0;

  float flatHit = 0.0;
  float flatPri = 0.0;
  float flatAcc = 0.0;

  for (int i = 0; i < 7; i++) {
    float fi = float(i);
    float on = step(fi, nBeams - 0.5);
    float slot = (fi + 0.5) / nBeams - 0.5;
    float isOdd = mod(fi, 2.0);

    // Fixed per-beam variation from PLAY so the 6 s loop closes with zero jump.
    float r0 = hash21(vec2(fi * 3.17 + 1.1, seedKey));
    float r1 = hash21(vec2(fi * 5.71 + 2.3, seedKey + 1.0));
    float r2 = hash21(vec2(fi * 7.13 + 3.7, seedKey + 2.0));

    // Organic staggered top entry and reach so shafts feel like a window or canopy, never a cropped horizontal bar.
    float startD = 0.04 + 0.13 * r2;
    float topFade = smoothstep(startD, startD + 0.26, down);
    float beamReach = clamp(p_reach * (0.86 + 0.18 * r1), 0.3, 0.98);
    float lenFade = 1.0 - smoothstep(beamReach * 0.36, beamReach, down);

    // Shift top origins upwind by half the slant so the whole fan stays centered in the quad.
    float spreadX = mix(1.16, 1.26, isPixel);
    float topX = slot * spreadX + (r0 - 0.5) * 0.11 - p_angle * 0.44;
    float slope = p_angle + slot * p_fan;
    float cx = topX + slope * down * 1.24;

    // Slow out-of-step brightening and dimming (integer cycles per period for seamless looping).
    float cyc = mix(1.0 + step(0.45, r2), 1.0, isCalm);
    float wave = 0.5 + 0.5 * sin(6.2831853 * (U * cyc + r0 + fi * 0.27));
    float dim = mix(mix(0.36, 1.0, wave), mix(0.70, 0.94, wave), isCalm);

    float dx = abs(uv.x - cx);

    // --- Soft atmospheric shafts (soft themes): smooth volumetric profiles and three-role chromatic gradient.
    float baseW = p_width * (0.54 + 0.92 * r1);
    float halfW = baseW * (0.58 + 0.68 * down);
    float normX = dx / max(halfW, 0.008);
    float softProf = exp(-2.3 * normX * normX);
    float wOk = step(0.003, halfW);
    float b = softProf * topFade * lenFade * dim * on * wOk;

    sumA += b * 0.72;
    // Bright luminous spine along the upper-to-mid center of each shaft (c2 = accent).
    float spine = exp(-3.4 * normX * normX) * topFade * (1.0 - smoothstep(0.06, beamReach * 0.84, down));
    coreSum += spine * dim * on * wOk * 0.98;
    // Outer sheath, lower descending beam, and alternating companion shafts (c1 = secondary).
    float secWeight = (0.24 + 0.64 * smoothstep(0.20, 0.84, down) + 0.46 * smoothstep(0.32, 0.95, normX)) * mix(0.66, 1.38, isOdd);
    secSum += b * secWeight * 0.72;

    // --- Crisp solid cel/pixel shafts (flat themes): fanning slanted shafts that break into staggered
    // parallel light streaks before the floor (never fading by alpha), with layered three-role colour bands.
    float flatStart = 0.05 + 0.12 * r2;
    float flatEnd = clamp(p_reach * (0.80 + 0.16 * r1) * mix(0.84, 1.0, wave), 0.26, 0.92);
    float flatStr = 0.74 + 0.28 * clamp(p_strength, 0.3, 2.0);
    float flatBreathe = mix(mix(0.66, 1.06, wave), mix(0.86, 1.02, wave), isCalm);
    float flatBaseW = p_width * (0.50 + 0.86 * r1) * mix(0.82, 0.72, isPixel) * flatStr * flatBreathe;
    float flatHalfW = flatBaseW * (0.52 + 0.66 * down);
    float flatMinW = PIXEL > 0.0 ? 0.48 * PIXEL : 0.005;

    float signedX = (uv.x - cx) / max(flatHalfW, 0.001);
    float fNormX = abs(signedX);
    // Subtle diagonal top entry edge matching the slant so shafts never look cut with a horizontal ruler.
    float slantStart = flatStart + 0.025 * signedX * sign(p_angle + 0.001);
    float fBeamU = clamp((down - slantStart) / max(flatEnd - slantStart, 0.05), 0.0, 1.0);

    // Split each shaft into three parallel light ribbons of staggered lengths so the bottom feathers
    // cleanly into cel-shaded / pixel light streaks instead of a pencil point.
    float inLeft = step(signedX, -0.30);
    float inRight = step(0.32, signedX);
    float inMid = (1.0 - inLeft) * (1.0 - inRight);
    float lenL = 0.54 + 0.26 * r0;
    float lenC = 0.84 + 0.16 * r1;
    float lenR = 0.46 + 0.30 * r2;
    float ribLen = inLeft * lenL + inMid * lenC + inRight * lenR;

    // Gentle narrowing only on the trailing tip of each individual ribbon + thin split seams in the lower half.
    float ribLocal = clamp((fBeamU - (ribLen - 0.18)) / 0.18, 0.0, 1.0);
    float seamL = step(0.40, fBeamU) * (1.0 - step(0.08 + 0.06 * ribLocal, abs(signedX + 0.30)));
    float seamR = step(0.34, fBeamU) * (1.0 - step(0.08 + 0.06 * ribLocal, abs(signedX - 0.32)));
    float inRib = step(fBeamU, ribLen) * (1.0 - max(seamL, seamR));

    // Gently slim the outer edge of the beam on the final stretch of its longest streak.
    float outerBound = 1.0 - 0.30 * smoothstep(0.68, 1.0, fBeamU);
    float flatIn = step(fNormX, outerBound) * inRib * step(flatMinW, flatHalfW) * step(slantStart, down) * step(down, flatEnd) * on * inBounds;

    // Colour bands across the shafts:
    // Even shafts: luminous primary body + bright core inner highlight streak + warm secondary edge ribbon.
    // Odd shafts: rich secondary companion shafts + luminous primary inner ribbon + bright core top streak.
    float coreW = mix(0.42 + 0.10 * wave, 0.26 + 0.08 * wave, isOdd) * (1.0 - 0.22 * fBeamU) * clamp(0.82 + 0.20 * p_strength, 0.6, 1.25);
    float coreEnd = mix(0.76, 0.48, isOdd);
    float inAcc = flatIn * step(fNormX, coreW) * step(fBeamU, coreEnd);
    float priW = mix(0.84, 0.52, isOdd);
    float priEnd = mix(0.82, 0.68, isOdd);
    float inPri = flatIn * step(fNormX, priW) * step(fBeamU, priEnd);

    flatHit = max(flatHit, flatIn);
    flatPri = max(flatPri, inPri);
    flatAcc = max(flatAcc, inAcc);
  }

  if (isFlat > 0.5) {
    if (flatHit < 0.5) return vec4(c0, 0.0);
    vec3 flatRgb = mix(c1, c0, flatPri);
    flatRgb = mix(flatRgb, c2, flatAcc);
    return vec4(flatRgb, 1.0);
  }

  float rawA = (1.0 - exp(-sumA * p_strength * 1.65)) * edgeX * edgeY;
  float cover = clamp(rawA * 0.92, 0.0, 0.96);
  if (cover <= 0.002) return vec4(c0, 0.0);

  float secMix = clamp(secSum / max(sumA * 1.06 + 0.06, 0.06), 0.0, 0.86);
  float accMix = clamp((coreSum * p_strength) / max(sumA * p_strength * 0.92 + 0.12, 0.08), 0.0, 0.86);
  vec3 shaft = mix(c0, c1, secMix);
  vec3 rgb = mix(shaft, c2, accMix);
  return vec4(rgb, cover);
}`,
});
