// Custom shapes for screen.rolling-shutter-skew: a spinning biplane propeller distorted row-by-row by a
// rolling camera shutter so each blade leans into a slanted curved wedge bending back toward the spinner,
// paired with a scanline-banded rotor blur disc, a central nose spinner, and a sweeping shutter readout beam.
// Every shader reads U (0..1) and p_phase (from fx.rand) for seamless looping, uses only c0/c1/c2 for colour,
// keeps generous quad margins against clipping, and converts cleanly to WGSL.
import { defineShape } from '../core/define.ts';

export const propellerBlurDisc = defineShape({
  name: 'propeller-blur-disc',
  about:
    'The sweeping rotor wash disc and horizontal rolling-shutter readout bands behind a spinning propeller.',
  params: {
    /** Outer disc radius in UV units (kept <= 0.78 so halo never touches quad edges). */
    radius: 0.74,
    /** Whole revolutions per loop period; 0 holds steady for reduced motion. */
    spin: 2.0,
    /** Rolling-shutter skew angle strength bending the wash streaks. */
    lean: 1.05,
    /** Per-play random phase in 0..1. */
    phase: 0.0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float nr = r / max(p_radius, 0.1);
  float dDisc = r - p_radius;
  float dOuterRing = abs(r - p_radius * 0.94) - 0.022;
  float dInnerRing = abs(r - p_radius * 0.52) - 0.012;

  // Subtle row-by-row rolling shutter scan modulation across the spinning rotor wash.
  float rowBands = 0.5 + 0.5 * sin(uv.y * 62.0 + 6.2831853 * U);
  float theta = atan(uv.y, uv.x) - (6.2831853 * p_spin * U + p_phase * 6.2831853 + p_lean * 1.4 * uv.y);
  float swirl = 0.5 + 0.5 * cos(theta * 2.0);

  float discFill = fillw(dDisc, 0.25) * (0.18 + 0.22 * swirl + 0.08 * rowBands) * smoothstep(0.16, 0.44, nr);
  // On flat themes keep the disc as crisp graphic rotor rings + slanted arcs (avoid full grey translucent fill).
  float flatMask = step(EDGE, 0.2);
  float ringA = max(fillw(dOuterRing, 0.18), fillw(dInnerRing, 0.16) * 0.85);
  float arcBand = fillw(abs(r - p_radius * 0.74) - 0.042, 0.20) * step(0.46, swirl) * flatMask;
  float bodyA = mix(max(discFill, ringA), max(ringA, arcBand), flatMask);

  float edgeGuard = 1.0 - smoothstep(0.80, 0.96, r);
  float haloA = EDGE * 0.42 * halo(max(dOuterRing, 0.0), 0.14) * edgeGuard;
  float a = max(bodyA, haloA);

  vec3 col = mix(c0, c1, clamp(ringA * 0.85 + swirl * 0.35, 0.0, 1.0));
  col = mix(col, c2, clamp(rowBands * 0.45 * ringA + arcBand * 0.4, 0.0, 1.0));
  return vec4(col, a);
}`,
});

export const shutterPropeller = defineShape({
  name: 'shutter-propeller',
  about:
    'A spinning biplane propeller sampled row-by-row through a rolling shutter so every blade leans into a ' +
    'slanted curved wedge whose tip bends back toward the spinner.',
  params: {
    /** Outer blade tip radius in UV units (kept <= 0.74 so skewed tips stay safely inside the quad). */
    radius: 0.72,
    /** Number of propeller blades (rounded to a whole number, 2..5). */
    blades: 3.0,
    /** Rolling-shutter lean strength: 0 straight blades, higher steepens the slanted boomerang wedges. */
    lean: 1.05,
    /** Whole revolutions per loop period; 0 holds steady for reduced motion. */
    spin: 2.0,
    /** Chord width multiplier of each blade wedge. */
    width: 1.0,
    /** Per-play random phase in 0..1. */
    phase: 0.0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float n = clamp(floor(p_blades + 0.5), 2.0, 5.0);
  float r = length(uv);

  // Rolling shutter readout physics: row uv.y is sampled at a delayed time proportional to uv.y,
  // rotating the propeller by an extra row-dependent angle that bends every blade into a slanted wedge.
  float spinSign = p_spin < -0.01 ? -1.0 : 1.0;
  float baseAngle = 6.2831853 * (p_spin * U + p_phase);
  // Nonlinear tip lag creates the signature steepened wedge & tip curving back toward the spinner.
  float rowDelay = p_lean * spinSign * (1.85 * uv.y + 0.48 * uv.y * abs(uv.y));
  float theta = baseAngle + rowDelay;
  vec2 p = rot2(-theta) * uv;

  // Fold polar angle into the nearest blade sector (analytic, zero loops).
  float sector = 6.2831853 / n;
  float ang = atan(p.y, p.x);
  float localAng = mod(ang + sector * 0.5, sector) - sector * 0.5;
  // Convert to blade-local coordinates: bx along blade length (0..p_radius), by across blade chord.
  float bx = r * cos(localAng);
  float by = r * sin(localAng);

  // Authentic cambered biplane paddle-blade profile: slender neck at hub, broad mid-chord, rounded tip.
  float t = clamp(bx / max(p_radius, 0.1), 0.0, 1.0);
  float neck = smoothstep(0.06, 0.24, t);
  float tipCap = sqrt(max(0.0, 1.0 - pow(max(0.0, (t - 0.62) / 0.38), 2.0)));
  // Wedge slant widens slightly on the leading/trailing chord under stronger rolling-shutter lean.
  float halfChord = (0.045 + 0.068 * p_width * (0.65 + 0.35 * sin(t * 3.14159265))) * neck * tipCap;
  // Slight organic sweep curve along the blade chord.
  float camber = 0.028 * p_lean * spinSign * t * t;
  float dxCap = max(0.08 * p_radius - bx, bx - p_radius);
  float dBlade = max(abs(by - camber) - halfChord, dxCap);

  // Subtle horizontal scanline micro-step on the trailing sheen for authentic rolling-shutter feel.
  float scanRipple = 0.5 + 0.5 * sin(uv.y * 54.0 - 6.2831853 * U);
  // Laminated wooden grain striations running along the blade span.
  float woodGrain = 0.5 + 0.5 * sin((by / max(halfChord, 0.015)) * 8.5 + t * 5.0);
  // High-contrast painted warning tip stripes near the outer 24% of each blade.
  float tipStripe = smoothstep(0.71, 0.76, t) * (1.0 - smoothstep(0.92, 0.96, t));
  float leadEdge = smoothstep(-halfChord * 0.2, halfChord * 0.85, by - camber);

  float bodyA = fillw(dBlade, 0.18);
  float edgeGuard = 1.0 - smoothstep(0.78, 0.96, r);
  float haloA = EDGE * 0.50 * halo(max(dBlade, 0.0), 0.10) * edgeGuard;
  float a = max(bodyA, haloA);

  // Three-role blade shading: c0 = blade face, c1 = trailing bevel & wood laminations, c2 = warning tip stripes & leading specular.
  vec3 col = mix(c1, c0, clamp(0.32 + 0.52 * leadEdge + 0.22 * woodGrain, 0.0, 1.0));
  col = mix(col, c2, clamp(tipStripe * 0.92 + smoothstep(0.65, 1.0, leadEdge) * 0.35 * scanRipple, 0.0, 1.0));
  // Compensate ink distance for the rolling-shutter shear stretch so cartoon outlines stay crisp and uniform.
  float inkD = dBlade * (1.0 + abs(p_lean) * r * 1.15);
  vec3 finalRgb = mix(c0, inked(col, inkD), clamp(bodyA / max(a, 1e-4), 0.0, 1.0));
  return vec4(finalRgb, a);
}`,
});

