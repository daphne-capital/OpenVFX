import { defineShape } from '../core/define.ts';

/**
 * Peaked desert caravan canvas tent glowing warmly from an interior lantern, showing fine dark woven threads.
 * Kept strictly inside [-0.68, +0.68] in UV so soft halos never clip the quad border.
 * c0: warm backlit glow heart (primary), c1: shaded outer canvas cloth (secondary), c2: woven caravan trim & seams (accent).
 */
export const caravanTentCanvas = defineShape({
  name: 'caravan-tent-canvas',
  about: 'A peaked caravan canvas tent backlit by a warm interior lantern with fine dark woven cloth threads.',
  params: {
    spread: 0.78,
    weave: 1.0,
    trim: 1.0,
    pulse: 0.5,
    glow: 0.8,
  },
  glsl: `vec4 shape(vec2 uv) {
  // Tent coordinate space: baseline at y = -0.52, eaves at y = +0.06, peak at y = +0.58.
  float ax = abs(uv.x);
  float y = uv.y;

  // Sloped sagging desert canopy roof from peak (0, 0.58) to eaves (0.64, 0.04) and gentle flared side walls to (0.58, -0.52).
  float roofT = clamp((0.58 - y) / 0.54, 0.0, 1.0);
  float roofHalfW = 0.02 + 0.62 * pow(roofT, 0.88);
  float wallT = clamp((0.04 - y) / 0.56, 0.0, 1.0);
  float wallHalfW = mix(0.64, 0.56, wallT);
  float tentHalfW = (y >= 0.04) ? roofHalfW : wallHalfW;

  float dX = ax - tentHalfW;
  float dY = max(-0.52 - y, y - 0.58);
  float dTent = length(max(vec2(dX, dY), vec2(0.0))) + min(max(dX, dY), 0.0) - 0.025;

  // Small finial pole tip crowning the tent peak.
  float dPole = length(vec2(uv.x, y - clamp(y, 0.56, 0.67))) - 0.024;
  float dAll = min(dTent, dPole);

  // Backlit lantern bloom spreading outward from the hanging lamp inside at (0, -0.06).
  vec2 lampPos = vec2(0.0, -0.06);
  float lampD = length((uv - lampPos) * vec2(0.90, 1.12));
  float reach = clamp(p_spread * (0.46 + 0.34 * p_pulse), 0.16, 1.05);
  float bloom = smoothstep(reach, 0.04, lampD);
  float hotCore = smoothstep(reach * 0.48, 0.02, lampD);

  // Crisp fine dark woven linen warp-and-weft threads showing clearly against the warm backlit glow!
  float freq = 28.0;
  float warp = smoothstep(0.58, 0.90, abs(sin(uv.x * freq + 0.4)));
  float weft = smoothstep(0.58, 0.90, abs(sin(uv.y * freq + 0.8)));
  float threadGrid = max(warp, weft);
  float weaveVis = clamp(p_weave * 0.56, 0.06, 0.82) * (0.20 + 0.80 * bloom);

  // Stitched caravan panel seams & scalloped eaves/hem border trim in accent (c2).
  float seamCenter = fillw(abs(uv.x) - 0.016, 0.14) * step(y, 0.52);
  float seamSide = fillw(abs(ax - tentHalfW * 0.50) - 0.013, 0.14) * step(y, 0.42);
  float trimH = clamp(0.042 * p_trim, 0.016, 0.075);
  float dEaveTrim = abs(y - (0.04 + 0.022 * cos(uv.x * 26.0))) - trimH;
  float eaveMask = fillw(dEaveTrim, 0.16) * step(dX, 0.0);
  float dHemTrim = abs(y + 0.46) - trimH * 0.85;
  float hemMask = fillw(dHemTrim, 0.16) * step(dX, 0.0);

  // Blend shaded outer canvas (c1) into warm glowing lantern heart (c0), then etch fine dark weave threads.
  vec3 canvasCol = mix(c1, c0, clamp(0.12 + 0.88 * bloom, 0.0, 1.0));
  vec3 threadCol = c1 * mix(0.32, 0.42, smoothstep(0.15, 0.35, EDGE));
  canvasCol = mix(canvasCol, threadCol, threadGrid * weaveVis);

  // Decorative caravan accent trim, panel seams, and warm hot backlit lamp core.
  float accentMask = max(max(eaveMask * 0.92, hemMask * 0.88), max(seamCenter * 0.65, seamSide * 0.55));
  canvasCol = mix(canvasCol, c2, max(accentMask, hotCore * 0.58));
  canvasCol = inked(canvasCol, dAll);

  float aBody = fillw(dAll, 0.24);
  float softHalo = EDGE * 0.44 * p_glow * (0.45 + 0.55 * bloom) * halo(max(dTent, 0.0), 0.16);
  float a = max(aBody, softHalo);
  vec3 finalCol = mix(c0, canvasCol, clamp(aBody / max(a, 1e-4), 0.0, 1.0));
  return vec4(finalCol, a);
}`,
});

