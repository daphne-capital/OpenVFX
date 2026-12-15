// Shapes for a black hole: the pitch-dark event horizon disc, its razor-thin glowing photon ring with lensed top/bottom
// arches, the tilted flat swirling accretion disc (drawn in back and front halves around the sphere, spinning faster
// near the centre), the gravitational-lensing scene warp, and faint Einstein lensing rings as its fallback.
//
// All periodic motion reads U in 0..1 with integer turns of `spin`, so sustained loops join with zero seam.
import { defineShape } from '../core/define.ts';

/** Perfectly dark event horizon disc. Draw with glow: 0 so it occults the scene and the back of the accretion disc. */
export const blackHoleCore = defineShape({
  name: 'black-hole-core',
  about:
    'The perfectly dark event horizon disc of a black hole: near-black void tinted subtly by c2 at the centre and c1 ' +
    'at its inner rim, drawn with glow 0 so it genuinely darkens what lies behind it.',
  params: {
    /** Event horizon radius as a share of the quad half-size; leave margin inside 1.0 so the quad never clips. */
    radius: 0.72,
  },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float d = r - p_radius;
  // Crisp edge even on soft themes so the singularity cuts cleanly against its blazing photon ring.
  float a = fillw(d, 0.2);
  float rim = smoothstep(0.7, 1.0, r / max(p_radius, 0.01));
  vec3 voidCol = mix(c2 * 0.06, c1 * 0.14, rim);
  return vec4(voidCol, a);
}`,
});

/** Thin bright photon ring hugging the event horizon edge, plus gravitationally lensed arches above and below. */
export const blackHolePhoton = defineShape({
  name: 'black-hole-photon',
  about:
    'A thin blazing photon ring at the edge of the event horizon in c0 and hot c1, with delicate top and bottom ' +
    'gravitationally-lensed light arches aligned to the accretion disc tilt.',
  params: {
    /** Ring radius in uv units; match blackHoleCore's physical radius. */
    radius: 0.56,
    /** Ring half-width in uv units. */
    width: 0.032,
    /** Strength of the top and bottom lensed light arches, 0..1. */
    arch: 0.7,
    /** Tilt angle of the accretion disc in radians, so the lensed arches sit perpendicular to the disc. */
    tilt: -0.24,
    /** Whole turns per layer period for the subtle Doppler shimmer; 0 holds still. */
    spin: 1,
    /** Extra turn offset, in turns; keep 1 during the loop so close.p can spin it down. */
    turn: 0,
    /** Per-play random angle offset, in turns. */
    phase: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  vec2 q = rot2(-p_tilt) * uv;
  float ang = atan(q.y, q.x);
  float d = r - p_radius;

  // Lensed light arches thicken slightly over the poles of the sphere, where light from the back of the disc bends over.
  float pole = abs(q.y) / max(r, 0.001);
  float archBoost = p_arch * pole * pole;
  float w = p_width * (1.0 + 0.8 * archBoost);

  // Subtle Doppler beaming and azimuthal shimmer, seamless for integer spin.
  float rot = 6.2831853 * (p_spin * U + p_turn + p_phase);
  float side = p_spin < 0.0 ? -1.0 : 1.0;
  float beam = 0.78 + 0.22 * (q.x / max(r, 0.001)) * side;
  float shimmer = 0.88 + 0.12 * cos(2.0 * (ang - rot));

  float lineA = stroke(d, w);
  float glowA = EDGE * 0.78 * halo(abs(d), w * 4.4 + 0.045) * (0.75 + 0.35 * archBoost);
  // Subtle secondary lensed halo hugging the poles just outside the main photon ring (soft themes only so pixel stays crisp).
  float archD = abs(d - w * 1.9);
  float archA = p_arch * pole * pole * EDGE * 0.52 * halo(archD, w * 3.2 + 0.035);

  float a = clamp(max(max(lineA, glowA), archA) * shimmer, 0.0, 1.0);
  float hot = clamp(stroke(d, w * 0.6) * 0.88 + 0.24 * beam, 0.0, 1.0);
  // No inked() on this thin blazing ring: in toon, ink would turn a narrow band black instead of bright.
  vec3 col = mix(c0, c1, hot);
  return vec4(col, a);
}`,
});

