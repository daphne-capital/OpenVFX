// Shapes for shield.shield-bar-break-shatter: a segmented Aegis shield meter frame, beveled energy pips,
// a racing pip-by-pip hairline seam crack, and an elongated horizontal shatter flash.
import { defineShape } from '../core/define.ts';

const BAR_COMMON = {
  /** Bar half-width in uv space (0..0.9). */
  halfW: 0.82,
  /** Bar half-height in uv space (0..0.45). */
  halfH: 0.22,
  /** Number of shield pips along the bar (3..8). */
  segments: 5,
  /** Crack progress 0..1 racing across the pips from left to right. */
  progress: 0.5,
  /** Break burst progress 0..1 after the hairline reaches the far end. */
  burst: 0,
  /** 1 for flat themes (fx.look.solid > 0); 0 for soft themes. */
  solid: 0,
};

const BAR_GLSL = `
// Chamfered box SDF for sleek armored shield bar pips and bezel.
float barChamferSd(vec2 p, vec2 b, float ch) {
  vec2 q = abs(p) - b;
  float boxD = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
  float bevelD = (abs(p.x) + abs(p.y) - (b.x + b.y - ch)) * 0.70710678;
  return max(boxD, bevelD);
}
// Distance from point p to line segment a..b.
float barSegSd(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h);
}
vec4 barOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}`;

/**
 * Outer armored bezel and divider socket frame around the segmented shield meter.
 * c0: bezel body (secondary), c1: stressed edge rim (primary), c2: cracked socket flare (accent).
 */
export const shieldBarFrame = defineShape({
  name: 'shield-bar-frame',
  about: 'Outer chamfered bezel and divider ribs framing a segmented shield bar.',
  params: {
    ...BAR_COMMON,
    /** Bezel thickness multiplier. */
    line: 1,
  },
  glsl: `${BAR_GLSL}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float burst = clamp(p_burst, 0.0, 1.0);

  // Split outward slightly on break before clearing.
  vec2 splitUv = uv - vec2(0.0, sign(uv.y) * 0.14 * burst * burst);
  float hw = p_halfW + 0.045;
  float hh = p_halfH + 0.045;
  float ch = min(hw, hh) * 0.34;
  float dOuter = barChamferSd(splitUv, vec2(hw, hh), ch);
  float thick = max(0.028 * p_line, mix(0.018, 0.9 * PIXEL, S));
  float dBezel = abs(dOuter) - thick * 0.5;

  // Vertical socket dividers between segments.
  float segN = clamp(floor(p_segments + 0.5), 3.0, 8.0);
  float cellW = (p_halfW * 2.0) / segN;
  float localX = splitUv.x + p_halfW;
  float idx = floor(localX / max(cellW, 1e-4));
  float seamX = abs(localX - clamp(floor(localX / max(cellW, 1e-4) + 0.5), 1.0, segN - 1.0) * cellW);
  float inBarX = step(0.0, localX) * step(localX, p_halfW * 2.0);
  float inBarY = step(abs(splitUv.y), p_halfH);
  float divW = max(0.012 * p_line, mix(0.009, 0.75 * PIXEL, S));
  float dDiv = max(seamX - divW, abs(splitUv.y) - p_halfH);
  float divA = fillw(dDiv, 0.06) * inBarX * inBarY * (1.0 - smoothstep(0.0, 0.32, burst));

  // Progress along bar 0..1 (left to right) stresses bezel & dividers as the hairline arrives.
  float along = clamp(localX / max(p_halfW * 2.0, 1e-4), 0.0, 1.0);
  float stressed = smoothstep(p_progress + 0.04, p_progress - 0.06, along);

  float bezelFill = fill(dBezel);
  float bezelHalo = (1.0 - S) * EDGE * 0.45 * halo(max(dBezel, 0.0), thick * 2.2 + 0.025);
  float cover = max(max(bezelFill, divA), bezelHalo);
  if (cover <= 0.001) return vec4(0.0);

  vec3 baseCol = mix(c0, c1, 0.35 + 0.35 * stressed);
  baseCol = mix(baseCol, c2, clamp(0.42 * stressed + 0.5 * burst, 0.0, 0.85));

  float flatA = max(bezelFill, divA) * step(0.75 * px, thick * 0.5);
  float inkD = min(dBezel, dDiv) * max(1.0, 0.075 / max(thick, 1e-4));
  vec4 flatCol = vec4(inked(baseCol, inkD), flatA);
  vec4 softCol = vec4(baseCol, clamp(cover * (0.85 + 0.15 * stressed), 0.0, 1.0));

  return mix(softCol, flatCol, S);
}`,
});

