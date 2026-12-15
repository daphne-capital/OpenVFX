// Shapes for fire.fire-juggler-torch-arc: market-square cobblestone pitch, grainy chalk ring catching lamplight,
// and a sculpted burning juggler torch flame tip riding the ring perimeter.
import { defineShape } from '../core/define.ts';

/**
 * Circular market-square cobblestone pitch medallion with concentric stone blocks, mortar grain,
 * and a moving pool of warm torch lamplight sliding around the edge.
 * c0: cobble stone base (secondary); c1: warm sweeping torch lamplight (primary); c2: lit stone bevel facets (accent).
 */
export const cobblePitch = defineShape({
  name: 'cobble-pitch',
  about:
    'A circular market-square cobblestone disc lit by a moving torch lamplight pool: c0 cobbles, c1 warm lamplight, c2 stone rim facets.',
  params: {
    /** Progress of the pacing torch around the ring (0..1 -> 0..2pi). */
    sweep: 0.5,
    /** Warm lamplight intensity (0.3..1.8). */
    glow: 1,
    /** Cobblestone mortar contrast & grain depth (0.2..2.0). */
    grain: 1,
    /** Constant per-play angle offset (0..1). */
    phase: 0,
    /** Solid open/close scale (0..1). */
    open: 1,
    /** 1 for flat/opaque styles (fx.look.solid > 0), 0 for soft translucent glow. */
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float op = clamp(p_open, 0.0, 1.0);
  if (op <= mix(0.02, 0.16, S)) return vec4(0.0);

  vec2 p = uv / max(op, 0.05);
  float r = length(p);
  float d = (r - 0.86) * op;
  float body = fill(d);

  float gr = clamp(p_grain, 0.2, 2.0);
  float ph = fract(p_phase);
  float ang = atan(p.y, p.x);

  // Concentric radial cobblestone ring courses with staggered joints.
  float ringIdx = floor(r * 5.5);
  float ringF = abs(fract(r * 5.5) - 0.5) * 2.0;
  float stonesPerRing = max(6.0, ringIdx * 5.0 + 4.0);
  float aShift = mod(ringIdx, 2.0) * 0.5 + ph;
  float stoneF = abs(fract((ang / TURN + 0.5) * stonesPerRing + aShift) - 0.5) * 2.0;
  float mortar = max(smoothstep(0.76, 0.96, ringF), smoothstep(0.78, 0.96, stoneF));
  float stoneId = fract(sin(ringIdx * 19.3 + floor((ang / TURN + 0.5) * stonesPerRing + aShift) * 7.1) * 437.5);

  // Moving warm torch lamplight pool centered on the pacing edge tip.
  float tipA = (p_sweep + ph) * TURN;
  vec2 tipPos = 0.74 * vec2(cos(tipA), sin(tipA));
  float lampDist = length(p - tipPos);
  float lampPool = exp(-lampDist * lampDist * 2.2) * clamp(p_glow, 0.3, 1.8);
  // Subtle ambient warm pool across center once pitch is marked.
  float centerWarm = exp(-r * r * 1.8) * 0.28 * clamp(p_glow, 0.3, 1.8);

  // Shade cobbles in c0 (secondary), with distinct c2 (accent) outer curb ring & sunlit stone facets, and c1 (primary) warm lamplight.
  float shade = 0.78 + 0.22 * stoneId - 0.36 * mortar * clamp(gr * 0.65, 0.15, 1.0);
  vec3 stoneCol = c0 * clamp(shade, 0.35, 1.05);
  float bevel = (1.0 - mortar) * smoothstep(0.42, 0.84, stoneId) * clamp(gr * 0.65, 0.25, 0.95);
  float outerCurb = (1.0 - smoothstep(0.0, 0.13, abs(r - 0.80))) * (1.0 - 0.4 * mortar);
  stoneCol = mix(stoneCol, c2, clamp(bevel * 0.68 + outerCurb * 0.72, 0.0, 1.0));
  stoneCol = mix(stoneCol, c1, clamp((lampPool * 0.62 + centerWarm) * (1.0 - 0.45 * mortar), 0.0, 0.85));

  float boxMask = 1.0 - smoothstep(0.86, 0.99, r);
  float haloA = (1.0 - S) * EDGE * 0.30 * halo(max(d, 0.0), 0.14) * boxMask * op;
  float cover = max(body, haloA);
  vec3 bodyInked = inked(stoneCol, d);
  vec3 finalRgb = mix(c2, bodyInked, clamp(body / max(cover, 1e-4), 0.0, 1.0));
  return vec4(finalRgb, cover);
}`,
});

/**
 * Rough grainy chalk ring progressively traced around the cobblestone pitch perimeter (p_sweep 0..1).
 * Freshly drawn chalk catches warm lamplight (c1 core + c0 primary) near the tip, then settles cooler (c2 accent).
 * c0: lit fresh chalk stroke (primary); c1: peak lamplight catch (core); c2: settled cool chalk & stance ticks (accent).
 */
export const chalkPitchRing = defineShape({
  name: 'chalk-pitch-ring',
  about:
    'A grainy chalk ring drawn progressively across cobbles, flaring warm at the fresh tip before settling: c0 fresh chalk, c1 lamplight catch, c2 settled chalk.',
  params: {
    /** Progress around the circle 0..1 (draws from 0 to 2pi). */
    sweep: 1,
    /** Chalk ring radius in uv units. */
    radius: 0.78,
    /** Chalk stroke thickness in uv units, thinning cleanly to 0 on exit. */
    width: 0.08,
    /** Lamplight flare strength on fresh chalk (0.3..1.8). */
    glow: 1,
    /** Rough chalk-on-cobble grain skips (0.2..2.0). */
    grain: 1,
    /** Constant per-play start angle offset (0..1). */
    phase: 0,
    /** 1 for flat/opaque styles (fx.look.solid > 0), 0 for soft translucent glow. */
    solid: 0,
  },
  thin: 'width',
  glsl: `vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float w = max(p_width, 0.0);
  float sw = clamp(p_sweep, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float minW = mix(0.005, max(0.032, 0.85 * px), S);
  if (w <= minW || sw <= 0.01) return vec4(0.0);

  float r = length(uv);
  float rad = clamp(p_radius, 0.3, 0.86);
  float ph = fract(p_phase);
  float gr = clamp(p_grain, 0.2, 2.0);

  // Normalized angle progress 0..1 from the drawing start angle.
  float rawA = atan(uv.y, uv.x) / TURN - ph;
  float arcPos = fract(rawA);
  // Mask to drawn arc [0..sw]; once sw >= 0.995 the full ring is complete!
  float drawn = sw >= 0.995 ? 1.0 : step(arcPos, sw);
  if (drawn < 0.5) return vec4(0.0);

  // Subtle hand-drawn chalk wobble & cobblestone grain thickness variation along the ring.
  float chalkWobble = 0.016 * clamp(gr, 0.2, 1.8) * (sin(arcPos * TURN * 9.0 + ph * 9.0) + 0.5 * cos(arcPos * TURN * 19.0));
  float grainSkip = 0.5 + 0.5 * sin(arcPos * TURN * 27.0 + r * 32.0);
  float localW = w * (0.72 + 0.36 * mix(1.0, grainSkip, clamp(gr * 0.48, 0.0, 0.85)));

  // Main outer chalk line + faint inner helper ring + radial stance hash marks every 45 deg.
  float dMain = abs(r - (rad + chalkWobble)) - localW * 0.5;
  float dInner = abs(r - (rad - 0.11 + chalkWobble * 0.6)) - localW * 0.28;
  float tickA = abs(fract(arcPos * 8.0 + 0.5) - 0.5) * (rad * TURN / 8.0);
  float dTick = max(tickA - localW * 0.26, abs(r - (rad - 0.05)) - 0.065);
  float d = min(dMain, min(dInner, dTick));

  float body = fill(d);

  // Freshness behind the sweeping drawing tip: 1 right at tip, decays quickly so completed line settles cool!
  float behindTip = sw >= 0.995 ? 0.18 : clamp(1.0 - (sw - arcPos) / 0.26, 0.0, 1.0);
  float freshLit = behindTip * clamp(p_glow, 0.3, 1.8);

  // Settled chalk is c2 (accent); freshly drawn lamplight catch flares c0 (primary) -> c1 (core)!
  vec3 col = mix(c2, c0, clamp(freshLit * 0.82, 0.0, 1.0));
  col = mix(col, c1, mix(clamp(freshLit * freshLit * 0.82, 0.0, 1.0), step(0.45, freshLit) * 0.9, S));

  float boxMask = 1.0 - smoothstep(0.86, 0.99, r);
  float haloA = (1.0 - S) * EDGE * (0.38 + 0.42 * clamp(freshLit, 0.0, 1.4)) * halo(max(d, 0.0), w * 1.6 + 0.06) * boxMask;
  float cover = max(body, haloA);
  float inkD = d * max(1.0, 0.11 / max(localW, 0.02));
  vec3 bodyInked = inked(col, inkD);
  vec3 finalRgb = mix(col, bodyInked, clamp(body / max(cover, 1e-4), 0.0, 1.0));
  return vec4(finalRgb, cover);
}`,
});

/**
 * Compact sculpted burning juggler torch flame tip riding the leading edge of the chalk pitch ring.
 * c0: flame body (primary); c1: hot wick core (core); c2: outer dancing flame tongue (accent).
 */
export const jugglerTorchFlame = defineShape({
  name: 'juggler-torch-flame',
  about:
    'A compact dancing torch flame tip riding the juggler pacing path: c0 flame body, c1 hot core, c2 flame tip.',
  params: {
    /** Flame open/close scale (0..1). */
    open: 1,
    /** Flicker phase 0..1. */
    flicker: 0,
    /** 1 for flat/opaque styles (fx.look.solid > 0), 0 for soft translucent glow. */
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float op = clamp(p_open, 0.0, 1.0);
  if (op <= mix(0.02, 0.16, S)) return vec4(0.0);

  vec2 p = uv / max(op, 0.05);
  float sway = 0.12 * sin(p.y * 5.0 - p_flicker * 18.849556) * smoothstep(-0.3, 0.6, p.y);
  vec2 q = p - vec2(sway, 0.05);
  // Teardrop flame silhouette: plump rounded base narrowing to a pointed dancing tip upward.
  float taper = 1.0 + 1.15 * clamp((q.y + 0.25) / 0.85, 0.0, 1.0);
  float d = (length(vec2(q.x * taper, q.y * 0.88)) - 0.50) * op;
  float body = fill(d);

  float coreMask = 1.0 - smoothstep(0.05, mix(0.42, 0.30, S), length(q - vec2(0.0, -0.14)));
  float tipMask = smoothstep(0.05, 0.55, q.y);
  vec3 col = mix(c0, c2, clamp(tipMask * 0.72, 0.0, 1.0));
  col = mix(col, c1, mix(coreMask * 0.92, step(0.42, coreMask) * 0.95, S));

  float boxMask = 1.0 - smoothstep(0.84, 0.99, length(uv));
  float haloA = (1.0 - S) * EDGE * 0.72 * halo(max(d, 0.0), 0.26) * boxMask * op;
  float cover = max(body, haloA);
  vec3 bodyInked = inked(col, d * 1.15);
  vec3 finalRgb = mix(c1, bodyInked, clamp(body / max(cover, 1e-4), 0.0, 1.0));
  return vec4(finalRgb, cover);
}`,
});
