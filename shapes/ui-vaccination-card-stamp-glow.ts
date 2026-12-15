// Shapes for ui.vaccination-card-stamp-glow: a cream cotton-rag record card whose fibrous grain catches slow
// waves of low raking light, its printed dated box grid, its glowing circular ink stamp seal, and the sliding
// raking sheen wave across the paper surface.
//
// All animated terms read U (0..1) with integer repeats per period for seamless sustained looping. All colours
// come strictly from c0, c1, c2 and inked().
import { defineShape } from '../core/define.ts';

/** Heavyweight cream record card with tactile fibrous paper ridges that catch sliding raking light waves. */
export const recordCardStock = defineShape({
  name: 'record-card-stock',
  about: 'Rounded paper record card with stacked bevel edge and fibrous grain ridges catching low raking light: c0 card stock, c1 catching fibre glints, c2 bevel edge and grain troughs.',
  params: {
    /** Relief depth and contrast of the paper fibres (0.25..2). */
    grain: 1,
    /** Angle of the low raking light in radians (-1.2..1.2). */
    angle: 0.55,
    /** Width of the sliding raking wave across the card (0.4..1.8). */
    waveWidth: 1,
    /** Whole wave sweeps per period (1..3). Rounded. */
    sweeps: 1,
    /** Per-play seed offset for unique cotton fibre distribution. */
    phase: 0,
    /** 1 when calm (reduced motion), 0 normal. */
    calm: 0,
    /** 1 for flat themes, 0 for soft themes. */
    solid: 0,
  },
  glsl: `
float rcBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 rcOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float C = clamp(p_calm, 0.0, 1.0);
  float sweeps = max(1.0, floor(p_sweeps + 0.5));
  // Local effect-unit coords matching quad half-size (1.38, 0.94).
  vec2 p = uv * vec2(1.38, 0.94);

  // Subtle stacked under-card / paper thickness bevel offset slightly down-right.
  float dEdge = rcBox(p - vec2(0.055, -0.055), vec2(1.24, 0.80), 0.085);
  float dEdgeN = dEdge / 0.94;
  float edgeA = fillw(dEdgeN, 0.25);

  // Main front cream record card.
  float dCard = rcBox(p, vec2(1.24, 0.80), 0.085);
  float dCardN = dCard / 0.94;
  float cardA = fillw(dCardN, 0.24);

  // ---- Tactile cotton-rag paper fibre grain: fine horizontal laid paper ribs + subtle woven cross-fibres.
  vec2 gp = p + vec2(p_phase * 5.3, p_phase * 3.7);
  float laid = 0.5 + 0.5 * sin(gp.y * 42.0 + vnoise(gp * 6.0) * 2.2);
  float crossF = vnoise(rot2(0.32) * gp * vec2(10.0, 20.0));
  float microF = vnoise(vec2(gp.x * 8.0, gp.y * 32.0));
  // Directional derivative proxy for tiny laid paper ridges catching raking light from p_angle.
  vec2 lDir = vec2(cos(p_angle), sin(p_angle));
  vec2 gpShift = gp + lDir * 0.028;
  float laid2 = 0.5 + 0.5 * sin(gpShift.y * 42.0 + vnoise(gpShift * 6.0) * 2.2);
  float cross2 = vnoise(rot2(0.32) * gpShift * vec2(10.0, 20.0));
  float ridgeSlope = ((laid - laid2) * 0.55 + (crossF - cross2) * 0.45) * 3.4 * p_grain;

  // Slow sliding raking light wave crossing the card face along lDir.
  float uAnim = U * (1.0 - C);
  float along = dot(p, lDir);
  float waveCenter = mix(-1.85, 1.85, fract(uAnim * sweeps + p_phase * 0.45));
  float waveSpan = 0.34 + 0.34 * p_waveWidth;
  float wave = 1.0 - smoothstep(0.0, waveSpan, abs(along - waveCenter));
  wave = mix(wave, 0.55 * (1.0 - smoothstep(0.0, 1.15, abs(along))), C);

  // Tiny paper ridges catch crisp glint crests (c1) and drop subtle troughs (c2) as the wave passes.
  float glintCrest = clamp(max(ridgeSlope, 0.0) * (0.24 + 0.72 * wave) + max(microF - 0.56, 0.0) * p_grain * 0.85 * wave, 0.0, 1.0);
  float grainTrough = clamp(max(-ridgeSlope, 0.0) * (0.30 + 0.55 * wave) + (0.48 - laid) * 0.28 * p_grain, 0.0, 1.0);
  // Crisp laid-paper horizontal grain bands on flat themes (zero random noise static).
  glintCrest = mix(glintCrest, step(0.44, glintCrest) * 0.72, S);
  grainTrough = mix(grainTrough, step(0.46, grainTrough) * 0.50, S);

  // Inner archival margin frame subtle tone.
  float dBorder = abs(rcBox(p, vec2(1.13, 0.69), 0.045)) - 0.016;
  float borderA = fillw(dBorder / 0.94, 0.25) * cardA;

  vec3 cardCol = mix(c0, c2, clamp(grainTrough * 0.48 + borderA * 0.48, 0.0, 0.82));
  cardCol = mix(cardCol, c1, clamp(glintCrest * 0.56 + wave * 0.10 * (1.0 - S), 0.0, 0.75));

  vec4 col = vec4(inked(c2, dEdgeN), edgeA);
  // Soft subtle card halo on soft themes only.
  float haloA = (1.0 - S) * EDGE * 0.22 * halo(max(dCardN, 0.0), 0.10);
  col = rcOver(col, vec4(mix(c0, c1, 0.35), haloA));
  col = rcOver(vec4(inked(cardCol, dCardN), cardA), col);
  return col;
}`,
});

