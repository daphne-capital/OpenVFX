// Custom shapes for tech.aperture-blade-iris-open: exact analytic N-blade overlapping tangent iris leaves,
// a machined detent lens housing ring, and the awakening polygonal aperture core light.
import { defineShape } from '../core/define.ts';

export const apertureBlades = defineShape({
  name: 'aperture-blades',
  about:
    'N stacked overlapping metal iris leaves arranged tangentially around an opening polygonal hole: ' +
    'c1 brushed metallic leaf faces, c0 gleaming raised overlap bevels, c2 travelling rim sheen and pivot pins.',
  params: {
    /** Outer blade ring radius in uv units (leaves >= 0.36 margin so halos and ink never clip). */
    radius: 0.62,
    /** Inner polygonal aperture opening inradius in uv units (0.06 nearly closed .. 0.54 wide open). */
    open: 0.11,
    /** Number of overlapping leaves (4..10, rounded to whole number). */
    leaves: 6,
    /** Blade ring rotation angle in radians as the leaves slide. */
    twist: 0,
    /** Multiplier on the raised edge highlight and overlapping step shadow thickness. */
    thick: 1,
    /** Travelling sheen angle around the rim, in turns 0..1. */
    sheen: 0,
    /** 1 for flat themes (crisp opaque cel/pixel metal); 0 for soft themes. */
    solid: 0,
  },
  glsl: `
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  vec2 p = rot2(p_twist) * uv;
  float r = length(p);
  float R = p_radius;
  float N = max(4.0, floor(p_leaves + 0.5));
  float da = TURN / N;
  float ang = atan(p.y, p.x);

  // Exact N-gon aperture opening distance: negative inside the dark hole, positive on the metal blades.
  float aFold = mod(ang + da * 0.5 + TURN, da) - da * 0.5;
  float rOpen = clamp(p_open, 0.03, R * 0.94);
  float dHole = r * cos(aFold) - rOpen;
  float dOuter = r - R;
  float dRing = max(dOuter, -dHole);
  float body = fillw(dRing, 0.45);

  // Exact analytic tangent-blade seam phase: each straight blade edge is tangent to the circle of radius rOpen.
  float rSafe = max(r, rOpen + 1e-4);
  float alpha = acos(clamp(rOpen / rSafe, 0.0, 1.0));
  float seamPhase = (ang - alpha) / da + 16.0;
  float bladeIdx = floor(seamPhase);
  float f = fract(seamPhase); // 0 tucked under next leaf -> 1 raised overlapping bevel edge

  // Euclidean distance in uv units to the nearest blade overlap seam.
  float lever = sqrt(max(rSafe * rSafe - rOpen * rOpen, 0.0));
  float distTop = (1.0 - f) * da * lever;
  float distUnder = f * da * lever;

  // Brushed metal base in c1 (secondary), with distinct per-leaf step shading so every stacked leaf reads clearly.
  float leafTone = 0.74 + 0.24 * (0.5 + 0.5 * sin(bladeIdx * 2.1 + 0.7));
  float radialBrush = 0.88 + 0.18 * sin(r * 30.0 + bladeIdx * 1.3) * (1.0 - 0.5 * S);
  vec3 metal = c1 * leafTone * radialBrush;

  // Step shadow cast by the raised edge of the overlapping leaf onto the leaf underneath (near f = 0).
  float shadowW = max(0.050 * p_thick, 0.85 * PIXEL);
  float underShadow = 1.0 - smoothstep(0.0, shadowW, distUnder);
  metal *= mix(1.0, 0.50, underShadow * (1.0 - 0.15 * S));

  // Gleaming raised metal bevel along each blade's top edge (near f = 1) and along the inner aperture lip.
  float bevelW = max(0.034 * p_thick, 0.80 * PIXEL);
  float bevelEdge = fillw(distTop - bevelW, 0.22);
  float innerLip = fillw(dHole - max(0.030 * p_thick, 0.78 * PIXEL), 0.22) * step(0.0, dHole);

  // Travelling metallic sheen sweeping smoothly round the leaf edges as they slide.
  float sheenWave = pow(0.5 + 0.5 * cos(ang - p_sheen * TURN), 3.0);
  vec3 edgeCol = mix(c0, c2, 0.35 + 0.55 * sheenWave);
  vec3 rgb = mix(metal, edgeCol, clamp(max(bevelEdge, innerLip) * 0.95, 0.0, 1.0));

  // Crisp pivot pins near the outer rim of each leaf (in c2 accent / c0 primary).
  float pinR = R * 0.84;
  float pinAng = (floor((ang + TURN) / da) + 0.5) * da;
  vec2 pinPos = vec2(cos(pinAng), sin(pinAng)) * pinR;
  float dPin = length(p - pinPos) - max(0.035, 0.82 * PIXEL);
  float pinA = fillw(dPin, 0.22) * step(PIXEL, 0.10);
  rgb = mix(rgb, mix(c2, c0, 0.4), pinA * 0.92);

  // Subtle metallic highlight sweep across the brushed leaf faces.
  rgb = mix(rgb, mix(c0, c2, 0.5), sheenWave * 0.22 * (1.0 - underShadow));

  // Crisp inner-hole and outer-rim ink on flat themes; soft edge glow on soft themes.
  float inkD = dRing * max(1.0, 0.085 / max(R - rOpen, 0.055));
  float haloA = (1.0 - S) * EDGE * 0.30 * halo(max(dRing, 0.0), 0.13);
  float a = max(body, haloA);
  vec3 outRgb = mix(c0, inked(rgb, inkD), body);
  return vec4(outRgb, clamp(a, 0.0, 1.0));
}`,
});

