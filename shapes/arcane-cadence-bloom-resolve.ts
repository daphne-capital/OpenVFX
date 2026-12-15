// Shapes for arcane.cadence-bloom-resolve: resonant stone plinth, faceted-to-smooth chord ring,
// and a floating constellation of sharp tone shards that soften and swell into smooth rounded beads.
import { defineShape } from '../core/define.ts';

/**
 * An etched stone chime plinth anchored beneath the floating shard cluster, with glowing harmonic
 * inlays that soften as the struck chord resolves.
 * c0 = secondary carved stone body, c1 = accent glowing rune band & bevels, c2 = core top harmonic basin sheen.
 */
export const cadencePlinth = defineShape({
  name: 'cadence-plinth',
  about: 'An etched stone chime plinth under the shard cluster: c0 stone body, c1 rune inlay, c2 top harmonic glow.',
  params: {
    round: 1,
    speed: 1,
    solid: 0,
  },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  // Smooth resolve progress driven by U and round-speed.
  float spd = clamp(p_speed, 0.35, 2.2);
  float resT = smoothstep(0.08, clamp(0.76 / sqrt(spd), 0.28, 0.88), U) * clamp(p_round, 0.15, 1.6) * 0.625;
  resT = clamp(resT, 0.0, 1.0);

  // Subtle tapered octagonal plinth base sitting in the lower half of its quad.
  vec2 p = uv - vec2(0.0, -0.1);
  float taper = clamp((p.y + 0.42) / 0.62, 0.0, 1.0);
  float halfW = mix(0.66, 0.48, taper);
  float cornerR = mix(0.03, 0.11, resT);

  vec2 qBody = abs(p - vec2(0.0, -0.1)) - vec2(halfW - cornerR, 0.24 - cornerR);
  float dBody = length(max(qBody, vec2(0.0))) + min(max(qBody.x, qBody.y), 0.0) - cornerR;

  // Wide bevelled top stone cap where the struck chord vibrates.
  vec2 qCap = abs(p - vec2(0.0, 0.15)) - vec2(0.54 - cornerR * 0.6, 0.075 - cornerR * 0.35);
  float dCap = length(max(qCap, vec2(0.0))) + min(max(qCap.x, qCap.y), 0.0) - cornerR * 0.5;

  // Thin glowing elliptical sound-dish resting on the top face.
  vec2 dishRel = (p - vec2(0.0, 0.22)) / vec2(0.42, 0.065);
  float dDish = (length(dishRel) - 1.0) * 0.065;

  float dAll = min(min(dBody, dCap), dDish);
  float covBody = fillw(dBody, 0.1);
  float covCap = fillw(dCap, 0.1);
  float covDish = fillw(dDish, 0.12);
  float tot = max(max(covBody, covCap), covDish);

  // Carved horizontal rune channel + vertical flute grooves along the stone pedestal.
  float runeBand = 1.0 - smoothstep(0.04, 0.075, abs(p.y + 0.08));
  float runePulse = 0.55 + 0.45 * cos(p.x * 16.0);
  float runeGlow = runeBand * mix(step(0.35, runePulse), 0.92, resT);
  float sideShade = clamp(0.78 + 0.24 * (1.0 - abs(p.x) / max(halfW, 0.1)), 0.55, 1.08);

  vec3 stoneCol = c0 * sideShade;
  stoneCol = mix(stoneCol, c1, clamp(runeGlow * 0.95, 0.0, 1.0));
  vec3 capCol = mix(c0 * 0.96, c1, 0.42);
  capCol = mix(capCol, c2, clamp(0.28 + 0.32 * resT, 0.0, 0.7));
  vec3 dishCol = mix(c1, c2, 0.72);

  vec3 col = stoneCol;
  col = mix(col, capCol, covCap);
  col = mix(col, dishCol, covDish);

  float quadFade = (1.0 - smoothstep(0.82, 0.98, abs(uv.x))) * (1.0 - smoothstep(0.82, 0.98, abs(uv.y)));
  float edgeGlow = (1.0 - S) * EDGE * (0.28 + 0.16 * resT) * halo(max(dAll, 0.0), 0.11) * quadFade;
  float aSoft = clamp(max(tot * 0.96, edgeGlow), 0.0, 1.0);
  float aFlat = tot * step(2.0 * px, 0.4);

  vec3 softRgb = mix(c1, col, clamp(tot / max(aSoft, 1e-4), 0.0, 1.0));
  vec3 outRgb = mix(softRgb, inked(col, dAll), S);
  return vec4(outRgb, mix(aSoft, aFlat, S));
}`,
});

/**
 * An expanding acoustic chord ring that starts jagged and angular on the strike, then relaxes into a
 * calm, smooth circular harmonic halo as the cadence resolves.
 * c0 = secondary outer harmonic wave, c1 = accent crisp faceted crest, c2 = core inner luminous filament.
 */
export const cadenceRing = defineShape({
  name: 'cadence-ring',
  about: 'A jagged chord ring that expands and softens into a smooth halo: c0 wave, c1 crest, c2 core filament.',
  params: {
    softness: 1,
    speed: 1,
    solid: 0,
  },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  float spd = clamp(p_speed, 0.35, 2.2);
  float softAmt = clamp(p_softness, 0.12, 1.0);
  float extraPlump = max(0.0, p_softness - 1.0);
  float roundT = smoothstep(0.05, clamp(0.68 / sqrt(spd), 0.24, 0.84), U) * softAmt;

  float r = length(uv);
  float ang = atan(uv.y, uv.x);

  // Expanding radius inside [-0.76, +0.76] so ring & soft halo never touch quad borders.
  float expand = 0.24 + 0.50 * (1.0 - pow(1.0 - clamp(U, 0.0, 1.0), 2.3));
  float jagAmp = (1.0 - roundT) * 0.16;
  float jagWave = cos(8.0 * ang + U * 1.4) + 0.35 * cos(16.0 * ang - U * 2.2);
  float ringR = expand * (1.0 + jagAmp * jagWave);

  // Ring starts crisp and sharp, then widens softly into a serene circular halo before thinning away cleanly.
  float closeEnv = 1.0 - smoothstep(0.68, 0.88, U);
  float thick = mix(0.042, 0.072 + 0.025 * extraPlump, roundT) * mix(0.25, 1.0, closeEnv);
  float dRing = abs(r - ringR) - thick;
  float cov = fillw(dRing, 0.11);

  // Secondary faint inner harmonic echo ring.
  float innerR = expand * 0.68 * (1.0 + jagAmp * 0.65 * cos(6.0 * ang - U * 1.8));
  float dInner = abs(r - innerR) - thick * 0.45;
  float covIn = fillw(dInner, 0.12) * 0.6;

  float dAll = min(dRing, dInner);
  float tot = max(cov, covIn);

  float crest = 1.0 - smoothstep(0.0, max(thick * 0.78, 0.01), abs(r - ringR));
  vec3 ringCol = mix(c0, c1, clamp(0.42 + 0.42 * (1.0 - roundT) + 0.3 * covIn, 0.0, 1.0));
  ringCol = mix(ringCol, c2, clamp(mix(crest * 0.72, step(0.56, crest) * 0.72, S), 0.0, 1.0));

  // Clean fade and early cutoff on flat themes so no thin dark outline lingers near end of life.
  float endFade = 1.0 - smoothstep(0.6, 0.92, U);
  float flatEnd = step(U, 0.8);
  float quadFade = (1.0 - smoothstep(0.82, 0.98, abs(uv.x))) * (1.0 - smoothstep(0.82, 0.98, abs(uv.y)));
  float edgeGlow = (1.0 - S) * EDGE * (0.48 + 0.16 * extraPlump) * halo(max(dAll, 0.0), 0.12) * quadFade * endFade;

  float aSoft = clamp(max(tot * 0.92 * endFade, edgeGlow), 0.0, 1.0);
  float aFlat = tot * flatEnd * step(2.0 * px, 0.4);

  vec3 softRgb = mix(c0, ringCol, clamp((tot * endFade) / max(aSoft, 1e-4), 0.0, 1.0));
  vec3 outRgb = mix(softRgb, inked(ringCol, dAll), S);
  return vec4(outRgb, mix(aSoft, aFlat, S));
}`,
});

