// Shapes for light.cel-animation-backlight: a frosted glass cel-animation light table, a rising backlight column,
// and a stack of painted clear acetate sheets that illuminate in turn from bottom to top.
//
// All animation reads U (0..1) with integer cycle counts (never T or SEED), so sustained loops wrap seamlessly.
import { defineShape } from '../core/define.ts';

/** Shared world-to-uv stage and stack geometry inputs read by all three shapes. */
const TABLE = {
  /** Quad half-width in world units. */
  hx: 2.2,
  /** Quad half-height in world units. */
  hy: 1.7,
  /** Half-width of each acetate sheet in world units. */
  sheetW: 1.45,
  /** Perspective vertical ratio of each foreshortened sheet (0.28..0.58). */
  tilt: 0.42,
  /** Vertical gap between consecutive stacked sheets in world units. */
  gap: 0.30,
  /** Number of stacked acetate sheets (2..6). */
  sheets: 4,
  /** Sideways fan skew per sheet in world units (-0.35..0.35). */
  skew: 0.24,
  /** Backlight strength multiplier (0.35..1.85). */
  glow: 1.0,
  /** Integer upward light-pass cycles per period (1..3). */
  climb: 1,
  /** 1 for flat themes (fx.look.solid > 0); 0 for soft-light themes. */
  solid: 0,
  /** 1 in calm reduced-motion mode; 0 for full motion. */
  calm: 0,
  /** Per-play random seed offset in 0..1. */
  phase: 0,
};

// Shared isometric-like cel sheet SDF: a slightly perspective-slanted rounded rectangle representing an acetate cel
// lying on a studio animation desk, plus straight-alpha compositor.
const CEL_GLSL = `
// Signed distance to a gently perspective-tilted cel sheet centred at origin with half-size (w, h).
// Returns distance in world units (negative inside).
float sdCelSheet(vec2 p, float w, float h) {
  float ny = clamp(p.y / max(h, 0.05), -1.2, 1.2);
  vec2 q = vec2(p.x - 0.14 * p.y, p.y);
  float wTap = w * (1.0 - 0.07 * ny);
  vec2 b = vec2(max(wTap - 0.06, 0.05), max(h - 0.06, 0.04));
  vec2 d = abs(q) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - 0.06;
}
vec4 celOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
// Bottom table vertical anchor in world units, centring the whole stack around y = 0.
float tableBaseY() {
  float n = clamp(floor(p_sheets + 0.5), 2.0, 6.0);
  return -0.5 * (n - 1.0) * p_gap - 0.14;
}
// Centre of sheet index fi (0 = bottom sheet right over glass, n-1 = top sheet).
vec2 sheetCenter(float fi, float n) {
  float mid = 0.5 * (n - 1.0);
  float sx = (fi - mid) * p_skew * 0.44;
  float sy = tableBaseY() + 0.15 + fi * p_gap;
  return vec2(sx, sy);
}`;

