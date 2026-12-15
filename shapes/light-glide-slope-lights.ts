// Shapes for light.glide-slope-lights: a mown airfield grass strip verge with runway edge border, four square
// aviation glide-slope (PAPI) lamp housings, four luminous square lenses shifting from high/white to low/red
// one by one from outermost inward, and four matching tilted optical approach beams.
//
// All animated terms read U (0..1) with integer cycles per period for seamless sustained looping. All colours
// come strictly from c0, c1, c2 and inked(). Loops are strictly 4 steps (<= 8), 100% WGSL-portable.
import { defineShape } from '../core/define.ts';

/** Mown grass airfield verge, painted runway edge stripe on the right, and mounting rail pad under the 4 lamps. */
export const glideGrassStrip = defineShape({
  name: 'glide-grass-strip',
  about: 'Airfield grass verge beside a runway edge with mounting conduit and stake markers: c0 mown turf, c1 runway edge stripe and grass highlight, c2 conduit stakes and border.',
  params: {
    /** Horizontal spacing multiplier for the four-lamp row (0.65..1.5). */
    spacing: 1,
    /** Per-play seed offset for subtle grass tuft pattern. */
    phase: 0,
    /** 1 for flat themes, 0 for soft themes. */
    solid: 0,
  },
  glsl: `
float ggBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 ggOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float sp = clamp(p_spacing, 0.65, 1.5);
  float W = 1.38 * sp;
  float H = 0.56;
  vec2 p = uv * vec2(W, H);

  // Grass verge mound sitting cleanly below the shared lamp-row anchor (y = -0.22 in local coords).
  float tuft = 0.024 * sin(p.x * 16.0 + p_phase * 6.2831853) * (0.6 + 0.4 * sin(p.x * 5.2));
  float dTurf = ggBox(p - vec2(0.0, -0.22 + tuft * 0.5), vec2(W * 0.94, 0.19), 0.085);
  float dTurfN = dTurf / H;
  float turfA = fillw(dTurfN, 0.28);

  // Mown diagonal grass bands modulated subtly between c0 and c1.
  float mow = 0.5 + 0.5 * sin((p.x * 4.5 + p.y * 3.0) + p_phase * 5.0);
  float mowBand = mix(mow, step(0.5, mow), S);
  vec3 turfCol = mix(c0, c1, 0.16 * mowBand);

  // Runway edge apron painted border on the right side (inward toward the strip).
  float dEdgeStripe = ggBox(p - vec2(W * 0.72, -0.22), vec2(W * 0.16, 0.11), 0.03);
  float stripeA = fillw(dEdgeStripe / H, 0.28) * turfA;
  turfCol = mix(turfCol, c1, stripeA * 0.78);

  // Horizontal power conduit bar & stake markers linking the four lamp plinths in c2 (accent).
  float dConduit = ggBox(p - vec2(0.0, -0.13), vec2(W * 0.76, 0.032), 0.015);
  float dStakes = 10.0;
  float stepX = 0.56 * sp;
  for (int i = 0; i < 4; i++) {
    float lx = (float(i) - 1.5) * stepX;
    float dPad = ggBox(p - vec2(lx, -0.13), vec2(0.14 * sp, 0.065), 0.02);
    dStakes = min(dStakes, dPad);
  }
  float dHardware = min(dConduit, dStakes);
  float hwA = fillw(dHardware / H, 0.28) * turfA;
  turfCol = mix(turfCol, c2, hwA * 0.92);

  vec4 col = vec4(inked(turfCol, dTurfN), turfA);
  float haloA = (1.0 - S) * EDGE * 0.20 * halo(max(dTurfN, 0.0), 0.14);
  col = ggOver(col, vec4(c1, haloA));
  return col;
}`,
});