/** Flat swirling accretion disc with faster differential spin near the centre. Drawn in back (-1) and front (+1) halves. */
export const blackHoleDisc = defineShape({
  name: 'black-hole-disc',
  about:
    'A tilted flat swirling accretion disc in c0 (main), c1 (hot core) and c2 (outer edge), spiralling inward faster ' +
    'near the centre. Draw once with side -1 behind the event horizon and once with side 1 in front of it.',
  params: {
    /** Inner edge radius in disc-plane uv units. */
    inner: 0.3,
    /** Outer edge radius in disc-plane uv units; keep well under 1.0 so the outer halo never clips the quad. */
    outer: 0.84,
    /** Vertical foreshortening ratio of the flat disc, 0.18 (edge-on) to 0.85 (nearly face-on). */
    flat: 0.36,
    /** Tilt angle of the disc plane in radians. */
    tilt: -0.24,
    /** Spiral arms in the outer disc; inner zones add harmonics and turn faster. */
    arms: 3,
    /** Spiral winding tightness; always winds inward with the spin. */
    twist: 5.5,
    /** Whole turns of the outer disc per period; inner disc turns 2x and 3x faster. */
    spin: 1,
    /** Extra turn offset, in turns; keep 1 during the loop so close.p can spin it down smoothly. */
    turn: 0,
    /** Per-play random angle offset, in turns. */
    phase: 0,
    /** Half selector: -1 for the back half behind the event horizon, +1 for the front half crossing in front. */
    side: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = rot2(-p_tilt) * uv;
  float squash = max(p_flat, 0.14);
  vec2 dpos = vec2(p.x, p.y / squash);
  float r = length(dpos);

  // Split cleanly into back (dpos.y >= 0) and front (dpos.y <= 0) halves:
  // additive soft themes sum 0.5+0.5=1 with a hairline feather; opaque flat themes overlap the back half slightly
  // behind the front edge so alpha compositing never leaves a translucent hairline seam along the equator.
  float isSoft = smoothstep(0.05, 0.4, EDGE);
  float softHalf = p_side < 0.0 ? smoothstep(-0.02, 0.02, dpos.y) : 1.0 - smoothstep(-0.02, 0.02, dpos.y);
  float flatHalf = p_side < 0.0
    ? (PIXEL > 0.0 ? step(-0.04, dpos.y) : smoothstep(-0.06, -0.02, dpos.y))
    : (PIXEL > 0.0 ? 1.0 - step(0.0, dpos.y) : 1.0 - smoothstep(-0.012, 0.012, dpos.y));
  float halfMask = mix(flatHalf, softHalf, isSoft);
  if (halfMask <= 0.001) return vec4(0.0);

  // True Euclidean signed distance in uv units to the outer and inner ellipses, so edges and ink stay even all round.
  float grad = length(vec2(dpos.x, dpos.y / squash)) / max(r, 0.001);
  float dOut = (r - p_outer) / max(grad, 1.0);
  float dIn = (p_inner - r) / max(grad, 1.0);
  float dBand = max(dOut, dIn);

  float rn = clamp((r - p_inner) / max(p_outer - p_inner, 0.02), 0.0, 1.0);
  float ang = atan(dpos.y, dpos.x);
  float arms = max(1.0, floor(p_arms + 0.5));
  float dir = p_spin < 0.0 ? -1.0 : 1.0;
  float twist = -p_twist * dir;
  float logR = log(max(r / max(p_inner, 0.05), 0.35));

  // Differential Keplerian spin: outer disc turns 1x, mid disc 2x, innermost hot ring 3x per period (all seamless).
  float baseTurn = p_spin * U + p_turn + p_phase;
  float rot1 = 6.2831853 * baseTurn;
  float rot2a = 6.2831853 * (2.0 * baseTurn + 0.37);
  float rot3a = 6.2831853 * (3.0 * baseTurn + 0.71);

  float wOuter = 0.5 + 0.5 * cos(arms * (ang - rot1) + twist * logR);
  float wMid = 0.5 + 0.5 * cos((arms + 1.0) * (ang - rot2a) + twist * 1.35 * logR);
  float wInner = 0.5 + 0.5 * cos((arms + 2.0) * (ang - rot3a) + twist * 1.75 * logR);

  // Blend the three radial zones so matter visibly whips faster as it approaches the event horizon.
  float zIn = 1.0 - smoothstep(0.08, 0.48, rn);
  float zOut = smoothstep(0.45, 0.92, rn);
  float zMid = clamp(1.0 - zIn - zOut, 0.0, 1.0);
  float spiral = wInner * zIn + wMid * zMid + wOuter * zOut;

  // Co-rotating plasma grain in the outer/mid frame.
  vec2 spun = rot2(-rot1) * (dpos / max(p_outer, 0.1));
  float grain = fbm(spun * 3.1 + 4.3);

  // Relativistic Doppler beaming: approaching side burns hotter.
  float doppler = 0.5 + 0.5 * (dpos.x / max(r, 0.001)) * dir;

  // Body coverage: crisp elliptical disc on flat themes, soft glowing plasma tapering smoothly on soft themes.
  float bodyA = fillw(dBand, 0.32);
  float outerFade = 1.0 - smoothstep(0.55, 1.0, rn);
  float innerHot = 1.0 - smoothstep(0.0, 0.36, rn);
  float filament = mix(0.36, 1.0, smoothstep(0.2, 0.85, spiral * 0.74 + grain * 0.26));

  float softA = bodyA * (0.32 + 0.68 * filament) * (0.26 + 0.74 * outerFade) + EDGE * 0.36 * halo(max(dBand, 0.0), 0.11) * (0.55 + 0.45 * spiral);
  // On flat themes (toon/pixel), keep solid alpha across the body so pixel dithering never pokes holes in the disc.
  float flatBody = bodyA;
  float a = mix(flatBody, clamp(softA, 0.0, 1.0), isSoft) * halfMask;

  // Smooth glowing colour ramp for soft themes.
  float heat = clamp(innerHot * 0.85 + spiral * 0.48 * (1.0 - rn * 0.42) + doppler * 0.18 - rn * 0.4, 0.0, 1.0);
  vec3 softCol = mix(mix(c2, c0, smoothstep(0.04, 0.58, heat + 0.26 * (1.0 - rn))), c1, smoothstep(0.55, 0.92, heat));

  // Bold cel-shaded spiral bands for flat/pixel themes so the inward-spiralling streams read unmistakably.
  float bandVal = spiral * 0.65 + (1.0 - rn) * 0.45 + doppler * 0.1;
  vec3 flatCol = c2;
  flatCol = mix(flatCol, c0, fillw(0.46 - bandVal, 0.12));
  flatCol = mix(flatCol, c1, fillw(0.84 - (bandVal + innerHot * 0.32), 0.12));
  vec3 col = mix(flatCol, softCol, isSoft);

  // Crisp toon ink only along the outer rim of the disc so the hot inner rim stays luminous.
  col = inked(col, dOut);
  return vec4(col, a);
}`,
});

/** Gravitational lensing scene warp for fx.post: bends the background around the black hole with subtle frame-dragging. */
export const blackHoleLens = defineShape({
  name: 'black-hole-lens',
  about:
    'Gravitational lensing warp: bends and magnifies the scene behind a black hole around its Einstein ring, with ' +
    'subtle tangential frame-dragging swirl. radius and strength are in effect units.',
  params: {
    /** Einstein ring radius in effect units. */
    radius: 1.0,
    /** Peak deflection strength in effect units. */
    strength: 0.28,
    /** Tangential frame-dragging swirl share, -0.5..0.5. */
    swirl: 0.22,
  },
  warp: true,
  glsl: `vec2 warp(vec2 uv) {
  vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0) / max(UNIT, 0.00001);
  float r = length(q);
  float rn = r / max(p_radius, 0.05);
  // Peaks around the Einstein ring (rn ~ 0.65..1.15) and falls smoothly to zero by rn = 2.3.
  float env = smoothstep(0.12, 0.52, rn) * pow(clamp(1.0 - (rn - 0.35) / 1.95, 0.0, 1.0), 2.0);
  if (env <= 0.0001) return vec2(0.0);
  vec2 dir = q / max(r, 0.0001);
  vec2 tang = vec2(-dir.y, dir.x);
  return (dir + tang * p_swirl) * env * p_strength * UNIT * 0.5;
}`,
});

/** Faint concentric Einstein lensing rings drawn as fallback when the host does not supply a scene image. */
export const blackHoleRings = defineShape({
  name: 'black-hole-rings',
  about:
    'Faint concentric gravitational-lensing rings pulsing gently around a black hole, used as the warp fallback when ' +
    'the host does not hand over its scene image. Soft themes show faint full rings; flat themes show subtle lensing arcs.',
  params: {
    /** Outer lensing ring radius in uv units. */
    outer: 0.82,
    /** Inner lensing ring radius in uv units. */
    inner: 0.58,
    /** Line half-width in uv units. */
    width: 0.014,
    /** Pulse amplitude on the ring radii, seamless over U. */
    pulse: 0.025,
    /** Tilt angle matching the accretion disc so flat-theme lensing arcs frame its poles cleanly. */
    tilt: -0.24,
  },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  vec2 q = rot2(-p_tilt) * uv;
  float ang = atan(q.y, q.x);
  float breath = sin(6.2831853 * U) * p_pulse;
  float d1 = abs(r - (p_inner + breath));
  float d2 = abs(r - (p_outer - breath * 0.8));
  float w = p_width;

  // On flat/pixel themes, full bright rings compete with the accretion disc; frame the poles with subtle lensing arcs.
  float isSoft = smoothstep(0.05, 0.4, EDGE);
  float poleArc = smoothstep(0.52, 0.72, abs(sin(ang)));
  float outerArc = smoothstep(0.68, 0.86, abs(sin(ang + 0.35)));
  float m1 = mix(poleArc, 1.0, isSoft);
  float m2 = mix(outerArc, 1.0, isSoft);

  float r1 = max(stroke(d1, w), EDGE * 0.45 * halo(d1, w * 4.0 + 0.03)) * m1;
  float r2 = max(stroke(d2, w * 0.75), EDGE * 0.35 * halo(d2, w * 3.5 + 0.025)) * 0.65 * m2;
  float a = clamp(max(r1, r2), 0.0, 1.0);
  vec3 col = r1 >= r2 ? mix(c0, c1, 0.35 * isSoft) : c0;
  return vec4(col, a);
}`,
});
