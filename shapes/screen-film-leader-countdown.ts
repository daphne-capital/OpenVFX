// Shapes for screen.film-leader-countdown: a classic 35mm cinema leader projection matte with a sweeping
// clock-wipe wedge, a crisp double concentric target ring with rotating reel arm, and a razor-sharpening
// centre crosshair. Every shape keeps generous inset margins inside its quad so nothing clips a quad border.
import { defineShape } from '../core/define.ts';

export const leaderMatte = defineShape({
  name: 'leader-matte',
  about:
    'A circular cinema projection leader field with subtle film grain, an SMPTE radial clock-wipe sector wedge ' +
    'and a bold outer gate frame bezel: base matte in c0, swept bright sector in c1, gate frame and sweep highlight in c2.',
  params: {
    /** Outer projection circle radius in uv space (<= 0.74). */
    radius: 0.72,
    /** Sweep arm angle in radians (rotates as the reel turns, then locks upright at PI/2). */
    sweepAngle: 1.5707963,
    /** Swept wedge visibility 0..1 (strong during reel spin, softens slightly on the still hold). */
    wedgeMix: 0.85,
    /** Overall scale 0..1 for crisp open/close without alpha ghosts in flat themes. */
    scale: 1,
  },
  thin: '',
  glsl: `
vec4 shape(vec2 uv) {
  float sc = clamp(p_scale, 0.0, 1.0);
  float minSc = EDGE < 0.2 ? 0.18 : 0.02;
  if (sc < minSc) return vec4(0.0);

  float R = p_radius * sc;
  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  float dDisc = r - R;

  // Classic SMPTE radar-wipe sector trailing behind the rotating sweep arm (clockwise sweep).
  float behind = mod(p_sweepAngle - ang + 6.2831853 * 4.0, 6.2831853);
  float wedgeArc = 1.0 - smoothstep(0.0, 2.5, behind);
  float wedgeLead = 1.0 - smoothstep(0.0, 0.45, behind);
  float inInner = 1.0 - smoothstep(R * 0.84, R * 0.88, r);

  // Bold outer projection gate bezel ring (gives accent c2 a clear structural presence in every theme).
  float bezelW = max(0.068 * sc, PIXEL * 1.5);
  float dBezel = abs(r - (R - bezelW * 0.5)) - bezelW * 0.5;
  float bezelCov = fillw(dBezel, 0.16);

  // Subtle projector lamp falloff + fine animated film grain (wrapped hash inputs for GPU precision).
  float lampFalloff = clamp(1.0 - 0.44 * (r / max(R, 0.05)) * (r / max(R, 0.05)), 0.42, 1.0);
  float grain = hash21(floor(uv * 32.0) + vec2(floor(U * 18.0) * 3.1, PLAY * 19.0));
  float grainMod = EDGE > 0.2 ? (0.88 + 0.18 * grain) : 1.0;

  // Base projection matte in c0, swept clock-wipe wedge transitioning into c1 and bright c2 near the leading edge.
  vec3 baseCol = c0 * (0.48 + 0.34 * lampFalloff) * grainMod;
  float wAmt = clamp(p_wedgeMix, 0.0, 1.0) * inInner;
  vec3 wedgeCol = mix(c1, c2, 0.42 + 0.52 * wedgeLead);
  vec3 col = mix(baseCol, wedgeCol, wedgeArc * wAmt * (EDGE < 0.2 ? 0.84 : 0.70));
  col = mix(col, mix(c2, c1, 0.15), bezelCov);

  float discCov = fillw(dDisc, 0.20);
  float borderGuard = 1.0 - smoothstep(0.86, 0.96, max(abs(uv.x), abs(uv.y)));
  if (EDGE > 0.2) {
    float a = discCov * (0.44 + 0.44 * bezelCov + 0.28 * wedgeArc * wAmt) * borderGuard;
    return vec4(col, clamp(a, 0.0, 0.96));
  }
  return vec4(inked(col, dDisc), discCov * borderGuard);
}`,
});

