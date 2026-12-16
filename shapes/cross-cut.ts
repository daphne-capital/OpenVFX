// Cross slash shapes: a razor-tapered diagonal cut that sweeps across and retracts from its tips toward the centre,
// and an explosive crossing-point star flash aligned along the X diagonals.
import { defineShape } from '../core/define.ts';

export const slashCut = defineShape({
  name: 'slash-cut',
  about:
    'A single tapered diagonal slash along x in [-1, 1] with optional bow curvature: sweeps from lo to hi, then retracts ' +
    'from both tips toward the centre (lo -> 0, hi -> 0). c0 leading edge, c1 hot core spine, c2 trailing wake and aura.',
  params: {
    /** Left/start end along the cut in [-1, 0]. Animate -1 -> 0 to retract the tail tip into the centre. */
    lo: -0.92,
    /** Right/head end along the cut in [-1, 1]. Animate -0.9 -> 0.92 to sweep across, then 0.92 -> 0 to retract. */
    hi: 0.92,
    /** Peak half-thickness of the cut in uv.y units. */
    thick: 0.28,
    /** Subtle parabolic bow perpendicular to the cut (0 is straight). */
    curve: 0.12,
    /** Extra centre-crossing flare brightness 0..1 when the second cut meets the first. */
    flare: 0,
    /** 1 for flat themes (fx.look.solid > 0): opaque inked cel/pixel blade with no translucent ghost. */
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float S = clamp(p_solid, 0.0, 1.0);
  float span = p_hi - p_lo;
  if (span <= 0.02 || p_thick <= max(0.008, S * 0.75 * px)) return vec4(0.0);

  // Isotropic coordinates in uv.y units so fill(), stroke(), halo(), inked() and PIXEL share one metric.
  vec2 p = vec2(uv.x * ASPECT, uv.y);
  float xLo = p_lo * ASPECT;
  float xHi = p_hi * ASPECT;
  float sx = clamp(p.x, xLo, xHi);
  float t = (sx - xLo) / max(xHi - xLo, 1e-4); // 0 at tail end .. 1 at head end
  // Subtle crescent bow that straightens back into (0, 0) as the tips retract toward the centre.
  float uFull = clamp(sx / max(ASPECT, 1e-4), -1.0, 1.0);
  float bowScale = clamp(span / 1.76, 0.0, 1.0);
  float bow = p_curve * bowScale * (1.0 - uFull * uFull);
  float py = p.y - bow;

  // Razor-tapered slash profile: full across the middle, needle-sharp at both ends so tips retract cleanly.
  float env = sin(3.14159265 * t);
  float prof = pow(max(env, 0.0), 0.72);
  // Subtle central swell when the crossing flash fires.
  float centerBoost = exp(-uFull * uFull * 8.0) * 0.25 * p_flare;
  float localW = p_thick * prof * (1.0 + centerBoost);

  float dx = p.x - sx;
  float dist = length(vec2(dx, py)) - localW;
  float coreW = max(localW * (0.24 + 0.08 * p_flare), S * 0.55 * PIXEL * step(0.14, prof));
  float dCore = length(vec2(dx, py)) - coreW;

  float edgeFade = (1.0 - smoothstep(0.86, 1.0, abs(uv.x))) * (1.0 - smoothstep(0.84, 1.0, abs(uv.y)));
  float bodyA = fill(dist);
  float coreA = fillw(dCore, 0.4) * step(S * 0.5 * px, coreW);
  float haloA = (1.0 - S) * EDGE * (0.55 + 0.3 * p_flare) * halo(max(dist, 0.0), p_thick * 0.95 + 0.08) * edgeFade;

  // Two-tone blade: vivid c0 along the convex leading edge, rich c2 along the trailing wake, hot c1 spine.
  float leadSign = p_curve < 0.0 ? -1.0 : 1.0;
  float side = (py * leadSign) / max(localW, 0.02);
  float leadT = mix(smoothstep(-0.35, 0.35, side), smoothstep(-0.08, 0.08, side), S);
  vec3 fillCol = mix(c2, c0, leadT);
  float hotMix = clamp(coreA * (0.78 + 0.18 * p_flare) + exp(-uFull * uFull * 7.0) * 0.2 * p_flare * (1.0 - 0.5 * S), 0.0, 0.94);
  fillCol = mix(fillCol, c1, hotMix);
  vec3 bodyCol = inked(fillCol, dist * max(1.0, 0.14 / max(localW, 0.04)));

  float cover = max(bodyA * mix(0.94, 1.0, S), haloA);
  vec3 haloCol = mix(c2, c0, smoothstep(-0.45, 0.45, side));
  vec3 rgb = mix(haloCol, bodyCol, clamp(bodyA / max(cover, 1e-4), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});

export const crossFlash = defineShape({
  name: 'cross-flash',
  about:
    'A razor-sharp X-aligned star glint popping where two diagonal cuts meet, with secondary horizontal/vertical needles: ' +
    'c0 inner flare, c1 hot star core, c2 accent rays and halo. Animate reach 0 -> 1 -> 0 so flat themes shrink cleanly away.',
  params: {
    /** Extension 0..1 of the crossing star flash. 0 draws nothing. */
    reach: 1,
    /** Half-angle in radians of the X diagonals, so the main glint spikes align cleanly with both cuts. */
    angle: 0.72,
    /** 1 for flat themes (fx.look.solid > 0): crisp opaque star pop with no translucent halo. */
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float S = clamp(p_solid, 0.0, 1.0);
  float R = clamp(p_reach, 0.0, 1.0);
  if (R <= max(0.02, S * 1.4 * px)) return vec4(0.0);

  // Main razor needles aligned directly with the two crossing cuts (+angle and -angle).
  vec2 p1 = rot2(-p_angle) * uv;
  vec2 p2 = rot2(p_angle) * uv;
  float len = 0.92 * R;
  float wid = 0.105 * R;
  float d1 = (abs(p1.x) / max(len, 1e-4) + abs(p1.y) / max(wid, 1e-4) - 1.0) * wid;
  float d2 = (abs(p2.x) / max(len, 1e-4) + abs(p2.y) / max(wid, 1e-4) - 1.0) * wid;

  // Secondary crisp horizontal/vertical star glint so the impact crossing pops unmistakably past the X edges.
  float hLen = 0.72 * R;
  float hWid = 0.075 * R;
  float dH = (abs(uv.x) / max(hLen, 1e-4) + abs(uv.y) / max(hWid, 1e-4) - 1.0) * hWid;
  float dV = (abs(uv.y) / max(hLen * 0.85, 1e-4) + abs(uv.x) / max(hWid, 1e-4) - 1.0) * hWid;

  // Compact sharp diamond core at the exact intersection (avoids blocky square in pixel mode).
  float coreR = 0.17 * R;
  float dHub = (abs(uv.x) + abs(uv.y) - coreR) * 0.7071;
  float d = min(min(min(d1, d2), min(dH, dV)), dHub);

  float edgeFade = 1.0 - smoothstep(0.84, 1.0, length(uv));
  float bodyA = fillw(d, 0.4);
  float haloA = (1.0 - S) * EDGE * 0.85 * halo(max(d, 0.0), 0.28 * R + 0.06) * edgeFade;

  float r = length(uv);
  // Star rays shine in c2 (accent), warming into c0 around the inner collar and hot c1 (core) at the diamond hub.
  float rayT = smoothstep(0.16 * R, 0.34 * R, r);
  vec3 baseCol = mix(c0, c2, rayT);
  float coreT = smoothstep(0.28 * R, 0.1 * R, r);
  vec3 fillCol = mix(baseCol, c1, coreT * mix(0.95, 0.88, S));
  vec3 bodyCol = inked(fillCol, d * max(1.0, 0.11 / max(wid, 0.025)));
  float cover = max(bodyA * mix(0.96, 1.0, S), haloA);
  vec3 rgb = mix(c2, bodyCol, clamp(bodyA / max(cover, 1e-4), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});
