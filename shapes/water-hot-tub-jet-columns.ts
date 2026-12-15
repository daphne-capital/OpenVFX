// Hot tub jet columns shapes: tiled tub nozzle deck, under-seat pump wake lamp,
// and a staggered row of shivering-to-rising aerated water jet columns.
import { defineShape } from '../core/define.ts';

/**
 * Curved tiled hot-tub bench & water trough with recessed circular jet nozzles.
 * c0 is primary (shimmering water surface), c1 is secondary (tiled rim & deep basin),
 * c2 is accent (recessed jet nozzle collars & tile grout sheen).
 */
export const tubNozzleDeck = defineShape({
  name: 'tub-nozzle-deck',
  about:
    'Tiled hot-tub deck and water trough with recessed circular jet nozzle collars that shiver as the pump wakes.',
  thin: 'rim',
  params: {
    jets: 4,
    span: 0.72,
    rim: 0.14,
    shiver: 0.5,
    open: 1,
    calm: 0,
  },
  glsl: `float sdRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

vec4 shape(vec2 uv) {
  float scale = clamp(p_open, 0.0, 1.0);
  if (scale <= 0.001) return vec4(0.0);

  vec2 p = uv / max(scale, 0.05);
  float rimW = max(p_rim, 0.9 * PIXEL);

  // Outer tiled hot-tub bench rim and inner water basin.
  vec2 outerHalf = vec2(0.86, 0.54);
  float dOuter = sdRoundBox(p, outerHalf, 0.28);
  vec2 innerHalf = outerHalf - vec2(rimW * 1.12, rimW * 0.88);
  float dInner = sdRoundBox(p, innerHalf, 0.21);

  // Clean tile grout divisions along the rim.
  float groutX = abs(fract(p.x * 5.0 + 0.5) - 0.5);
  float groutY = abs(fract(p.y * 4.0 + 0.5) - 0.5);
  float onRim = fill(dOuter) * (1.0 - fill(dInner));
  float isGrout = (1.0 - smoothstep(0.04, 0.09, min(groutX, groutY))) * onRim;

  // Recessed jet nozzle rings arranged evenly along the basin midline.
  float count = clamp(floor(p_jets + 0.5), 2.0, 6.0);
  float nozR = clamp(0.145 - 0.01 * count, 0.085, 0.125);
  float nozW = max(nozR * 0.32, 0.85 * PIXEL);
  float dNozzle = 2.0;
  float dNozHole = 2.0;
  float rippleWave = 0.0;

  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    if (fi < count - 0.5) {
      float frac = (count > 1.5) ? (fi / (count - 1.0) - 0.5) * 2.0 : 0.0;
      float nx = frac * p_span;
      float ny = -0.04 * (1.0 - frac * frac) + 0.03;
      float dist = length(p - vec2(nx, ny));
      float dRing = abs(dist - nozR) - nozW;
      dNozzle = min(dNozzle, dRing);
      dNozHole = min(dNozHole, dist - (nozR - nozW * 0.55));

      float wob = p_calm > 0.5 ? 0.0 : sin(dist * 32.0 - U * 25.1327 + fi * 1.3);
      float mask = exp(-dist * dist * 13.0) * smoothstep(0.0, 0.12, p_shiver);
      rippleWave = max(rippleWave, (0.5 + 0.5 * wob) * mask * p_shiver);
    }
  }

  float basinA = fill(dOuter);
  float inWater = fill(dInner);
  float nozA = fill(dNozzle);
  float holeA = fill(dNozHole);

  // Tiled rim in c1 (secondary) with c2 (accent) grout seams; recessed water surface slightly deeper so rising columns pop above it.
  float waterDepth = smoothstep(-0.32, 0.04, dInner);
  vec3 waterRgb = mix(c0, c1, clamp(0.45 + 0.38 * waterDepth, 0.0, 1.0)) * mix(0.88, 0.72, smoothstep(0.05, 0.25, EDGE));
  waterRgb = mix(waterRgb, c2, clamp(rippleWave * 0.65, 0.0, 0.75));
  vec3 rimRgb = mix(c1, c2, clamp(0.16 + 0.54 * isGrout, 0.0, 1.0));
  vec3 deckRgb = mix(rimRgb, waterRgb, inWater);
  deckRgb = mix(deckRgb, c1 * 0.58, holeA * 0.65);
  deckRgb = mix(deckRgb, c2, nozA);

  float edgeFade = 1.0 - smoothstep(0.86, 0.99, max(abs(uv.x), abs(uv.y)));
  float haloA = EDGE * 0.24 * halo(max(dOuter, 0.0), 0.12) * edgeFade;
  float a = max(basinA, haloA);

  vec3 inkedDeck = inked(deckRgb, dOuter);
  vec3 haloRgb = mix(c1, c2, 0.48);
  vec3 outRgb = mix(haloRgb, inkedDeck, clamp(basinA / max(a, 1e-4), 0.0, 1.0));

  return vec4(outRgb, a);
}`,
});

