// Custom WGSL-portable fragment shapes for ambient.aircraft-cloud-shadow-cruise:
// billowing rounded cumulus cloud towers, a bold swept-wing dark airframe silhouette with sunlit rim,
// and the aircraft's cast shadow + glory halo gliding across the sunlit cloud deck.
import { defineShape } from '../core/define.ts';

/**
 * A grand rolling deck of rounded cumulus towers bathed in bright high-altitude sunlight.
 * Stays cleanly inside its quad (no border clipping) and loops seamlessly over U (0..1).
 * c0 is the sunlit cloud body, c1 the shaded cumulus valleys/underbelly, c2 the brilliant white-lit crowns.
 */
export const cumulusCloudDeck = defineShape({
  name: 'cumulus-cloud-deck',
  about: 'A billowing bank of rounded cumulus cloud towers with bright sunlit crowns and shaded valleys.',
  params: {
    scale: 1,
    towerHeight: 1,
    scrollCycles: 2,
    calm: 0,
    glow: 0.5,
  },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float sc = max(p_scale, 0.0);
  float live = step(max(0.75 * px, 0.05), sc);

  vec2 p = uv / max(sc, 1e-3);
  // Keep cloud bank comfortably inside [-0.82, +0.82] in x and [-0.74, +0.76] in y so halos never clip the quad.
  float xBound = abs(p.x) - 0.74;

  // Periodic gentle billowing breath (exact integer cycles over U = 0..1 for a seamless loop).
  float drift = (1.0 - p_calm * 0.75) * U * 6.2831853 * max(floor(p_scrollCycles + 0.5), 1.0);
  float h = clamp(p_towerHeight, 0.45, 1.65);
  float baseLine = -0.44;
  float bobA = 0.045 * sin(drift);
  float bobB = 0.045 * cos(drift);

  // Three distinct tall rounded cumulus towers + side billow shoulders + smoothly rounded cloud base (no hard flat cut).
  float tLeft = length((p - vec2(-0.46, baseLine + 0.34 * h + bobA)) * vec2(1.05, 0.95)) - 0.28;
  float tMidL = length((p - vec2(-0.14, baseLine + 0.50 * h - bobB)) * vec2(0.95, 0.88)) - 0.34;
  float tMidR = length((p - vec2(0.24, baseLine + 0.44 * h + bobB)) * vec2(0.95, 0.90)) - 0.32;
  float tRight = length((p - vec2(0.52, baseLine + 0.28 * h - bobA)) * vec2(1.08, 0.98)) - 0.24;
  float floorBank = length((p - vec2(0.02, baseLine + 0.14)) * vec2(0.52, 1.55)) - 0.36;

  float dCloud = min(min(tLeft, tMidL), min(min(tMidR, tRight), floorBank));
  float d = max(dCloud, xBound - 0.04) * sc;

  // Sunlit bright cumulus crowns (c2) across the upper domes, main cloud body (c0) in the middle, cool troughs (c1) below.
  float heightFrac = clamp((p.y - (baseLine - 0.10)) / max(0.42 + 0.42 * h, 0.25), 0.0, 1.0);
  float valleyShade = smoothstep(0.0, 0.14, abs(tMidL - tMidR)) * 0.18;
  float crownRim = smoothstep(-0.14 * sc, -0.01 * sc, d) * smoothstep(0.24, 0.78, heightFrac);
  float puffShade = clamp(smoothstep(0.10, 0.68, heightFrac) + valleyShade * 0.32, 0.0, 1.0);

  float flatTheme = 1.0 - smoothstep(0.1, 0.3, EDGE);
  float steppedLight = mix(puffShade, smoothstep(0.24, 0.34, puffShade) * 0.52 + smoothstep(0.56, 0.66, puffShade) * 0.48, flatTheme * 0.65);

  vec3 col = mix(c1, c0, clamp(steppedLight, 0.0, 1.0));
  col = mix(col, c2, clamp(crownRim * 0.85 + smoothstep(0.48, 0.92, heightFrac) * 0.72, 0.0, 1.0));

  float inkD = d * max(1.0, 0.11 / max(sc * 0.45, 1e-3));
  float bodyA = fillw(d, max(sc * 0.45, 0.05)) * live;
  float haloA = EDGE * 0.28 * p_glow * halo(max(d, 0.0), 0.10 * sc + 0.015) * live;
  float alpha = max(bodyA, haloA);
  return vec4(inked(col, inkD), alpha);
}`,
});

/**
 * A bold, unmistakable swept-wing airframe silhouette gliding along +x in 3/4 aerial profile.
 * Darkened cleanly by p_darkness (preserving 100% of theme/game recolour hue) with a crisp sunlit upper rim.
 * c0 is the airframe body role (darkened into a flat silhouette), c1 the sunlit wing/spine rim, c2 the nose/tip glint.
 */
export const cruiseAirframe = defineShape({
  name: 'cruise-airframe',
  about: 'A bold dark swept-wing cruising airframe silhouette with a crisp sunlit leading edge.',
  params: {
    scale: 1,
    darkness: 0.8,
    glow: 0.45,
  },
  glsl: `float segDist(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h);
}

vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float sc = max(p_scale, 0.0);
  float live = step(max(0.75 * px, 0.05), sc);

  // Entire bold aircraft silhouette fits inside [-0.74, +0.74] so halos never touch the quad border.
  vec2 p = uv / max(sc, 1e-3);

  // 1. Bold tapered jet fuselage pointing along +x (tail -0.62 to pointed nose +0.68).
  float fuseT = clamp((p.x + 0.62) / 1.30, 0.0, 1.0);
  float fuseR = mix(0.042, 0.125, sin(fuseT * 3.14159265)) * (1.0 - 0.22 * smoothstep(0.72, 1.0, fuseT));
  float dFuse = segDist(p, vec2(-0.60, 0.0), vec2(0.66, -0.02)) - max(fuseR, 0.038);

  // 2. Broad swept-back main wings (thick root tapering cleanly to swept wingtips for instant silhouette readability).
  float nearT = clamp((0.18 - p.x) / 0.52, 0.0, 1.0);
  float dWingNear = segDist(p, vec2(0.18, -0.03), vec2(-0.30, -0.54)) - mix(0.135, 0.045, nearT);
  float farT = clamp((0.20 - p.x) / 0.46, 0.0, 1.0);
  float dWingFar = segDist(p, vec2(0.20, 0.03), vec2(-0.22, 0.44)) - mix(0.115, 0.038, farT);

  // 3. Tall swept vertical tailfin + rear horizontal stabilizer.
  float finT = clamp((-0.36 - p.x) / 0.28, 0.0, 1.0);
  float dTailFin = segDist(p, vec2(-0.36, 0.03), vec2(-0.62, 0.34)) - mix(0.088, 0.036, finT);
  float dTailLow = segDist(p, vec2(-0.42, -0.02), vec2(-0.62, -0.20)) - 0.042;

  float dRaw = min(min(dFuse, min(dWingNear, dWingFar)), min(dTailFin, dTailLow));
  float d = dRaw * sc;

  // Flat dark airframe silhouette (darkening c0 keeps 100% of recolour hue while reading flat & stark over clouds).
  float darkMul = mix(0.84, 0.16, clamp(p_darkness, 0.15, 1.0));
  vec3 silhouette = c0 * darkMul;

  // Crisp sunlit rim along upper leading edge & nose so the dark silhouette pops cleanly on dark AND light backdrops.
  float rimBand = smoothstep(-0.055 * sc, -0.005 * sc, d) * smoothstep(-0.22, 0.36, p.y + p.x * 0.32);
  float noseGlint = exp(-length((p - vec2(0.56, -0.01)) * vec2(4.0, 5.5)));
  vec3 col = mix(silhouette, c1, clamp(rimBand * 0.88, 0.0, 1.0));
  col = mix(col, c2, clamp(noseGlint * 0.65 + rimBand * 0.25, 0.0, 1.0));

  float inkD = d * max(1.0, 0.12 / max(sc * 0.22, 1e-3));
  float bodyA = fillw(d, max(sc * 0.20, 0.04)) * live;
  float haloA = EDGE * 0.34 * p_glow * halo(max(d, 0.0), 0.08 * sc + 0.012) * live;
  float alpha = max(bodyA, haloA);
  return vec4(inked(col, inkD), alpha);
}`,
});

/**
 * The aircraft's cast shadow gliding across the sunlit cumulus flank, encircled by a luminous glory halo.
 * c0 is the dark shadow patch (darkened by p_darkness), c1 the glory halo ring, c2 the bright inner halo rim.
 */
export const cloudDeckShadow = defineShape({
  name: 'cloud-deck-shadow',
  about: 'A flattened cruising aircraft shadow on the cloud tops ringed by an atmospheric glory halo.',
  params: {
    scale: 1,
    darkness: 0.8,
    glow: 0.55,
  },
  glsl: `float segDistS(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h);
}

vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float sc = max(p_scale, 0.0);
  float live = step(max(0.75 * px, 0.05), sc);

  vec2 p = uv / max(sc, 1e-3);
  // Flattened shadow projection hugging the rounded cumulus cloud flank.
  vec2 sp = vec2(p.x, p.y * 1.55);
  float dFuse = segDistS(sp, vec2(-0.40, 0.0), vec2(0.42, 0.0)) - 0.085;
  float dWings = segDistS(sp, vec2(0.10, 0.0), vec2(-0.22, -0.40)) - 0.078;
  float dWings2 = segDistS(sp, vec2(0.10, 0.0), vec2(-0.18, 0.36)) - 0.078;
  float dShad = min(dFuse, min(dWings, dWings2)) * sc;

  // Atmospheric glory halo ring encircling the shadow on the sunlit mist (cleanly inside 0.72 of quad).
  float rHalo = length(vec2(p.x * 1.15, p.y * 1.62));
  float ringW = max(0.062, 0.72 * px / max(sc, 1e-3));
  float dRing = (abs(rHalo - 0.64) - ringW) * sc;

  float darkMul = mix(0.74, 0.20, clamp(p_darkness, 0.15, 1.0));
  vec3 shadCol = c0 * darkMul;
  vec3 haloCol = mix(c1, c2, 0.35);

  float shadA = fillw(dShad, max(sc * 0.26, 0.04)) * mix(0.65, 0.94, clamp(p_darkness, 0.2, 1.0)) * live;
  float ringA = max(fillw(dRing, max(ringW * sc * 2.2, 0.035)), EDGE * 0.42 * p_glow * halo(max(dRing, 0.0), 0.09 * sc + 0.015)) * 0.78 * live;

  float a = max(shadA, ringA);
  float mixT = shadA / max(shadA + ringA, 1e-4);
  vec3 col = mix(haloCol, shadCol, smoothstep(0.25, 0.75, mixT));
  return vec4(col, a);
}`,
});
