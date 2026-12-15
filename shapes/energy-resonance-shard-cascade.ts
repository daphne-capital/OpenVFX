// Custom shapes for energy.resonance-shard-cascade: a horned bronze tuning anvil whose crown flares on impact,
// a descending smith's forging hammer, a faceted strike-contact star flash, and concentric acoustic tuning wave arcs.
// Every shader uses only c0/c1/c2 for colour, keeps generous quad margins against clipping, avoids flat-theme alpha
// smudging, and converts cleanly to WGSL.
import { defineShape } from '../core/define.ts';

export const tuningAnvilBlock = defineShape({
  name: 'tuning-anvil-block',
  about: 'A horned tuning anvil with a flat striking crown, pointed bick horn, flared waist and glowing acoustic rune groove.',
  params: {
    /** Impact heat & crown glow intensity (0..1.8). */
    heat: 1.0,
    /** Reveal / exit scale (animate to 0 at end for clean flat-theme exit). */
    open: 1.0,
    /** Per-play random phase in 0..1. */
    phase: 0.0,
  },
  glsl: `
float sdBox2(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}
vec4 shape(vec2 uv) {
  float sc = max(p_open, 0.0);
  vec2 p = uv / max(sc, 0.05);

  // Classic horned blacksmith tuning anvil silhouette centered cleanly inside [-0.74, 0.74].
  // 1. Flat striking table / crown (+x heel to center).
  float dFace = sdBox2(p - vec2(0.08, 0.22), vec2(0.43, 0.145));
  // 2. Tapered pointed bick horn jutting left (-x) from the crown.
  float hornT = clamp((-p.x - 0.18) / 0.54, 0.0, 1.0);
  float hornH = mix(0.14, 0.02, hornT);
  float hornY = mix(0.22, 0.295, hornT);
  float dHorn = max(max(-p.x - 0.73, p.x + 0.18), abs(p.y - hornY) - hornH);
  // 3. Narrowed resonant waist column.
  float waistCurve = 0.06 * cos(clamp((p.y + 0.16) / 0.28, -1.0, 1.0) * 1.5707963);
  float dWaist = sdBox2(p - vec2(0.02, -0.06), vec2(0.25 - waistCurve, 0.20));
  // 4. Broad stepped forge base foot.
  float dFoot = sdBox2(p - vec2(0.02, -0.34), vec2(0.45, 0.115));

  float dAnvil = min(min(dFace, dHorn), min(dWaist, dFoot)) * sc;

  // Carved tuning-fork acoustic sigil running across the anvil waist & face that blazes when struck.
  float dForkStem = max(abs(p.x - 0.04) - 0.038, abs(p.y + 0.12) - 0.11);
  float dForkTines = max(abs(abs(p.x - 0.04) - 0.11) - 0.032, abs(p.y - 0.08) - 0.10);
  float dForkBar = max(abs(p.y + 0.02) - 0.032, abs(p.x - 0.04) - 0.13);
  float dGroove = min(dForkStem, min(dForkTines, dForkBar)) * sc;

  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float vis = step(0.65 * px, 0.14 * sc);

  float bodyA = fillw(dAnvil, 0.16) * vis;
  float grooveA = fillw(dGroove, 0.15) * bodyA;
  float edgeGuard = (1.0 - smoothstep(0.78, 0.96, abs(uv.x))) * (1.0 - smoothstep(0.76, 0.96, abs(uv.y)));
  float heatK = clamp(p_heat, 0.0, 1.8);
  float haloA = EDGE * (0.30 + 0.30 * clamp(heatK, 0.0, 1.2)) * halo(max(dAnvil, 0.0), 0.10) * vis * edgeGuard;
  float a = max(bodyA, haloA);

  // Hot strike glow centered on the top striking crown (0.04, 0.35), pulsing softly with harmonic ring.
  float ringPulse = 0.85 + 0.15 * sin(U * 18.0 + p_phase * 6.2831853);
  float hotSpot = exp(-pow(length((p - vec2(0.04, 0.35)) * vec2(1.3, 2.0)), 2.0) * 3.4);
  float crownSheen = smoothstep(0.13, 0.36, p.y);

  // Three-role forge metal palette: c1 heavy shadowed bronze body, c0 sunlit upper crown bevel, c2 blazing impact heat & rune.
  vec3 col = mix(c1, c0, clamp(0.24 + 0.56 * crownSheen, 0.0, 0.92));
  col = mix(col, c2, clamp((hotSpot * 0.90 + grooveA * 0.88) * heatK * ringPulse, 0.0, 0.96));
  vec3 finalRgb = mix(c2, inked(col, dAnvil), clamp(bodyA / max(a, 1e-4), 0.0, 1.0));
  return vec4(finalRgb, a);
}`,
});