/**
 * A floating constellation of jagged crystal sound shards that visibly soften at every corner and swell
 * outward into smooth, luminous rounded beads as the chord resolves.
 * c0 = primary shard/bead body, c1 = accent sharp facets & harmonic rim, c2 = core pearl crescent sheen.
 */
export const cadenceShards = defineShape({
  name: 'cadence-shards',
  about: 'A cluster of sharp sound shards morphing into smooth rounded beads: c0 body, c1 facets/rim, c2 pearl sheen.',
  params: {
    count: 6,
    softness: 1,
    speed: 1,
    seed: 0,
    calm: 0,
    solid: 0,
  },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  float cnt = clamp(floor(p_count + 0.5), 3.0, 8.0);
  float spd = clamp(p_speed, 0.35, 2.2);
  float softMax = clamp(p_softness, 0.12, 1.0);
  float extraPlump = max(0.0, p_softness - 1.0);

  // Morph progress from 0 (razor-sharp angular shards right after strike) to 1.0 (smooth rounded pearls at default).
  float rawRound = smoothstep(0.06, clamp(0.66 / sqrt(spd), 0.22, 0.84), U);
  float roundT = clamp(rawRound * softMax, 0.0, 1.0);

  // Entrance bloom and clean shrink-out before U = 0.94 so flat themes vanish cleanly without ghosts.
  float inScale = smoothstep(0.0, 0.14, U);
  float outScale = 1.0 - smoothstep(0.74, 0.93, U);
  float lifeScale = inScale * outScale;
  float swell = mix(0.84, 1.18 + 0.22 * extraPlump, roundT);

  float minD = 9.0;
  float bestCov = 0.0;
  vec3 bestCol = c0;
  float driftMul = 1.0 - clamp(p_calm, 0.0, 1.0) * 0.7;

  // Deterministic constellation of up to 8 shards suspended in a balanced halo above the plinth (branchless loop).
  for (int i = 0; i < 8; i += 1) {
    float fi = float(i);
    float frac = fi / cnt;
    float baseAng = frac * TURN + p_seed * TURN + 0.35;
    float orbitSpin = (0.38 - 0.18 * mod(fi, 2.0)) * U * driftMul;
    float ang = baseAng + orbitSpin;

    // Inner crown + outer ring placement well inside [-0.74, +0.74].
    float ringTier = (i == 0) ? 0.0 : mix(0.33, 0.54, fract(fi * 0.618 + p_seed));
    float rise = (0.02 + 0.07 * U) * driftMul;
    float bob = sin(U * 5.2 + fi * 1.9 + p_seed * 6.0) * 0.03 * (1.0 - 0.55 * roundT) * driftMul;
    vec2 center = vec2(cos(ang) * ringTier * 1.05, sin(ang) * ringTier * 0.8 + rise + bob);

    // Hero shard radius scaled cleanly by count and life envelope.
    float baseR = mix(0.18, 0.132, (cnt - 3.0) / 5.0) * (i == 0 ? 1.24 : (0.88 + 0.24 * fract(fi * 0.37 + 0.2)));
    baseR = baseR * swell * lifeScale;
    float onShard = step(fi, cnt - 0.5) * step(0.004, baseR);
    float safeR = max(baseR, 0.004);

    // Local rotated coordinates for each shard.
    vec2 q = uv - center;
    float spin = (fi * 1.1 + p_seed * 4.0) + (1.0 - roundT) * (0.9 - 1.8 * mod(fi, 2.0)) * U * driftMul;
    float cs = cos(spin);
    float sn = sin(spin);
    vec2 qr = vec2(q.x * cs - q.y * sn, q.x * sn + q.y * cs);

    float r = length(qr);
    float a = atan(qr.y, qr.x);

    // Alternating 3-point triangular crystal wedges and 4-point faceted diamonds morphing smoothly into plump round beads.
    float pts = 3.0 + mod(fi, 2.0);
    float sharpProfile = 0.72 + 0.34 * cos(pts * a) + 0.1 * cos(pts * 2.0 * a);
    float targetR = safeR * mix(sharpProfile, 1.0, roundT);
    float dShard = (r - targetR) * 0.78;

    float dUse = mix(9.0, dShard, onShard);
    float cov = fillw(dShard, 0.11) * onShard;
    minD = min(minD, dUse);

    if (cov > bestCov) {
      bestCov = cov;
      float normR = clamp(r / max(targetR, 0.01), 0.0, 1.0);
      float isAlt = mod(fi, 2.0);

      // Sharp phase: crisp angular crystal facets; Rounded phase: plump spherical pearl dome & luminous crescent glint.
      float facet = smoothstep(-0.15, 0.22, sin(pts * a + 0.5) * (qr.x + qr.y * 0.5) / safeR);
      float dome = sqrt(max(0.0, 1.0 - normR * normR));
      vec2 specPos = (q - vec2(-0.32, 0.34) * safeR) / safeR;
      float pearlGlint = 1.0 - smoothstep(0.16, 0.46, length(specPos));
      float rim = smoothstep(0.54, 0.92, normR);

      // Clashing primary/accent shard facets settle into harmonious luminous two-tone beads.
      float accentMix = mix(0.18 + 0.68 * isAlt + 0.28 * rim, 0.28 * rim + 0.46 * isAlt, roundT);
      vec3 bodyCol = mix(c0, c1, clamp(accentMix, 0.0, 1.0));
      bodyCol = bodyCol * mix(0.84 + 0.3 * facet, 0.78 + 0.36 * dome, roundT);

      float specAmt = mix(facet * 0.48, pearlGlint * 0.9 + dome * 0.2, roundT);
      bodyCol = mix(bodyCol, c2, clamp(mix(specAmt, step(0.46, specAmt) * 0.84, S), 0.0, 1.0));
      bestCol = bodyCol;
    }
  }

  float quadFade = (1.0 - smoothstep(0.82, 0.98, abs(uv.x))) * (1.0 - smoothstep(0.82, 0.98, abs(uv.y)));
  float bloomGain = (0.34 + 0.28 * roundT + 0.14 * extraPlump) * lifeScale;
  float edgeGlow = (1.0 - S) * EDGE * bloomGain * halo(max(minD, 0.0), 0.13) * quadFade;

  float aSoft = clamp(max(bestCov * 0.97, edgeGlow), 0.0, 1.0);
  float aFlat = bestCov * step(2.0 * px, 0.4) * step(0.12, lifeScale);

  vec3 softRgb = mix(c0, bestCol, clamp(bestCov / max(aSoft, 1e-4), 0.0, 1.0));
  vec3 outRgb = mix(softRgb, inked(bestCol, minD), S);
  return vec4(outRgb, mix(aSoft, aFlat, S));
}`,
});
