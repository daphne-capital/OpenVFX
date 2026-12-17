// Shapes for pulsing amber window lights: seamless multi-window light spill halo,
// glowing pulsing window panes, architectural window frames with mullions and sills,
// and pulsing outward light rays and glass catchlights.
// All shapes are WGSL-portable and render cleanly across soft (neon) and flat (toon, pixel) themes.
import { defineShape } from '../core/define.ts';

const WINDOW_HELPERS = `
float sdWindow(vec2 p, vec2 b, float archAmt) {
  float r = (p.y > 0.0) ? (archAmt * b.x * 0.96) : 0.0;
  vec2 q = abs(p) - b + vec2(r);
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
}

float windowPulse(float cx, float cy, float cols, float rows, float pulses, float wave, float depth, float seedPhase) {
  float idx = cx + cy * cols;
  float total = max(1.0, cols * rows);
  float stagger = idx / total;
  float micro = (hash21(vec2(cx * 1.7 + 0.3, cy * 2.3 + fract(seedPhase * 7.13))) - 0.5) * 0.24;
  float bp = fract(U * pulses - stagger * wave + seedPhase + micro * (0.3 + 0.7 * wave));
  float rise = smoothstep(0.0, 0.24, bp);
  float decay = (bp < 0.82) ? (0.5 + 0.5 * cos(clamp((bp - 0.24) / 0.58, 0.0, 1.0) * 3.14159265)) : 0.0;
  float env = mix(rise, decay, step(0.24, bp));
  return mix(1.0 - depth * 0.86, 1.0, env);
}
`;

/**
 * Seam-free pulsing outer light spill halo around a cols x rows grid of windows.
 * Evaluates the 2x2 neighbouring window cells so adjacent overlapping halos blend smoothly at any wave offset.
 * c0 is inner golden-amber glow (gold), c1 is outer warm spill fringe (secondary), c2 is peak rim sheen (accent).
 */
