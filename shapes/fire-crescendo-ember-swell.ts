// Custom shapes for fire.crescendo-ember-swell: a coiled brass tinderhorn bell whose throat fills
// with glowing ember warmth during a held breath, plus bold concentric rising crescendo harmonic arcs.
import { defineShape } from '../core/define.ts';

export const tinderhornBell = defineShape({
  name: 'fire-crescendo-ember-swell-bell',
  about:
    'A tilted coiled brass tinderhorn bell whose flared concave throat fills with swelling ember heat: c0 flared horn body, c1 brass coil loop and deep bell bands, c2 incandescent ember throat and bell lip glow.',
  params: { swell: 0.5, warmth: 1, vis: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float vis = clamp(p_vis, 0.0, 1.0);
  if (vis < 0.02) return vec4(0.0);
  float swell = clamp(p_swell, 0.0, 1.0);
  float warmth = clamp(p_warmth, 0.35, 2.0);
  float soft = clamp(EDGE * 2.5, 0.0, 1.0);

  // Smooth radial edge fade keeps every rim, brass coil, and warm aura cleanly round and inside the quad.
  float edgeFade = 1.0 - smoothstep(0.72, 0.94, length(uv));
  if (edgeFade < 0.002) return vec4(0.0);

  float sc = 0.24 + 0.60 * vis;
  // Tilt horn bell ~22 deg toward upper-right so the breath and ember stream climb naturally.
  vec2 p = rot2(0.36) * (uv / max(sc, 0.08));
  p.y += 0.06;

  // Classic curved horn tubing coil tucked on the left side of the horn stem so it reads unmistakably as a brass horn.
  vec2 coilC = vec2(-0.22, -0.22);
  float dCoil = abs(length(p - coilC) - 0.195) - 0.052;
  // Clip the coil neatly where it joins the main stem on +x.
  dCoil = max(dCoil, p.x - 0.02);

  // Flared horn bell profile from mouthpiece (-0.54) to wide rolled bell lip (+0.28).
  float yMin = -0.54;
  float yMax = 0.28;
  float t = clamp((p.y - yMin) / (yMax - yMin), 0.0, 1.0);
  float flare = 0.082 + 0.050 * t + 0.43 * pow(t, 2.75);
  flare *= 1.0 + 0.065 * swell * pow(t, 1.8);

  float dxHorn = abs(p.x) - flare;
  float dyHorn = p.y < yMin ? (yMin - p.y) : (p.y > yMax ? (p.y - yMax) : 0.0);
  float dTube = length(vec2(max(dxHorn, 0.0), dyHorn)) + min(max(dxHorn, max(yMin - p.y, p.y - yMax)), 0.0);

  // Sculpted mouthpiece cup at the base of the stem.
  vec2 mp = p - vec2(0.0, yMin + 0.025);
  float dMouth = length(vec2(mp.x * 0.85, mp.y * 1.9)) - 0.115;

  // Wide rolled elliptical bell rim facing skyward at yMax.
  float rimRx = flare + 0.045;
  float rimRy = 0.165;
  vec2 bp = p - vec2(0.0, yMax);
  float ellipNorm = length(vec2(bp.x / max(rimRx, 0.1), bp.y / rimRy));
  float dBellOval = (ellipNorm - 1.0) * 0.22;

  // Deep concave glowing ember throat inside the flared bell opening.
  float innerRx = rimRx * 0.80;
  float innerRy = rimRy * 0.72;
  float innerNorm = length(vec2(bp.x / max(innerRx, 0.08), (bp.y + 0.012) / innerRy));
  float dThroat = (innerNorm - 1.0) * 0.18;

  // Rising incandescent ember tongue cresting slightly out of the bell mouth at peak swell.
  float domeH = (0.06 + 0.16 * swell) * clamp(0.65 + 0.35 * warmth, 0.65, 1.25);
  vec2 domeP = p - vec2(0.0, yMax + domeH * 0.35);
  float dDome = length(vec2(domeP.x / max(innerRx * (0.48 + 0.32 * swell), 0.05), domeP.y / max(domeH, 0.04))) - 1.0;
  dDome *= 0.14;

  float dMetal = min(min(dTube, dMouth), min(dBellOval, dCoil));
  float dHorn = min(dMetal, dDome) * sc;
  float hornFill = fillw(dHorn, 0.28);
  float throatFill = fillw(min(dThroat, dDome) * sc, 0.24);
  float coilMask = step(dCoil, min(dTube, dBellOval) + 0.015);

  // Decorative brass collar bands & curved shading along the horn exterior and coil.
  float band1 = 1.0 - smoothstep(0.028, 0.056, abs(p.y + 0.30));
  float band2 = 1.0 - smoothstep(0.024, 0.050, abs(p.y + 0.08));
  float rimBand = (1.0 - smoothstep(0.76, 1.05, ellipNorm)) * smoothstep(0.66, 0.84, innerNorm);
  float sideShade = smoothstep(0.30, 0.90, abs(p.x) / max(flare, 0.05));

  // Paint real visual shares across c0 (primary), c1 (secondary), and c2 (accent).
  vec3 col = c0;
  float secMask = clamp(max(max(band1, band2), max(sideShade * 0.84, coilMask * 0.88)), 0.0, 1.0);
  col = mix(col, c1, mix(step(0.45, secMask), secMask, soft * 0.65) * 0.94);

  // Swelling musical ember glow fills the concave bell throat, climbs the rolled lip, and crests out the mouth.
  float heatFill = clamp((0.30 + 0.70 * swell) * clamp(0.65 + 0.45 * warmth, 0.65, 1.35), 0.0, 1.0);
  float lipShimmer = smoothstep(0.66, 0.98, t) * (0.35 + 0.65 * swell) * (1.0 - sideShade * 0.50);
  float accMask = clamp(throatFill * (0.55 + 0.45 * heatFill) + rimBand * (0.50 + 0.38 * swell) + lipShimmer * 0.65, 0.0, 1.0);
  col = mix(col, c2, mix(step(0.40, accMask), accMask, soft * 0.60));

  col = inked(col, dHorn);

  // Warm crescendo aura spilling from the bell mouth in soft/neon themes (0 in flat themes).
  float throatGlow = halo(max(min(dThroat, dDome) * sc, 0.0), (0.18 + 0.13 * swell) * sc) * (0.36 + 0.48 * swell) * clamp(warmth * 0.75, 0.4, 1.15) * soft * vis;
  float bodyGlow = halo(max(dHorn, 0.0), 0.12 * sc) * 0.32 * soft * vis;
  float glowA = clamp(max(bodyGlow, throatGlow), 0.0, 1.0);
  vec3 glowCol = mix(mix(c0, c1, 0.35), c2, clamp(0.45 + 0.38 * swell, 0.0, 0.95));

  float a = clamp(max(hornFill, glowA), 0.0, 1.0) * edgeFade;
  vec3 rgb = mix(glowCol, col, clamp(hornFill / max(a, 1e-4), 0.0, 1.0));
  rgb += c2 * throatGlow * 0.38 * (1.0 - hornFill * 0.32);
  return vec4(rgb, a);
}`,
});

export const crescendoHarmonics = defineShape({
  name: 'fire-crescendo-ember-swell-waves',
  about:
    'Bold concentric crescent musical crescendo heat-arcs pulsing outward from the tinderhorn bell and widening with the held note: c0 main arc body, c1 bright leading crest, c2 trailing resonance band.',
  params: { phase: 0, count: 3, warmth: 1, vis: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float vis = clamp(p_vis, 0.0, 1.0);
  if (vis < 0.02) return vec4(0.0);
  float phase = clamp(p_phase, 0.0, 1.0);
  float nWaves = clamp(floor(p_count + 0.5), 2.0, 5.0);
  float warmth = clamp(p_warmth, 0.35, 2.0);
  float soft = clamp(EDGE * 2.5, 0.0, 1.0);

  float edgeFade = 1.0 - smoothstep(0.74, 0.94, length(uv));
  if (edgeFade < 0.002) return vec4(0.0);

  // Align wave origin with the tilted tinderhorn mouth so arcs fan upward along the rising breath.
  vec2 p = rot2(0.32) * (uv - vec2(0.0, -0.34));
  float r = length(p);
  float ang = atan(p.x, p.y);

  float dMin = 10.0;
  float bestCrest = 0.0;
  float bestOuter = 0.0;
  float bestWeight = 0.0;

  // Evaluate up to 5 expanding musical harmonic crescents (fixed bound <= 5 for WGSL portability).
  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    float onWave = step(fi + 0.5, nWaves);
    float offset = fi / max(nWaves, 1.0);
    float wAge = clamp((phase - offset * 0.40) / 0.60, 0.0, 1.0);
    float wEnv = sin(wAge * 3.14159265) * vis;

    float rad = 0.16 + 0.72 * pow(wAge, 0.80);
    float halfSpan = 0.62 + 0.48 * wAge;
    float tipTaper = clamp(1.0 - abs(ang) / max(halfSpan + 0.06, 0.1), 0.0, 1.0);
    // Bold crescent band thickness so toon/pixel keep crisp vibrant colour inside their ink outline.
    float thick = (0.044 + 0.030 * clamp(warmth * 0.75, 0.35, 1.25)) * (0.30 + 0.70 * tipTaper) * (0.30 + 0.70 * wEnv);

    vec2 arcClosest = vec2(sin(clamp(ang, -halfSpan, halfSpan)), cos(clamp(ang, -halfSpan, halfSpan))) * rad;
    float dArc = length(p - arcClosest) - thick;
    float activeArc = onWave * step(0.10, wEnv);
    dArc = mix(10.0, dArc, activeArc);

    if (dArc < dMin) {
      dMin = dArc;
      bestCrest = clamp(1.0 - abs(ang) / max(halfSpan * 0.72, 0.1), 0.0, 1.0);
      bestOuter = step(rad, r);
      bestWeight = wEnv;
    }
  }

  float arcFill = fillw(dMin, 0.25);
  vec3 col = mix(c0, c2, bestOuter * 0.78);
  float crestAmt = bestCrest * clamp(0.58 + 0.35 * warmth, 0.42, 1.0);
  col = mix(col, c1, mix(step(0.50, crestAmt), crestAmt, soft * 0.62));
  // Scale SDF in inked() so the comic outline stays a crisp sliver on thin harmonic arcs.
  col = inked(col, dMin * 2.1);

  float glowA = halo(max(dMin, 0.0), 0.15 * vis) * 0.50 * clamp(warmth * 0.75, 0.4, 1.2) * soft * bestWeight;
  vec3 glowCol = mix(c0, c2, 0.42);

  float a = clamp(max(arcFill, glowA), 0.0, 1.0) * edgeFade;
  vec3 rgb = mix(glowCol, col, clamp(arcFill / max(a, 1e-4), 0.0, 1.0));
  return vec4(rgb, a);
}`,
});
