// Shapes for impact.pendulum-impact: heavy weighted pendulum bob, rigid swinging rod and overhead pivot mount.
import { defineShape } from '../core/define.ts';

/**
 * Heavy weighted iron pendulum bob: beveled spherical mass with flanged equatorial striker collar,
 * top clevis lug, leading impact boss and velocity-driven kinetic edge heat.
 * Local space: +y points up the arm toward the pivot, +x is the leading direction of impact.
 * c0 = primary main body, c1 = secondary rim bevel & collar, c2 = accent striker face & kinetic glow.
 */
export const pendulumBob = defineShape({
  name: 'pendulum-bob',
  about: 'A heavy weighted pendulum bob with equatorial striker collar, top clevis lug and kinetic edge heat.',
  params: {
    reveal: 1,
    heat: 0,
    squash: 0,
  },
  thin: 'reveal',
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float flatCut = PIXEL > 0.0 ? 1.0 * PIXEL : max(1.8 * px, 0.042);
  float s = p_reveal;
  if ((s < 0.24 || s * 0.62 < flatCut) && EDGE < 0.2) {
    return vec4(0.0);
  }

  // Brief impact squash along strike axis (+x) and subtle vertical bulge on collision.
  vec2 bUv = vec2(uv.x * (1.0 + p_squash), (uv.y + 0.06 * s) / (1.0 + p_squash * 0.45));

  // Main weighted spherical bob (larger silhouette for bold 96px readability).
  float rBody = max(0.62 * s, 1.5 * PIXEL);
  float dBody = length(bUv) - rBody;

  // Flanged equatorial striker collar protruding on +x (leading face) and -x.
  vec2 bandQ = abs(bUv) - vec2(0.7 * s, 0.16 * s);
  float dBand = length(max(bandQ, vec2(0.0))) + min(max(bandQ.x, bandQ.y), 0.0) - 0.06 * s;

  // Top clevis lug connecting the bob cleanly to the swinging pendulum rod.
  vec2 lugUv = bUv - vec2(0.0, rBody + 0.08 * s);
  vec2 lugQ = abs(lugUv) - vec2(0.19 * s, 0.15 * s);
  float dLug = length(max(lugQ, vec2(0.0))) + min(max(lugQ.x, lugQ.y), 0.0) - 0.03 * s;

  float dAll = min(min(dBody, dBand), dLug);
  float bodyCover = fill(dAll);
  float edgeFade = 1.0 - smoothstep(0.86, 0.99, length(uv));
  float softHalo = EDGE * (0.34 + 0.34 * p_heat) * halo(max(dAll, 0.0), 0.12) * edgeFade;
  float cover = max(bodyCover, softHalo);

  // Spherical directional shading: lit from leading +x edge as speed builds.
  float rNorm = length(bUv) / max(rBody, 0.001);
  float leadBias = clamp(bUv.x / max(rBody, 0.001), -1.0, 1.0);
  float shade = 0.78 + 0.24 * (0.5 + 0.5 * leadBias) - 0.16 * smoothstep(0.45, 1.0, rNorm);

  // Distinct colour regions so primary, secondary and accent all carry real visual weight:
  // - Main sphere body: c0 (primary)
  // - Outer rim bevel, top clevis lug & horizontal seam: c1 (secondary)
  // - Equatorial striker collar, central medallion & kinetic leading heat: c2 (accent)
  float inLug = 1.0 - smoothstep(-0.02, 0.02, dLug - dBody);
  float inRim = smoothstep(0.68, 0.84, rNorm);
  float inBand = 1.0 - smoothstep(0.09 * s, 0.14 * s, abs(bUv.y));
  float inCoreMedallion = 1.0 - smoothstep(0.2 * s, 0.26 * s, length(bUv));
  float leadHeat = smoothstep(0.05, 0.88, leadBias) * (0.35 + 0.65 * p_heat);

  vec3 rgb = c0 * shade;
  rgb = mix(rgb, c1 * (0.88 + 0.18 * (0.5 + 0.5 * leadBias)), clamp(max(inRim * 0.88, inLug), 0.0, 1.0));
  float accentMask = clamp(max(inBand * 0.88, max(inCoreMedallion, leadHeat * 0.75)), 0.0, 1.0);
  rgb = mix(rgb, c2 * (0.94 + 0.14 * p_heat), accentMask);

  // Crisp bevel ring separating the central medallion from the main shell.
  float ringD = abs(length(bUv) - 0.27 * s);
  float ringLine = 1.0 - smoothstep(0.015 * s, 0.038 * s, ringD);
  rgb = mix(rgb, c1 * 0.75, ringLine * 0.65);

  vec3 finalRgb = inked(rgb, dAll * max(1.0, 0.085 / max(rBody, 0.001)));
  return vec4(finalRgb, cover);
}`,
});

/**
 * Rigid tapered steel pendulum rod running vertically in local uv space from +p_span (pivot) to -p_span (bob).
 * c0 = secondary shaft body, c1 = accent reinforcing collar bands, c2 = core metallic glint.
 */
export const pendulumRod = defineShape({
  name: 'pendulum-rod',
  about: 'A rigid tapered pendulum arm shaft with reinforcing collar bands.',
  params: {
    thickness: 0.18,
    span: 0.9,
    reveal: 1,
  },
  thin: 'thickness',
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float flatCut = PIXEL > 0.0 ? 0.9 * PIXEL : max(1.5 * px, 0.032);
  float thick = p_thickness * p_reveal;
  if ((p_reveal < 0.24 || thick < flatCut) && EDGE < 0.2) {
    return vec4(0.0);
  }

  float halfSpan = p_span * p_reveal;
  float yNorm = clamp(uv.y / max(halfSpan, 0.001), -1.0, 1.0);
  // Subtle flare near the overhead pivot and down near the bob clevis.
  float rodW = max(thick * (0.72 + 0.24 * yNorm * yNorm), 1.0 * PIXEL);
  float dRod = max(abs(uv.x) - rodW, abs(uv.y) - halfSpan);

  // Reinforcing horizontal collar bands along the rod.
  float bandCell = abs(fract((yNorm + 1.0) * 1.5) - 0.5);
  float isCollar = 1.0 - smoothstep(0.09, 0.14, bandCell);
  float collarW = rodW * 1.38;
  float dCollar = max(abs(uv.x) - collarW, max(abs(uv.y) - halfSpan * 0.86, (bandCell - 0.11) * halfSpan * 0.55));
  float dAll = min(dRod, dCollar);

  float rodCover = fillw(dAll, max(thick * 2.4, 0.08));
  float edgeFade = (1.0 - smoothstep(0.86, 0.99, abs(uv.y))) * (1.0 - smoothstep(0.82, 0.99, abs(uv.x)));
  float softHalo = EDGE * 0.26 * halo(max(dAll, 0.0), 0.065) * edgeFade;
  float cover = max(rodCover, softHalo);

  float glint = (1.0 - smoothstep(0.0, max(rodW * 0.85, 0.01), abs(uv.x - rodW * 0.28))) * (0.35 + 0.35 * EDGE);
  vec3 rgb = mix(c0, c1, isCollar * 0.9);
  rgb = mix(rgb, c2, glint * (1.0 - isCollar * 0.5));
  rgb = inked(rgb, dAll * max(1.0, 0.09 / max(thick, 0.001)));
  return vec4(rgb, cover);
}`,
});

