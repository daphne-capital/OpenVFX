// Custom shape for ambient.inward-echo-suction: concentric backward-reeling acoustic syllable rings
// with harmonic glyph ticks that spawn wide, space clearly across the air, and spool inward one by one.
import { defineShape } from '../core/define.ts';

/**
 * Staggered acoustic syllable rings reeling inward toward the centre (0, 0), etched with rhythmic harmonic ticks.
 * - c0: primary harmonic syllable ring bodies (primary)
 * - c1: alternating deep echo rings and subtle converging acoustic field (secondary)
 * - c2: rhythmic vocal-glyph notches and bright inner dissolve crests (accent)
 * Clean on flat themes (EDGE < 0.2): crisp inked rings, clean pixel cutoff, zero grey smudges or checkerboards.
 */
export const echoReel = defineShape({
  name: 'echo-reel',
  about: 'Concentric acoustic syllable rings with harmonic ticks reeling inward one by one toward the centre.',
  params: {
    progress: 0.0,
    syllables: 5.0,
    width: 1.0,
    notches: 10.0,
    curl: 1.25,
    bloom: 1.0,
    phase: 0.0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  float count = clamp(floor(p_syllables + 0.5), 3.0, 8.0);
  float notches = clamp(floor(p_notches + 0.5), 5.0, 18.0);
  float baseW = 0.036 * clamp(p_width, 0.5, 1.85);
  float flatMode = 1.0 - step(0.2, EDGE);

  // Evaluate up to 8 staggered inward-reeling syllable rings (bounded 8-step loop: 100% WGSL portable).
  float bestD = 1.0;
  float bestCov = 0.0;
  float bestGlow = 0.0;
  float bestOdd = 0.0;
  float bestTick = 0.0;
  float bestNear = 0.0;

  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    float enabled = step(fi + 0.5, count);
    // Wide stagger across [0..0.52] with each ring travelling over 0.48 so concentric rings space out clearly
    // as distinct stepping-stones spooling one after another into the focal centre.
    float delay = (fi / max(count - 1.0, 1.0)) * 0.52;
    float localT = (p_progress - delay) / 0.48;
    float isOn = enabled * step(0.001, localT) * step(localT, 0.995);
    float t = clamp(localT, 0.0, 1.0);

    // Smooth immediate inward pull accelerating into focal suction: 0.92 -> 0.04.
    float pull = t * (0.45 + 0.55 * t);
    float ringR = mix(0.92, 0.04, pull);
    // Slight harmonic radial wave so rings read as spoken acoustic waves rather than sterile circles.
    float twistAng = ang + t * p_curl * 2.4 + fi * 1.15 + p_phase * 6.28318;
    float wave = 0.017 * sin(twistAng * notches * 0.5) * (1.0 - t * 0.55);
    float rMod = ringR + wave;

    // Ring snaps in cleanly at the rim, holds crisp while reeling, and thins cleanly to 0 as it dissolves at centre.
    float wEnv = smoothstep(0.0, 0.1, t) * (1.0 - smoothstep(0.72, 0.94, t));
    float halfW = baseW * (0.68 + 0.52 * (1.0 - t * 0.35)) * wEnv;
    float softTail = 1.0 - smoothstep(0.76, 0.94, t);
    float alive = mix(softTail, step(0.75 * px, halfW), flatMode) * isOn;

    float dRing = abs(r - rMod) - halfW;
    float cov = fillw(dRing, max(halfW * 2.2, 0.045)) * alive;

    // Harmonic syllable ticks etched along the ring circumference.
    float tickWave = 0.5 + 0.5 * cos(twistAng * notches);
    float isTick = smoothstep(0.6, 0.82, tickWave);

    // Soft acoustic halo on soft themes only.
    float ringHalo = EDGE * p_bloom * 0.44 * halo(max(dRing, 0.0), halfW * 2.4 + 0.045) * wEnv * softTail * isOn;
    bestGlow = max(bestGlow, ringHalo);

    if (cov > bestCov) {
      bestCov = cov;
      bestD = dRing;
      bestOdd = mod(fi, 2.0);
      bestTick = isTick;
      bestNear = t;
    } else if (isOn > 0.5 && dRing < bestD && bestCov < 0.05) {
      bestD = dRing;
    }
  }

  float outerFade = 1.0 - smoothstep(0.92, 1.0, r);
  float haloAmt = bestGlow * outerFade;
  float cover = max(bestCov, haloAmt);

  // Colouring: alternating c0 (primary) and c1 (secondary) syllable rings with bright c2 (accent) glyph ticks
  // and brightening inner dissolve crests as each ring nears the centre.
  vec3 ringBase = mix(c0, c1, bestOdd * 0.88);
  vec3 tickCol = mix(c2, clamp(c2 * 1.25 + c0 * 0.12, vec3(0.0), vec3(1.0)), 0.35 + 0.65 * bestNear);
  vec3 bodyCol = mix(ringBase, tickCol, clamp(bestTick * 0.78 + bestNear * 0.38, 0.0, 1.0));

  float inkScale = max(1.0, 0.08 / max(baseW, 1e-4));
  vec3 inkedCol = inked(bodyCol, bestD * inkScale);

  vec3 haloCol = mix(c0, c2, 0.45);
  vec3 finalRgb = mix(haloCol, inkedCol, clamp(bestCov / max(cover, 1e-4), 0.0, 1.0));
  return vec4(finalRgb, cover);
}`,
});
