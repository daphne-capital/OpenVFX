// Shapes for energy.overload: a pressurized turbulent reactor core that swells and shifts hotter
// with heat, and a segmented warning ring with outer gauge ticks that pulses and rotates around it.
//
// All periodic motion reads U (0..1 per layer period) in whole-cycle steps, never T or SEED, so
// loops close with no seam. Flat themes pass solid: 1 for opaque inked shapes with no dithering.
import { defineShape } from '../core/define.ts';

export const overloadCore = defineShape({
  name: 'overload-core',
  about:
    'A pressurized glowing reactor core: c0 main plasma body, c1 outer containment crust and turbulent veins, ' +
    'c2 hot nucleus and plasma filaments that expand as heat rises from 0 to 1. Leave room outside radius for the halo.',
  params: {
    /** Core radius as a fraction of the quad half-size; keep <= 0.60 so the outer halo clears the quad border. */
    radius: 0.56,
    /** Live heat 0..1: expands the hot c2 centre, brightens plasma turbulence and increases surface churn. */
    heat: 0.9,
    /** Pulse beat 0..1 from the effect: intensifies the inner glow and subtle pressurized swell. */
    pulse: 0.5,
    /** Whole turns of plasma swirl per period. Rounded so the loop stays seamless. */
    spin: 1,
    /** Constant per-play angle offset, in turns. */
    phase: 0,
    /** 1 for flat themes (opaque banded core, no soft halo or dithering); 0 for soft glowing themes. */
    solid: 0,
    /** 1 keeps the core colours; toward 0 shifts everything toward c2 for a white-hot release spike. */
    tone: 1,
  },
  glsl: `
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float H = clamp(p_heat, 0.0, 1.0);
  float R = max(p_radius, 0.001);
  float len = length(uv);
  float ang = atan(uv.y, uv.x);
  float rot = TURN * (floor(p_spin + 0.5) * U + p_phase);

  // Two counter-turning domain-warped plasma fields: turbulent boiling orb without rigid polygon corners.
  vec2 pA = rot2(rot) * (uv / R);
  vec2 pB = rot2(-rot) * (uv / R);
  float nA = fbm(pA * 2.5 + vec2(3.1, 1.7));
  float nB = fbm(pB * 3.4 + vec2(nA * 1.4, -nA * 1.2) + vec2(5.3, 2.9));
  float churn = clamp(0.55 * nA + 0.45 * nB, 0.0, 1.0);
  float ripple = 0.5 * cos(3.0 * (ang - rot) + 2.2 * nA) + 0.5 * cos(7.0 * (ang + rot) - 2.6 * nB);

  // Subtle pressurized surface ripple: stays unmistakably spherical while visibly straining at high heat.
  float bulge = R * (0.024 + 0.042 * H) * ripple * (0.65 + 0.35 * p_pulse);
  float d = len - (R + bulge);
  float body = fill(d);

  // Three crisp radial-turbulent zones: c1 outer crust & boiling veins, c0 plasma body, c2 expanding hot nucleus.
  float r = len / R;
  float bandSoft = mix(0.24, max(PIXEL * 1.5, 0.04), S);
  float coreRad = mix(0.22, 0.56, H) + 0.06 * p_pulse;
  float flareReach = mix(0.14, 0.34, H) * smoothstep(0.38, 0.85, churn);
  float hotMask = 1.0 - smoothstep(coreRad - bandSoft * 0.5, coreRad + bandSoft, r - flareReach);

  float crustStart = mix(0.56, 0.67, H);
  float crustMask = smoothstep(crustStart - bandSoft * 0.5, crustStart + bandSoft * 0.75, r + 0.22 * (nB - 0.5));
  float veinMask = smoothstep(0.58, 0.84, abs(nA - nB) * 2.4 + 0.28 * nB) * smoothstep(0.28, 0.78, r);

  vec3 col = mix(c0, c1, clamp(max(crustMask * 0.95, veinMask * 0.65), 0.0, 1.0));
  col = mix(col, c2, clamp(hotMask * (0.72 + 0.28 * H), 0.0, 1.0));
  col *= mix(0.86 + 0.28 * churn, 0.9 + 0.18 * step(0.5, churn), S);
  col = mix(c2, col, clamp(p_tone, 0.0, 1.0));

  // Soft outer corona on glowing themes only, strictly 0 before the quad border so it never clips.
  float outerMask = 1.0 - smoothstep(0.84, 0.96, len);
  float haloA = (1.0 - S) * EDGE * (0.48 + 0.34 * H + 0.18 * p_pulse) * halo(max(d, 0.0), 0.22) * outerMask;
  float a = max(body, haloA);
  vec3 haloC = mix(c0, c1, 0.35);
  vec3 finalRgb = mix(haloC, inked(col, d), body);
  return vec4(finalRgb, a);
}`,
});

