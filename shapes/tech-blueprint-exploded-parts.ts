// Shapes for tech.blueprint-exploded-parts: a technical blueprint drafting frame,
// dashed exploded-view projection guides, modular mechanical blueprint components, and callout reticles.
import { defineShape } from '../core/define.ts';

/**
 * Technical blueprint drafting frame with outer border, corner L-brackets,
 * ruler tick marks, title-block box, and subtle interior grid.
 * c0: frame border & grid (secondary), c1: corner brackets & title block (primary), c2: axis ticks & highlights (core).
 */
export const blueprintFrame = defineShape({
  name: 'blueprint-frame',
  about: 'Technical blueprint drafting border with corner registration brackets, ruler ticks, title block and interior grid.',
  params: { open: 1, weight: 1, grid: 6 },
  thin: 'open',
  glsl: `float sdBox(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}

vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float open = clamp(p_open, 0.0, 1.0);
  if (open < 0.06) return vec4(c0, 0.0);

  float softOnly = step(0.2, EDGE);
  float isPix = step(0.0001, PIXEL);
  float wScale = clamp(p_weight, 0.45, 2.0);
  float scale = mix(0.32, 1.0, smoothstep(0.0, 0.75, open));
  vec2 p = uv / max(scale, 0.08);

  float hw = 0.91;
  float hh = 0.85;
  float borderW = isPix > 0.5 ? max(0.45 * PIXEL, 0.009 * wScale) : max(0.012 * wScale, 1.15 * px);
  float fineW = isPix > 0.5 ? max(0.35 * PIXEL, 0.005 * wScale) : max(0.006 * wScale, 0.95 * px);
  float cornerW = isPix > 0.5 ? max(0.85 * PIXEL, 0.016 * wScale) : max(0.022 * wScale, 1.5 * px);

  // Outer blueprint border rectangle
  float dRect = sdBox(p, vec2(hw, hh));
  float dBorder = abs(dRect) - borderW;
  float borderCov = fillw(dBorder, 0.08);

  // Bold L-shaped corner registration brackets
  vec2 ap = abs(p);
  float inCorner = step(hw - 0.16, ap.x) * step(hh - 0.16, ap.y);
  float dCorner = abs(sdBox(p, vec2(hw + 0.01, hh + 0.01))) - cornerW;
  float cornerCov = fillw(dCorner, 0.1) * inCorner;

  // Inner drafting grid: full subtle lines in soft themes, crisp plus-ticks in toon, omitted in pixel to avoid clutter
  float divs = clamp(floor(p_grid + 0.5), 2.0, 12.0);
  float stepX = (hw * 2.0) / divs;
  float stepY = (hh * 2.0) / max(2.0, floor(divs * 0.75 + 0.5));
  float gx = abs(fract((p.x + hw) / stepX + 0.5) - 0.5) * stepX;
  float gy = abs(fract((p.y + hh) / stepY + 0.5) - 0.5) * stepY;
  float inside = step(dRect, -borderW * 2.2);

  float gridLine = max(fillw(gx - fineW * 0.7, 0.04), fillw(gy - fineW * 0.7, 0.04)) * inside;
  float crossTick = max(
    fillw(max(gx - fineW * 0.85, gy - 0.024), 0.05),
    fillw(max(gy - fineW * 0.85, gx - 0.024), 0.05)
  ) * inside * (1.0 - isPix);
  // Soft theme draws clean subtle grid + faint blueprint plate tint; toon draws crisp cross-ticks; pixel stays clean
  float gridCov = softOnly > 0.5 ? max(gridLine * 0.26, crossTick * 0.52) : crossTick;
  float plateCov = softOnly * step(dRect, 0.0) * 0.11;

  // Edge ruler ticks along top and bottom borders
  float nearTB = step(hh - 0.055, ap.y) * step(ap.y, hh);
  float tickCov = fillw(gx - fineW * 0.85, 0.05) * nearTB * step(ap.x, hw - 0.06) * (1.0 - isPix * 0.5);

  // Bottom-right technical title block frame + 2 mini schematic spec bars
  vec2 tbP = p - vec2(hw - 0.20, -hh + 0.09);
  float dTb = abs(sdBox(tbP, vec2(0.16, 0.058))) - fineW * 1.1;
  float dTbBar1 = sdBox(tbP - vec2(-0.035, 0.018), vec2(0.09, fineW * 0.85));
  float dTbBar2 = sdBox(tbP - vec2(-0.06, -0.02), vec2(0.06, fineW * 0.85));
  float tbCov = max(fillw(dTb, 0.07), fillw(min(dTbBar1, dTbBar2), 0.06));

  float lineCov = max(max(borderCov, cornerCov), max(tickCov, tbCov));
  float solidCov = max(lineCov, gridCov);
  float glowCov = softOnly * EDGE * 0.24 * halo(max(min(dBorder, dCorner), 0.0), 0.08)
    * (1.0 - smoothstep(0.88, 1.0, max(abs(uv.x), abs(uv.y))));
  float cover = max(max(solidCov, plateCov), glowCov);
  if (cover < 0.01) return vec4(c0, 0.0);

  vec3 rgb = c0;
  rgb = mix(rgb, c1, clamp(max(cornerCov, tbCov), 0.0, 1.0));
  rgb = mix(rgb, c2, clamp(max(tickCov, crossTick * 0.85), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});

/**
 * Dashed exploded-view projection lines connecting separating blueprint parts along the main assembly axis,
 * parallel corner-alignment rails, and perpendicular/diagonal sub-axes with dimension arrowheads.
 * c0: parallel dashed alignment rails (secondary), c1: main assembly axis & ticks (core), c2: arrowheads & joint nodes (accent).
 */
export const explodedGuides = defineShape({
  name: 'exploded-guides',
  about: 'Dashed exploded-view projection lines, parallel alignment rails and technical arrowheads connecting separating parts.',
  params: { reach: 0.82, railY: 0.24, subReach: 0.62, weight: 1, dashes: 6, pairs: 2, open: 1 },
  thin: 'open',
  glsl: `float sdBox(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}

float sdSegment(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h);
}

vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float open = clamp(p_open, 0.0, 1.0);
  float reach = clamp(p_reach, 0.0, 0.94) * open;
  if (open < 0.08 || reach < 0.06) return vec4(c0, 0.0);

  float softOnly = step(0.2, EDGE);
  float isPix = step(0.0001, PIXEL);
  float wScale = clamp(p_weight, 0.5, 2.0);
  float lw = isPix > 0.5 ? max(0.58 * PIXEL, 0.017 * wScale) : max(0.020 * wScale, 1.4 * px);
  float railW = isPix > 0.5 ? max(0.48 * PIXEL, 0.012 * wScale) : max(0.0145 * wScale, 1.2 * px);
  float dashFreq = clamp(p_dashes, 2.0, 12.0) * 1.25;

  // 1. Main horizontal exploded assembly centerline (classic CAD long-dash / short-dot pattern)
  float dMainSeg = sdSegment(uv, vec2(-reach, 0.0), vec2(reach, 0.0)) - lw;
  float mf = fract(abs(uv.x) * dashFreq + 0.1);
  float mainDash = max(step(0.42, mf), step(0.14, mf) * step(mf, 0.28));
  float mainSolid = max(mainDash, step(reach - 0.08, abs(uv.x)));
  float mainCov = fillw(dMainSeg, 0.09) * mainSolid;

  // 2. Two parallel corner-alignment projection rails above and below main axis (crisp dashed lines)
  float ry = clamp(p_railY, 0.12, 0.45);
  float railLen = reach * 0.92;
  float dRailTop = sdSegment(vec2(uv.x, abs(uv.y)), vec2(-railLen, ry), vec2(railLen, ry)) - railW;
  float railDash = step(0.38, fract(abs(uv.x) * dashFreq * 1.15));
  float railCov = fillw(dRailTop, 0.08) * railDash;

  // 3. Perpendicular vertical sub-axis for upper & lower parts (when pairs >= 2)
  float subR = clamp(p_subReach, 0.0, 0.88) * open * step(1.5, p_pairs);
  float dSubSeg = sdSegment(uv, vec2(0.0, -subR), vec2(0.0, subR)) - lw * 0.92;
  float sf = fract(abs(uv.y) * dashFreq + 0.15);
  float subDash = max(step(0.42, sf), step(0.14, sf) * step(sf, 0.28));
  float subSolid = max(subDash, step(subR - 0.07, abs(uv.y)));
  float subCov = subR > 0.06 ? fillw(dSubSeg, 0.09) * subSolid : 0.0;

  // 4. Diagonal secondary projection rays for 5th & 6th parts (when pairs >= 3)
  float diagR = reach * 0.78 * step(2.5, p_pairs);
  vec2 diagDir = normalize(vec2(0.82, 0.57));
  float dDiagA = sdSegment(uv, -diagDir * diagR, diagDir * diagR) - railW;
  vec2 diagDirB = vec2(diagDir.x, -diagDir.y);
  float dDiagB = sdSegment(uv, -diagDirB * diagR, diagDirB * diagR) - railW;
  float dDiag = min(dDiagA, dDiagB);
  float diagDash = step(0.42, fract(length(uv) * dashFreq * 1.15));
  float diagCov = diagR > 0.08 ? fillw(dDiag, 0.08) * diagDash : 0.0;

  // 5. Crisp dimension arrowheads / chevron ticks along main axis & sub-axis
  float arrowX = reach * 0.96;
  vec2 ap = vec2(abs(uv.x) - arrowX, abs(uv.y));
  float dArrowMain = sdSegment(ap, vec2(0.0, 0.0), vec2(-0.085, 0.056)) - lw * 1.15;
  float dTickMain = sdBox(vec2(abs(uv.x) - reach * 0.5, uv.y), vec2(lw * 1.15, 0.062));
  float dArrows = min(dArrowMain, dTickMain);

  if (subR > 0.08) {
    vec2 sp = vec2(abs(uv.x), abs(uv.y) - subR * 0.96);
    float dArrowSub = sdSegment(sp, vec2(0.0, 0.0), vec2(0.052, -0.08)) - lw * 1.1;
    dArrows = min(dArrows, dArrowSub);
  }
  // Small diamond alignment nodes at rail ends
  vec2 rp = vec2(abs(uv.x) - railLen, abs(uv.y) - ry);
  float dNode = (abs(rp.x) + abs(rp.y)) - max(0.042 * wScale, 1.5 * px);
  dArrows = min(dArrows, dNode);

  float arrowCov = fillw(dArrows, 0.09);

  float solidCov = max(max(mainCov, subCov), max(max(railCov, diagCov), arrowCov));
  float dNear = min(min(dMainSeg, dRailTop), dArrows);
  float glowCov = softOnly * EDGE * 0.35 * halo(max(dNear, 0.0), 0.075)
    * (1.0 - smoothstep(0.76, 0.94, max(abs(uv.x), abs(uv.y))));
  float cover = max(solidCov, glowCov);
  if (cover < 0.01) return vec4(c0, 0.0);

  vec3 rgb = c0;
  rgb = mix(rgb, c1, clamp(max(mainCov, subCov), 0.0, 1.0));
  rgb = mix(rgb, c2, clamp(max(arrowCov, railCov * 0.55), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});

/**
 * Modular technical CAD blueprint mechanical component.
 * p_kind selects the silhouette:
 *   0: Central beveled housing core with cutaway gear bore & corner bolts
 *   1: Front flanged faceplate with mounting slots & alignment notches
 *   2: Rear ribbed casing cap with cooling vents
 *   3: Notched mechanical gear / collar ring
 *   4: Stepped technical manifold / bracket module with contact pins
 * c0: primary wireframe rim & structural ribs (primary)
 * c1: shaded interior body & cross-hatching (secondary)
 * c2: bright inner bore, bolt pins & active accents (core or accent)
 */
export const blueprintComponent = defineShape({
  name: 'blueprint-component',
  about: 'A modular CAD blueprint mechanical part with chamfered outlines, cross-hatching, cutaway bores and bolt details.',
  params: { kind: 0, open: 1, weight: 1, spin: 0 },
  thin: 'open',
  glsl: `float sdBox(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}

float sdOctBox(vec2 p, vec2 b, float chamfer) {
  float box = sdBox(p, b);
  vec2 ap = abs(p);
  float diag = (ap.x - b.x + ap.y - b.y + chamfer) * 0.70710678;
  return max(box, diag);
}

vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float open = clamp(p_open, 0.0, 1.0);
  if (open < 0.08) return vec4(c0, 0.0);

  float softOnly = step(0.2, EDGE);
  float wScale = clamp(p_weight, 0.5, 2.0);
  float sc = smoothstep(0.0, 0.65, open);
  // Extra 1.36x quad margin keeps rotated silhouettes and soft halos completely clear of the quad border.
  vec2 p = (rot2(p_spin) * uv) * 1.36 / max(sc, 0.08);
  float lineW = max(0.036 * wScale, 1.45 * px);
  float detailW = max(0.022 * wScale, 1.1 * px);

  int k = int(floor(p_kind + 0.5));
  float dBody = 1.0;
  float dCut = 1.0;
  float dAccent = 1.0;

  if (k == 0) {
    // Central beveled mechanical housing with center bore, inner ring & 4 corner bolts
    dBody = sdOctBox(p, vec2(0.72, 0.62), 0.18);
    float bore = length(p) - 0.28;
    dBody = max(dBody, -bore);
    float innerRing = abs(length(p) - 0.42) - detailW * 0.95;
    float crossHair = min(
      sdBox(p, vec2(0.24, detailW * 0.6)),
      sdBox(p, vec2(detailW * 0.6, 0.24))
    );
    vec2 bp = abs(p) - vec2(0.49, 0.40);
    float bolts = length(bp) - 0.075;
    dCut = innerRing;
    dAccent = min(bolts, crossHair);
  } else if (k == 1) {
    // Front flanged faceplate with side ears, center vertical slot & twin bolt holes
    float mainPlate = sdOctBox(p, vec2(0.46, 0.68), 0.14);
    float flange = sdBox(vec2(p.x + 0.22, p.y), vec2(0.26, 0.44));
    dBody = min(mainPlate, flange);
    float slot = sdBox(p - vec2(0.1, 0.0), vec2(0.09, 0.34));
    dBody = max(dBody, -slot);
    float bolts = length(vec2(p.x + 0.24, abs(p.y) - 0.26)) - 0.07;
    float rib = abs(p.x - 0.1) - detailW * 0.9;
    dCut = max(rib, sdBox(p, vec2(0.42, 0.58)));
    dAccent = min(bolts, abs(slot) - detailW);
  } else if (k == 2) {
    // Rear ribbed casing cap with horizontal vent louvers & mounting lip
    float cap = sdOctBox(p, vec2(0.54, 0.64), 0.20);
    float lip = sdBox(p - vec2(0.32, 0.0), vec2(0.18, 0.72));
    dBody = min(cap, lip);
    float v0 = sdBox(p - vec2(-0.12, 0.24), vec2(0.26, 0.055));
    float v1 = sdBox(p - vec2(-0.12, 0.0), vec2(0.26, 0.055));
    float v2 = sdBox(p - vec2(-0.12, -0.24), vec2(0.26, 0.055));
    float vents = min(min(v0, v1), v2);
    dBody = max(dBody, -vents);
    dCut = sdBox(p - vec2(0.32, 0.0), vec2(0.05, 0.56));
    dAccent = abs(vents) - detailW * 0.85;
  } else if (k == 3) {
    // Notched mechanical gear / collar ring
    float r = length(p);
    float ang = atan(p.y, p.x);
    float tooth = smoothstep(0.12, 0.55, cos(ang * 8.0));
    float outerR = 0.62 + 0.14 * tooth;
    float innerR = 0.26;
    dBody = max(r - outerR, innerR - r);
    float midRing = abs(r - 0.44) - detailW * 0.9;
    float keyway = sdBox(p - vec2(0.0, 0.26), vec2(0.08, 0.10));
    dCut = midRing;
    dAccent = min(keyway, abs(r - innerR) - detailW * 1.1);
  } else {
    // Stepped manifold / circuit bracket module with 3 contact pins
    float base = sdOctBox(p, vec2(0.68, 0.44), 0.12);
    float pin0 = sdBox(p - vec2(-0.34, 0.54), vec2(0.08, 0.16));
    float pin1 = sdBox(p - vec2(0.0, 0.54), vec2(0.08, 0.16));
    float pin2 = sdBox(p - vec2(0.34, 0.54), vec2(0.08, 0.16));
    float pins = min(min(pin0, pin1), pin2);
    dBody = min(base, pins);
    float innerBox = abs(sdBox(p, vec2(0.46, 0.22))) - detailW;
    float node = length(vec2(abs(p.x) - 0.34, p.y)) - 0.08;
    dCut = innerBox;
    dAccent = min(node, pins);
  }

  float bodyCov = fillw(dBody, 0.18);
  float rimCov = fillw(abs(dBody) - lineW, 0.12);
  float cutCov = fillw(dCut, 0.1) * bodyCov;
  float accCov = fillw(dAccent, 0.12);

  // Blueprint 45-degree technical cross-hatch inside the body
  float hatchCoord = (p.x + p.y) * 9.5;
  float hatch = fillw(abs(fract(hatchCoord) - 0.5) * 0.11 - detailW * 0.35, 0.06) * bodyCov;

  // In soft themes: crisp wireframe rim + hatched translucent blueprint body + luminous accent details
  // In flat themes: solid opaque c1 body + bold c0 rim + crisp c2 details + ink outline (zero ghosting)
  float fillAlpha = softOnly > 0.5 ? (0.48 + 0.26 * hatch) : 1.0;
  float solidCov = max(max(bodyCov * fillAlpha, rimCov), max(cutCov * 0.9, accCov));
  float glowCov = softOnly * EDGE * 0.36 * halo(max(dBody, 0.0), 0.14)
    * (1.0 - smoothstep(0.76, 0.96, max(abs(uv.x), abs(uv.y))));
  float cover = max(solidCov, glowCov);
  if (cover < 0.01) return vec4(c0, 0.0);

  vec3 bodyCol = mix(c1, c0, softOnly > 0.5 ? (0.28 + 0.45 * hatch) : (0.18 + 0.32 * hatch));
  vec3 rgb = bodyCol;
  rgb = mix(rgb, c0, clamp(max(rimCov, cutCov * 0.7), 0.0, 1.0));
  rgb = mix(rgb, c2, clamp(accCov, 0.0, 1.0));
  if (softOnly < 0.5) {
    // Keep a refined technical ink contour so the recolourable body fills dominate over light backgrounds.
    rgb = inked(rgb, dBody * 1.75);
  }
  return vec4(rgb, cover);
}`,
});

/**
 * Technical blueprint callout target reticle with concentric ring, anchor dot,
 * and miniature schematic spec bars (reads as a blueprint part callout badge).
 * c0: target ring & spec bars (accent), c1: center dot & crisp tick (core), c2: outer bracket (primary).
 */
export const calloutReticle = defineShape({
  name: 'callout-reticle',
  about: 'A blueprint callout target reticle with concentric ring, anchor dot and miniature technical label bars.',
  params: { open: 1, pulse: 0, weight: 1, side: 1 },
  thin: 'open',
  glsl: `float sdBox(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}

vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float open = clamp(p_open, 0.0, 1.0);
  if (open < 0.08) return vec4(c0, 0.0);

  float softOnly = step(0.2, EDGE);
  float wScale = clamp(p_weight, 0.5, 2.0);
  float sc = smoothstep(0.0, 0.6, open);
  float sgn = p_side >= 0.0 ? 1.0 : -1.0;
  vec2 p = uv * 1.24 / max(sc, 0.08);
  vec2 c = p - vec2(-0.30 * sgn, 0.0);

  float lw = max(0.052 * wScale, 1.4 * px);
  float r = length(c);
  float pulseT = clamp(p_pulse, 0.0, 1.0);
  float dRing = abs(r - 0.27) - lw;
  float dDot = r - max(0.11, 1.5 * px);

  // Expanding lock-on echo ring integrated into the reticle (saves a separate draw item)
  float echoR = mix(0.26, 0.62, pulseT);
  float echoW = lw * (1.0 - 0.72 * pulseT);
  float dEcho = abs(r - echoR) - max(echoW, 0.012);
  float echoCov = pulseT > 0.02 && pulseT < 0.95 ? fillw(dEcho, 0.12) * (softOnly > 0.5 ? (1.0 - pulseT) : step(pulseT, 0.75)) : 0.0;

  // Horizontal technical underline shelf & two miniature schematic spec bars
  float dShelf = sdBox(p - vec2(0.26 * sgn, -0.14), vec2(0.38, lw * 0.72));
  float dBar1 = sdBox(p - vec2(0.24 * sgn, 0.12), vec2(0.30, lw * 0.85));
  float dBar2 = sdBox(p - vec2(0.16 * sgn, -0.02), vec2(0.20, lw * 0.72));

  float ringCov = max(fillw(dRing, 0.14), echoCov);
  float dotCov = fillw(dDot, 0.14);
  float barCov = fillw(min(dBar1, dBar2), 0.12);
  float shelfCov = fillw(dShelf, 0.12);

  float solidCov = max(max(ringCov, dotCov), max(barCov, shelfCov));
  float dNear = min(min(dRing, dDot), min(dShelf, dBar1));
  float glowCov = softOnly * EDGE * 0.42 * halo(max(dNear, 0.0), 0.16)
    * (1.0 - smoothstep(0.76, 0.96, max(abs(uv.x), abs(uv.y))));
  float cover = max(solidCov, glowCov);
  if (cover < 0.01) return vec4(c0, 0.0);

  vec3 rgb = c2;
  rgb = mix(rgb, c0, clamp(max(ringCov, barCov), 0.0, 1.0));
  rgb = mix(rgb, c1, clamp(dotCov, 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});