export const leaderRing = defineShape({
  name: 'leader-ring',
  about:
    'Double concentric cinema leader target rings with a spinning radial clock-wipe arm and 12 calibration ticks: ' +
    'main target rings in c0, hot centre stroke and lock flash in c1, clock-wipe arm and ticks in c2.',
  params: {
    /** Outer target ring radius in uv space (<= 0.70). */
    radius: 0.64,
    /** Ring half-width in uv space. */
    thickness: 0.045,
    /** Current sweep arm angle in radians. */
    sweepAngle: 1.5707963,
    /** Projector lamp glow strength, 0.3..1.8. */
    glowAmt: 1,
    /** Steadying / lock highlight pulse, 0..1. */
    lockPulse: 0,
    /** Overall scale 0..1. */
    scale: 1,
  },
  thin: '',
  glsl: `
float lrCap(vec2 p, vec2 a, vec2 b, float r) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h) - r;
}

vec4 shape(vec2 uv) {
  float sc = clamp(p_scale, 0.0, 1.0);
  float minSc = EDGE < 0.2 ? 0.18 : 0.02;
  if (sc < minSc) return vec4(0.0);

  float R = p_radius * sc;
  float r = length(uv);
  float ang = atan(uv.y, uv.x);

  // Double Academy cinema leader concentric rings (outer main ring + inner guide ring at 0.74 R).
  float tw = max(p_thickness * sc, PIXEL * 1.0);
  float dOuter = abs(r - R) - tw * 0.48;
  float dInner = abs(r - R * 0.74) - max(tw * 0.30, PIXEL * 0.85);
  float dRings = min(dOuter, dInner);

  // 12 precision dial ticks sitting between the inner and outer leader rings.
  float stepA = 6.2831853 / 12.0;
  float idx = floor(ang / stepA + 0.5);
  float tickA = idx * stepA;
  float dA = abs(ang - tickA);
  dA = min(dA, 6.2831853 - dA);
  float isCard = step(0.5, cos(idx * 1.5707963) * cos(idx * 1.5707963));
  float tickHalfW = max((0.011 + 0.007 * isCard) * sc, PIXEL * 0.85);
  float dTick = max(dA * max(r, 0.1) - tickHalfW, abs(r - R * 0.87) - R * 0.10);

  // Spinning radial clock-wipe arm from centre hub out to the outer ring rim.
  vec2 armDir = vec2(cos(p_sweepAngle), sin(p_sweepAngle));
  float armW = max(tw * 0.40, PIXEL * 0.95);
  float dArm = lrCap(uv, armDir * (R * 0.14), armDir * (R * 1.03), armW);
  float dHub = abs(r - R * 0.14) - max(tw * 0.32, PIXEL * 0.85);

  float borderGuard = 1.0 - smoothstep(0.84, 0.95, max(abs(uv.x), abs(uv.y)));
  // Keep detail edge softness tight (0.08) so rings & arm stay razor-crisp in neon as well as toon/pixel.
  float ringCov = fillw(dRings, 0.08) * borderGuard;
  float tickCov = fillw(dTick, 0.08) * borderGuard;
  float armCov = fillw(min(dArm, dHub), 0.08) * borderGuard;

  float lockP = clamp(p_lockPulse, 0.0, 1.2);
  float ringCenter = 1.0 - smoothstep(0.0, max(tw * 0.45, 0.005), abs(r - R));
  vec3 ringCol = mix(c0, c1, clamp(ringCenter * (0.40 + 0.48 * lockP) + lockP * 0.24, 0.0, 0.96));
  vec3 armCol = mix(c2, c1, clamp(0.24 + 0.50 * lockP, 0.0, 0.90));

  float shapeCov = max(max(ringCov, tickCov), armCov);
  vec3 col = mix(ringCol, armCol, clamp(max(armCov, tickCov * 0.90) / max(shapeCov, 0.001), 0.0, 1.0));

  // Refined projector-lamp halo around the rings on soft themes only (never washes out crisp lines).
  float gStr = clamp(p_glowAmt, 0.25, 2.0);
  float dAll = min(min(dRings, dTick), min(dArm, dHub));
  float haloR = (0.038 + 0.048 * gStr) * sc;
  float glowA = EDGE * 0.36 * min(gStr, 1.65) * halo(max(dAll, 0.0), max(haloR, 0.015)) * borderGuard;
  vec3 outCol = mix(mix(c0, c1, 0.45), col, clamp(shapeCov * 1.4, 0.0, 1.0));
  return vec4(outCol, clamp(max(shapeCov, glowA), 0.0, 1.0));
}`,
});

