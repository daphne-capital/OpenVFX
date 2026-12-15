// Shapes for ui.seatbelt-sign-chime: an overhead aircraft cabin seatbelt sign bezel whose left and right
// halves snap on in turn, plus the illuminated two-piece interlocking seatbelt buckle icon inside it.
import { defineShape } from '../core/define.ts';

/**
 * Overhead cabin seatbelt sign panel: rounded anodized bezel housing with recessed dual-chamber backlit window
 * whose left and right halves snap on sequentially before settling into a warm steady lit bar.
 * Uses c0 (primary) backlit diffuser bar, c2 (secondary) anodized cabin housing bezel & unlit chamber,
 * and c1 (core) inner top/bottom lamp tubes & warm ceiling spill glow.
 */
export const seatbeltPanel = defineShape({
  name: 'seatbelt-panel',
  about:
    'An overhead cabin seatbelt sign panel with an anodized bezel, dual-chamber centre divider, and a two-half backlit light bar that snaps on in turn.',
  params: {
    /** Illumination of the left half of the sign bar (0..1.25). */
    leftLit: 1.0,
    /** Illumination of the right half of the sign bar (0..1.25). */
    rightLit: 1.0,
    /** Warmth and outer ceiling glow spread of the backlit bar (0.3..2.0). */
    warmth: 1.0,
    /** Overall entry/exit scale 0..1.15. */
    scale: 1.0,
    /** 1 for flat themes (fx.look.solid > 0), 0 for soft-light themes. */
    solid: 0,
    /** 1 on light soft backdrops so dark core stays crisp on edges. */
    onLight: 0,
  },
  glsl: `float sdRoundBoxSign(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - r;
}

vec4 shape(vec2 uv) {
  float sc = clamp(p_scale, 0.0, 1.15);
  if (sc < 0.01) return vec4(0.0);
  vec2 p = uv / sc;

  float lLit = clamp(p_leftLit, 0.0, 1.25);
  float rLit = clamp(p_rightLit, 0.0, 1.25);
  float warm = clamp(p_warmth, 0.3, 2.0);

  // Outer overhead cabin housing bezel, recessed inner diffuser window, and subtle top mounting lip.
  float dBezel = sdRoundBoxSign(p, vec2(0.80, 0.37), 0.11);
  float dMount = sdRoundBoxSign(p - vec2(0.0, 0.35), vec2(0.56, 0.055), 0.025);
  float dHousing = min(dBezel, dMount);
  float dWindow = sdRoundBoxSign(p, vec2(0.67, 0.255), 0.068);

  // Two distinct lamp chambers (left half and right half) separated by a fine centre divider seam.
  float inLeft = step(p.x, 0.0);
  float halfLit = mix(rLit, lLit, inLeft);
  float totalLit = 0.5 * (lLit + rLit);
  // Subtle divider line fades slightly once both halves settle steady together.
  float seamFade = 1.0 - 0.55 * min(lLit, rLit);
  float seamMask = (1.0 - smoothstep(0.008, 0.024, abs(p.x))) * seamFade;

  // Inner edge-lit lamp tubes at top and bottom of window so the centre stays clean behind the buckle icon.
  float edgeLamp = smoothstep(0.06, 0.21, abs(p.y)) * (1.0 - smoothstep(0.22, 0.26, abs(p.y)));
  float centerDiffuser = 1.0 - smoothstep(0.05, 0.25, abs(p.y));

  // Bezel housing stays deeper anodized c2 (darkened c2, never a fixed colour, so recolours reach it 100%).
  vec3 bezelCol = c2 * mix(0.64, 0.80, smoothstep(-0.37, 0.37, p.y));
  vec3 unlitChamber = c2 * 0.44;

  if (p_solid > 0.5) {
    float cov = fillw(dHousing, 0.28);
    if (cov < 0.002) return vec4(0.0);
    float inWin = fillw(dWindow, 0.22);
    // Crisp high-contrast jump from darkened c2 chamber to bright c0 backlit bar when each half snaps on.
    float litStep = clamp(halfLit, 0.0, 1.0);
    vec3 winCol = mix(unlitChamber, c0, litStep);
    // Bright c1 top/bottom diffuser sheen on lit half, leaving centre rich c0 behind the buckle icon.
    float tubeBand = step(0.45, edgeLamp) * step(0.5, litStep);
    winCol = mix(winCol, c1, tubeBand * 0.52);
    winCol = mix(winCol, bezelCol, seamMask * 0.75);
    vec3 col = mix(bezelCol, winCol, inWin);
    float dInk = min(dHousing, abs(dWindow) + 0.005);
    return vec4(inked(col, dInk), cov);
  }

  float bezelCov = fillw(dHousing, 0.24);
  float winCov = fillw(dWindow, 0.20);
  float quadGuard = (1.0 - smoothstep(0.86, 0.99, abs(uv.x))) * (1.0 - smoothstep(0.86, 0.99, abs(uv.y)));

  // Soft warm upward-biased ceiling-panel light halo bleeding outside the lit sign window.
  float upwardBias = 1.0 + 0.35 * smoothstep(-0.1, 0.45, p.y);
  float spill = EDGE * (0.24 + 0.20 * warm) * totalLit * upwardBias * halo(max(dWindow, 0.0), 0.22 * (0.7 + 0.28 * warm)) * quadGuard;
  float alpha = clamp(max(bezelCov * 0.96, spill), 0.0, 1.0);

  float litMix = clamp(halfLit, 0.0, 1.0);
  vec3 winCol = mix(unlitChamber, c0, litMix);
  float hiAmt = mix(0.68, 0.22, step(0.5, p_onLight));
  // Bright edge-lit lamp tubes + gentle diffuser warmth so the buckle stays razor sharp over the centre.
  float lampGlow = (edgeLamp * 0.78 + centerDiffuser * 0.22) * halfLit * hiAmt * (0.7 + 0.22 * warm);
  winCol = mix(winCol, c1, clamp(lampGlow, 0.0, 0.85));
  winCol = mix(winCol, bezelCol, seamMask * 0.65);

  vec3 panelCol = mix(bezelCol, winCol, winCov);
  // Crisp anodized bevel rim line on housing.
  float bevelRim = (1.0 - smoothstep(0.0, 0.025, abs(dBezel + 0.02))) * (0.28 + 0.35 * totalLit);
  panelCol = mix(panelCol, mix(c0, c1, 0.4 * (1.0 - step(0.5, p_onLight))), bevelRim * 0.38);

  vec3 spillCol = mix(c0, c1, 0.26 * (1.0 - step(0.5, p_onLight)));
  vec3 col = mix(spillCol, panelCol, clamp(bezelCov / max(alpha, 0.001), 0.0, 1.0));
  return vec4(col, alpha);
}`,
});