export const warningRing = defineShape({
  name: 'warning-ring',
  about:
    'A segmented pulsing hazard ring with outer gauge ticks: c0 main segments, c1 outer ticks and contrast trim, ' +
    'c2 bright pulse centre. Leave room outside radius for pulse swell and glow.',
  params: {
    /** Ring radius as a fraction of the quad half-size; keep <= 0.74 so ticks and glow clear the quad border. */
    radius: 0.7,
    /** Ring band thickness in quad units. Flat themes thin this input as the layer fades. */
    width: 0.072,
    /** Number of hazard segments around the ring. Rounded to a whole number. */
    segments: 6,
    /** Share of each pitch left open as a gap between segments (0.10..0.55). */
    gap: 0.26,
    /** Pulse beat 0..1: brightens segment centres and strengthens the outer halo. */
    pulse: 0.5,
    /** Whole segments turned per period. Rounded so the loop closes with no seam. */
    turn: 1,
    /** Constant per-play angle offset, in turns. */
    phase: 0,
    /** 1 for flat themes (opaque inked segments, no dithering); 0 for soft glowing themes. */
    solid: 0,
  },
  glsl: `
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float segs = max(2.0, floor(p_segments + 0.5));
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float halfW = p_width * 0.5;
  float ringOn = step(mix(1e-4, 0.75 * px, S), halfW);
  float w = max(halfW, 0.75 * PIXEL * S);

  float len = length(uv);
  float ang = atan(uv.y, uv.x);
  float rot = TURN * (p_phase + (floor(p_turn + 0.5) / segs) * U);
  float cell = abs(fract(((ang - rot) / TURN) * segs) - 0.5) * 2.0;

  // Smooth polar-box SDF for each arc segment.
  float segSpan = 1.0 - clamp(p_gap, 0.1, 0.55);
  float arcScale = (3.14159265 / segs) * max(len, 0.15);
  float dRad = abs(len - p_radius) - w;
  float dAng = (cell - segSpan) * arcScale;
  vec2 q = vec2(dRad, dAng);
  float dSeg = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);

  // Outer warning gauge tick centred on each segment for a crisp danger-meter silhouette.
  float dTickRad = abs(len - (p_radius + w * 1.1)) - w * 0.58;
  float dTickAng = (cell - 0.2) * arcScale;
  vec2 qt = vec2(dTickRad, dTickAng);
  float dTick = length(max(qt, 0.0)) + min(max(qt.x, qt.y), 0.0);

  float d = min(dSeg, dTick);
  float inTick = step(dTick, dSeg);
  float centerHot = 1.0 - smoothstep(0.0, segSpan * 0.72, cell);
  float outerRim = smoothstep(p_radius + w * 0.15, p_radius + w * 0.9, len);

  // Main segments in c0 (accent), outer ticks/edge in c1 (secondary), pulse highlight in c2 (primary).
  vec3 segC = mix(c0, c2, 0.42 * p_pulse * centerHot);
  segC = mix(segC, c1, max(inTick * 0.85, outerRim * 0.35));

  float outerMask = 1.0 - smoothstep(0.88, 0.97, len);
  float bodyA = fill(d) * ringOn;
  float haloA = (1.0 - S) * EDGE * (0.38 + 0.42 * p_pulse) * halo(max(d, 0.0), p_width * 1.15 + 0.022) * outerMask * ringOn;
  float a = max(bodyA, haloA);
  float inkD = d * max(1.0, 0.11 / max(w, 1e-4));
  vec3 finalRgb = mix(c0, inked(segC, inkD), bodyA);
  return vec4(finalRgb, a);
}`,
});
