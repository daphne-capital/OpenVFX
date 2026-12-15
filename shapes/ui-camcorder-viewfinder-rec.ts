// Custom WGSL-portable shapes for ui.camcorder-viewfinder-rec ("Camcorder Viewfinder Rec"):
// 1) camcorderBrackets: four crisp L-shaped eyepiece corner brackets sliding inward and locking
// 2) camcorderRecTally: top-left REC record lamp + timestamp pips and top-right battery gauge bars
// 3) camcorderReticle: center focus crosshair, inner focus box ticks and side guide notches
// 4) camcorderLockWave: crisp 4:3 rectangular lock-confirmation wave expanding from the locked corners
import { defineShape } from '../core/define.ts';

const VF_HELPERS_GLSL = `
float sdBoxVf(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

vec4 vfOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
`;

/**
 * Four L-shaped camcorder eyepiece corner brackets sliding inward from the screen rim and snapping to lock.
 * c0 is the main bracket body (primary), c1 the pale lock-flash highlight (core),
 * and c2 the inner corner bevel & framing ticks (secondary).
 */
export const camcorderBrackets = defineShape({
  name: 'camcorder-brackets',
  about:
    'Four L-shaped camcorder viewfinder corner brackets sliding inward to lock: ' +
    'c0 bracket arms, c1 pale lock-flash edge, c2 inner bevel and framing ticks.',
  params: {
    /** Half-width of the locked 4:3 frame inside the quad (keep <= 0.66 so slide-in stays well inside quad). */
    halfW: 0.62,
    /** Half-height of the locked 4:3 frame inside the quad. */
    halfH: 0.465,
    /** Arm length as a fraction of halfW (0.18..0.56). */
    arm: 0.36,
    /** Stroke thickness multiplier (0.55..1.85); animate to 0 for clean flat-theme exit. */
    thick: 1,
    /** Inward slide offset (1 at outer edge -> 0 snapped onto corners). */
    slide: 0,
    /** Lock confirmation flash intensity (0..1.5). */
    flash: 0,
    /** 1 for opaque flat-theme rendering, 0 for soft-lit rendering. */
    solid: 0,
  },
  glsl:
    VF_HELPERS_GLSL +
    `
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float thick = clamp(p_thick, 0.0, 2.2);
  if (thick <= 0.03) return vec4(0.0);

  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  // Mirror into the top-right quadrant so all 4 corner brackets are evaluated identically and branchlessly.
  vec2 q = abs(uv);
  float slideOff = p_slide * 0.16;
  float fx = clamp(p_halfW + slideOff, 0.22, 0.80);
  float fy = clamp(p_halfH + slideOff * 0.75, 0.16, 0.66);

  float armX = clamp(p_arm, 0.16, 0.64) * fx;
  float armY = clamp(p_arm, 0.16, 0.64) * fy;
  // Flat themes (toon & pixel) get bolder architectural bracket strokes so colour fills cleanly inside ink outlines.
  float lw = min(0.095, max((0.034 + 0.024 * S) * thick, 1.25 * px));

  // Horizontal arm along top edge + vertical arm along right edge meeting cleanly at (fx, fy).
  float dH = sdBoxVf(q - vec2(fx - armX * 0.5, fy - lw * 0.5), vec2(armX * 0.5, lw * 0.5), lw * 0.14);
  float dV = sdBoxVf(q - vec2(fx - lw * 0.5, fy - armY * 0.5), vec2(lw * 0.5, armY * 0.5), lw * 0.14);
  float dBracket = min(dH, dV);

  // Crisp inner corner accent step-ticks nestled inside each L-corner (gives secondary colour a strong share).
  float tickW = max(lw * 0.42, 1.0 * px);
  float dTickH = sdBoxVf(q - vec2(fx - armX * 0.44, fy - lw - tickW * 0.9), vec2(armX * 0.30, tickW * 0.5), tickW * 0.14);
  float dTickV = sdBoxVf(q - vec2(fx - lw - tickW * 0.9, fy - armY * 0.44), vec2(tickW * 0.5, armY * 0.30), tickW * 0.14);
  float dTicks = min(dTickH, dTickV);

  float d = min(dBracket, dTicks);
  float a = fillw(d, max(lw * 2.2, 0.08));

  float tickMask = 1.0 - smoothstep(-0.005, max(0.012, px), dTicks);
  // Subtle inner-to-outer shading across the bracket arm, brightening sharply toward c1 (core) on lock flash.
  float cornerDist = length(q - vec2(fx, fy)) / max(armX, 0.05);
  float fl = clamp(p_flash, 0.0, 1.5);
  vec3 colRgb = mix(c0, c2, clamp(0.16 * cornerDist + 0.88 * tickMask, 0.0, 0.94));
  colRgb = mix(colRgb, c1, clamp(0.20 * (1.0 - cornerDist) + 0.72 * fl, 0.0, 0.96));

  float inkD = d * max(1.0, 0.14 / max(lw, 0.025));
  vec4 outCol = vec4(inked(colRgb, inkD), a);

  if (S < 0.5) {
    float g = EDGE * (0.28 + 0.52 * fl) * halo(max(dBracket, 0.0), 0.10);
    outCol = vfOver(outCol, vec4(mix(c0, c1, 0.55 + 0.4 * fl), g));
  }
  return outCol;
}`,
});