/**
 * The iconic two-piece airplane seatbelt buckle icon glowing crisply inside the overhead sign panel:
 * left webbing strap + pointed latch tongue, right webbing strap + rectangular buckle clasp, clicking together.
 * Painted in c0 (accent), c1 (core), c2 (secondary) so accent holds a crisp iconic share across all themes.
 */
export const seatbeltGlyph = defineShape({
  name: 'seatbelt-glyph',
  about:
    'An illuminated two-piece interlocking seatbelt buckle icon whose left tongue and right clasp snap on and click shut.',
  params: {
    /** Left half ignition 0..1.25. */
    leftLit: 1.0,
    /** Right half ignition 0..1.25. */
    rightLit: 1.0,
    /** Buckle closure progress 0..1 (0 slightly parted, 1 clicked snugly together). */
    latch: 1.0,
    /** Overall glyph scale 0..1.15. */
    scale: 1.0,
    /** 1 for flat themes, 0 for soft themes. */
    solid: 0,
    /** 1 on light soft backdrops so dark core stays crisp. */
    onLight: 0,
  },
  glsl: `float sdBoxGlyph(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - r;
}

vec4 shape(vec2 uv) {
  float sc = clamp(p_scale, 0.0, 1.25);
  if (sc < 0.01) return vec4(0.0);
  vec2 p = uv / sc;

  float lLit = clamp(p_leftLit, 0.0, 1.25);
  float rLit = clamp(p_rightLit, 0.0, 1.25);
  float gap = (1.0 - clamp(p_latch, 0.0, 1.0)) * 0.085;

  // Left half: bold webbing belt bar + sculpted metal collar + protruding latch tongue with lock hole.
  vec2 pL = p + vec2(gap, 0.0);
  float dStrapL = sdBoxGlyph(pL - vec2(-0.39, 0.0), vec2(0.18, 0.064), 0.020);
  float dCollarL = sdBoxGlyph(pL - vec2(-0.18, 0.0), vec2(0.062, 0.132), 0.030);
  float dTongueOuter = sdBoxGlyph(pL - vec2(-0.075, 0.0), vec2(0.072, 0.062), 0.016);
  float dTongueHole = sdBoxGlyph(pL - vec2(-0.068, 0.0), vec2(0.024, 0.024), 0.008);
  float dTongue = max(dTongueOuter, -dTongueHole);
  float dLeft = min(min(dStrapL, dCollarL), dTongue);

  // Right half: bold rectangular buckle clasp housing (open latch slot) + right webbing strap.
  vec2 pR = p - vec2(gap, 0.0);
  float dClaspOuter = sdBoxGlyph(pR - vec2(0.13, 0.0), vec2(0.125, 0.138), 0.034);
  float dClaspHole = sdBoxGlyph(pR - vec2(0.12, 0.0), vec2(0.052, 0.062), 0.015);
  float dClasp = max(dClaspOuter, -dClaspHole);
  float dStrapR = sdBoxGlyph(pR - vec2(0.40, 0.0), vec2(0.175, 0.064), 0.020);
  float dRight = min(dClasp, dStrapR);

  // Only draw a half once its illumination is active (> 0.05).
  float dLUse = lLit > 0.05 ? dLeft : 10.0;
  float dRUse = rLit > 0.05 ? dRight : 10.0;
  float d = min(dLUse, dRUse);
  float activeLit = dLUse < dRUse ? lLit : rLit;

  if (d > 0.35) return vec4(0.0);

  if (p_solid > 0.5) {
    float cov = fillw(d, 0.20);
    if (cov < 0.002) return vec4(0.0);
    // Crisp high-contrast accent buckle icon with bright centre latch highlight.
    float centerHot = fillw(length(p) - 0.13, 0.18) * clamp(p_latch, 0.0, 1.0);
    vec3 col = mix(c2, c0, clamp(0.42 + 0.58 * activeLit, 0.0, 1.0));
    col = mix(col, c1, centerHot * 0.48);
    float inkD = d * 1.45;
    return vec4(inked(col, inkD), cov);
  }

  // Soft themes: crisp recessed dark-tinted rim right outside the buckle silhouette so the icon pops
  // cleanly even over bright backlit sign windows, plus vivid c0 accent body and warm c1 latch glint.
  float bodyCov = fillw(d, 0.16);
  float rimMask = fillw(d - 0.026, 0.22) * (1.0 - bodyCov);
  float glowA = EDGE * 0.58 * activeLit * halo(max(d, 0.0), 0.085);
  float alpha = clamp(max(max(bodyCov, rimMask * 0.72) * clamp(activeLit, 0.0, 1.0), glowA), 0.0, 1.0);
  float hiAmt = mix(0.55, 0.20, step(0.5, p_onLight));
  float latchHot = clamp(1.0 - length(p) / 0.18, 0.0, 1.0) * clamp(p_latch, 0.0, 1.0);
  vec3 bodyCol = mix(c0, c1, clamp(latchHot * hiAmt + bodyCov * 0.12 * hiAmt, 0.0, 0.78));
  vec3 rimCol = c2 * 0.38;
  vec3 col = mix(rimCol, bodyCol, clamp(bodyCov / max(bodyCov + rimMask * 0.72, 0.001), 0.0, 1.0));
  return vec4(col, alpha);
}`,
});