export const windowPulseSpill = defineShape({
  name: 'window-pulse-spill',
  about: 'Pulsing light spill halo radiating outside a grid of windows: c0 gold inner bloom, c1 secondary outer spill, c2 accent rim.',
  params: {
    quadW: 1.7,
    quadH: 1.5,
    cols: 3,
    rows: 2,
    winHW: 0.3,
    winHH: 0.4,
    stepX: 0.94,
    stepY: 1.25,
    arch: 0.25,
    spill: 0.26,
    pulses: 2,
    wave: 0.55,
    depth: 0.78,
    seedPhase: 0,
  },
  thin: '',
  glsl: `${WINDOW_HELPERS}
vec4 shape(vec2 uv) {
  float soft = smoothstep(0.12, 0.38, EDGE);
  float cols = max(1.0, floor(p_cols + 0.5));
  float rows = max(1.0, floor(p_rows + 0.5));
  vec2 qSize = vec2(max(p_quadW, 0.1), max(p_quadH, 0.1));
  vec2 w = uv * qSize;
  float unitScale = max(min(qSize.x, qSize.y), 0.1);
  vec2 winB = vec2(max(p_winHW, 0.08), max(p_winHH, 0.10));

  float gx = w.x / max(p_stepX, 0.1) + (cols - 1.0) * 0.5;
  float gy = w.y / max(p_stepY, 0.1) + (rows - 1.0) * 0.5;
  float ix0 = clamp(floor(gx), 0.0, cols - 1.0);
  float iy0 = clamp(floor(gy), 0.0, rows - 1.0);
  float ix1 = clamp(ix0 + 1.0, 0.0, cols - 1.0);
  float iy1 = clamp(iy0 + 1.0, 0.0, rows - 1.0);

  // Keep flat-theme spill rings separated cleanly inside each window's gap.
  float maxGapBand = max(0.03, min(p_stepX * 0.5 - winB.x, p_stepY * 0.5 - winB.y) - 0.055);

  float softAccum = 0.0;
  float goldWeight = 0.0;
  float accentWeight = 0.0;
  float flatCov = 0.0;
  float flatInner = 0.0;
  float minBandD = 10.0;

  for (int dy = 0; dy < 2; dy++) {
    float cy = (dy == 0) ? iy0 : iy1;
    float dupY = (dy == 1 && iy1 == iy0) ? 0.0 : 1.0;
    for (int dx = 0; dx < 2; dx++) {
      float cx = (dx == 0) ? ix0 : ix1;
      float dupX = (dx == 1 && ix1 == ix0) ? 0.0 : 1.0;
      float cellLive = dupX * dupY;
      if (cellLive > 0.5) {
        vec2 center = vec2((cx - (cols - 1.0) * 0.5) * p_stepX, (cy - (rows - 1.0) * 0.5) * p_stepY);
        vec2 q = w - center;
        float lvl = windowPulse(cx, cy, cols, rows, p_pulses, p_wave, p_depth, p_seedPhase);
        float surge = smoothstep(0.24, 0.96, lvl);
        float dWin = sdWindow(q, winB, p_arch);
        float reach = max(p_spill * (0.38 + 0.88 * surge), 0.055);
        float sillBias = smoothstep(0.0, -winB.y, q.y) * 0.25 * reach;
        float dSoft = max(dWin - sillBias * 0.25, 0.0) / unitScale;
        float rUv = (reach + sillBias) / unitScale;
        float h = halo(dSoft, max(rUv, 0.035)) * (0.18 + 0.82 * surge);
        softAccum = max(softAccum, h);
        goldWeight = max(goldWeight, halo(dSoft, max(rUv * 0.72, 0.03)) * (0.55 + 0.45 * surge));
        accentWeight = max(accentWeight, halo(abs(dSoft - rUv * 0.34), max(rUv * 0.22, 0.025)) * surge);

        // Flat themes (toon, pixel): crisp pulsing corona band around active windows, tucked away when resting.
        float bandW = min(reach * (0.16 + 0.42 * surge), maxGapBand);
        float dBand = (dWin - bandW) / unitScale;
        float dCoreBand = (dWin - bandW * 0.55) / unitScale;
        float showBand = step(0.18, surge);
        float cov = fillw(dBand, max(bandW / unitScale, 0.04)) * showBand;
        float inCov = fillw(dCoreBand, max(bandW * 0.6 / unitScale, 0.035)) * showBand;
        flatCov = max(flatCov, cov);
        flatInner = max(flatInner, inCov * (0.45 + 0.55 * surge));
        minBandD = min(minBandD, mix(10.0, dBand, showBand));
      }
    }
  }

  vec2 edgeD = 1.0 - abs(uv);
  float edgeFade = smoothstep(0.0, 0.16, min(edgeD.x, edgeD.y));
  float softA = clamp(softAccum * 0.72, 0.0, 0.82) * edgeFade;

  // Inner halo is radiant gold (c0), outer skirt fades to secondary (c1), peak rim touches accent (c2).
  vec3 softCol = mix(c1, c0, clamp(goldWeight * 1.45, 0.0, 1.0));
  softCol = mix(softCol, c2, clamp(accentWeight * 0.30, 0.0, 0.36));

  vec3 flatCol = mix(mix(c1, c2, 0.62), c0, clamp(flatInner * 0.72, 0.0, 1.0));
  flatCol = inked(flatCol, minBandD * 1.35);

  float a = mix(flatCov, softA, soft);
  vec3 col = mix(flatCol, softCol, soft);
  return vec4(col, a);
}`,
});

/**
 * Glowing pulsing window panes in a cols x rows grid.
 * Each pane stays unmistakably amber-gold (c0), warming to a blazing interior lamp core (c1) on pulse surges
 * with subtle deep upper-corner interior shade (c2) when resting.
 */