/** Printed archival header bar, 2x3 dated box grid, filled box tints, and crisp corner check ticks. */
export const recordBoxGrid = defineShape({
  name: 'record-box-grid',
  about: 'Printed record card header rule, 2x3 dated grid boxes and verified check ticks: c0 grid lines and header, c1 filled box highlights and ticks, c2 catching raking sheen.',
  params: {
    /** Number of dated boxes marked as filled (1..6). Rounded. */
    filled: 4,
    /** Angle of raking light for subtle sheen over the ink lines (-1.2..1.2). */
    angle: 0.55,
    /** Width of sliding wave (0.4..1.8). */
    waveWidth: 1,
    /** Whole wave sweeps per period (1..3). Rounded. */
    sweeps: 1,
    /** Per-play seed offset matching card stock. */
    phase: 0,
    /** 1 when calm (reduced motion), 0 normal. */
    calm: 0,
    /** 1 for flat themes, 0 for soft themes. */
    solid: 0,
  },
  glsl: `
float rbBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
float rbSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-4), 0.0, 1.0);
  return length(pa - ba * h);
}
vec4 rbOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float C = clamp(p_calm, 0.0, 1.0);
  float filledN = clamp(floor(p_filled + 0.5), 1.0, 6.0);
  float sweeps = max(1.0, floor(p_sweeps + 0.5));
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  // Local effect-unit coords matching card quad (1.38, 0.94).
  vec2 p = uv * vec2(1.38, 0.94);

  // Synced raking wave position for subtle ink gleam.
  vec2 lDir = vec2(cos(p_angle), sin(p_angle));
  float uAnim = U * (1.0 - C);
  float along = dot(p, lDir);
  float waveCenter = mix(-1.85, 1.85, fract(uAnim * sweeps + p_phase * 0.45));
  float wave = 1.0 - smoothstep(0.0, 0.34 + 0.34 * p_waveWidth, abs(along - waveCenter));

  // Archival header strip across top of card (y = +0.52, x: [-1.04, +1.04]).
  float dHeader = rbBox(p - vec2(0.0, 0.52), vec2(1.04, 0.095), 0.025);
  // Small decorative archival emblem bars inside header.
  float dRule1 = rbBox(p - vec2(-0.56, 0.52), vec2(0.36, 0.024), 0.01);
  float dRule2 = rbBox(p - vec2(0.68, 0.52), vec2(0.24, 0.024), 0.01);
  float headerA = fillw(dHeader / 0.94, 0.25);
  float headerBarA = fillw(min(dRule1, dRule2) / 0.94, 0.25);
  vec3 headCol = mix(c0, c2, clamp(headerBarA * 0.75 + wave * 0.25, 0.0, 1.0));
  vec4 col = vec4(inked(headCol, dHeader / 0.94), headerA);

  // ---- 2 rows x 3 columns of dated record boxes on left-to-center zone: x in [-1.04, +0.16], y in [-0.56, +0.30].
  vec2 gridMin = vec2(-1.04, -0.56);
  vec2 gridSize = vec2(1.20, 0.86);
  vec2 rel = (p - gridMin) / gridSize; // 0..1 inside grid
  float inGrid = step(0.0, rel.x) * step(rel.x, 1.0) * step(0.0, rel.y) * step(rel.y, 1.0);

  vec2 cellF = rel * vec2(3.0, 2.0);
  vec2 cellId = clamp(floor(cellF), vec2(0.0), vec2(2.0, 1.0));
  // Local cell coords centred at 0, half-size (0.20, 0.215) in effect units.
  vec2 cPos = (fract(cellF) - 0.5) * vec2(0.40, 0.43);
  // Box index 0..5 reading left-to-right, top row first (cellId.y = 1 is top row).
  float boxIdx = (1.0 - cellId.y) * 3.0 + cellId.x;
  float isFilled = step(boxIdx + 0.5, filledN);

  // Crisp printed cell outline box (kept at least ~1.3 art pixels thick in pixel themes).
  float lineW = max(0.018, 0.65 * px * 0.94);
  float dCellBox = rbBox(cPos, vec2(0.165, 0.175), 0.024);
  float dCellFrame = abs(dCellBox) - lineW;
  float frameA = fillw(dCellFrame / 0.94, 0.25) * inGrid;

  // Filled box interior tint + crisp check tick mark in c1 (accent).
  float dCellFill = rbBox(cPos, vec2(0.125, 0.135), 0.018);
  float fillA = fillw(dCellFill / 0.94, 0.25) * inGrid * isFilled;
  // Check tick inside filled box.
  float dTick1 = rbSeg(cPos, vec2(-0.075, -0.01), vec2(-0.02, -0.065)) - 0.024;
  float dTick2 = rbSeg(cPos, vec2(-0.02, -0.065), vec2(0.085, 0.065)) - 0.024;
  float tickA = fillw(min(dTick1, dTick2) / 0.94, 0.25) * inGrid * isFilled;
  // Short unfilled date dash inside empty boxes.
  float dDash = rbBox(cPos - vec2(0.0, -0.05), vec2(0.08, 0.016), 0.008);
  float dashA = fillw(dDash / 0.94, 0.25) * inGrid * (1.0 - isFilled);

  // Paint filled box subtly tinted with c1 (accent) and bold check mark in c2/c1.
  vec3 boxFillCol = mix(c1, c2, 0.22 * wave);
  col = rbOver(vec4(boxFillCol, fillA * mix(0.45, 1.0, S)), col);
  col = rbOver(vec4(mix(c0, c2, 0.25 * wave), max(frameA, dashA * 0.7)), col);
  col = rbOver(vec4(mix(c2, c0, 0.25 * S), tickA), col);

  // Subtle signature line under stamp area on bottom-right.
  float dSig = rbBox(p - vec2(0.64, -0.52), vec2(0.38, 0.018), 0.008);
  col = rbOver(vec4(c0, fillw(dSig / 0.94, 0.25)), col);

  return col;
}`,
});