export const leaderCrosshair = defineShape({
  name: 'leader-crosshair',
  about:
    'A classic centre film-leader crosshair that begins slightly soft while turning and sharpens into razor-crisp ' +
    'calibration lines that lock still: bright core lines in c0, outer calibration ticks in c1, centre pinpoint in c2.',
  params: {
    /** Crosshair arm reach in uv space (<= 0.78). */
    reach: 0.76,
    /** Line half-width in uv space (narrows as the crosshair sharpens). */
    lineW: 0.02,
    /** Rotation offset in radians (turns slightly during startup, then locks to 0). */
    rot: 0,
    /** Sharpness 0 (soft startup) .. 1 (razor-sharp lock). */
    sharp: 1,
    /** Projector glow strength, 0.3..1.8. */
    glowAmt: 1,
    /** Overall scale 0..1. */
    scale: 1,
  },
  thin: '',
  glsl: `
vec4 shape(vec2 uv) {
  float sc = clamp(p_scale, 0.0, 1.0);
  float minSc = EDGE < 0.2 ? 0.18 : 0.02;
  if (sc < minSc) return vec4(0.0);

  vec2 q = rot2(p_rot) * uv;
  float reach = p_reach * sc;
  float sh = clamp(p_sharp, 0.0, 1.0);
  // Crosshair line narrows and sharpens cleanly from soft startup to razor-crisp lock.
  float w = max(p_lineW * sc * mix(1.75, 0.95, sh), PIXEL * 0.85);
  float gap = 0.085 * sc;

  float dH = max(abs(q.y) - w, max(abs(q.x) - reach, gap - abs(q.x)));
  float dV = max(abs(q.x) - w, max(abs(q.y) - reach, gap - abs(q.y)));
  float dCross = min(dH, dV);

  // Precision registration ticks halfway along each of the four crosshair arms.
  float tickPos = reach * 0.52;
  float tickW = max(w * 0.85, PIXEL * 0.85);
  float tickH = (0.058 + 0.022 * sh) * sc;
  float dTickH = max(abs(abs(q.x) - tickPos) - tickW, abs(q.y) - tickH);
  float dTickV = max(abs(abs(q.y) - tickPos) - tickW, abs(q.x) - tickH);
  float dTicks = min(dTickH, dTickV);

  float dDot = length(q) - max(w * 1.25, PIXEL * 0.9);

  float borderGuard = 1.0 - smoothstep(0.86, 0.96, max(abs(uv.x), abs(uv.y)));
  // Starts soft (0.34) while spinning up, sharpens to razor-fine (0.06) when locked steady.
  float softFactor = mix(0.34, 0.06, sh);
  float crossCov = fillw(dCross, softFactor) * borderGuard;
  float tickCov = fillw(dTicks, 0.07) * borderGuard;
  float dotCov = fillw(dDot, 0.08) * borderGuard;

  float bodyCov = max(max(crossCov, tickCov), dotCov);
  vec3 col = mix(c0, c1, clamp(tickCov * 0.92 / max(bodyCov, 0.001), 0.0, 1.0));
  col = mix(col, c2, clamp(dotCov * 0.85 / max(bodyCov, 0.001), 0.0, 1.0));

  float gStr = clamp(p_glowAmt, 0.25, 2.0);
  float dAll = min(min(dCross, dTicks), dDot);
  float haloR = (0.032 + 0.038 * gStr) * sc * mix(1.45, 0.80, sh);
  float glowA = EDGE * 0.34 * min(gStr, 1.65) * halo(max(dAll, 0.0), max(haloR, 0.015)) * borderGuard;
  vec3 outCol = mix(mix(c2, c0, 0.5), col, clamp(bodyCov * 1.4, 0.0, 1.0));
  return vec4(outCol, clamp(max(bodyCov, glowA), 0.0, 1.0));
}`,
});