export const windowPulsePanes = defineShape({
  name: 'window-pulse-panes',
  about: 'A grid of glowing rectangular or arched window panes pulsing with interior light: c0 gold glass, c1 hot core, c2 upper shadow.',
  params: {
    quadW: 1.5,
    quadH: 1.3,
    cols: 3,
    rows: 2,
    winHW: 0.3,
    winHH: 0.4,
    stepX: 0.94,
    stepY: 1.25,
    arch: 0.25,
    pulses: 2,
    wave: 0.55,
    depth: 0.78,
    seedPhase: 0,
  },
  thin: '',
  glsl: `${WINDOW_HELPERS}
vec4 shape(vec2 uv) {
  float soft = smoothstep(0.12, 0.38, EDGE);
  float cols = max(1.0, floor(p_cols + 0.5));
  float rows = max(1.0, floor(p_rows + 0.5));
  vec2 qSize = vec2(max(p_quadW, 0.1), max(p_quadH, 0.1));
  vec2 w = uv * qSize;
  float unitScale = max(min(qSize.x, qSize.y), 0.1);
  vec2 winB = vec2(max(p_winHW, 0.08), max(p_winHH, 0.10));

  float cx = clamp(floor(w.x / max(p_stepX, 0.1) + cols * 0.5), 0.0, cols - 1.0);
  float cy = clamp(floor(w.y / max(p_stepY, 0.1) + rows * 0.5), 0.0, rows - 1.0);
  vec2 center = vec2((cx - (cols - 1.0) * 0.5) * p_stepX, (cy - (rows - 1.0) * 0.5) * p_stepY);
  vec2 q = w - center;

  float lvl = windowPulse(cx, cy, cols, rows, p_pulses, p_wave, p_depth, p_seedPhase);
  float surge = smoothstep(0.22, 0.96, lvl);
  float dWin = sdWindow(q, winB, p_arch);
  float dUv = dWin / unitScale;

  // Interior lamp focus sits slightly below vertical centre (hearth / lamp inside the room).
  vec2 lampPos = vec2(0.0, -winB.y * 0.14);
  vec2 nq = (q - lampPos) / vec2(winB.x, winB.y * 1.05);
  float lampDist = length(nq);

  // Pulsing hot core expands vividly on beats while resting panes stay warm amber-gold with shaded upper lintels.
  float coreR = mix(0.16, 0.72, surge);
  float midR = mix(0.76, 1.32, surge);
  float coreMaskSoft = 1.0 - smoothstep(coreR * 0.22, coreR * 1.08, lampDist);
  float midMaskSoft = 1.0 - smoothstep(midR * 0.42, midR * 1.18, lampDist);

  float dCoreFlat = (lampDist - coreR * 0.88) * winB.x / unitScale;
  float dMidFlat = (lampDist - midR * 0.84) * winB.x / unitScale;
  float coreMaskFlat = fillw(dCoreFlat, max(winB.x * 0.55 / unitScale, 0.04)) * step(0.16, surge);
  float midMaskFlat = fillw(dMidFlat, max(winB.x * 0.65 / unitScale, 0.045));

  float coreMask = mix(coreMaskFlat, coreMaskSoft, soft);
  float midMask = mix(midMaskFlat, midMaskSoft, soft);

  // Keep panes dominantly c0 (gold) even when dimmed, shading upper corners subtly toward c2 (secondary).
  float topShade = smoothstep(0.0, winB.y * 0.95, q.y) * (0.48 - 0.32 * surge);
  float goldMix = clamp(mix(0.58, 0.96, midMask) * (0.72 + 0.28 * surge) - topShade * 0.55, 0.18, 1.0);
  vec3 col = mix(c2, c0, goldMix);
  col = mix(col, c1, clamp(coreMask * (0.24 + 0.72 * surge), 0.0, 0.94));
  col = inked(col, dUv);

  float bodyCov = fillw(dUv, max(winB.x * 1.05 / unitScale, 0.05));
  float rimGlow = soft * (0.10 + 0.34 * surge) * halo(max(dUv, 0.0), max(winB.x * 0.24 / unitScale, 0.025));
  float a = max(bodyCov, rimGlow);
  float softPulseA = mix(0.42, 0.96, lvl);
  a = mix(bodyCov, a * softPulseA, soft);

  return vec4(col, a);
}`,
});

/**
 * Architectural window frames for the cols x rows grid: outer casing, protruding bottom window sill,
 * and 2x2 interior mullion crossbars. Declared in `objects: ['frames']` so games with their own building art
 * can turn it off with `objects: false`.
 * c0 is frame casing/mullion body (secondary), c1 is lit inner bevel & sill glow (gold), c2 is sill catchlight (accent).
 */