export const propSpinner = defineShape({
  name: 'prop-spinner',
  about:
    'The central spinning biplane nose cone and bolt collar anchoring the rolling-shutter skewed blades.',
  params: {
    /** Spinner cone radius in UV units (kept <= 0.55 so glow stays well inside the quad). */
    radius: 0.48,
    /** Whole revolutions per loop period; 0 holds steady for reduced motion. */
    spin: 2.0,
    /** Per-play random phase in 0..1. */
    phase: 0.0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float dCone = r - p_radius;
  float dRing = abs(r - p_radius * 0.72) - 0.04;

  // Six rotating mounting bolts around the spinner flange.
  float rot = 6.2831853 * (p_spin * U + p_phase);
  vec2 rp = rot2(-rot) * uv;
  float ang = atan(rp.y, rp.x);
  float cell = 6.2831853 / 6.0;
  float ba = floor(ang / cell + 0.5) * cell;
  float dBolt = length(rp - p_radius * 0.68 * vec2(cos(ba), sin(ba))) - p_radius * 0.11;

  // Offset gleaming specular highlight on the nose cone cap.
  float dSpec = length(uv - vec2(-p_radius * 0.22, p_radius * 0.22)) - p_radius * 0.28;

  float coneA = fillw(dCone, 0.25);
  float boltA = fillw(dBolt, 0.16);
  float specA = fillw(dSpec, 0.22);
  float edgeGuard = 1.0 - smoothstep(0.76, 0.95, r);
  float haloA = EDGE * 0.60 * halo(max(dCone, 0.0), 0.22) * edgeGuard;
  float a = max(coneA, haloA);

  vec3 base = mix(c2, c1, smoothstep(p_radius, p_radius * 0.2, r));
  base = mix(base, c0, clamp(specA * 0.82 + fillw(dRing, 0.18) * 0.35, 0.0, 1.0));
  base = mix(base, c2, clamp(boltA * 0.75, 0.0, 1.0));
  vec3 finalRgb = mix(c1, inked(base, dCone), clamp(coneA / max(a, 1e-4), 0.0, 1.0));
  return vec4(finalRgb, a);
}`,
});

export const shutterScanBeam = defineShape({
  name: 'shutter-scan-beam',
  about:
    'A sweeping horizontal rolling-shutter readout bar and crisp camera viewfinder brackets showing the row-by-row scan.',
  params: {
    /** Thickness of the sweeping scan bar & viewfinder brackets in UV units; 0 hides cleanly on flat themes. */
    width: 0.022,
    /** Whole downward readout sweeps per loop period; 0 holds steady for reduced motion. */
    sweeps: 2.0,
    /** Per-play random phase in 0..1. */
    phase: 0.0,
  },
  glsl: `vec4 shape(vec2 uv) {
  // Smooth downward row-by-row camera sensor sweep from y = +0.72 down to -0.72.
  // Scale bar thickness (never alpha) at the wrap edges so flat/pixel themes never show checkerboards.
  float frac = fract(p_sweeps * U + p_phase);
  float scanY = mix(0.72, -0.72, frac);
  float wrapEnv = p_sweeps > 0.01
    ? smoothstep(0.0, 0.10, frac) * (1.0 - smoothstep(0.90, 1.0, frac))
    : 1.0;
  float barW = p_width * wrapEnv;
  float dBar = max(abs(uv.y - scanY) - barW, abs(uv.x) - 0.74);

  // Subtle trailing readout echo glow just above the active scan row (soft themes only).
  float trailDist = uv.y - scanY;
  float trailMask = smoothstep(0.0, 0.02, trailDist) * (1.0 - smoothstep(0.02, 0.20, trailDist)) * step(abs(uv.x), 0.74);

  // Crisp L-shaped camera shutter gate corner brackets framing the readout area.
  vec2 q = abs(uv);
  float bx = 0.74;
  float by = 0.74;
  float arm = 0.16;
  float segH = max(abs(q.y - by), max(q.x - bx, (bx - arm) - q.x));
  float segV = max(abs(q.x - bx), max(q.y - by, (by - arm) - q.y));
  float dCorners = min(segH, segV) - p_width * 0.72;

  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float vis = step(0.55 * px, p_width);
  float barVis = step(0.65 * px, barW);

  float barA = fillw(dBar, 0.20) * barVis;
  float cornerA = fillw(dCorners, 0.16) * vis;
  float edgeGuard = (1.0 - smoothstep(0.80, 0.96, abs(uv.x))) * (1.0 - smoothstep(0.80, 0.96, abs(uv.y)));
  float glowA = EDGE * (0.55 * halo(max(dBar, 0.0), 0.095) * barVis + 0.28 * trailMask * wrapEnv * vis) * edgeGuard;
  float a = max(max(barA, cornerA), glowA);

  vec3 col = mix(c2, c0, 0.65);
  col = mix(col, c1, clamp(barA * 0.75 + cornerA * 0.25, 0.0, 1.0));
  return vec4(col, a);
}`,
});
