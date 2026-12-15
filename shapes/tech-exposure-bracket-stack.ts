// Shapes for tech.exposure-bracket-stack: a mechanical multi-blade camera aperture iris with authentic
// tangential overlapping blade seams, a thin flickering lens exposure ring with f-stop tick marks, and
// a stepped exposure-bracket tone wedge.
// Every shape keeps generous inset margins inside its quad so nothing clips a quad border.
import { defineShape } from '../core/define.ts';

export const apertureIris = defineShape({
  name: 'aperture-iris',
  about:
    'A precision mechanical camera lens barrel and overlapping multi-blade shutter iris that snaps open across three exposures: ' +
    'anodised blades and housing in c0, inner optical glass ring in c1, lens highlight and seam sheen in c2.',
  params: {
    /** Outer barrel radius in uv space (<= 0.72). */
    radius: 0.64,
    /** Current iris aperture opening as a fraction of barrel radius (0.14 closed .. 0.72 wide open). */
    opening: 0.35,
    /** Number of mechanical shutter blades (rounded to 5..9). */
    blades: 6,
    /** Current exposure flash level 0..1 illuminating the optical glass interior. */
    exposure: 0.5,
    /** Overall open/close scale 0..1 so the lens emerges and closes cleanly without alpha ghosts. */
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
  float dBarrel = r - R;

  // Polygonal shutter opening: N straight blade chords rotated smoothly as the iris opens.
  float N = clamp(floor(p_blades + 0.5), 5.0, 9.0);
  float openR = R * clamp(p_opening, 0.14, 0.76);
  float sector = 6.2831853 / N;
  float twist = p_opening * 0.62;
  float shiftedA = ang + twist;
  float localA = mod(shiftedA + sector * 0.5, sector) - sector * 0.5;
  float dPoly = r * cos(localA) - openR;

  // Authentic full-length tangential overlapping iris blade seams: each straight blade edge
  // (r * cos(a) = openR) continues past its vertex into the neighbouring sector(s) all the way
  // out to the lens barrel bezel.
  float seamA1 = localA + sector;
  float seamDist1 = seamA1 < 1.52 ? abs(r * cos(seamA1) - openR) : 10.0;
  float seamA2 = localA + 2.0 * sector;
  float seamDist2 = seamA2 < 1.52 ? abs(r * cos(seamA2) - openR) : 10.0;
  float seamDist = min(seamDist1, seamDist2);
  float seamW = max(0.013 * sc, PIXEL * 0.85);
  float inBlades = step(0.0, dPoly) * step(r, R * 0.87);
  float bladeSeam = (1.0 - smoothstep(0.0, seamW * 1.4, seamDist)) * inBlades;

  // Stepped dark/metallic outer lens barrel bezel lip.
  float inBezel = smoothstep(R * 0.84, R * 0.88, r);
  float bezelGroove = 1.0 - smoothstep(0.0, 0.026 * sc, abs(r - R * 0.89));

  // Inner optical glass element: glows progressively brighter across the 1x, 2x, 4x exposures.
  float expAmt = clamp(p_exposure, 0.0, 1.4);
  float glassCov = fillw(dPoly, 0.22);
  // Crisp curved optical lens arc reflection along the upper-left glass rim (reads clean on dark & light).
  float dArc = abs(r - openR * 0.66) - max(openR * 0.09, PIXEL * 0.85);
  float arcDir = smoothstep(0.2, 0.85, dot(normalize(uv + vec2(1e-4)), normalize(vec2(-0.7, 0.7))));
  float arcCov = fillw(dArc, 0.22) * arcDir * glassCov;

  // Subtle per-blade stepped metallic shading so each overlapping shutter blade reads distinctly.
  float bladeIdx = floor((shiftedA + 3.14159265) / sector);
  float facet = 0.74 + 0.26 * fract(bladeIdx * 0.6180339);
  vec3 bladeCol = mix(c0 * (0.68 + 0.32 * facet), c0 * 0.58 + c1 * 0.42, inBezel * 0.65);
  bladeCol = mix(bladeCol, c2, bezelGroove * 0.35 + bladeSeam * (0.42 + 0.28 * expAmt));

  // Glass shifts from deep optical c1 at low exposure toward luminous c2 as exposure doubles.
  float glassGrad = clamp(1.0 - r / max(openR, 0.05), 0.0, 1.0);
  vec3 glassCol = mix(c1 * (0.65 + 0.35 * expAmt), c2, clamp(glassGrad * (0.24 + 0.56 * expAmt) + arcCov * 0.55, 0.0, 0.94));

  vec3 col = mix(bladeCol, glassCol, glassCov);
  float barrelCov = fillw(dBarrel, 0.26);
  return vec4(inked(col, dBarrel), barrelCov);
}`,
});

export const shutterRing = defineShape({
  name: 'shutter-ring',
  about:
    'A thin luminous exposure ring flickering around the camera lens on every shutter click, accented with ' +
    'precision f-stop dial ticks: ring body in c0, hot click flare in c1, outer f-stop ticks in c2.',
  params: {
    /** Ring radius in uv space (<= 0.70 to leave generous halo margin). */
    radius: 0.62,
    /** Ring stroke half-width in uv space. */
    width: 0.036,
    /** Current click pulse intensity, 0..1.5. */
    pulse: 1,
    /** Subtle ring rotation angle in radians. */
    rot: 0,
    /** Overall scale 0..1 for clean open/close. */
    scale: 1,
  },
  thin: '',
  glsl: `
vec4 shape(vec2 uv) {
  float sc = clamp(p_scale, 0.0, 1.0);
  float pls = clamp(p_pulse, 0.0, 1.8);
  float minSc = EDGE < 0.2 ? 0.18 : 0.02;
  if (sc < minSc || pls < 0.02) return vec4(0.0);

  float R = p_radius * sc;
  float r = length(uv);
  float ang = atan(uv.y, uv.x) + p_rot;

  // Thin crisp lens exposure ring whose thickness breathes subtly with each click.
  float w = max(p_width * sc * (0.72 + 0.42 * min(pls, 1.4)), PIXEL * 0.95);
  float dRing = abs(r - R) - w;

  // 16 fine optical f-stop ticks seated just outside the exposure ring (cardinal ticks slightly longer).
  float tickStep = 6.2831853 / 16.0;
  float idx = floor(ang / tickStep + 0.5);
  float tickA = idx * tickStep;
  float dAng = abs(ang - tickA);
  dAng = min(dAng, 6.2831853 - dAng);
  float isMajor = step(0.5, cos(idx * 0.78539816) * cos(idx * 0.78539816));
  float tickLen = (0.038 + 0.028 * isMajor) * sc;
  float tickHalfW = max((0.012 + 0.006 * isMajor) * sc, PIXEL * 0.85);
  float tickR = R + w + tickLen * 0.65;
  float dTick = max(dAng * max(r, 0.1) - tickHalfW, abs(r - tickR) - tickLen * 0.55);

  float borderMask = 1.0 - smoothstep(0.84, 0.95, max(abs(uv.x), abs(uv.y)));
  float ringCov = fillw(dRing, 0.24) * borderMask;
  float tickCov = fillw(dTick, 0.22) * borderMask;

  // Soft optical bloom around the flickering lens ring on soft themes only.
  float haloR = (0.09 + 0.08 * min(pls, 1.5)) * sc;
  float glowA = EDGE * 0.68 * min(pls, 1.5) * halo(max(dRing, 0.0), max(haloR, 0.02)) * borderMask;

  vec3 ringCol = mix(c0, c1, clamp(0.32 + 0.56 * min(pls, 1.2), 0.0, 0.96));
  vec3 col = mix(c2, ringCol, clamp(ringCov / max(max(ringCov, tickCov), 0.001), 0.0, 1.0));
  if (EDGE > 0.2) {
    col = mix(mix(c0, c1, 0.4), col, clamp(max(ringCov, tickCov) * 1.4, 0.0, 1.0));
  }
  float cov = max(max(ringCov, tickCov * (0.55 + 0.45 * min(pls, 1.0))), glowA);
  return vec4(col, clamp(cov * (EDGE < 0.2 ? 1.0 : clamp(0.35 + 0.65 * pls, 0.0, 1.0)), 0.0, 1.0));
}`,
});

export const exposureWedge = defineShape({
  name: 'exposure-wedge',
  about:
    'A horizontal photometric exposure-stop wedge bar divided into discrete tone steps that light up progressively ' +
    'from underexposed c0 through midtone c1 to bright overexposed c2 as the three clicks fire.',
  params: {
    /** Number of discrete stop patches across the wedge (rounded to 3..7). */
    stops: 5,
    /** Normalized fill progress across the exposure stops, 0..1 (steps up at clicks 1, 2 and 3). */
    progress: 1,
    /** Open/close scale 0..1 so the wedge collapses cleanly without fading to a grey bar in flat themes. */
    scale: 1,
  },
  thin: '',
  glsl: `
float ewBox(vec2 p, vec2 b) {
  vec2 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
}

vec4 shape(vec2 uv) {
  float sc = clamp(p_scale, 0.0, 1.0);
  float minSc = EDGE < 0.2 ? 0.18 : 0.02;
  if (sc < minSc) return vec4(0.0);

  vec2 outerHalf = vec2(0.76 * sc, 0.48 * sc);
  float dOuter = ewBox(uv, outerHalf);
  float borderT = max(0.065 * sc, PIXEL * 1.1);
  vec2 innerHalf = max(outerHalf - vec2(borderT, borderT * 1.25), vec2(0.01));
  float dInner = ewBox(uv, innerHalf);

  float N = clamp(floor(p_stops + 0.5), 3.0, 7.0);
  float fullW = 2.0 * innerHalf.x;
  float cellW = fullW / N;
  float lx = uv.x + innerHalf.x;
  float idx = clamp(floor(lx / max(cellW, 0.001)), 0.0, N - 1.0);
  float cellCenter = (idx + 0.5) * cellW - innerHalf.x;
  float gap = max(0.03 * sc, PIXEL * 0.9);
  float dCell = ewBox(vec2(uv.x - cellCenter, uv.y), vec2(max(cellW * 0.5 - gap, 0.008), innerHalf.y));

  float stopT = idx / max(N - 1.0, 1.0);
  float lit = smoothstep(stopT - 0.14, stopT + 0.02, clamp(p_progress, 0.0, 1.05));

  vec3 toneCol = stopT < 0.5
    ? mix(c0, c1, stopT * 2.0)
    : mix(c1, c2, (stopT - 0.5) * 2.0);
  vec3 patchCol = mix(c0 * 0.42, toneCol, 0.22 + 0.78 * lit);

  float frameCov = fillw(max(dOuter, -dInner), 0.28);
  float cellCov = fillw(dCell, 0.24);
  vec3 col = mix(c0 * 0.72 + c1 * 0.28, patchCol, clamp(cellCov / max(max(frameCov, cellCov), 0.001), 0.0, 1.0));
  float bodyCov = max(frameCov, cellCov);

  float glowA = EDGE * 0.42 * lit * halo(max(dOuter, 0.0), 0.14 * sc);
  return vec4(inked(col, dOuter), max(bodyCov, glowA));
}`,
});