export const apertureHousing = defineShape({
  name: 'aperture-housing',
  about:
    'A precision machined lens barrel framing the iris blades: c0 outer bevelled collar, c1 recessed housing track, ' +
    'and c2 calibrated detent notch ticks lighting sequentially round the rim.',
  params: {
    /** Outer barrel radius in uv units (leaves >= 0.28 margin for halos and ink). */
    outer: 0.72,
    /** Inner barrel lip radius matching the outer radius of apertureBlades. */
    inner: 0.59,
    /** Barrel rotation in radians. */
    rot: 0,
    /** Number of detent stop ticks around the collar (8..18). */
    ticks: 12,
    /** Active detent sweep progress 0..1 lighting notches around the rim. */
    progress: 0.5,
    /** 1 for flat themes; 0 for soft themes. */
    solid: 0,
  },
  glsl: `
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  vec2 p = rot2(p_rot) * uv;
  float r = length(p);
  float R = p_outer;
  float Rin = p_inner;
  float dRing = max(r - R, Rin - r);
  float body = fillw(dRing, 0.4);

  // High-contrast machined barrel collar: deep c1 recessed track flanked by gleaming c0 outer and inner machined lips.
  float midR = 0.5 * (R + Rin);
  float halfBand = 0.5 * (R - Rin);
  float rimPos = abs(r - midR) / max(halfBand, 1e-3);
  vec3 col = mix(c1 * 0.62, c0 * 1.10, smoothstep(0.38, 0.72, rimPos));

  // Calibrated radial detent notch ticks in c2 (accent), illuminating along the opening progress.
  float N = max(6.0, floor(p_ticks + 0.5));
  float da = TURN / N;
  float ang = atan(p.y, p.x);
  float normAng = fract(ang / TURN + 0.25);
  float aFold = mod(ang + da * 0.5 + TURN, da) - da * 0.5;
  float tickDist = abs(aFold) * max(r, 0.1);
  float tickW = max(0.022, 0.75 * PIXEL);
  float tickRadial = abs(r - midR) - halfBand * 0.58;
  float dTick = max(tickDist - tickW, tickRadial);
  float tickA = fillw(dTick, 0.25);
  float lit = smoothstep(normAng - 0.12, normAng, p_progress + 0.15);
  col = mix(col, c2 * mix(0.78, 1.22, lit), tickA * 0.96);

  float inkD = dRing * max(1.0, 0.09 / max(halfBand, 0.04));
  float haloA = (1.0 - S) * EDGE * 0.34 * halo(max(dRing, 0.0), 0.15);
  float a = max(body, haloA);
  vec3 outRgb = mix(c0, inked(col, inkD), body);
  return vec4(outRgb, clamp(a, 0.0, 1.0));
}`,
});

export const apertureCore = defineShape({
  name: 'aperture-core',
  about:
    'The awakening optical light beam inside the opening polygonal iris: c1 bright lens center, c0 radiant inner halo, ' +
    'and c2 crisp polygonal edge flare.',
  params: {
    /** Opening polygonal inradius matching apertureBlades. */
    open: 0.2,
    /** Number of iris leaves matching apertureBlades. */
    leaves: 6,
    /** Rotation matching apertureBlades. */
    twist: 0,
    /** Optical beam brightness 0..1. */
    bright: 1,
    /** 1 for flat themes (crisp opaque concentric core); 0 for soft themes. */
    solid: 0,
  },
  glsl: `
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  vec2 p = rot2(p_twist) * uv;
  float r = length(p);
  float N = max(4.0, floor(p_leaves + 0.5));
  float da = TURN / N;
  float aFold = mod(atan(p.y, p.x) + da * 0.5 + TURN, da) - da * 0.5;
  float rOpen = p_open;
  if (rOpen < 0.025) return vec4(0.0);
  float dPoly = max(r * cos(aFold) - rOpen, r - 0.61);

  float fillPoly = fillw(dPoly, 0.45);
  float normR = clamp(r / max(rOpen, 0.04), 0.0, 1.0);
  float b = clamp(p_bright, 0.15, 1.0);

  // Concentric optical reveal: c1 bright core center -> c0 radiant iris glow -> c2 edge rim accent.
  float innerHot = mix(1.0 - smoothstep(0.0, 0.60, normR), fillw(r - rOpen * 0.48, 0.4), S);
  float rimBand = mix(smoothstep(0.55, 0.96, normR), 1.0 - fillw(dPoly + max(0.055, 0.85 * PIXEL), 0.3), S);
  vec3 col = mix(c0, c1, innerHot);
  col = mix(col, c2, rimBand * 0.72);

  // Soft themes get luminous optical depth; flat themes stay cleanly opaque inside the polygonal hole.
  float softA = fillPoly * (0.42 + 0.58 * b) * (0.45 + 0.55 * (1.0 - normR * 0.55)) + EDGE * 0.34 * b * halo(max(dPoly, 0.0), 0.12);
  float a = mix(clamp(softA, 0.0, 1.0), fillPoly, S);
  return vec4(col, clamp(a, 0.0, 1.0));
}`,
});