/**
 * Interior hanging brass caravan lantern silhouette & warm breathing flame bloom visible through the canvas wall.
 * c0: backlit lantern glow (primary), c1: glowing cage & warm ring (accent), c2: flame heart (core / primary).
 */
export const tentLanternBloom = defineShape({
  name: 'tent-lantern-bloom',
  about: 'A glowing interior caravan lantern silhouette with a breathing flame heart behind tent canvas.',
  params: {
    spread: 0.8,
    breath: 0.5,
    glow: 0.9,
  },
  glsl: `vec4 shape(vec2 uv) {
  // Subtle hanging chain from top hook to lantern cap.
  float dChain = length(vec2(uv.x, uv.y - clamp(uv.y, 0.26, 0.56))) - 0.025;
  // Tapered caravan lantern glass chamber & conical brass roof cap.
  float roofT = clamp((0.30 - uv.y) / 0.14, 0.0, 1.0);
  float dCap = max(abs(uv.x) - mix(0.05, 0.22, roofT), max(0.16 - uv.y, uv.y - 0.30));
  vec2 bodyQ = abs(uv - vec2(0.0, -0.02)) - vec2(0.15, 0.18);
  float dCage = length(max(bodyQ, vec2(0.0))) + min(max(bodyQ.x, bodyQ.y), 0.0) - 0.03;
  float dBase = max(abs(uv.x) - 0.19, abs(uv.y + 0.22) - 0.035);
  float dLantern = min(min(dChain, dCap), min(dCage, dBase));

  // Teardrop flame heart glowing brightly inside the lantern chamber.
  vec2 fq = uv - vec2(0.0, -0.01);
  float flameR = (0.085 + 0.025 * p_breath) * clamp(0.75 + 0.25 * p_spread, 0.6, 1.2);
  float dFlame = length(vec2(fq.x * 1.25, fq.y * 0.85)) - flameR;

  // Breathing concentric warm bloom ring (solid in flat themes, soft glowing aura in soft themes).
  float r = length(uv);
  float haloR = clamp(0.32 + 0.18 * p_spread + 0.05 * p_breath, 0.24, 0.62);
  float dAuraRing = abs(r - haloR) - 0.038;
  float ringMask = fillw(dAuraRing, 0.18);

  vec3 col = mix(c0, c1, 0.45);
  col = mix(col, c2, fillw(dFlame, 0.16) * 0.96);
  col = inked(col, dLantern);

  float aLantern = fillw(dLantern, 0.22);
  // Crisp medallion ring in flat themes, soft organic backlit glow melting into the canvas in soft themes.
  float aRing = ringMask * mix(0.95, 0.22, smoothstep(0.15, 0.35, EDGE));
  float aBody = max(aLantern, aRing);
  float softBloom = EDGE * 0.52 * p_glow * halo(max(dFlame, 0.0), clamp(0.32 * p_spread, 0.16, 0.44));
  float a = max(aBody, softBloom);
  vec3 outCol = mix(c1, col, clamp(aLantern / max(aBody, 1e-4), 0.0, 1.0));
  vec3 finalCol = mix(c0, outCol, clamp(aBody / max(a, 1e-4), 0.0, 1.0));
  return vec4(finalCol, a);
}`,
});

/**
 * Warm lamplight spilling out from beneath the sealed tent hem onto the night desert sand.
 * c0: shaded desert sand base (secondary), c1: stitched carpet border & warm spill rim (accent), c2: inner lamplight spill (primary).
 */
export const tentGroundSpill = defineShape({
  name: 'tent-ground-spill',
  about: 'Warm lamplight spilling from under a caravan tent onto the sand with a woven border rim.',
  params: {
    spread: 0.78,
    trim: 1.0,
    breath: 0.5,
  },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float rad = clamp(0.52 + 0.12 * p_spread + 0.03 * p_breath, 0.44, 0.70);
  float dPad = r - rad;

  // Warm stitched carpet/sand border ring around the tent footprint.
  float ang = atan(uv.y, uv.x);
  float dash = smoothstep(-0.1, 0.25, sin(ang * 16.0 + SEED * 6.2831853));
  float dRim = abs(r - rad * 0.84) - clamp(0.055 * p_trim, 0.025, 0.085);
  float rimMask = fillw(dRim, 0.18) * (0.45 + 0.55 * dash);

  float innerT = smoothstep(rad, 0.08, r);
  vec3 col = mix(c0, c2, clamp(innerT * (0.55 + 0.35 * p_spread), 0.0, 0.92));
  col = mix(col, c1, rimMask * 0.92);
  col = inked(col, dPad);

  float aPad = fillw(dPad, 0.30) * mix(1.0, 0.62, smoothstep(0.15, 0.35, EDGE));
  float aBody = max(aPad, rimMask * 0.92);
  float softHalo = EDGE * 0.34 * halo(max(dPad, 0.0), 0.15);
  float a = max(aBody, softHalo);
  vec3 finalCol = mix(c1, col, clamp(aBody / max(a, 1e-4), 0.0, 1.0));
  return vec4(finalCol, a);
}`,
});