/**
 * Individual segmented shield pips that hold charge, flash as the crack enters each pip, and burst apart.
 * c0: charged shield pip (primary), c1: stressed fractured pip energy (accent), c2: lower pip bevel (secondary).
 */
export const shieldBarPips = defineShape({
  name: 'shield-bar-pips',
  about: 'Segmented beveled shield meter pips that glow with stress as cracks cross each segment and blow outward.',
  params: {
    ...BAR_COMMON,
    /** White-hot flash multiplier at the break moment (0..1). */
    flash: 0,
    /** Per-play seed offset for subtle shatter jitter. */
    phase: 0,
  },
  glsl: `${BAR_GLSL}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float segN = clamp(floor(p_segments + 0.5), 3.0, 8.0);
  float cellW = (p_halfW * 2.0) / segN;
  float gap = min(0.026, cellW * 0.14);
  float burst = clamp(p_burst, 0.0, 1.0);

  // Locate which segment owns this fragment; during burst each pip blasts slightly outward from centre.
  float rawX = uv.x + p_halfW;
  float idx = clamp(floor(rawX / max(cellW, 1e-4)), 0.0, segN - 1.0);
  float pipCx = -p_halfW + (idx + 0.5) * cellW;
  float normIdx = (idx + 0.5) / segN;

  // Per-pip shatter recoil once burst begins.
  float h1 = hash21(vec2(idx, floor(p_phase * 71.0))) - 0.5;
  float h2 = hash21(vec2(idx + 17.0, floor(p_phase * 53.0))) - 0.5;
  vec2 kick = vec2((normIdx - 0.5) * 0.55 + h1 * 0.28, h2 * 0.45) * burst * burst;
  float shrink = 1.0 - 0.65 * burst;
  vec2 q = (uv - vec2(pipCx, 0.0) - kick) / max(shrink, 0.15);

  float pipHW = max(cellW * 0.5 - gap, 0.015);
  float pipHH = max(p_halfH - 0.02, 0.02);
  float ch = min(pipHW, pipHH) * 0.28;
  float dPip = barChamferSd(q, vec2(pipHW, pipHH), ch);
  float inside = fill(dPip);

  // One seam at a time: each pip enters stress when p_progress crosses its left edge.
  float segStart = idx / segN;
  float segEnd = (idx + 1.0) / segN;
  float segProg = clamp((p_progress - segStart) / max(segEnd - segStart, 1e-4), 0.0, 1.0);
  float cracked = smoothstep(0.0, 0.25, segProg);
  float leading = smoothstep(0.0, 0.15, segProg) * (1.0 - smoothstep(0.85, 1.0, segProg));

  // Upper glass sheen + lower bevel shading so every pip reads as a crisp jewel-like HUD armor cell.
  float topSheen = smoothstep(-0.25, 0.55, q.y / max(pipHH, 1e-4));
  vec3 chargedRgb = mix(c2, c0, 0.45 + 0.55 * topSheen);
  // Cracked pips shift noticeably into accent stress glow so both primary and accent read strongly in every theme.
  vec3 pipRgb = mix(chargedRgb, c1, clamp(0.58 * cracked + 0.28 * leading + 0.35 * p_flash, 0.0, 0.92));

  float glowA = (1.0 - S) * EDGE * 0.46 * halo(max(dPip, 0.0), 0.06) * (0.72 + 0.35 * cracked + 0.5 * p_flash);
  float softA = clamp(max(inside * (0.92 + 0.08 * leading), glowA), 0.0, 1.0);
  vec4 softCol = vec4(pipRgb, softA);

  float inkD = dPip * max(1.0, 0.06 / max(min(pipHW, pipHH), 1e-4));
  vec4 flatCol = vec4(inked(pipRgb, inkD), inside);

  return mix(softCol, flatCol, S);
}`,
});

/**
 * Razor-bright white hairline crack racing sequentially across each pip seam with jagged splinter forks.
 * c0: glowing crack aura (accent), c1: razor-white hairline filament (core), c2: primary seam highlight (primary).
 */