/**
 * Top-left camcorder REC record lamp + stylized timestamp indicator bars and top-right battery cells.
 * c0 is the vivid record tally dot & active bars (accent), c1 the bright lamp core highlight (core),
 * and c2 the housing frame & secondary pips (secondary).
 */
export const camcorderRecTally = defineShape({
  name: 'camcorder-rec-tally',
  about:
    'Camcorder viewfinder HUD tally overlay: top-left blinking REC dot and timecode bars plus top-right battery cells. ' +
    'c0 active record accent, c1 bright core highlight, c2 housing bars.',
  params: {
    /** Frame half-width inside quad matching camcorderBrackets. */
    halfW: 0.62,
    /** Frame half-height inside quad matching camcorderBrackets. */
    halfH: 0.465,
    /** Scale of the tally lamp and HUD pips (0.55..1.75); animate to 0 for clean exit. */
    scale: 1,
    /** Tally lamp pulse brightness (0..1). */
    pulse: 1,
    /** 1 for opaque flat-theme rendering, 0 for soft-lit rendering. */
    solid: 0,
  },
  glsl:
    VF_HELPERS_GLSL +
    `
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float sc = clamp(p_scale, 0.0, 2.0);
  if (sc <= 0.05) return vec4(0.0);

  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float fx = clamp(p_halfW, 0.25, 0.74);
  float fy = clamp(p_halfH, 0.18, 0.60);
  float s = (0.066 + 0.010 * S) * sc;

  // 1. Top-left iconic round REC tally lamp sitting neatly inside the top-left corner bracket.
  vec2 dotPos = vec2(-fx + s * 2.35, fy - s * 2.25);
  float dotR = min(0.125, max(s * 1.12, 1.35 * px));
  float dDot = length(uv - dotPos) - dotR;

  // 2. Stylized 2-bar horizontal REC / timecode badge right beside the tally dot.
  vec2 barOrigin = dotPos + vec2(dotR * 2.0, 0.0);
  float dBar1 = sdBoxVf(uv - (barOrigin + vec2(0.0, s * 0.44)), vec2(s * 1.02, max(s * 0.28, 0.8 * px)), s * 0.08);
  float dBar2 = sdBoxVf(uv - (barOrigin + vec2(-s * 0.14, -s * 0.44)), vec2(s * 0.86, max(s * 0.26, 0.8 * px)), s * 0.08);

  // 3. Top-right 3-segment camcorder battery gauge icon inside the top-right bracket.
  vec2 batPos = vec2(fx - s * 2.75, fy - s * 2.25);
  float cellW = max(s * 0.30, 0.8 * px);
  float dBatC1 = sdBoxVf(uv - (batPos + vec2(-s * 0.78, 0.0)), vec2(cellW, s * 0.62), s * 0.06);
  float dBatC2 = sdBoxVf(uv - batPos, vec2(cellW, s * 0.62), s * 0.06);
  float dBatC3 = sdBoxVf(uv - (batPos + vec2(s * 0.78, 0.0)), vec2(cellW, s * 0.62), s * 0.06);
  float dBatCap = sdBoxVf(uv - (batPos + vec2(s * 1.36, 0.0)), vec2(max(s * 0.16, 0.6 * px), s * 0.32), s * 0.05);

  // 4. Bottom-left mini tape-counter strip ticks.
  vec2 cntPos = vec2(-fx + s * 3.0, -fy + s * 1.95);
  float dCnt1 = sdBoxVf(uv - (cntPos + vec2(-s * 0.78, 0.0)), vec2(s * 0.62, max(s * 0.28, 0.8 * px)), s * 0.07);
  float dCnt2 = sdBoxVf(uv - (cntPos + vec2(s * 0.62, 0.0)), vec2(s * 0.62, max(s * 0.28, 0.8 * px)), s * 0.07);
  float dCnt = min(dCnt1, dCnt2);

  float dAccent = min(dDot, min(dBar1, min(dBatC1, dBatC2)));
  float dSec = min(min(dBar2, min(dBatC3, dBatCap)), dCnt);
  float d = min(dAccent, dSec);

  float a = fillw(d, max(dotR * 1.6, 0.08));
  float dotMask = 1.0 - smoothstep(-0.006, max(0.015, px), dDot);
  float accMask = 1.0 - smoothstep(-0.006, max(0.015, px), dAccent);
  float dotSpec = 1.0 - smoothstep(0.0, dotR * 0.62, length(uv - (dotPos + vec2(-dotR * 0.25, dotR * 0.25))));

  float pl = clamp(p_pulse, 0.25, 1.0);
  vec3 colRgb = mix(c2, c0, accMask);
  colRgb = mix(colRgb, c1, clamp(dotMask * dotSpec * (0.42 + 0.35 * pl), 0.0, 0.86));

  float inkD = d * max(1.0, 0.15 / max(s * 0.65, 0.025));
  vec4 outCol = vec4(inked(colRgb, inkD), a);

  if (S < 0.5) {
    float g = EDGE * (0.35 + 0.45 * pl) * halo(max(dDot, 0.0), 0.14);
    outCol = vfOver(outCol, vec4(mix(c0, c1, 0.35), g));
  }
  return outCol;
}`,
});