export const forgingHammerHead = defineShape({
  name: 'forging-hammer-head',
  about: 'A smiths forging hammer head and tapered wooden haft swinging down onto the tuning anvil.',
  params: {
    /** Impact rim glow intensity (0..1.8). */
    heat: 1.0,
    /** Reveal / exit scale (animate to 0 at end for clean flat-theme exit). */
    open: 1.0,
  },
  glsl: `
float sdBoxH(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}
vec4 shape(vec2 uv) {
  float sc = max(p_open, 0.0);
  vec2 p = uv / max(sc, 0.05);

  // Tapered hammer handle extending upper-left (-x, +y) from the iron head at (+0.18, -0.06).
  vec2 ha = vec2(-0.68, 0.14);
  vec2 hb = vec2(0.16, -0.02);
  vec2 pa = p - ha;
  vec2 ba = hb - ha;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-4), 0.0, 1.0);
  float dHaft = length(pa - ba * h) - mix(0.058, 0.042, h);

  // Heavy bevelled cross-peen forging hammer head oriented vertically to strike downward (-y).
  vec2 hp = p - vec2(0.22, -0.04);
  float dHead = sdBoxH(hp, vec2(0.16, 0.25)) - 0.03;
  // Striking lower face bevel plate.
  float dFace = sdBoxH(hp - vec2(0.0, -0.23), vec2(0.18, 0.06)) - 0.015;

  float dHammer = min(min(dHaft, dHead), dFace) * sc;
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float vis = step(0.60 * px, 0.06 * sc);

  float bodyA = fillw(dHammer, 0.15) * vis;
  float headMask = fillw(min(dHead, dFace) * sc, 0.15) * bodyA;
  float faceMask = fillw(dFace * sc, 0.15) * bodyA;

  float edgeGuard = (1.0 - smoothstep(0.78, 0.96, abs(uv.x))) * (1.0 - smoothstep(0.76, 0.96, abs(uv.y)));
  float haloA = EDGE * 0.45 * halo(max(dHammer, 0.0), 0.09) * vis * edgeGuard;
  float a = max(bodyA, haloA);

  vec3 col = mix(c1, c0, clamp(0.32 + 0.45 * headMask + 0.25 * (1.0 - h), 0.0, 0.92));
  col = mix(col, c2, clamp(faceMask * (0.48 + 0.45 * clamp(p_heat, 0.0, 1.5)), 0.0, 0.95));
  vec3 finalRgb = mix(c0, inked(col, dHammer), clamp(bodyA / max(a, 1e-4), 0.0, 1.0));
  return vec4(finalRgb, a);
}`,
});

export const anvilStrikeStar = defineShape({
  name: 'anvil-strike-star',
  about: 'A sharp faceted star-burst flash erupting at the moment the forging hammer strikes the tuning anvil.',
  params: {
    /** Burst reach scale (0..1; animate to 0 at end). */
    open: 1.0,
    /** Per-play random rotation offset in 0..1. */
    phase: 0.0,
  },
  glsl: `
vec4 shape(vec2 uv) {
  float sc = max(p_open, 0.0);
  vec2 p = rot2(p_phase * 0.8) * uv;
  float r = length(p);
  float ang = atan(p.y, p.x);

  // Crisp 6-pointed acoustic forge flash star + bright central diamond core.
  float ray = pow(abs(cos(ang * 3.0)), 3.2) * 0.56 + pow(abs(sin(ang * 3.0)), 4.0) * 0.26;
  float starRad = (0.14 + ray) * sc;
  float dStar = r - starRad;
  float dCore = r - 0.16 * sc;

  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float vis = step(0.65 * px, 0.16 * sc);

  float starA = fillw(dStar, 0.16) * vis;
  float coreA = fillw(dCore, 0.16) * vis;
  float edgeGuard = (1.0 - smoothstep(0.76, 0.96, abs(uv.x))) * (1.0 - smoothstep(0.76, 0.96, abs(uv.y)));
  float haloA = EDGE * 0.65 * halo(max(dStar, 0.0), 0.12) * vis * edgeGuard;
  float a = max(starA, haloA);

  vec3 col = mix(c0, c2, clamp(1.0 - r / max(starRad, 0.05), 0.0, 1.0));
  col = mix(col, c1, clamp(smoothstep(0.35, 0.85, r / max(starRad, 0.05)) * 0.55, 0.0, 0.6));
  col = mix(col, c2, clamp(coreA * 0.85, 0.0, 0.95));
  vec3 finalRgb = mix(c2, inked(col, dStar), clamp(starA / max(a, 1e-4), 0.0, 1.0));
  return vec4(finalRgb, a);
}`,
});