/**
 * Small pump wake indicator lamp under the hot-tub seat: lights bright green (c0 = good)
 * with a clean metallic bezel (c1 = accent) and crisp specular glint (c2 = core).
 */
export const pumpWakeLamp = defineShape({
  name: 'pump-wake-lamp',
  about:
    'Small under-seat pump indicator lamp with a glowing bezel, bright indicator lens and soft wake halo.',
  thin: 'radius',
  params: {
    radius: 0.44,
    lit: 1,
    pulse: 0.5,
  },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float lensR = max(p_radius * 0.65, 1.1 * PIXEL);
  float bezelR = max(p_radius, lensR + 1.0 * PIXEL);

  float dBezel = r - bezelR;
  float dLens = r - lensR;

  float bezelA = fill(dBezel);
  float lensA = fill(dLens);

  float dGlint = length(uv - vec2(-lensR * 0.28, lensR * 0.26)) - lensR * 0.28;
  float glintA = fillw(dGlint, 0.28) * lensA;

  float edgeFade = 1.0 - smoothstep(0.76, 0.98, r);
  float haloA = EDGE * clamp(0.65 * p_lit * (0.75 + 0.35 * p_pulse), 0.0, 0.92) * halo(max(dLens, 0.0), 0.42) * edgeFade;
  float a = max(bezelA, haloA);

  vec3 lensRgb = mix(c0, c2, clamp(0.28 * p_pulse + 0.72 * glintA, 0.0, 1.0));
  vec3 bodyRgb = mix(c1, lensRgb, lensA);
  vec3 inkedBody = inked(bodyRgb, dBezel);
  vec3 haloRgb = mix(c0, c1, 0.32);
  vec3 outRgb = mix(haloRgb, inkedBody, clamp(bezelA / max(a, 1e-4), 0.0, 1.0));

  return vec4(outRgb, a);
}`,
});

/**
 * Row of `jets` (2..6) sculpted aerated water columns that shiver at each nozzle,
 * climb cleanly into foaming water plumes, and drop smoothly back down into their nozzles.
 * c0 is primary (bright aerated water), c1 is secondary (refractive sides & depth),
 * c2 is core (rising vertical foam streaks & frothy crown crest).
 */
export const jetColumnRow = defineShape({
  name: 'jet-column-row',
  about:
    'Staggered row of aerated water jet columns that shiver at the nozzle, rise into foaming plumes and retract cleanly.',
  thin: 'colWidth',
  params: {
    jets: 4,
    span: 0.72,
    colWidth: 0.09,
    ramp: 1,
    shiver: 1,
    calm: 0,
  },
  glsl: `float segDistY(vec2 p, float x0, float y0, float y1) {
  float dy = clamp(p.y, y0, y1);
  return length(vec2(p.x - x0, p.y - dy));
}

vec4 shape(vec2 uv) {
  float count = clamp(floor(p_jets + 0.5), 2.0, 6.0);
  float baseY = -0.80;
  float maxTop = 0.72;
  float colW = max(p_colWidth, 1.0 * PIXEL);

  float dMin = 2.0;
  float bestT = 0.0;
  float bestSide = 0.0;
  float bestActive = 0.0;
  float bestCrown = 0.0;
  float bestIdx = 0.0;

  // Pump wake timing: quick ramp speeds up launch; every column drops back into its nozzle cleanly by U = 0.84.
  float launchBase = clamp(0.18 / max(p_ramp, 0.65), 0.09, 0.25);

  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    if (fi < count - 0.5) {
      float frac = (count > 1.5) ? (fi / (count - 1.0) - 0.5) * 2.0 : 0.0;
      float nx = frac * p_span;
      // Subtle centre-tall skyline profile plus seeded per-jet variance.
      float hVar = hash21(vec2(fi + 1.0, floor(PLAY * 43.0)));
      float centerBoost = 1.0 - 0.16 * frac * frac;
      float peakY = mix(baseY + 0.58, maxTop, clamp(centerBoost * (0.84 + 0.16 * hVar), 0.38, 1.0));

      // Staggered pump wake from centre outward (or together in calm mode).
      float stagger = p_calm > 0.5 ? 0.0 : abs(frac) * (0.10 / max(p_ramp, 0.5));
      float tLaunch = launchBase + stagger;
      float tPeak = min(0.58, tLaunch + 0.25 / max(p_ramp, 0.55));
      float tHoldEnd = min(0.66, tPeak + 0.10);
      float tEnd = 0.84;

      // Phase 1: nozzle meniscus shivers before the column lifts.
      float wakeIn = smoothstep(0.03, max(0.10, tLaunch * 0.7), U);
      float shivPhase = p_calm > 0.5 ? 0.0 : sin(U * 50.0 + fi * 2.1);
      float shivBump = (0.05 + 0.035 * p_shiver * (0.5 + 0.5 * shivPhase)) * wakeIn;

      // Phase 2: column climbs sharply, holds briefly, then drops vertically back into the nozzle.
      float riseU = clamp((U - tLaunch) / max(tPeak - tLaunch, 0.08), 0.0, 1.0);
      float riseEase = 1.0 - (1.0 - riseU) * (1.0 - riseU) * (1.0 - riseU);
      float fallU = clamp((U - tHoldEnd) / max(tEnd - tHoldEnd, 0.1), 0.0, 1.0);
      float fallEase = 1.0 - fallU * fallU;

      float lifeEnv = riseEase * fallEase;
      float colTop = baseY + shivBump * fallEase + (peakY - baseY) * lifeEnv;

      // Fluid water shimmer along the rising column.
      float sway = p_calm > 0.5 ? 0.0 : sin(uv.y * 12.0 - U * 26.0 + fi * 1.9) * 0.018 * p_shiver * lifeEnv;
      float tAlong = clamp((uv.y - baseY) / max(colTop - baseY, 0.02), 0.0, 1.0);

      // Sculpted fluid profile: flared nozzle meniscus base, firm water shaft, rounded foaming plume crown at tip.
      float baseFlare = (1.0 - smoothstep(0.0, 0.24, tAlong)) * 0.34;
      float crownFlare = smoothstep(0.68, 0.96, tAlong) * (0.48 * lifeEnv);
      // Keep thickness healthy as the column retracts vertically, cutting cleanly at the very end so flat themes never turn into black wires.
      float widthEnv = smoothstep(0.0, 0.18, wakeIn) * smoothstep(0.0, 0.28, fallEase);
      float wHere = colW * (0.92 + baseFlare + crownFlare) * mix(0.62, 1.0, widthEnv);

      float dCol = segDistY(vec2(uv.x - sway, uv.y), nx, baseY, colTop) - max(wHere, 0.001);
      // Add a frothy cap puff right at the top of active columns.
      float crownR = colW * (1.18 + 0.22 * p_shiver) * lifeEnv;
      float dCap = length(vec2((uv.x - sway - nx) * 0.82, (uv.y - colTop) * 1.15)) - max(crownR, 0.001);
      float kCap = colW * 0.45;
      float hCap = clamp(0.5 + 0.5 * (dCap - dCol) / max(kCap, 1e-4), 0.0, 1.0);
      dCol = mix(dCap, dCol, hCap) - kCap * hCap * (1.0 - hCap);

      if (fallEase < 0.14 || wakeIn < 0.05) dCol = 2.0;

      if (dCol < dMin) {
        dMin = dCol;
        bestT = tAlong;
        bestSide = clamp(abs(uv.x - sway - nx) / max(wHere, 0.005), 0.0, 1.0);
        bestActive = lifeEnv;
        bestCrown = smoothstep(0.68, 1.0, tAlong) * lifeEnv;
        bestIdx = fi;
      }
    }
  }

  // Use fillw scaled to column width so slender water columns stay crisp and luminous in soft themes instead of blurring out.
  float bodyA = fillw(dMin, clamp(colW * 2.6, 0.14, 0.42));
  float edgeFade = 1.0 - smoothstep(0.84, 0.98, max(abs(uv.x), abs(uv.y)));
  float haloA = EDGE * 0.58 * halo(max(dMin, 0.0), colW * 1.9 + 0.05) * edgeFade;
  float a = max(bodyA, haloA);

  // Rising aerated water streaks along the shaft.
  float streak = p_calm > 0.5
    ? 0.55
    : 0.5 + 0.5 * sin(bestT * 16.0 - U * 25.1327 + bestIdx * 1.7);

  // Three-role fluid shading: c1 (secondary) deep refractive sides, c0 (primary) luminous aqua body, c2 (core) bright foam crest & vertical glints.
  float flatSoft = smoothstep(0.05, 0.25, EDGE);
  float sideDepth = clamp(bestSide * 0.82 + (1.0 - bestT) * 0.28, 0.0, 1.0);
  float sideMix = mix(step(0.58, sideDepth), smoothstep(0.32, 0.88, sideDepth), flatSoft);
  vec3 waterRgb = mix(c0, c1, sideMix);

  float foamRaw = clamp(bestCrown * 0.96 + (1.0 - bestSide) * (0.34 + 0.36 * streak * bestActive) - 0.14, 0.0, 1.0);
  float foamMix = mix(step(0.5, foamRaw), smoothstep(0.16, 0.8, foamRaw), flatSoft);
  vec3 colRgb = mix(waterRgb, c2, foamMix);

  float inkScale = max(1.0, 0.085 / max(colW, 1e-4));
  vec3 inkedCol = inked(colRgb, dMin * inkScale);
  vec3 haloRgb = mix(c1, mix(c0, c2, 0.38 * bestCrown), clamp(0.42 + 0.45 * bestT, 0.0, 1.0));
  vec3 outRgb = mix(haloRgb, inkedCol, clamp(bodyA / max(a, 1e-4), 0.0, 1.0));

  return vec4(outRgb, a);
}`,
});