/**
 * Center camcorder focus crosshair reticle, inner focus box brackets and side horizon ticks.
 * c0 is the crisp crosshair & box body (secondary), c1 the bright center lock glint (core),
 * and c2 the focus-lock corner pips (accent).
 */
export const camcorderReticle = defineShape({
  name: 'camcorder-reticle',
  about:
    'Central camcorder focus reticle with open crosshair, inner focus-box ticks and side horizon marks: ' +
    'c0 crosshair lines, c1 center lock glint, c2 focus accent pips.',
  params: {
    /** Overall scale of the central reticle (0.45..1.7); animate to 0 for clean exit. */
    scale: 1,
    /** Lock flash boost (0..1.5). */
    flash: 0,
    /** 1 for opaque flat-theme rendering, 0 for soft-lit rendering. */
    solid: 0,
  },
  glsl:
    VF_HELPERS_GLSL +
    `
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float sc = clamp(p_scale, 0.0, 2.0);
  if (sc <= 0.05) return vec4(0.0);

  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  vec2 q = abs(uv);
  float r = 0.34 * sc;
  float lw = min(0.082, max((0.028 + 0.022 * S) * (0.72 + 0.28 * sc), 1.25 * px));

  // Open center crosshair arms (gap around the center dot so the subject stays framed).
  float dCrossH = sdBoxVf(q - vec2(r * 0.62, 0.0), vec2(r * 0.36, lw * 0.5), lw * 0.14);
  float dCrossV = sdBoxVf(q - vec2(0.0, r * 0.62), vec2(lw * 0.5, r * 0.36), lw * 0.14);

  // Small 4-corner focus box ticks around the crosshair.
  float bx = r * 1.18;
  float by = r * 0.90;
  float bt = r * 0.32;
  float dBoxH = sdBoxVf(q - vec2(bx - bt * 0.5, by), vec2(bt * 0.5, lw * 0.52), lw * 0.12);
  float dBoxV = sdBoxVf(q - vec2(bx, by - bt * 0.5), vec2(lw * 0.52, bt * 0.5), lw * 0.12);
  float dBox = min(dBoxH, dBoxV);

  // Crisp central lock dot.
  float dDot = length(uv) - max(lw * 0.88, 1.2 * px);

  float d = min(min(dCrossH, dCrossV), min(dBox, dDot));
  float a = fillw(d, max(lw * 2.2, 0.08));

  float dotMask = 1.0 - smoothstep(-0.005, max(0.012, px), dDot);
  float boxMask = 1.0 - smoothstep(-0.005, max(0.012, px), dBox);
  float fl = clamp(p_flash, 0.0, 1.5);

  vec3 colRgb = mix(c0, c2, clamp(0.68 * boxMask, 0.0, 0.9));
  colRgb = mix(colRgb, c1, clamp(0.75 * dotMask + 0.65 * fl, 0.0, 0.95));

  float inkD = d * max(1.0, 0.14 / max(lw, 0.025));
  vec4 outCol = vec4(inked(colRgb, inkD), a);

  if (S < 0.5) {
    float g = EDGE * (0.26 + 0.5 * fl) * halo(max(d, 0.0), 0.11);
    outCol = vfOver(outCol, vec4(mix(c0, c1, 0.55 + 0.4 * fl), g));
  }
  return outCol;
}`,
});