export const shieldBarCracks = defineShape({
  name: 'shield-bar-cracks',
  about: 'A white hairline crack with jagged branches racing sequentially across segmented shield pips.',
  params: {
    ...BAR_COMMON,
    /** Number of jagged fracture branches per pip (1..6). */
    cracks: 3,
    /** Glow thickness and brightness multiplier (0.25..2.0). */
    seamGlow: 1,
    /** Per-play seed offset for jagged fracture angles. */
    phase: 0,
  },
  thin: 'seamGlow',
  glsl: `${BAR_GLSL}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  if (p_progress <= 0.002) return vec4(0.0);

  float segN = clamp(floor(p_segments + 0.5), 3.0, 8.0);
  float cellW = (p_halfW * 2.0) / segN;
  float rawX = uv.x + p_halfW;
  float idx = clamp(floor(rawX / max(cellW, 1e-4)), 0.0, segN - 1.0);
  float pipCx = -p_halfW + (idx + 0.5) * cellW;

  // Local pip coordinates: lx in [-0.5, 0.5] across pip width, ly in [-1, 1] across pip height.
  float lx = (uv.x - pipCx) / max(cellW, 1e-4);
  float ly = uv.y / max(p_halfH, 1e-4);

  // Sequential segment-by-segment race: crack stops at each divider seam before jumping into the next pip.
  float segStart = idx / segN;
  float segEnd = (idx + 1.0) / segN;
  float segU = clamp((p_progress - segStart) / max(segEnd - segStart, 1e-4), 0.0, 1.0);
  // Pause briefly at the pip divider seam (0.85..1.0) so each segment clearly snaps one at a time.
  float reach = clamp(segU / 0.86, 0.0, 1.0);
  if (reach <= 0.001) return vec4(0.0);

  float pipHW = cellW * 0.46;
  float pipHH = p_halfH * 0.96;
  vec2 q = uv - vec2(pipCx, 0.0);

  // Main jagged hairline spine crossing the pip from left edge (-pipHW) to current reach.
  float sSeed = floor(p_phase * 47.0);
  float y0 = (hash21(vec2(idx, sSeed)) - 0.5) * pipHH * 0.55;
  float y1 = (hash21(vec2(idx + 3.1, sSeed)) - 0.5) * pipHH * 0.85;
  float y2 = (hash21(vec2(idx + 7.3, sSeed)) - 0.5) * pipHH * 0.78;
  float y3 = (hash21(vec2(idx + 1.0, sSeed)) - 0.5) * pipHH * 0.55;

  vec2 p0 = vec2(-pipHW, y0);
  vec2 p1 = vec2(-pipHW * 0.32, y1);
  vec2 p2 = vec2(pipHW * 0.34, y2);
  vec2 p3 = vec2(pipHW, y3);

  float dSpine = 10.0;
  // Trace the 3 zig-zag spine segments up to reach.
  float r1 = clamp(reach * 3.0, 0.0, 1.0);
  if (r1 > 0.0) dSpine = min(dSpine, barSegSd(q, p0, mix(p0, p1, r1)));
  float r2 = clamp(reach * 3.0 - 1.0, 0.0, 1.0);
  if (r2 > 0.0) dSpine = min(dSpine, barSegSd(q, p1, mix(p1, p2, r2)));
  float r3 = clamp(reach * 3.0 - 2.0, 0.0, 1.0);
  if (r3 > 0.0) dSpine = min(dSpine, barSegSd(q, p2, mix(p2, p3, r3)));

  // Up to 6 finer diagonal splinter forks branching off the main hairline toward the pip edges.
  float dBranch = 10.0;
  float brCount = clamp(floor(p_cracks + 0.5), 1.0, 6.0);
  for (int b = 0; b < 6; b++) {
    float fb = float(b);
    if (fb < brCount) {
      float tAlong = (fb + 0.5) / brCount;
      float bGrow = clamp((reach - tAlong * 0.78) / 0.22, 0.0, 1.0);
      if (bGrow > 0.001) {
        float dirY = mod(fb + idx, 2.0) < 0.5 ? 1.0 : -1.0;
        float bx = mix(-pipHW * 0.76, pipHW * 0.76, tAlong);
        float by = mix(y1, y2, tAlong);
        float slant = (hash21(vec2(idx * 9.0 + fb, sSeed + 13.0)) - 0.5) * cellW * 0.42;
        vec2 startPt = vec2(bx, by);
        vec2 endPt = vec2(clamp(bx + slant, -pipHW * 0.94, pipHW * 0.94), dirY * pipHH * 0.86);
        dBranch = min(dBranch, barSegSd(q, startPt, mix(startPt, endPt, bGrow)));
      }
    }
  }

  // Crisp glowing divider seam right where the hairline meets the next segment boundary.
  float seamHit = smoothstep(0.8, 0.99, reach);
  float dSeam = barSegSd(q, vec2(pipHW, -pipHH * 0.9), vec2(pipHW, pipHH * 0.9));
  dBranch = min(dBranch, mix(10.0, dSeam, seamHit));

  // Clip cleanly to the outer bar rectangle so cracks never bleed awkwardly outside the pips.
  float inBounds = step(abs(uv.x), p_halfW + 0.04) * step(abs(uv.y), p_halfH + 0.04);
  if (inBounds < 0.5) return vec4(0.0);

  // Leading spark tip racing ahead at the crack front.
  vec2 tipPt = reach < 0.333 ? mix(p0, p1, r1) : (reach < 0.666 ? mix(p1, p2, r2) : mix(p2, p3, r3));
  float tipOn = step(0.02, reach) * step(reach, 0.99);
  float dTip = length(q - tipPt) - (0.022 + 0.015 * p_seamGlow);

  float lineW = (0.0072 + 0.0075 * p_seamGlow) * (1.0 + 0.35 * p_burst);
  float brW = lineW * 0.68;
  float filA = max(max(stroke(dSpine, lineW), stroke(dBranch, brW) * 0.85), tipOn * fillw(dTip, 0.06));
  float dAll = min(dSpine, dBranch);
  float auraA = (1.0 - S) * EDGE * clamp(0.45 + 0.42 * p_seamGlow, 0.2, 1.15) * halo(max(dAll, 0.0), lineW * 3.8 + 0.024);
  float tipHalo = (1.0 - S) * EDGE * tipOn * halo(max(dTip, 0.0), 0.055 * (0.6 + 0.5 * p_seamGlow));

  vec4 softCol = vec4(mix(c0, c2, 0.35), clamp(max(auraA, tipHalo), 0.0, 0.95));
  softCol = barOver(vec4(c1, clamp(filA, 0.0, 1.0)), softCol);

  // Flat themes: crisp vivid accent outer crack + bright white-core inner hairline so cracks read boldly on toon & pixel.
  float flatOuterW = max(lineW * 1.75, 1.0 * PIXEL);
  float flatCoreW = max(lineW * 0.88, 0.75 * PIXEL);
  float flatOut = max(stroke(dSpine, flatOuterW), stroke(dBranch, max(brW * 1.6, 0.85 * PIXEL))) * step(0.75 * px, max(lineW * 1.3, 0.85 * PIXEL));
  float flatIn = max(max(stroke(dSpine, flatCoreW), stroke(dBranch, max(brW * 0.85, 0.75 * PIXEL))), tipOn * fillw(dTip, 0.06));
  vec3 flatRgb = mix(c0, c1, clamp(flatIn, 0.0, 1.0));
  vec4 flatCol = vec4(flatRgb, clamp(max(flatOut, flatIn), 0.0, 1.0));

  return mix(softCol, flatCol, S);
}`,
});