export const windowPulseFrames = defineShape({
  name: 'window-pulse-frames',
  about: 'Architectural window casings, sills and cross mullions for a grid of windows: c0 secondary casing, c1 gold lit bevel, c2 accent sill rim.',
  params: {
    quadW: 1.5,
    quadH: 1.3,
    cols: 3,
    rows: 2,
    winHW: 0.3,
    winHH: 0.4,
    stepX: 0.94,
    stepY: 1.25,
    arch: 0.25,
    pulses: 2,
    wave: 0.55,
    depth: 0.78,
    seedPhase: 0,
  },
  thin: '',
  glsl: `${WINDOW_HELPERS}
vec4 shape(vec2 uv) {
  float cols = max(1.0, floor(p_cols + 0.5));
  float rows = max(1.0, floor(p_rows + 0.5));
  vec2 qSize = vec2(max(p_quadW, 0.1), max(p_quadH, 0.1));
  vec2 w = uv * qSize;
  float unitScale = max(min(qSize.x, qSize.y), 0.1);
  vec2 winB = vec2(max(p_winHW, 0.08), max(p_winHH, 0.10));

  float cx = clamp(floor(w.x / max(p_stepX, 0.1) + cols * 0.5), 0.0, cols - 1.0);
  float cy = clamp(floor(w.y / max(p_stepY, 0.1) + rows * 0.5), 0.0, rows - 1.0);
  vec2 center = vec2((cx - (cols - 1.0) * 0.5) * p_stepX, (cy - (rows - 1.0) * 0.5) * p_stepY);
  vec2 q = w - center;

  float lvl = windowPulse(cx, cy, cols, rows, p_pulses, p_wave, p_depth, p_seedPhase);
  float minPxWorld = PIXEL * unitScale;
  float frameW = max(winB.x * 0.145, minPxWorld * 1.25);
  float framePadX = min(frameW, max(minPxWorld, p_stepX * 0.43 - winB.x));
  float framePadY = min(frameW, max(minPxWorld, p_stepY * 0.40 - winB.y));
  float barW = max(winB.x * 0.095, minPxWorld * 1.1);

  float dInner = sdWindow(q, winB, p_arch);
  float dOuter = sdWindow(q, winB + vec2(framePadX, framePadY), p_arch);

  // Protruding horizontal window sill ledge below the bottom casing.
  float sillHH = framePadY * 0.72;
  vec2 sillP = q - vec2(0.0, -winB.y - framePadY * 0.78);
  float sillHW = min(winB.x + framePadX * 1.48, p_stepX * 0.45);
  vec2 sillV = abs(sillP) - vec2(sillHW, sillHH);
  float dSill = length(max(sillV, 0.0)) + min(max(sillV.x, sillV.y), 0.0);

  // Interior 2x2 cross mullions clipped inside the glass opening.
  float dVertBar = abs(q.x) - barW * 0.5;
  float dHorzBar = abs(q.y - winB.y * 0.08) - barW * 0.5;
  float dMullion = max(min(dVertBar, dHorzBar), dInner);

  float dCasing = max(min(dOuter, dSill), -dInner);
  float dFrame = min(dCasing, dMullion);
  float dUv = dFrame / unitScale;

  float cov = fillw(dUv, max(barW * 1.5 / unitScale, 0.038));

  float innerBevel = (1.0 - smoothstep(0.0, frameW * 0.85, max(dInner, 0.0))) * (0.28 + 0.56 * lvl);
  float sillTop = step(dSill, frameW * 0.2) * smoothstep(-sillHH * 0.25, sillHH * 0.75, sillP.y);
  float mullionGlow = step(dMullion, barW * 0.15) * (0.14 + 0.34 * lvl);

  vec3 col = mix(c0, c1, clamp(innerBevel * 0.65 + mullionGlow * 0.36, 0.0, 0.78));
  col = mix(col, c2, clamp(sillTop * (0.62 + 0.38 * lvl), 0.0, 0.95));
  col = inked(col, dUv * 1.35);

  return vec4(col, cov);
}`,
});

/**
 * Pulsing specular glass catchlight glint on the upper pane and warm downward sill light shafts.
 * Keeps the central mullion crossbars razor-sharp while adding vivid accent sparkle and pulsing spill shafts.
 * c0 is accent ray/glint body (accent), c1 is hot glint core (core/gold), c2 is warm shaft blend (gold).
 */