/** Four sturdy square aviation PAPI lamp housings with twin mounting legs and top sun-hood visors. */
export const glideLampHousings = defineShape({
  name: 'glide-lamp-housings',
  about: 'Four square approach-lamp metal housings with twin mounting legs and hood visors: c0 metal boxes, c1 bevel edge highlight, c2 side brackets.',
  params: {
    /** Horizontal spacing multiplier (0.65..1.5). */
    spacing: 1,
    /** Size multiplier for the square boxes (0.65..1.4). */
    lensSize: 1,
    /** 1 for flat themes, 0 for soft themes. */
    solid: 0,
  },
  glsl: `
float ghBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 ghOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float sp = clamp(p_spacing, 0.65, 1.5);
  float ls = clamp(p_lensSize, 0.65, 1.4);
  float W = 1.38 * sp;
  float H = 0.56;
  vec2 p = uv * vec2(W, H);

  float stepX = 0.56 * sp;
  float boxR = min(0.175 * ls, stepX * 0.41);
  float dBoxes = 10.0;
  float dBrackets = 10.0;
  float dBevel = 10.0;

  for (int i = 0; i < 4; i++) {
    float lx = (float(i) - 1.5) * stepX;
    vec2 q = p - vec2(lx, 0.06);
    float dBox = ghBox(q, vec2(boxR, boxR * 0.94), 0.032 * ls);
    float dHood = ghBox(q - vec2(0.0, boxR * 0.88), vec2(boxR * 1.08, 0.032 * ls), 0.014);
    float dLegL = ghBox(q - vec2(-boxR * 0.62, -boxR * 1.24), vec2(0.032 * ls, 0.12), 0.01);
    float dLegR = ghBox(q - vec2(boxR * 0.62, -boxR * 1.24), vec2(0.032 * ls, 0.12), 0.01);
    float dUnit = min(min(dBox, dHood), min(dLegL, dLegR));
    dBoxes = min(dBoxes, dUnit);
    // Side mounting lugs in c2 (accent).
    float dLug = ghBox(vec2(abs(q.x) - boxR * 1.05, q.y), vec2(0.032 * ls, 0.065 * ls), 0.012);
    dBrackets = min(dBrackets, dLug);
    dBevel = min(dBevel, abs(dBox + 0.025) - 0.012);
  }

  float dBoxesN = dBoxes / H;
  float boxesA = fillw(dBoxesN, 0.25);
  float bevelA = fillw(dBevel / H, 0.28) * boxesA;
  float brkA = fillw(dBrackets / H, 0.26);

  vec3 boxCol = mix(c0, c1, bevelA * 0.45);
  vec4 col = vec4(inked(boxCol, dBoxesN), boxesA);
  col = ghOver(vec4(inked(c2, dBrackets / H), brkA), col);
  return col;
}`,
});

/** Four luminous square optical lenses shifting from high/white (c0/c1) to low/red (c2) outermost-to-inward. */
export const glideLampLenses = defineShape({
  name: 'glide-lamp-lenses',
  about: 'Four square approach-lamp optical lenses shifting one by one from outermost inward between white/high (c0/c1) and red/low (c2).',
  params: {
    /** Horizontal spacing multiplier (0.65..1.5). */
    spacing: 1,
    /** Size multiplier for the square lenses (0.65..1.4). */
    lensSize: 1,
    /** Complete approach tilt sweeps per period (1..3). Rounded. */
    shifts: 1,
    /** Baseline tilt bias (-0.65 high white .. +0.65 low red). */
    bias: 0,
    /** Lamp glow brightness & bloom reach (0.35..1.85). */
    glow: 1,
    /** Per-play seed offset for tilt phase. */
    phase: 0,
    /** 1 when calm (reduced motion: steady classic 2-white 2-red on-path reading), 0 normal. */
    calm: 0,
    /** 1 for flat themes, 0 for soft themes. */
    solid: 0,
  },
  glsl: `
float glBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 glOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float C = clamp(p_calm, 0.0, 1.0);
  float sp = clamp(p_spacing, 0.65, 1.5);
  float ls = clamp(p_lensSize, 0.65, 1.4);
  float shifts = max(1.0, floor(p_shifts + 0.5));
  float g = clamp(p_glow, 0.35, 1.85);

  float W = 1.38 * sp;
  float H = 0.56;
  vec2 p = uv * vec2(W, H);

  // Smooth periodic approach tilt progress (0 = all white/high .. 4 = all red/low), seamless over U.
  // Starts outermost (left, index 0) and moves inward (1, 2, 3), then tilts smoothly back.
  float wave = 0.5 - 0.5 * cos(U * shifts * TURN + p_phase * TURN);
  float level = mix(0.45 + 3.1 * wave, 2.0, C) + p_bias * 1.95;

  float stepX = 0.56 * sp;
  float lensR = min(0.125 * ls, stepX * 0.30);
  vec4 col = vec4(0.0);

  for (int i = 0; i < 4; i++) {
    float idx = float(i);
    float lx = (idx - 1.5) * stepX;
    vec2 q = p - vec2(lx, 0.06);

    // Outermost lamp (idx 0) shifts first, then 1, 2, 3 moving inward.
    float isRed = smoothstep(idx + 0.15, idx + 0.85, level);
    isRed = mix(isRed, step(0.5, isRed), S * 0.65);

    // Crisp square Fresnel lens face.
    float dLens = glBox(q, vec2(lensR, lensR * 0.92), 0.024 * ls);
    float dLensN = dLens / H;
    float lensA = fillw(dLensN, 0.24);

    // Inner bright optical filament square & subtle horizontal Fresnel ribs.
    float dCore = glBox(q, vec2(lensR * 0.56, lensR * 0.52), 0.015 * ls);
    float coreA = fillw(dCore / H, 0.26);
    float fresnel = 0.5 + 0.5 * sin(q.y * 55.0);

    // White/high state uses c0 (primary) + c1 (core); Red/low state uses c2 (accent) + c1 (core).
    vec3 lampBase = mix(c0, c2, isRed);
    vec3 lensRgb = mix(lampBase, c1, clamp(coreA * (0.48 + 0.26 * (1.0 - isRed)) + fresnel * 0.14 * (1.0 - S), 0.0, 0.9));

    // Soft optical bloom around each square lens (soft themes only).
    float bloomR = (0.20 + 0.18 * g) * ls;
    float bloomA = (1.0 - S) * EDGE * (0.42 + 0.30 * g) * halo(max(dLensN, 0.0), bloomR);
    col = glOver(vec4(mix(lampBase, c1, 0.35), bloomA), col);

    // Flat themes: crisp outer luminous square frame ring scaling visibly with lampGlow.
    float rimW = 0.014 + 0.020 * g;
    float dGlowRim = abs(dLens - rimW * 0.65) - rimW * 0.45;
    float rimA = S * step(0.55, g) * fillw(dGlowRim / H, 0.25);
    col = glOver(vec4(mix(lampBase, c1, 0.55), rimA), col);

    // Crisp square lens on top.
    col = glOver(vec4(inked(lensRgb, dLensN * 1.4), lensA), col);
  }
  return col;
}`,
});