/**
 * Crisp 4:3 rectangular lock-confirmation wave expanding briefly from the locked brackets and thinning to 0.
 * c0 is the pale lock wave core (core), c1 the outer accent edge (accent), c2 base frame tint (primary).
 */
export const camcorderLockWave = defineShape({
  name: 'camcorder-lock-wave',
  about:
    'A crisp 4:3 rectangular lock-flash pulse expanding from the locked viewfinder corners and thinning cleanly to zero: ' +
    'c0 bright lock flash, c1 outer accent fringe, c2 base tint.',
  params: {
    /** Half-width of the expanding rectangle in uv units (keep <= 0.78). */
    halfW: 0.66,
    /** Half-height of the expanding rectangle in uv units. */
    halfH: 0.495,
    /** Stroke width in uv units; animate smoothly to 0 so flat themes show zero ghosting. */
    width: 0.04,
    /** 1 for opaque flat-theme rendering, 0 for soft-lit rendering. */
    solid: 0,
  },
  glsl:
    VF_HELPERS_GLSL +
    `
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float w = clamp(p_width, 0.0, 0.18);
  if (w <= 0.004) return vec4(0.0);

  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  // Cut off cleanly on flat themes once thinner than one pixel so no broken dashed outline lingers.
  if (S > 0.5 && w < 0.85 * px) return vec4(0.0);

  float dRect = sdBoxVf(uv, vec2(clamp(p_halfW, 0.15, 0.80), clamp(p_halfH, 0.12, 0.62)), 0.02);
  float d = abs(dRect) - w * 0.5;
  float a = fillw(d, max(w * 2.2, 0.07));

  float edgeMix = clamp(dRect / max(w, 0.005) + 0.5, 0.0, 1.0);
  vec3 colRgb = mix(c0, c1, edgeMix * 0.65);

  float inkD = d * max(1.0, 0.12 / max(w, 0.02));
  vec4 outCol = vec4(inked(colRgb, inkD), a);

  if (S < 0.5) {
    float g = EDGE * 0.65 * halo(max(d, 0.0), 0.12);
    outCol = vfOver(outCol, vec4(mix(c0, c1, 0.4), g));
  }
  return outCol;
}`,
});