export const windowPulseRays = defineShape({
  name: 'window-pulse-rays',
  about: 'Pulsing glass catchlight stars and downward sill light shafts from each window: c0 accent rays, c1 bright core, c2 gold shaft.',
  params: {
    quadW: 1.7,
    quadH: 1.5,
    cols: 3,
    rows: 2,
    winHW: 0.3,
    winHH: 0.4,
    stepX: 0.94,
    stepY: 1.25,
    spill: 0.26,
    pulses: 2,
    wave: 0.55,
    depth: 0.78,
    seedPhase: 0,
  },
  thin: '',
  glsl: `${WINDOW_HELPERS}
vec4 shape(vec2 uv) {
  float soft = smoothstep(0.12, 0.38, EDGE);
  float cols = max(1.0, floor(p_cols + 0.5));
  float rows = max(1.0, floor(p_rows + 0.5));
  vec2 qSize = vec2(max(p_quadW, 0.1), max(p_quadH, 0.1));
  vec2 w = uv * qSize;
  float unitScale = max(min(qSize.x, qSize.y), 0.1);
  vec2 winB = vec2(max(p_winHW, 0.08), max(p_winHH, 0.10));

  float cx = clamp(floor(w.x / max(p_stepX, 0.1) + cols * 0.5), 0.0, cols - 1.0);
  float cy = clamp(floor(w.y / max(p_stepY, 0.1) + rows * 0.5), 0.0, rows - 1.0);
  vec2 center = vec2((cx - (cols - 1.0) * 0.5) * p_stepX, (cy - (rows - 1.0) * 0.5) * p_stepY);
  vec2 q = w - center;

  float lvl = windowPulse(cx, cy, cols, rows, p_pulses, p_wave, p_depth, p_seedPhase);
  float surge = smoothstep(0.24, 0.96, lvl);
  float minPxWorld = PIXEL * unitScale;

  // 1. Crisp 4-point specular catchlight glint offset onto the upper-right glass pane so mullions stay sharp.
  vec2 glintPos = vec2(winB.x * 0.36, winB.y * 0.34);
  vec2 g = q - glintPos;
  float maxStarR = min(winB.x * 0.72, winB.y * 0.62);
  float starR = min(winB.x * (0.24 + 0.50 * surge) + p_spill * 0.16 * surge, maxStarR);
  float armW = max(winB.x * (0.055 + 0.065 * surge), minPxWorld * 1.05);
  float hx = abs(g.x);
  float hy = abs(g.y);
  float taperX = max(0.0, 1.0 - hx / max(starR, 0.02));
  float taperY = max(0.0, 1.0 - hy / max(starR * 1.08, 0.02));
  float dArmH = max(hy - armW * taperX, hx - starR);
  float dArmV = max(hx - armW * taperY, hy - starR * 1.08);
  float dDiamond = (hx + hy) * 0.7071 - starR * 0.28;
  float dStar = min(min(dArmH, dArmV), dDiamond) / unitScale;

  // 2. Warm light shaft spilling down from just under the protruding window sill during pulse surges.
  float sillY = -winB.y * 1.18;
  float rawShaft = max(p_spill * (0.48 + 0.85 * surge), winB.y * 0.24);
  float gapY = max(0.06, (p_stepY - 2.0 * winB.y) * 0.42);
  float shaftLen = (cy > 0.5) ? min(rawShaft, gapY) : rawShaft;
  vec2 sp = q - vec2(0.0, sillY);
  float down = -sp.y;
  float shaftFrac = clamp(down / max(shaftLen, 0.05), 0.0, 1.0);
  float maxHalfW = max(winB.x * 0.68, p_stepX * 0.43 - down * 0.14);
  float halfW = min(mix(winB.x * 0.80, winB.x * (1.02 + 0.22 * surge), shaftFrac), maxHalfW);
  float slantX = sp.x - down * 0.14;
  float dShaftX = abs(slantX) - halfW;
  float dShaftY = max(-down, down - shaftLen);
  float dShaft = max(dShaftX, dShaftY) / unitScale;

  float starCov = fillw(dStar, max(armW * 1.4 / unitScale, 0.036));
  float flatShaftLen = shaftLen * (0.42 + 0.46 * surge);
  float dFlatShaft = max(abs(slantX) - mix(winB.x * 0.78, winB.x * 0.96, clamp(down / max(flatShaftLen, 0.05), 0.0, 1.0)), max(-down, down - flatShaftLen)) / unitScale;
  float flatShaftCov = fillw(dFlatShaft, max(winB.x * 0.45 / unitScale, 0.038)) * step(0.24, surge);

  float starGlow = soft * (0.22 + 0.56 * surge) * halo(max(dStar, 0.0), max(starR * 0.28 / unitScale, 0.02));
  float softShaftA = soft * (1.0 - shaftFrac) * smoothstep(0.0, 0.14, shaftFrac) * fillw(dShaft, max(winB.x * 0.55 / unitScale, 0.045)) * (0.24 + 0.62 * surge);

  float softA = clamp(max(max(starCov * (0.42 + 0.58 * surge), starGlow), softShaftA), 0.0, 0.92);
  float flatA = max(starCov * step(0.10, surge), flatShaftCov);
  float a = mix(flatA, softA, soft);

  float coreMask = 1.0 - smoothstep(0.0, starR * 0.42, length(g));
  float inShaft = smoothstep(-0.02, 0.06, down);
  vec3 col = mix(c0, c2, inShaft * 0.22);
  col = mix(col, c1, coreMask * (0.34 + 0.56 * surge) * (1.0 - inShaft * 0.82));
  // Keep light sparkles crisp and un-inked; lightly ink only the solid sill light wedge in flat themes.
  col = mix(col, inked(col, dFlatShaft * 1.9), inShaft * (1.0 - soft));

  return vec4(col, a);
}`,
});