export const tuningWaveFan = defineShape({
  name: 'tuning-wave-fan',
  about: 'Concentric harmonic sound-wave arcs radiating purely upward and outward from the struck tuning anvil crown.',
  params: {
    /** Ring thickness & prominence (0..1.8). */
    strength: 1.0,
    /** Envelope scale (0..1; drops to 0 cleanly at end). */
    open: 1.0,
    /** Per-play random phase in 0..1. */
    phase: 0.0,
  },
  glsl: `
vec4 shape(vec2 uv) {
  float k = clamp(p_strength, 0.0, 1.8) * clamp(p_open, 0.0, 1.0);
  // Origin anchored near bottom-center so the expanding acoustic fan blooms proudly upward off the anvil face.
  vec2 p = uv - vec2(0.0, -0.44);
  float r = length(p);
  float ang = atan(p.y, p.x);

  float flatMask = step(EDGE, 0.2);
  float flatBoost = 1.0 + 0.32 * flatMask;

  // Smoothly tapered upper fan (p.y >= 0) so arc ends taper into graceful crescent tips with zero flat horizontal cut.
  float fanTaper = smoothstep(-0.02, 0.28, p.y);
  float nodeMod1 = smoothstep(-0.48, 0.06, sin(ang * 5.0 + U * 2.8 + p_phase * 6.2831853));
  float nodeMod2 = smoothstep(-0.42, 0.10, cos(ang * 4.0 - U * 2.4 + p_phase * 6.2831853));

  // Two expanding upper-hemisphere harmonic tuning arcs cleanly inside quad bounds.
  float r1 = 0.26 + 0.56 * U;
  float r2 = 0.14 + 0.42 * U;
  float w1 = (0.032 + 0.020 * k) * flatBoost * (1.0 - 0.44 * U) * clamp(p_open, 0.0, 1.0) * fanTaper;
  float w2 = (0.026 + 0.016 * k) * flatBoost * (1.0 - 0.36 * U) * clamp(p_open, 0.0, 1.0) * fanTaper;

  float dR1 = abs(r - r1) - w1;
  float dR2 = abs(r - r2) - w2;

  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float vis1 = step(0.95 * px, w1);
  float vis2 = step(0.95 * px, w2);

  float a1 = fillw(dR1, 0.16) * vis1 * step(0.24, nodeMod1);
  float a2 = fillw(dR2, 0.16) * vis2 * step(0.22, nodeMod2);
  float bodyA = max(a1, a2);

  float edgeGuard = (1.0 - smoothstep(0.76, 0.96, abs(uv.x))) * (1.0 - smoothstep(0.76, 0.96, abs(uv.y)));
  float haloA = EDGE * 0.56 * halo(max(min(dR1, dR2), 0.0), 0.09) * max(vis1, vis2) * fanTaper * edgeGuard;
  float a = max(bodyA, haloA);

  vec3 col = mix(c1, c0, clamp(a2 * 0.8 + 0.25, 0.0, 1.0));
  col = mix(col, c2, clamp(a1 * 0.84, 0.0, 0.94));
  vec3 finalRgb = mix(c2, inked(col, min(dR1, dR2)), clamp(bodyA / max(a, 1e-4), 0.0, 1.0));
  return vec4(finalRgb, a);
}`,
});