export const celFrostedGlass = defineShape({
  name: 'cel-frosted-glass',
  about:
    'Frosted glass light-table slab beneath the cel stack with a warm glowing lamp hot-spot and top peg bar: ' +
    'c0 table frame bezel, c1 bright under-glass lamp core, c2 frosted glass wash.',
  params: {
    ...TABLE,
    /** Bezel thickness for flat-theme thinning. */
    width: 0.08,
  },
  thin: 'width',
  glsl: `${CEL_GLSL}
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  vec2 w = uv * vec2(p_hx, p_hy);

  float baseY = tableBaseY();
  float gw = p_sheetW * 1.08;
  float gh = p_sheetW * p_tilt * 1.08;
  vec2 p = w - vec2(0.0, baseY);

  // Outer lightbox frame & slightly recessed glowing frosted glass pane.
  float dOuter = sdCelSheet(p, gw, gh);
  float dGlass = sdCelSheet(p - vec2(0.0, 0.02), gw * 0.87, gh * 0.81);

  // Classic 3-pin cel animation peg bar along the rear-top rim of the frosted glass.
  float pegY = gh * 0.84;
  vec2 pegP = p - vec2(0.14 * pegY, pegY);
  vec2 pegBox = abs(pegP) - vec2(gw * 0.52, 0.055);
  float dPegBar = length(max(pegBox, 0.0)) + min(max(pegBox.x, pegBox.y), 0.0) - 0.015;
  float dPinL = length(pegP - vec2(-gw * 0.34, 0.0)) - 0.038;
  float dPinC = length(pegP) - 0.044;
  float dPinR = length(pegP - vec2(gw * 0.34, 0.0)) - 0.038;
  float dPins = min(dPinL, min(dPinC, dPinR));

  float dFrame = min(dOuter, dPegBar);
  float dFrameUv = dFrame / max(p_hy, 0.1);
  float dGlassUv = dGlass / max(p_hy, 0.1);

  float frameA = fillw(dFrameUv, 0.38);
  float glassA = fillw(dGlassUv, 0.35);
  float pinA = fillw(dPins / max(p_hy, 0.1), 0.25);

  // Warm lamp hot-spot pulsing beneath the frosted glass as each light wave launches upward.
  float climbSpd = floor(p_climb + 0.5);
  float breath = p_calm > 0.5 ? 0.5 : 0.5 + 0.5 * cos(TURN * climbSpd * U + p_phase * TURN);
  float gStr = clamp(p_glow, 0.25, 2.0);
  vec2 radial = vec2((p.x - 0.14 * p.y) / max(gw * 0.78, 0.1), p.y / max(gh * 0.75, 0.1));
  float spot = clamp(1.0 - length(radial), 0.0, 1.0);
  float hotSpot = pow(spot, 1.65) * (0.52 + 0.38 * clamp(gStr * 0.65, 0.2, 1.35)) * (0.78 + 0.22 * breath);

  // Subtle frosted glass halo spilling slightly past the table rim on soft themes.
  float spill = (1.0 - S) * EDGE * 0.38 * min(gStr, 1.4) * halo(max(dOuter / max(p_hy, 0.1), 0.0), 0.14);

  vec3 glassCol = mix(c2, c1, clamp(mix(hotSpot, step(0.45, hotSpot) * 0.85, S * 0.75), 0.0, 1.0));
  vec3 col = mix(c0, glassCol, glassA);
  col = mix(col, mix(c0, c2, 0.35), fillw(dPegBar / max(p_hy, 0.1), 0.28) * (1.0 - glassA));
  col = mix(col, c1, pinA * 0.9);

  float a = clamp(max(frameA, spill), 0.0, 1.0);
  float on = step(mix(1e-4, 0.5 * px, S), p_width);
  return vec4(inked(col, frameA > 0.1 ? dFrameUv : 1.0), a * on);
}`,
});

export const celBacklightBeam = defineShape({
  name: 'cel-backlight-beam',
  about:
    'Soft rising light column and climbing studio rays passing up from the frosted glass through and above the stacked cels: ' +
    'c0 bright beam heart, c1 warm mid glow, c2 upper scatter wash.',
  params: {
    ...TABLE,
    /** Beam width scale for flat-theme thinning. */
    width: 0.1,
  },
  thin: 'width',
  glsl: `${CEL_GLSL}
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  vec2 w = uv * vec2(p_hx, p_hy);

  float n = clamp(floor(p_sheets + 0.5), 2.0, 6.0);
  float baseY = tableBaseY();
  float stackH = (n - 1.0) * p_gap + 0.45;
  float gStr = clamp(p_glow, 0.25, 2.0);
  float climbSpd = floor(p_climb + 0.5);

  // Height fraction 0 at frosted glass -> 1 extending gracefully above the top acetate sheet.
  float beamSpan = stackH + p_sheetW * p_tilt * 0.92;
  float hNorm = (w.y - baseY) / max(beamSpan, 0.35);
  float inH = smoothstep(-0.02, 0.12, hNorm) * (1.0 - smoothstep(0.62, 0.96, hNorm));

  // Beam widens gently as light scatters upward through successive acetate sheets.
  float midShift = (clamp(hNorm, 0.0, 1.0) - 0.42) * p_skew * 0.32 * (n - 1.0);
  float halfW = p_sheetW * (0.74 + 0.22 * clamp(hNorm, 0.0, 1.0));
  float xRel = abs(w.x - midShift) / max(halfW, 0.1);
  float xEnv = 1.0 - smoothstep(0.32, 0.98, xRel);

  // Climbing light wave ascending cleanly through the stack (periodic in U with zero seam).
  float wavePos = p_calm > 0.5 ? 0.6 : fract(U * climbSpd + p_phase);
  float dWave = abs(fract(hNorm - wavePos + 0.5) - 0.5);
  float climbPulse = exp(-pow(dWave / 0.14, 2.0));

  // Soft vertical studio light rays on soft themes.
  float rayTex = 0.48 + 0.52 * sin((w.x - midShift) * (6.2 / max(p_sheetW, 0.4)) + p_phase * TURN);
  float softA = inH * xEnv * (0.16 + 0.28 * clamp(gStr * 0.65, 0.2, 1.4)) * (0.58 + 0.42 * rayTex) * (0.55 + 0.85 * climbPulse);

  // Flat themes (toon/pixel): 3 crisp solid rising light-shaft streaks slanted subtly with the desk perspective.
  float rx = (w.x - 0.14 * (w.y - baseY) - midShift) / max(halfW, 0.1);
  float r1 = abs(rx + 0.56);
  float r2 = abs(rx);
  float r3 = abs(rx - 0.56);
  float dRay = min(r1, min(r2, r3)) * halfW / max(p_hy, 0.1);
  float rayW = max((0.028 + 0.022 * clamp(gStr * 0.6, 0.2, 1.3) * (0.7 + 0.6 * climbPulse)) * (1.0 - 0.45 * clamp(hNorm, 0.0, 1.0)) / max(p_hy, 0.1), 0.78 * PIXEL * S);
  float solidBand = step(0.1, hNorm) * step(hNorm, 0.90);
  float solidA = stroke(dRay, rayW) * solidBand * step(0.3, gStr) * step(0.03, p_width);

  float a = clamp(mix(softA, solidA, S), 0.0, 1.0);
  // Warm core on the climbing pulse -> primary mid -> accent upper scatter.
  vec3 col = mix(c1, c2, clamp(smoothstep(0.3, 0.95, hNorm) * 0.85, 0.0, 1.0));
  col = mix(col, c0, clamp(climbPulse * 0.75 + (1.0 - hNorm) * 0.3, 0.0, 1.0));

  float on = step(mix(1e-4, 0.5 * px, S), p_width);
  return vec4(col, a * on);
}`,
});