/** Circular pressed ink verification stamp with notched ring, clinic cross emblem, and calm breathing halo. */
export const recordStampSeal = defineShape({
  name: 'record-stamp-seal',
  about: 'Circular pressed ink stamp seal with double ring, notched outer teeth, central cross emblem and calm glowing halo: c0 ink stamp, c1 catching sheen core, c2 outer ring accent.',
  params: {
    /** Size and brilliance of the stamp ring and breathing halo (0.3..1.9). */
    glow: 1,
    /** Wave sweeps per period driving calm stamp breathing (1..3). Rounded. */
    sweeps: 1,
    /** Per-play seed offset for subtle stamp rotation & ink grain. */
    phase: 0,
    /** 1 when calm (reduced motion), 0 normal. */
    calm: 0,
    /** 1 for flat themes, 0 for soft themes. */
    solid: 0,
  },
  glsl: `
float rsBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 rsOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float C = clamp(p_calm, 0.0, 1.0);
  float sweeps = max(1.0, floor(p_sweeps + 0.5));
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  // Card-space effect-unit coords matching shared card quad (1.38, 0.94), stamp centred at (+0.66, -0.05).
  vec2 cardP = uv * vec2(1.38, 0.94);
  vec2 p = rot2(-0.18 + (p_phase - 0.5) * 0.24) * (cardP - vec2(0.66, -0.05));
  float r = length(p);
  float ang = atan(p.y, p.x);

  float uAnim = U * (1.0 - C);
  float breath = 0.5 + 0.5 * sin(uAnim * sweeps * TURN + p_phase * TURN);
  float g = clamp(p_glow, 0.3, 1.9);

  // Scalloped / notched circular outer stamp ring — bold enough to show vivid ink colour inside toon outlines.
  float notch = 0.016 * cos(ang * 16.0);
  float outerR = 0.35 + 0.024 * (g - 1.0) + notch;
  float ringW = max(0.068 + 0.018 * g, 1.15 * px * 0.94);
  float dOuter = abs(r - outerR) - ringW * 0.5;
  float dInner = abs(r - (outerR - 0.115)) - max(0.022, 0.8 * px * 0.94);

  // Subtle medallion ink wash inside the stamp ring so the circular seal reads boldly in c0 (accent).
  float dMedallion = r - (outerR - 0.03);
  float medallionA = fillw(dMedallion / 0.94, 0.22) * mix(0.28, 0.92, S);

  // Central archival verification cross / seal emblem.
  float crossArm = 0.145 + 0.016 * g;
  float crossW = 0.052 + 0.008 * g;
  float dCrossH = rsBox(p, vec2(crossArm, crossW), 0.016);
  float dCrossV = rsBox(p, vec2(crossW, crossArm), 0.016);
  float dCross = min(dCrossH, dCrossV);

  // Subtle breathing outer halo ring.
  float haloR = outerR + 0.075 + 0.024 * breath * (1.0 - C);
  float haloW = max(0.022 * g, 0.8 * px * 0.94);
  float dHaloRing = abs(r - haloR) - haloW;
  float dStamp = min(dOuter, dCross);
  float dStampN = dStamp / 0.94;
  float stampA = fillw(dStampN, 0.22);
  float innerA = fillw(dInner / 0.94, 0.22);

  // Slight organic ink grain speckle inside stamp mark (preserves full colour).
  float inkTex = 0.90 + 0.10 * vnoise(p * 30.0 + p_phase * 9.0);
  float sheen = smoothstep(-0.25, 0.32, dot(p, vec2(0.7, 0.7))) * (0.20 + 0.34 * breath) * clamp(g * 0.6, 0.0, 1.0);
  vec3 stampCol = mix(c0, c1, clamp(sheen * inkTex, 0.0, 0.75));

  vec4 col = vec4(0.0);
  // Calm breathing bloom behind stamp on soft themes only.
  float bloomA = (1.0 - S) * EDGE * (0.30 + 0.22 * breath) * clamp(0.45 + 0.45 * g, 0.0, 1.15) * halo(max(dOuter / 0.94, 0.0), 0.16 + 0.06 * g);
  col = rsOver(vec4(mix(c0, c1, 0.35), bloomA), col);

  // Outer verification aura ring (drawn cleanly without heavy ink eating its colour).
  float ringVis = step(0.55, g);
  float outerAuraA = fillw(dHaloRing / 0.94, 0.24) * ringVis * mix(0.65 + 0.25 * breath, 1.0, S);
  col = rsOver(vec4(mix(c0, c1, 0.45), outerAuraA), col);

  // Medallion base disc in c0 (solid in flat themes with clean ink outline, tinted in soft themes).
  vec3 medCol = mix(mix(c0, c2, 0.35), c0, 0.65);
  col = rsOver(vec4(inked(medCol, dMedallion / 0.94), medallionA), col);

  // Crisp inner ring & bold outer stamp + cross emblem (scaled inkD so ink stays a slender trim, never eating c0).
  float inkD = dStampN * max(1.0, 0.12 / max(ringW / 0.94, 1e-4));
  col = rsOver(vec4(mix(c1, c2, 0.35), innerA), col);
  col = rsOver(vec4(inked(mix(stampCol, c1, S * fillw(dCross / 0.94, 0.22) * 0.55), inkD), stampA), col);
  return col;
}`,
});

