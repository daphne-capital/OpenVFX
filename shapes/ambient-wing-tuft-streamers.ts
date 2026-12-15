// Shapes for ambient.wing-tuft-streamers: swept test-wing upper skin, O(1) tiled masking-tape
// anchor grid, and aerodynamic dark yarn tufts lifting from slack into taut chordwise lines.
import { defineShape } from '../core/define.ts';

const WING_SDF = `
float sdBox(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}
float sdSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h);
}
// Slightly swept upper test-wing panel silhouette: rounded leading edge at -x, tapered trailing edge at +x.
float sdWing(vec2 p, float halfW) {
  float t = clamp((p.x + halfW) / max(2.0 * halfW, 0.2), 0.0, 1.0);
  float halfH = mix(0.64, 0.52, t);
  float sweepY = (t - 0.5) * -0.10;
  vec2 q = vec2(p.x, p.y - sweepY);
  return sdBox(q, vec2(halfW, halfH)) - 0.055;
}
`;

/**
 * Swept test-wing upper skin panel with airfoil camber shading, leading-edge calibration stripe,
 * chordwise rib seams and trailing flap line.
 * c0: light-alloy upper wing skin (primary), c1: cambered trailing shade & seams (secondary),
 * c2: leading-edge flight-test stripe & station markers (accent).
 */
export const wingUpperSkin = defineShape({
  name: 'wing-upper-skin',
  about: 'A swept aircraft test-wing upper skin with airfoil camber shading, rib seams and a leading-edge calibration stripe.',
  thin: '',
  params: {
    wingW: 1.08,
    gust: 0.85,
  },
  glsl: `${WING_SDF}
vec4 shape(vec2 uv) {
  vec2 p = vec2(uv.x * ASPECT, uv.y);
  float px = max(PIXEL, 0.004);
  float halfW = min(p_wingW, ASPECT * 0.86);

  float dWing = sdWing(p, halfW);
  float a = fillw(dWing, 0.28);

  // Chordwise fraction 0 at leading edge (-x) to 1 at trailing edge (+x).
  float chord = clamp((p.x + halfW) / max(2.0 * halfW, 0.2), 0.0, 1.0);

  // Airfoil upper camber lighting: clean bright alloy skin so dark yarn tufts read with sharp contrast.
  float crest = 1.0 - smoothstep(0.0, 0.82, abs(chord - 0.24));
  vec3 skinRgb = mix(mix(c0 * 0.78, c1 * 0.84, smoothstep(0.48, 1.0, chord)), c0, crest * 0.72);

  // Bold flight-test calibration stripe along the leading edge in c2 (accent).
  float inLeadStripe = fillw(chord - 0.14, 0.06) * fillw(0.03 - chord, 0.06);
  skinRgb = mix(skinRgb, c2 * 0.94, inLeadStripe * 0.92);

  // Trailing-edge flap hinge seam & subtle chordwise panel rib seams in c1 (secondary).
  float flapLine = fillw(abs(chord - 0.82) - max(0.012, px * 0.7), 0.08);
  float spanSeam = fillw(abs(abs(p.y) - 0.34) - max(0.010, px * 0.65), 0.08);
  skinRgb = mix(skinRgb, c1 * 0.45, clamp(flapLine * 0.85 + spanSeam * 0.55, 0.0, 0.9));

  // Subtle trailing-edge calibration accent band.
  float trailEdge = fillw(0.94 - chord, 0.05) * a;
  skinRgb = mix(skinRgb, c1 * 0.62, trailEdge * 0.65);

  return vec4(inked(skinRgb, dWing), a);
}`,
});

/**
 * Neat O(1) tiled grid of masking-tape anchor tabs stuck across the upper wing skin.
 * c0: bright masking-tape tab (core), c1: tuft knot anchor dot (accent), c2: tape seam shadow (secondary).
 */
export const wingTapeGrid = defineShape({
  name: 'wing-tape-grid',
  about: 'A neat grid of masking-tape strips holding rows of yarn tufts onto the test wing skin.',
  thin: '',
  params: {
    wingW: 1.08,
    spacing: 0.42,
  },
  glsl: `${WING_SDF}
vec4 shape(vec2 uv) {
  vec2 p = vec2(uv.x * ASPECT, uv.y);
  float px = max(PIXEL, 0.004);
  float halfW = min(p_wingW, ASPECT * 0.86);
  float stepS = clamp(p_spacing, 0.24, 0.68);

  // Clip strictly inside the working test area of the wing skin (behind the leading-edge stripe).
  float dInterior = max(sdWing(p, halfW - 0.14), (-halfW + 0.30) - p.x);
  float dRightClip = p.x - (halfW - 0.26);
  float inGrid = fillw(max(dInterior, dRightClip), 0.14);

  // Tile coordinates centered on each tape anchor cell.
  vec2 g = p / stepS;
  vec2 cell = floor(g + 0.5);
  vec2 lp = (g - cell) * stepS;

  // Sleek masking-tape strip oriented vertically (spanwise) holding the yarn root.
  vec2 tapeB = vec2(max(stepS * 0.078, px * 1.05), max(stepS * 0.15, px * 1.4));
  float dTape = sdBox(lp - vec2(-stepS * 0.24, 0.0), tapeB) - 0.005;
  float dKnot = length(lp - vec2(-stepS * 0.17, 0.0)) - max(stepS * 0.055, px * 0.9);

  float aTape = fillw(dTape, 0.14) * inGrid;
  float aKnot = fillw(dKnot, 0.12) * inGrid;
  float a = max(aTape, aKnot);

  vec3 rgb = mix(c0, c2 * 0.72, fillw(abs(dTape) - max(0.008, px * 0.5), 0.1) * 0.45);
  rgb = mix(rgb, c1, aKnot * 0.92);
  return vec4(rgb, a);
}`,
});