export const celAcetateStack = defineShape({
  name: 'cel-acetate-stack',
  about:
    'A stack of 2..6 clear painted acetate cel sheets resting above the frosted glass: light climbs through each ' +
    'sheet in turn so deeper layers show a faint cool wash (c2) and top layers glow warm (c0, c1) with crisp painted cel motifs.',
  params: {
    ...TABLE,
    /** Edge rim width of each acetate sheet, in world units. */
    width: 0.048,
  },
  thin: 'width',
  glsl: `${CEL_GLSL}
// Distinct cel-animation keyframe breakdown painted across each acetate sheet: a sweeping crescent arc + star dab
// advancing smoothly across sheets so the stacked transparencies show authentic multiplane cel animation depth!
float sdCelArt(vec2 lp, float fi, float sw, float sh) {
  float ang = fi * 0.42 - 0.55;
  vec2 c = vec2((fi - 2.0) * 0.11 * sw, (fi - 2.0) * 0.03 * sh);
  vec2 r = rot2(ang) * (lp - c);
  float rad = min(sw, sh) * (0.48 + 0.04 * mod(fi, 3.0));
  // Bold sweeping brushstroke crescent on each cel.
  float dRing = abs(length(r / vec2(1.55, 0.85)) - rad) - 0.11 * min(sw, sh);
  float dCut = -(r.x + 0.15 * rad);
  float dCrescent = max(dRing, dCut);
  // Secondary painted gouache orb advancing across the animation frame.
  vec2 orbP = lp - c - vec2(0.28 * sw, -0.05 * sh);
  float dOrb = length(orbP / vec2(1.25, 0.82)) - 0.19 * min(sw, sh);
  return min(dCrescent, dOrb);
}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  vec2 w = uv * vec2(p_hx, p_hy);

  float n = clamp(floor(p_sheets + 0.5), 2.0, 6.0);
  float sw = p_sheetW * 0.94;
  float sh = p_sheetW * p_tilt * 0.90;
  float gStr = clamp(p_glow, 0.25, 2.0);
  float climbSpd = floor(p_climb + 0.5);
  float wavePos = p_calm > 0.5 ? 0.75 : fract(U * climbSpd + p_phase);

  vec4 acc = vec4(0.0);

  // Draw sheets bottom-to-top (i = 0..5) using a branch-free active factor so GPU derivatives & WGSL stay clean.
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    float inStack = step(fi, n - 0.5);
    float level = fi / max(n - 1.0, 1.0); // 0 = deepest bottom sheet, 1 = warm top sheet

    vec2 ctr = sheetCenter(fi, n);
    vec2 lp = w - ctr;

    // Distinct light-pass crest illuminating each sheet in turn as the backlight climbs bottom-to-top.
    float dWave = abs(fract(level - wavePos + 0.5) - 0.5);
    float lit = exp(-pow(dWave / 0.16, 2.0));
    lp.y -= (p_calm > 0.5 ? 0.0 : 0.042 * lit * min(gStr, 1.4));

    float dSheet = sdCelSheet(lp, sw, sh);
    float dUv = dSheet / max(p_hy, 0.1);
    float inSheet = fillw(dUv, 0.36);

    // Punched 3-hole registration slots near the rear edge of each acetate sheet.
    float holeY = sh * 0.74;
    vec2 hp = lp - vec2(0.14 * holeY, holeY);
    float dH1 = length(hp - vec2(-sw * 0.34, 0.0)) - 0.042;
    float dH2 = length(hp) - 0.046;
    float dH3 = length(hp - vec2(sw * 0.34, 0.0)) - 0.042;
    float dHoles = min(dH1, min(dH2, dH3));
    float holeCut = 1.0 - fillw(dHoles / max(p_hy, 0.1), 0.22);

    // Glowing beveled acetate rim: flares brightly when the climbing light wave reaches this sheet!
    float rimW = max((p_width * (0.78 + 0.35 * level + 0.65 * lit * clamp(gStr * 0.65, 0.2, 1.3))) / max(p_hy, 0.1), 0.84 * PIXEL * S);
    float rimA = max(stroke(dUv, rimW), (1.0 - S) * EDGE * (0.45 + 0.45 * level + 0.55 * lit) * clamp(gStr * 0.65, 0.25, 1.35) * halo(abs(dUv), rimW * 2.8));

    // Painted gouache cel motif inside each sheet.
    float dArt = sdCelArt(lp, fi, sw, sh);
    float artA = fillw(dArt / max(p_hy, 0.1), 0.32) * inSheet * holeCut;

    // Deeper layers (level ~ 0) show a faint deep wash (c2 = secondary);
    // Upper layers warm through c0 (primary) toward c1 (accent) when lit!
    vec3 washCol = mix(c2, c0, clamp(0.14 + 0.72 * level + 0.32 * lit, 0.0, 1.0));
    vec3 artCol = mix(c2, c1, clamp(0.35 + 0.65 * level + 0.25 * lit, 0.0, 1.0));
    vec3 rimCol = mix(c0, c1, clamp(0.28 * level + 0.72 * lit, 0.0, 1.0));

    // Soft themes: translucent acetate sheets with bold painted cel art clearly visible even over bright neon glow.
    float sheetFillSoft = inSheet * holeCut * (0.14 + 0.22 * level + 0.24 * lit * min(gStr, 1.4));
    float artSoft = artA * (0.58 + 0.38 * level);
    // Flat themes (toon/pixel): crisp acetate rims + bold painted cel motifs + solid warm top sheet (zero grey smudges).
    float sheetFillSolid = inSheet * holeCut * step(0.62, level) * 1.0;
    float fillA = mix(sheetFillSoft, sheetFillSolid, S);
    float paintA = mix(artSoft, artA, S);

    // Combine wash, painted cel motif, and glowing acetate rim for this sheet.
    vec3 sCol = washCol;
    float sA = fillA;
    if (paintA > 0.01) {
      float m = clamp(paintA / max(sA + paintA * (1.0 - sA), 1e-4), 0.0, 1.0);
      sCol = mix(sCol, artCol, m);
      sA = sA + paintA * (1.0 - sA);
    }
    if (rimA > 0.01) {
      float rA = rimA * mix(0.55 + 0.45 * clamp(level + lit, 0.0, 1.0), 1.0, S);
      float m = clamp(rA / max(sA + rA * (1.0 - sA), 1e-4), 0.0, 1.0);
      sCol = mix(sCol, rimCol, m);
      sA = sA + rA * (1.0 - sA);
    }

    // Crisp outer ink outline on flat themes so stacked sheets separate cleanly like hand-inked cel animation.
    float inkD = (abs(dUv) - rimW) * max(1.0, 0.15 / max(rimW, 1e-4));
    if (S > 0.5 && rimA > 0.4) sCol = inked(sCol, inkD);

    acc = celOver(vec4(sCol, clamp(sA * inStack, 0.0, 1.0)), acc);
  }

  float on = step(mix(1e-4, 0.55 * px, S), p_width);
  return vec4(acc.rgb, clamp(acc.a * on, 0.0, 1.0));
}`,
});
