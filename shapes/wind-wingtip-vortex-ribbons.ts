// Custom WGSL-portable fragment shapes for wind.wingtip-vortex-ribbons:
// the lifting swept wing trailing edge with central tailfin & deployed flaps,
// and the counter-rotating low-pressure wingtip condensation spiral cores.
import { defineShape } from '../core/define.ts';

/**
 * Tail-on silhouette of a lifting civil aircraft wing with extended flaps, central fuselage body
 * and vertical tailfin, lifting cleanly as the wingtip vortices spin up.
 * c0 is the wing & fuselage body, c1 the high-pressure airflow sheet along the span, c2 the flap & tailfin shear edge.
 */
export const liftingWingEdge = defineShape({
  name: 'lifting-wing-edge',
  about: 'A tail-on lifting wing span with fuselage crown, tailfin and extended flaps.',
  params: {
    open: 1,
    lift: 0,
    glow: 0.55,
  },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float sc = max(p_open, 0.0);
  float live = step(max(0.75 * px, 0.04), sc);

  vec2 p = uv;
  float ax = abs(p.x);
  // Wing spans symmetrically from -0.78 to +0.78 with graceful upward dihedral flex as lift builds.
  float spanT = clamp(ax / 0.78, 0.0, 1.0);
  float dihedral = (0.04 + 0.11 * p_lift) * spanT * spanT;
  float wy = p.y - dihedral;

  // Tapered main wing + deployed flap drop panels on each side.
  float flapZone = smoothstep(0.15, 0.21, spanT) * (1.0 - smoothstep(0.68, 0.74, spanT));
  float halfThick = mix(0.15, 0.045, pow(spanT, 0.75)) * sc;
  float flapDrop = 0.095 * flapZone * sc * (0.45 + 0.55 * p_lift);

  float dyTop = wy - halfThick;
  float dyBot = (-halfThick * 0.62 - flapDrop) - wy;
  float dxEnd = ax - 0.78 * (0.35 + 0.65 * sc);
  float dWing = max(max(dyTop, dyBot), dxEnd);

  // Compact central fuselage cross-section & sleek vertical tailfin rising from the wing root.
  float dFuse = length(vec2(p.x * 1.15, (p.y - 0.04 * sc) * 0.85)) - 0.16 * sc;
  float finH = clamp((p.y - 0.08 * sc) / max(0.46 * sc, 1e-3), 0.0, 1.0);
  float finHalfW = mix(0.052, 0.018, finH) * sc;
  float dFin = max(abs(p.x) - finHalfW, max(p.y - 0.54 * sc, 0.08 * sc - p.y));

  float d = min(dWing, min(dFuse, dFin));

  // Airflow camber sheen across upper wing, crisp accent highlight on deployed flaps, tailfin & wingtips.
  float upperFlow = smoothstep(-halfThick * 0.4, halfThick * 0.85, wy);
  float flapEdge = flapZone * (1.0 - smoothstep(0.0, 0.065 * sc + 0.65 * px, abs(wy + halfThick * 0.62 + flapDrop)));
  float tipShear = smoothstep(0.66, 0.98, spanT);
  float finEdge = step(dFin, 0.02 * sc) * smoothstep(0.15, 0.85, finH);

  vec3 col = mix(c0, c1, clamp(upperFlow * 0.65 + tipShear * 0.35, 0.0, 1.0));
  col = mix(col, c2, clamp(flapEdge * 0.9 + tipShear * 0.6 + finEdge * 0.75, 0.0, 1.0));

  float inkD = d * max(1.0, 0.12 / max(halfThick, 1e-3));
  float bodyA = fillw(d, max(halfThick * 1.5, 0.04)) * live;
  float haloA = EDGE * 0.34 * p_glow * halo(max(d, 0.0), 0.10 * sc + 0.015) * live;
  float alpha = max(bodyA, haloA);
  return vec4(inked(col, inkD), alpha);
}`,
});

/**
 * A counter-rotating wingtip condensation spiral core: tightening multi-turn vapour spiral arms
 * feeding into a bright low-pressure glowing centre.
 * c0 is the outer vapour spiral body, c1 the vibrant aerodynamic shear mid-band, c2 the bright tightened condensation core.
 */
export const vortexSpiralCore = defineShape({
  name: 'vortex-spiral-core',
  about: 'A counter-rotating wingtip vapour spiral that tightens and brightens at its low-pressure centre.',
  params: {
    dir: 1,
    turns: 2.4,
    spin: 0,
    width: 0.085,
    reach: 0.74,
    coreGlow: 1,
    open: 1,
    glow: 0.7,
  },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float halfW = max(p_width, 0.0) * 0.5;
  float sc = max(p_open, 0.0);
  float live = step(0.005, halfW) * step(0.05, sc);

  float r = length(uv);
  float sgn = p_dir < 0.0 ? -1.0 : 1.0;
  float maxR = clamp(p_reach, 0.25, 0.76) * sc;
  float ang = atan(uv.y, uv.x) * sgn - p_spin;

  // Analytical Archimedean spiral distance: smoothly coils inward to the bright low-pressure core.
  float kTurns = max(p_turns, 1.0);
  float spacing = maxR / kTurns;
  float phase = fract((r / max(spacing, 1e-3)) - ang / 6.2831853);
  float dWave = abs(phase - 0.5) * 2.0;
  float dSpiralRaw = (0.5 - abs(phase - 0.5)) * spacing;

  // Taper spiral arms cleanly near outer edge (well inside quad) and fuse smoothly into the core.
  float outerEnv = 1.0 - smoothstep(maxR * 0.70, maxR, r);
  float innerEnv = smoothstep(0.03, 0.16 * sc, r);
  float armHalfW = max(halfW * (0.48 + 0.52 * outerEnv), 0.55 * px);
  float dArm = (dSpiralRaw - armHalfW) + (1.0 - outerEnv) * 0.35;

  // Luminous low-pressure condensation core shrinks together with p_open so no pinprick dot outlives the spiral.
  float coreR = (0.11 + 0.075 * clamp(p_coreGlow, 0.3, 2.0)) * sc;
  float dCore = r - coreR;

  float d = min(dArm, dCore);

  float coreFill = fillw(dCore, max(coreR * 1.4, 0.04)) * live;
  float armFill = fillw(dArm, max(armHalfW * 2.2, 0.03)) * step(r, maxR) * live;
  float coreHalo = EDGE * 0.52 * clamp(p_coreGlow, 0.3, 2.0) * p_glow * halo(max(dCore, 0.0), coreR * 1.35 + 0.035) * live;
  float armHalo = EDGE * 0.34 * p_glow * halo(max(dArm, 0.0), armHalfW * 2.1 + 0.022) * outerEnv * live;

  float bodyA = max(coreFill, armFill * (0.35 + 0.65 * innerEnv));
  float alpha = max(bodyA, max(coreHalo, armHalo));

  float radialT = clamp(r / max(maxR, 1e-3), 0.0, 1.0);
  // Generous accent shear band across inner-to-mid spiral arms, transitioning to primary vapour on outer arms.
  vec3 col = mix(c1, c0, smoothstep(0.32, 0.85, radialT));
  float hotCenter = clamp(coreFill * 0.88 + (1.0 - smoothstep(0.0, coreR * 1.85, r)) * 0.58 * clamp(p_coreGlow, 0.3, 2.0) + (1.0 - dWave) * 0.12, 0.0, 1.0);
  col = mix(col, c2, hotCenter);

  float inkD = d * max(1.0, 0.12 / max(armHalfW, 1e-3));
  vec3 outCol = mix(col, inked(col, inkD), 0.68 * (1.0 - smoothstep(0.1, 0.3, EDGE)));
  return vec4(outCol, alpha);
}`,
});