/** Four angled optical approach light cones projecting upward from each square lens, matching its live state. */
export const glideSlopeBeams = defineShape({
  name: 'glide-slope-beams',
  about: 'Four tilted optical approach cones projecting upward from the four square lamps in sync with their white-to-red state.',
  params: {
    /** Horizontal spacing multiplier (0.65..1.5). */
    spacing: 1,
    /** Vertical reach of the four beams (0.4..1.7). */
    height: 1,
    /** Complete approach tilt sweeps per period (1..3). Rounded. */
    shifts: 1,
    /** Baseline tilt bias (-0.65..+0.65). */
    bias: 0,
    /** Glow intensity multiplier (0.35..1.85). */
    glow: 1,
    /** Retraction factor 0..1 anchored to the lamp lenses (close.p retracts beams cleanly back into the lamps). */
    open: 1,
    /** Per-play seed offset matching lenses. */
    phase: 0,
    /** 1 when calm (reduced motion), 0 normal. */
    calm: 0,
    /** 1 for flat themes (crisp solid widening light cones, zero translucent ghost), 0 for soft themes. */
    solid: 0,
  },
  glsl: `
vec4 gbOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float C = clamp(p_calm, 0.0, 1.0);
  float sp = clamp(p_spacing, 0.65, 1.5);
  float bh = clamp(p_height, 0.4, 1.7);
  float op = clamp(p_open, 0.0, 1.0);
  float shifts = max(1.0, floor(p_shifts + 0.5));
  float g = clamp(p_glow, 0.35, 1.85);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  if (op < 0.03) return vec4(0.0);

  float W = 1.48 * sp;
  float H = 0.72 * bh;
  vec2 p = uv * vec2(W, H);

  float wave = 0.5 - 0.5 * cos(U * shifts * TURN + p_phase * TURN);
  float level = mix(0.45 + 3.1 * wave, 2.0, C) + p_bias * 1.95;
  // Optical tilt angle leans gently as the approach tilts from high to low.
  float tilt = -0.22 + (level - 2.0) * 0.085;

  float stepX = 0.56 * sp;
  vec4 col = vec4(0.0);

  for (int i = 0; i < 4; i++) {
    float idx = float(i);
    float lx = (idx - 1.5) * stepX;
    // Beam base sits anchored at bottom of quad (y = -H + 0.06) and retracts straight back down into the lens as op -> 0.
    vec2 q = p - vec2(lx, -H + 0.06);
    float yUp = q.y;
    float maxY = max(H * 1.82 * op, 0.05);
    float tY = clamp(yUp / maxY, 0.0, 1.0);
    // Shear x along the glide-slope tilt angle.
    float xBeam = q.x - yUp * tilt;

    float isRed = smoothstep(idx + 0.15, idx + 0.85, level);
    isRed = mix(isRed, step(0.5, isRed), S * 0.65);
    vec3 beamCol = mix(c0, c2, isRed);
    beamCol = mix(beamCol, c1, (1.0 - tY) * 0.45);

    // Soft themes: widening volumetric optical cone fading softly upward.
    float coneW = (0.10 + (0.14 + 0.08 * g) * tY) * (0.45 + 0.55 * op);
    float sideSoft = 1.0 - smoothstep(coneW * 0.2, coneW, abs(xBeam));
    float vertSoft = smoothstep(0.0, 0.08, tY) * (1.0 - smoothstep(0.32, 1.0, tY));
    float softA = sideSoft * vertSoft * (0.24 + 0.18 * g) * step(0.0, yUp) * op;

    // Flat themes: crisp solid widening comic/pixel spotlight cones anchored to each lens (zero translucent wash).
    float minW = max(0.042, 1.15 * px * H);
    float flatW = max(minW, (0.062 + 0.016 * g + (0.058 + 0.022 * g) * tY) * (0.4 + 0.6 * op));
    float topCap = maxY * 0.64;
    float dFlat = max(abs(xBeam) - flatW, max(-yUp + 0.04, yUp - topCap));
    float flatA = fillw(dFlat / max(H, 0.3), 0.24) * step(0.08, topCap);

    float a = mix(softA, flatA, S);
    col = gbOver(vec4(inked(beamCol, mix(1.0, dFlat / max(H, 0.3), S)), clamp(a, 0.0, 1.0)), col);
  }
  return col;
}`,
});