/** Sliding diagonal raking light sheen clipped cleanly inside the card silhouette, picking out paper ridges. */
export const recordRakingWave = defineShape({
  name: 'record-raking-wave',
  about: 'Sliding diagonal raking sheen clipped to the record card boundary, catching paper fibre glints: c0 warm sheen, c1 sparkling ridge highlights, c2 subtle edge rim.',
  params: {
    /** Relief depth scaling the sparkling fibre ridges inside the wave (0.25..2). */
    grain: 1,
    /** Angle of raking light in radians (-1.2..1.2). */
    angle: 0.55,
    /** Width and strength of the raking wave (0.4..1.8). */
    waveWidth: 1,
    /** Whole wave sweeps per period (1..3). Rounded. */
    sweeps: 1,
    /** Per-play seed offset matching card stock. */
    phase: 0,
    /** 1 when calm (reduced motion), 0 normal. */
    calm: 0,
    /** 1 for flat themes (crisp solid sheen stripes & fibre sparkles, zero grey wash), 0 for soft themes. */
    solid: 0,
  },
  glsl: `
float rwBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float C = clamp(p_calm, 0.0, 1.0);
  float sweeps = max(1.0, floor(p_sweeps + 0.5));
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  // Local effect-unit coords matching card quad (1.38, 0.94).
  vec2 p = uv * vec2(1.38, 0.94);
  float dCard = rwBox(p, vec2(1.22, 0.78), 0.08);
  float inCard = fillw(dCard / 0.94, 0.22);

  vec2 lDir = vec2(cos(p_angle), sin(p_angle));
  vec2 tDir = vec2(-lDir.y, lDir.x);
  float uAnim = U * (1.0 - C);
  float along = dot(p, lDir);
  float across = dot(p, tDir);

  float waveCenter = mix(-1.85, 1.85, fract(uAnim * sweeps + p_phase * 0.45));
  float span = 0.24 + 0.26 * p_waveWidth;
  float distW = abs(along - waveCenter);

  // Fine horizontal laid-paper fibre ridge sparkles inside the sliding raking wave.
  vec2 gp = p + vec2(p_phase * 5.3, p_phase * 3.7);
  float rib = 0.5 + 0.5 * sin(gp.y * 42.0 + vnoise(gp * 6.0) * 2.2);
  float dash = vnoise(vec2(gp.x * 4.5, floor(gp.y * 13.0) + p_phase * 7.0));
  float ridgeGlint = smoothstep(0.52 - 0.12 * p_grain, 0.88, rib * dash) * clamp(0.45 + 0.55 * p_grain, 0.0, 1.3);

  // Soft themes: delicate luminous raking sheen band + fine horizontal fibre ridge glints (keeps grid legible).
  float bandSoft = (1.0 - smoothstep(0.0, span, distW)) * mix(1.0, 0.45, C);
  float softA = inCard * clamp(bandSoft * (0.15 + 0.11 * p_waveWidth) + bandSoft * ridgeGlint * 0.46, 0.0, 0.72);

  // Flat themes: one sleek solid diagonal gloss stripe + neat horizontal laid-paper sheen dashes inside the wave.
  float stripeW = max(0.042 * p_waveWidth, 1.15 * px * 0.94);
  float dStripe1 = abs(along - waveCenter) - stripeW;
  float stripeMask = fillw(dStripe1 / 0.94, 0.22) * (1.0 - C * 0.45);
  // Crisp sleek horizontal laid-paper micro-dashes flanking the wave crest (no scattered dot noise).
  float dDashRow = abs(fract(gp.y * 5.5) - 0.5) - max(0.14, 0.65 * px * 5.5);
  float dashOn = step(0.46 - 0.10 * p_grain, vnoise(vec2(floor(gp.x * 3.2), floor(gp.y * 5.5) + p_phase * 7.0)));
  float dashMask = fillw(dDashRow / 5.5 / 0.94, 0.22) * dashOn * step(distW, span * 0.65) * step(stripeW * 1.4, distW);
  float flatA = inCard * clamp(max(stripeMask, dashMask), 0.0, 1.0);

  float a = mix(softA, flatA, S);
  vec3 colRgb = mix(c0, c1, clamp(ridgeGlint * 0.65 + (1.0 - smoothstep(0.0, span * 0.4, distW)) * 0.32, 0.0, 0.78));
  colRgb = mix(colRgb, c2, smoothstep(span * 0.55, span, distW) * 0.35);
  return vec4(colRgb, a);
}`,
});