/**
 * Stationary overhead pivot bracket and bolted axle hub anchoring the pendulum swing.
 * c0 = secondary mounting bracket, c1 = accent axle collar ring, c2 = core center axle pin.
 */
export const pendulumPivot = defineShape({
  name: 'pendulum-pivot',
  about: 'A stationary overhead mounting bracket and circular axle hub for a swinging pendulum.',
  params: {
    reveal: 1,
  },
  thin: 'reveal',
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float flatCut = PIXEL > 0.0 ? 0.9 * PIXEL : max(1.5 * px, 0.04);
  float s = p_reveal;
  if ((s < 0.24 || s * 0.35 < flatCut) && EDGE < 0.2) {
    return vec4(0.0);
  }

  // Horizontal mounting beam plate bolted above the pivot origin.
  vec2 plateUv = uv - vec2(0.0, 0.28 * s);
  float dPlate = max(abs(plateUv.x) - max(0.76 * s, 2.4 * PIXEL), abs(plateUv.y) - max(0.17 * s, 1.0 * PIXEL));

  // Circular axle hub centred right at (0, 0).
  float hubR = max(0.32 * s, 1.4 * PIXEL);
  float dHub = length(uv) - hubR;
  float dAll = min(dPlate, dHub);

  float plateCover = fillw(dPlate, 0.22);
  float hubCover = fillw(dHub, 0.24);
  float softHalo = EDGE * 0.28 * halo(max(dAll, 0.0), 0.11);
  float cover = max(max(plateCover, hubCover), softHalo);

  float pinMask = 1.0 - smoothstep(0.11 * s, 0.16 * s, length(uv));
  vec3 hubRgb = mix(c1, c2, pinMask);
  vec3 plateRgb = mix(c0, c1, 0.22);
  vec3 rgb = mix(plateRgb, hubRgb, smoothstep(0.2, 0.7, hubCover / max(max(plateCover, hubCover), 0.0001)));
  rgb = inked(rgb, dAll * 1.35);
  return vec4(rgb, cover);
}`,
});
