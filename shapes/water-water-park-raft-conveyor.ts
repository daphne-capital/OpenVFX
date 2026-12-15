// Inflatable rubber raft, brass pusher arm, and wet slatted dock belt shapes for water.water-park-raft-conveyor.
import { defineShape } from '../core/define.ts';

/**
 * Plump side/3-quarter inflatable water-park rubber raft tube with bright lamplight rim gleam,
 * recessed upper donut seat well, and twin side grab-straps.
 * c0: primary rubber tube body, c1: core lamplight specular rim highlight, c2: secondary inner well & grab-straps.
 */
export const rubberRaft = defineShape({
  name: 'water-rubber-raft',
  about: 'Plump inflatable water-park rubber raft tube with bright lamplight rim sheen and side grab-straps.',
  thin: 'scale',
  params: {
    scale: 1.0,
    squish: 0.0,
    sheen: 1.0,
    bloom: 1.0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float sc = clamp(p_scale, 0.0, 1.4);
  if (sc < 0.04) return vec4(0.0);

  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float soft = smoothstep(0.15, 0.35, EDGE);

  // Pneumatic squish when landing on the dock or nudged by the pusher.
  float sx = sc * (1.0 + 0.14 * p_squish);
  float sy = sc * (1.0 - 0.14 * p_squish);
  vec2 p = uv / vec2(max(sx, 0.05), max(sy, 0.05));

  // Plump inflated donut-tube silhouette kept safely inside uv +-0.84 even at peak squish.
  float halfLen = 0.28;
  float tubeR = 0.46;
  float pinch = 0.062 * (1.0 - clamp(abs(p.x) / 0.46, 0.0, 1.0));
  vec2 q = vec2(max(abs(p.x) - halfLen, 0.0), p.y);
  float dBody = (length(q) - (tubeR - pinch)) * min(sx, sy);

  // Recessed oval seat well on the upper top deck of the raft (c2).
  vec2 wq = vec2(max(abs(p.x) - halfLen * 0.65, 0.0), (p.y - 0.20) * 2.15);
  float dWell = (length(wq) - tubeR * 0.36) * min(sx, sy);
  dWell = max(dWell, dBody + 0.025);

  // Twin side rubber grab-straps wrapping the front wall of the tube (c2).
  float strapX = abs(abs(p.x) - 0.28) - 0.062;
  float strapY = abs(p.y + 0.04) - 0.28;
  float dStrap = max(max(strapX, strapY) * min(sx, sy), dBody + 0.018);

  // Bright curved lamplight specular highlight sweeping along the inflated top rim (c1).
  vec2 hq = vec2(max(abs(p.x) - halfLen * 0.78, 0.0), (p.y - 0.21) * 2.3);
  float dRim = (abs(length(hq) - tubeR * 0.36) - 0.044) * min(sx, sy);
  dRim = max(dRim, max(dBody + 0.025, -(p.y - 0.06) * min(sx, sy)));

  // Lower wet-rubber seam band hugging the underside.
  float dSeam = max(abs(p.y + 0.20) - 0.045, abs(p.x) - (halfLen + tubeR * 0.72)) * min(sx, sy);
  dSeam = max(dSeam, dBody + 0.014);

  float keepBody = mix(step(0.95 * px, tubeR * 0.5 * min(sx, sy)), 1.0, soft);
  float bodyFill = fillw(dBody, 0.45) * keepBody;
  float wellFill = fillw(dWell, 0.26) * keepBody;
  float strapFill = fillw(dStrap, 0.24) * keepBody;
  float rimFill = fillw(dRim, 0.26) * keepBody;
  float seamFill = fillw(dSeam, 0.22) * keepBody;

  float edgeFade = 1.0 - smoothstep(0.80, 0.96, max(abs(uv.x), abs(uv.y)));
  float bloom = soft * p_bloom * edgeFade * halo(max(dBody, 0.0), 0.14) * (0.4 + 0.2 * p_sheen);

  float cover = max(bodyFill, bloom);
  if (cover < 0.002) return vec4(0.0);

  // Sculpted cylindrical shading along the inflated rubber tube.
  float shade = clamp(0.45 + 0.55 * (p.y / max(tubeR, 0.05)), 0.0, 1.0);
  vec3 bodyCol = mix(mix(c2, c0, 0.48), c0, shade);
  vec3 wellCol = mix(c2, c0, 0.2);
  vec3 strapCol = mix(c2, c1, 0.22);
  vec3 rimCol = mix(c0, c1, clamp(0.68 + 0.26 * p_sheen, 0.0, 0.96));

  vec3 solidRgb = bodyCol;
  solidRgb = mix(solidRgb, wellCol, wellFill * 0.88);
  solidRgb = mix(solidRgb, strapCol, strapFill * 0.88);
  solidRgb = mix(solidRgb, c2, seamFill * 0.48);
  solidRgb = mix(solidRgb, rimCol, rimFill);

  solidRgb = inked(solidRgb, dBody);

  vec3 bloomRgb = mix(c0, c1, 0.45);
  vec3 rgb = mix(bloomRgb, solidRgb, clamp(bodyFill / max(cover, 0.001), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});

/**
 * Chunky brass mechanical dock pusher paddle and hydraulic piston rod sliding in from the left
 * to nudge the bottom raft forward.
 * c0: accent brass paddle & rod, c1: core polished bevel gleam, c2: secondary collar & bumper pad.
 */
export const pusherArm = defineShape({
  name: 'water-brass-pusher',
  about: 'Sliding brass dock pusher paddle and hydraulic piston rod that nudges the bottom raft.',
  thin: 'reveal',
  params: {
    reveal: 1.0,
    bloom: 1.0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float rev = clamp(p_reveal, 0.0, 1.0);
  if (rev < 0.04) return vec4(0.0);

  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float soft = smoothstep(0.15, 0.35, EDGE);

  // Thick horizontal hydraulic piston rod extending from the left.
  vec2 rodE = abs(uv - vec2(-0.2, 0.0)) - vec2(0.62 * rev, 0.2 * rev);
  float dRod = length(max(rodE, 0.0)) + min(max(rodE.x, rodE.y), 0.0) - 0.05 * rev;

  // Tall curved brass pusher bumper paddle at the leading right tip.
  vec2 padE = abs(uv - vec2(0.52 * rev, 0.0)) - vec2(0.18 * rev, 0.58 * rev);
  float dPaddle = length(max(padE, 0.0)) + min(max(padE.x, padE.y), 0.0) - 0.08 * rev;

  // Mechanical flange collar joining rod and brass paddle (c2).
  vec2 colE = abs(uv - vec2(0.2 * rev, 0.0)) - vec2(0.11 * rev, 0.32 * rev);
  float dCollar = length(max(colE, 0.0)) + min(max(colE.x, colE.y), 0.0) - 0.04 * rev;

  float dAll = min(min(dRod, dPaddle), dCollar);

  // Bright polished brass specular highlight along the top of the rod and paddle face (c1).
  float dShineRod = max(abs(uv.y - 0.1 * rev) - 0.055 * rev, dRod + 0.02);
  float dShinePad = max(abs(uv.x - 0.62 * rev) - 0.06 * rev, dPaddle + 0.02);
  float dShine = min(dShineRod, dShinePad);

  float keep = mix(step(0.95 * px, 0.18 * rev), 1.0, soft);
  float allFill = fillw(dAll, 0.38) * keep;
  float collarFill = fillw(dCollar, 0.26) * keep;
  float shineFill = fillw(dShine, 0.24) * keep;

  float edgeFade = 1.0 - smoothstep(0.84, 0.99, max(abs(uv.x), abs(uv.y)));
  float bloom = soft * p_bloom * edgeFade * halo(max(dAll, 0.0), 0.16) * 0.45;

  float cover = max(allFill, bloom);
  if (cover < 0.002) return vec4(0.0);

  float grad = clamp(0.48 + uv.y * 1.2, 0.0, 1.0);
  vec3 brassCol = mix(mix(c2, c0, 0.56), c0, grad);
  vec3 solidRgb = mix(brassCol, c2, collarFill * 0.8);
  solidRgb = mix(solidRgb, mix(c0, c1, 0.82), shineFill);
  solidRgb = inked(solidRgb, dAll);

  vec3 bloomRgb = mix(c0, c1, 0.45);
  vec3 rgb = mix(bloomRgb, solidRgb, clamp(allFill / max(cover, 0.001), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});

/**
 * Chunky wet loading dock and slatted conveyor belt deck with scrolling cleats, twin guide rails,
 * under-belt rollers, and a glistening water sheet beneath.
 * c0: primary wet belt rails & water sheet, c1: core lamplight cleat glints, c2: secondary belt bed & rollers.
 */
export const dockBelt = defineShape({
  name: 'water-dock-belt',
  about: 'Loading dock rollers and scrolling wet slatted conveyor belt deck with water sheet reflection.',
  thin: 'reveal',
  params: {
    scroll: 0.0,
    reveal: 1.0,
    bloom: 1.0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float rev = clamp(p_reveal, 0.0, 1.0);
  if (rev < 0.04) return vec4(0.0);

  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float soft = smoothstep(0.15, 0.35, EDGE);

  // Main horizontal slatted conveyor deck bar (kept safely inside uv.x +-0.84 so quad edges never clip).
  float halfW = 0.78 * rev;
  float halfH = 0.24 * rev;
  vec2 deckE = abs(uv - vec2(0.0, 0.04)) - vec2(halfW, halfH);
  float dDeck = length(max(deckE, 0.0)) + min(max(deckE.x, deckE.y), 0.0) - 0.055 * rev;

  // Upper and lower wet guide rails framing the conveyor deck (c0).
  float dTopRail = max(abs(uv.y - (0.04 + halfH * 0.78)) - 0.06 * rev, abs(uv.x) - halfW);
  float dBotRail = max(abs(uv.y - (0.04 - halfH * 0.78)) - 0.055 * rev, abs(uv.x) - halfW);
  float dRails = min(dTopRail, dBotRail);

  // Bold scrolling wet conveyor cleats/slats marching rightward (+x).
  float slatFreq = 7.0;
  float slatPhase = fract((uv.x * slatFreq * 0.5) - p_scroll);
  float dSlatBar = abs(slatPhase - 0.5) - 0.17;
  float dSlats = max(dSlatBar / (slatFreq * 0.5), max(abs(uv.y - 0.04) - halfH * 0.5, abs(uv.x) - halfW * 0.94));

  // Glistening water-sheet wave beneath the slatted conveyor belt.
  float wave = 0.04 * sin(uv.x * 12.0 - p_scroll * 6.2831853);
  float dWater = max(abs(uv.y + 0.46 + wave) - 0.062 * rev, abs(uv.x) - halfW * 0.88);

  float keepDeck = mix(step(0.95 * px, halfH), 1.0, soft);
  float keepThin = mix(step(0.95 * px, 0.055 * rev), 1.0, soft);
  float deckFill = fillw(dDeck, 0.36) * keepDeck;
  float railFill = fillw(dRails, 0.24) * keepThin;
  float slatFill = fillw(dSlats, 0.24) * keepThin;
  float waterFill = fillw(dWater, 0.26) * keepThin;

  float solid = max(max(deckFill, waterFill), max(railFill, slatFill));

  float edgeFade = 1.0 - smoothstep(0.84, 0.97, max(abs(uv.x), abs(uv.y)));
  float bloom = soft * p_bloom * edgeFade * max(halo(max(dDeck, 0.0), 0.12) * 0.34, halo(max(dWater, 0.0), 0.14) * 0.48);

  float cover = max(solid, bloom);
  if (cover < 0.002) return vec4(0.0);

  vec3 deckCol = mix(c2, c0, 0.2);
  vec3 railCol = mix(c0, c1, 0.36);
  vec3 slatCol = mix(c0, c1, 0.72);
  vec3 waterCol = mix(c0, c1, 0.52);

  vec3 solidRgb = deckCol;
  solidRgb = mix(solidRgb, slatCol, slatFill * 0.85);
  solidRgb = mix(solidRgb, railCol, railFill);
  solidRgb = mix(solidRgb, waterCol, waterFill);
  solidRgb = inked(solidRgb, min(dDeck, dWater) * max(1.0, 0.075 / max(halfH, 0.01)));

  vec3 bloomRgb = mix(c0, c1, 0.45);
  vec3 rgb = mix(bloomRgb, solidRgb, clamp(solid / max(cover, 0.001), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});