/**
 * Elongated horizontal energy flare / shatter star at the break moment.
 * c0: primary flare bloom, c1: white-hot core, c2: accent cross spikes.
 */
export const shieldBreakFlare = defineShape({
  name: 'shield-break-flare',
  about: 'A sharp horizontal energy flare and cross-star flash when a shield bar breaks.',
  params: {
    /** Flare stretch width in uv space. */
    span: 0.85,
    /** Flare vertical thickness in uv space. */
    height: 0.22,
    /** 1 for flat themes; 0 for soft themes. */
    solid: 0,
  },
  glsl: `
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  vec2 h = vec2(uv.x / max(p_span, 1e-4), uv.y / max(p_height, 1e-4));
  vec2 v = vec2(uv.x / max(p_height * 0.85, 1e-4), uv.y / max(p_span * 0.55, 1e-4));
  float dH = length(h) - 1.0;
  float dV = length(v) - 1.0;
  float star = abs(uv.x) / max(p_span, 1e-4) + abs(uv.y) / max(p_height * 1.6, 1e-4) - 1.0;

  // Soft theme: smooth horizontal bar flash + crisp central diamond flare.
  float barGlow = exp(-dot(h, h) * 2.8);
  float crossGlow = exp(-dot(v, v) * 3.2) * 0.75;
  float coreGlow = exp(-dot(uv / max(p_height * 0.7, 1e-4), uv / max(p_height * 0.7, 1e-4)) * 2.5);
  float softA = clamp(max(barGlow, crossGlow), 0.0, 1.0);
  vec3 softRgb = mix(c0, c2, clamp(crossGlow * 0.6, 0.0, 0.6));
  softRgb = mix(softRgb, c1, clamp(coreGlow + barGlow * 0.55, 0.0, 1.0));

  // Flat theme: crisp opaque comic four-point shatter flash diamond.
  float flatA = max(fill(star * 0.22), fill(min(dH, dV) * 0.14));
  float flatCore = fill(star * 0.22 + 0.075);
  vec3 flatRgb = mix(c0, c1, flatCore);

  return mix(vec4(softRgb, softA), vec4(flatRgb, flatA), S);
}`,
});