/**
 * Neat O(1) tiled grid of short dark yarn tufts anchored to the tape grid.
 * Lifts smoothly from slack rest angles (p_lift = 0) into taut chordwise lines along +x (p_lift = 1),
 * rippling organically with passing gusts over the 2-second loop.
 * c0: dark yarn strand body (secondary), c1: sunlit yarn highlight rim (accent), c2: lifted tip glint (core).
 */
export const wingYarnTufts = defineShape({
  name: 'wing-yarn-tufts',
  about: 'A grid of dark yarn tufts anchored across the wing that lift and stream along the chord in passing gusts.',
  thin: '',
  params: {
    wingW: 1.08,
    spacing: 0.42,
    tuftLen: 0.72,
    lift: 1.0,
    gust: 0.85,
    calm: 0,
  },
  glsl: `${WING_SDF}
vec4 shape(vec2 uv) {
  vec2 p = vec2(uv.x * ASPECT, uv.y);
  float px = max(PIXEL, 0.004);
  float flatMode = step(EDGE, 0.2);
  float halfW = min(p_wingW, ASPECT * 0.86);
  float stepS = clamp(p_spacing, 0.24, 0.68);
  float phase = p_calm > 0.5 ? 0.0 : U * 6.2831853;

  // Keep tufts anchored strictly inside the wing skin test grid.
  float dInterior = max(sdWing(p, halfW - 0.10), (-halfW + 0.26) - p.x);
  float inWing = fillw(dInterior, 0.14);

  // Tile coordinates matching wingTapeGrid exactly.
  vec2 g = p / stepS;
  vec2 cell = floor(g + 0.5);
  vec2 lp = (g - cell) * stepS;

  // Per-tuft deterministic slack angle before airspeed builds (using small wrapped hash inputs).
  vec2 hCell = mod(cell + 37.0, 29.0);
  float r1 = hash21(hCell + vec2(fract(PLAY * 11.3) * 5.0, 1.7));
  float r2 = hash21(hCell + vec2(3.1, fract(PLAY * 17.7) * 5.0));

  // Anchor root sits right on the tape knot at x = -0.18 * stepS.
  vec2 root = vec2(-stepS * 0.18, 0.0);
  float len = stepS * clamp(p_tuftLen, 0.28, 1.05) * 0.86;

  // Slack pre-run angle droops downward/angled; as p_lift -> 1 each tuft lifts into a steady chordwise line with gust ripple.
  float slackAng = mix(-1.35, -0.45, r1) + (r2 - 0.5) * 0.5;
  float gustWave = p_calm > 0.5 ? 0.0 : sin(phase * 2.0 - cell.x * 1.25 + cell.y * 0.95 + r1 * 6.2831853);
  float trailFactor = clamp((cell.x * stepS + halfW) / max(2.0 * halfW, 0.2), 0.25, 1.0);
  float flutterAng = gustWave * 0.30 * p_gust * (0.45 + 0.55 * trailFactor);

  float liftT = clamp(p_lift, 0.0, 1.0);
  float ang = mix(slackAng, flutterAng, liftT);

  // Curved 2-segment dark yarn strand (root -> mid -> whipping tip).
  vec2 d1 = vec2(cos(ang), sin(ang));
  float tipBend = ang + (p_calm > 0.5 ? 0.0 : 0.34 * p_gust * cos(phase * 2.0 - cell.x * 1.4 + r2 * 6.2831853) * liftT);
  vec2 d2 = vec2(cos(tipBend), sin(tipBend));

  vec2 midPt = root + d1 * (len * 0.52);
  vec2 tipPt = midPt + d2 * (len * 0.48);

  float yarnR = max(stepS * 0.064, px * 1.25);
  float dSeg1 = sdSeg(lp, root, midPt) - yarnR;
  float dSeg2 = sdSeg(lp, midPt, tipPt) - yarnR * 0.80;
  float dYarn = min(dSeg1, dSeg2);

  // Clip out cells whose anchor root falls outside the wing grid so no clipped half-tufts float off the rim.
  vec2 rootWorld = cell * stepS + root;
  float rootIn = step(sdWing(rootWorld, halfW - 0.14), 0.0) * step(-halfW + 0.30, rootWorld.x) * step(rootWorld.x, halfW - 0.26);

  float aFill = fillw(dYarn, 0.14) * inWing * rootIn;
  float aGlow = flatMode > 0.5 ? 0.0 : EDGE * 0.18 * halo(max(dYarn, 0.0), 0.028) * inWing * rootIn;
  float a = max(aFill, aGlow);

  // Deep dark yarn body (hue-pure darkened c0) with crisp sunlit tip glint in c1 (accent) & c2 (core).
  float tipFrac = clamp(length(lp - root) / max(len, 0.05), 0.0, 1.0);
  vec3 yarnCol = mix(c0 * 0.24, mix(c0 * 0.38, c1 * 0.92, 0.42), smoothstep(0.45, 1.0, tipFrac));
  yarnCol = mix(yarnCol, c2, smoothstep(0.78, 1.0, tipFrac) * 0.35 * liftT);
  vec3 rgb = mix(c0 * 0.35, yarnCol, aFill);
  return vec4(rgb, a);
}`,
});
