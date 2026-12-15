// Shapes for fire.pyrometric-cone-slump: a kiln door peephole showing a steady glowing furnace interior,
// three pyrometric witness cones standing on a shelf inside, wobbling convection heat haze, and a dark
// refractory collar framing the opening.
//
// All periodic motion reads U (0..1 per layer period) with integer cycle counts so sustained loops have
// no seam. Every construct is WGSL-portable (no discard, while, break, isnan, isinf, or loops > 8 steps).
import { defineShape } from '../core/define.ts';

/** Straight-alpha "top over under" helper shared across peephole shapes. */
const OVER_GLSL = `
vec4 kilnOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}`;

/** Glowing kiln interior seen through the circular peephole aperture. */
export const kilnFurnace = defineShape({
  name: 'kiln-furnace',
  about:
    'The steady radiant furnace window seen through a kiln peephole: incandescent c0 core, bright c1 interior, ' +
    'and deeper c2 recessed firebrick chamber walls.',
  params: {
    /** Aperture radius in quad uv units (0..1). */
    win: 0.54,
    /** Glow brightness multiplier (0.4..1.8). */
    bright: 1.0,
    /** Gentle steady breathing amplitude (0..0.15). */
    breath: 0.05,
    /** 1 for flat/solid themes (crisp banded radiance, no soft translucent spill), 0 for soft themes. */
    solid: 0,
    /** Aperture open fraction (0..1), animated on open and close. */
    open: 1.0,
  },
  thin: '',
  glsl: `
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float op = clamp(p_open, 0.0, 1.0);
  if (op < 0.02) return vec4(0.0);
  float S = clamp(p_solid, 0.0, 1.0);
  float R = p_win * op;
  float r = length(uv);
  float d = r - R;
  float body = fill(d);

  // Gentle steady furnace breath (one seamless cycle per period).
  float pulse = 1.0 + p_breath * cos(TURN * U);
  float br = clamp(p_bright, 0.25, 2.2) * pulse;
  vec2 q = uv / max(R, 1e-4);

  // Radial glow from the hot radiant centre slightly above the shelf.
  vec2 coreOff = q - vec2(0.0, 0.14);
  float coreR = length(coreOff * vec2(0.92, 1.08));

  // Subtle kiln back-wall firebrick courses glowing faintly through the chamber heat.
  float row = floor((q.y + 1.0) * 3.5);
  float brickX = fract(q.x * 1.9 + 0.5 * mod(row, 2.0));
  float brickY = fract((q.y + 1.0) * 3.5);
  float mortar = max(
    1.0 - smoothstep(0.0, 0.09, min(brickX, 1.0 - brickX)),
    1.0 - smoothstep(0.0, 0.11, min(brickY, 1.0 - brickY))
  );
  float brickFade = smoothstep(0.28, 0.92, coreR) * (1.0 - S * 0.45);

  // Colour bands: white-hot core (c0) -> luminous kiln orange (c1) -> deeper chamber edge (c2).
  float hotSpan = clamp(0.26 + 0.24 * br, 0.18, 0.78);
  float midSpan = clamp(0.68 + 0.18 * br, 0.55, 1.08);
  float tHot = 1.0 - smoothstep(hotSpan * 0.28, hotSpan, coreR);
  float tWall = smoothstep(midSpan * 0.52, midSpan, coreR);

  // Flat themes step cleanly into distinct concentric glow zones so toon and pixel read crisply.
  float tHotFlat = fillw(coreR - hotSpan * 0.68, 0.35);
  float tWallFlat = 1.0 - fillw(coreR - midSpan * 0.86, 0.4);
  float fHot = mix(tHot, tHotFlat, S);
  float fWall = mix(tWall, tWallFlat, S);

  vec3 interior = mix(c1, c2, fWall * 0.82);
  interior = mix(interior, c0, fHot * clamp(0.55 + 0.35 * br, 0.45, 1.0));
  // Subtle recessed firebrick seams darken very slightly at the outer wall while glowing warmly.
  interior *= 1.0 - 0.14 * mortar * brickFade;
  // Brightness modulates overall furnace intensity without washing out the role hue.
  float lumLift = mix(0.76, 1.18, clamp((br - 0.35) / 1.45, 0.0, 1.0));
  interior = clamp(interior * lumLift, 0.0, 1.0);

  // Soft themes get a tight warm radiant bloom kissing the outer edge of the dark collar.
  float spillR = clamp(0.14 + 0.09 * br, 0.11, 0.30);
  float spillA = (1.0 - S) * EDGE * clamp(0.26 * br, 0.10, 0.48) * halo(max(d, 0.0), spillR);
  vec3 spillC = mix(c1, c2, smoothstep(0.0, spillR, max(d, 0.0)));

  float a = max(body, spillA);
  vec3 col = mix(spillC, interior, body);
  return vec4(col, a);
}`,
});

/** Kiln shelf, clay plaque, and three pyrometric witness cones silhouetted inside the peephole. */
export const kilnCones = defineShape({
  name: 'kiln-cones',
  about:
    'A horizontal kiln shelf and three tapered pyrometric witness cones standing inside the peephole: ' +
    'c0 ceramic body, c1 backlit rim light, c2 incandescent tip glow.',
  params: {
    /** Aperture radius in quad uv units (matches kilnFurnace.win). */
    win: 0.54,
    /** Witness cone bend/slump amount (0.05 upright .. 1.0 deeply bowed). */
    slump: 0.55,
    /** Height/scale of the three cones (0.65 .. 1.45). */
    coneScale: 1.0,
    /** Furnace backlight intensity (0.4 .. 1.8). */
    bright: 1.0,
    /** 1 for flat/solid themes, 0 for soft themes. */
    solid: 0,
    /** Aperture open fraction (0..1). */
    open: 1.0,
    /** 1 for reduced motion (no thermal flex wobble). */
    calm: 0,
  },
  thin: '',
  glsl: `${OVER_GLSL}
// Signed distance to a curved, tapered pyrometric witness cone (4-segment smooth arc, WGSL-portable).
// Returns vec2(signedDistance, parametricHeight 0..1 along the cone).
vec2 sdWitnessCone(vec2 q, vec2 base, float hTotal, float wBase, float wTip, float bend) {
  float a0 = 0.12;
  float stepLen = hTotal * 0.25;
  vec2 prev = base;
  float minD = 1e5;
  float bestS = 0.0;
  for (int i = 0; i < 4; i++) {
    float s0 = float(i) * 0.25;
    float s1 = s0 + 0.25;
    float sMid = s0 + 0.125;
    float ang = a0 + bend * sMid * sMid;
    vec2 next = prev + vec2(sin(ang), cos(ang)) * stepLen;
    vec2 pa = q - prev;
    vec2 ba = next - prev;
    float proj = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
    float sAt = mix(s0, s1, proj);
    float rad = mix(wBase, wTip, sAt);
    float dSeg = length(pa - ba * proj) - rad;
    if (dSeg < minD) {
      minD = dSeg;
      bestS = sAt;
    }
    prev = next;
  }
  return vec2(minD, bestS);
}

vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float op = clamp(p_open, 0.0, 1.0);
  if (op < 0.02) return vec4(0.0);
  float S = clamp(p_solid, 0.0, 1.0);
  float R = p_win * op;
  float dWin = length(uv) - R;
  // Clip strictly inside the peephole opening.
  float inWin = fillw(dWin + 0.008, 0.35);
  if (inWin < 0.002) return vec4(0.0);

  vec2 q = uv / max(R, 1e-4);
  float sc = clamp(p_coneScale, 0.55, 1.6);
  float sl = clamp(p_slump, 0.0, 1.2);
  float br = clamp(p_bright, 0.35, 2.0);
  float flex = (1.0 - clamp(p_calm, 0.0, 1.0)) * 0.045 * sin(TURN * U);

  // Horizontal kiln shelf spanning the lower portion of the sight window.
  float shelfY = -0.42;
  float dShelf = q.y - shelfY;
  // Clay witness plaque sitting on top of the shelf holding the three cones.
  vec2 pq = q - vec2(0.0, shelfY + 0.06);
  vec2 pe = abs(pq) - vec2(0.64, 0.075);
  float dPlaque = length(max(pe, 0.0)) + min(max(pe.x, pe.y), 0.0) - 0.03;

  // Three staggered witness cones: left guide (slumps first), middle firing cone, right guard (upright).
  float baseY = shelfY + 0.11;
  float h1 = 0.62 * sc;
  float h2 = 0.72 * sc;
  float h3 = 0.66 * sc;
  float wBase = (0.096 + 0.016 * S) * sqrt(sc);
  float wTip = 0.024 + 0.014 * S;

  float b1 = 0.12 + 1.56 * clamp(sl * 1.28, 0.0, 1.0) + flex * 0.6;
  float b2 = 0.05 + 1.22 * clamp((sl - 0.08) * 1.14, 0.0, 1.0) + flex;
  float b3 = 0.02 + 0.46 * clamp((sl - 0.46) * 1.65, 0.0, 1.0) + flex * 0.35;

  vec2 c1d = sdWitnessCone(q, vec2(-0.39, baseY), h1, wBase, wTip, b1);
  vec2 c2d = sdWitnessCone(q, vec2(-0.02, baseY), h2, wBase * 1.05, wTip, b2);
  vec2 c3d = sdWitnessCone(q, vec2(0.36, baseY), h3, wBase, wTip, b3);

  // Combine the three cones, keeping parametric height of the nearest cone.
  float dCones = c1d.x;
  float sCone = c1d.y;
  if (c2d.x < dCones) { dCones = c2d.x; sCone = c2d.y; }
  if (c3d.x < dCones) { dCones = c3d.x; sCone = c3d.y; }

  // Combine shelf + plaque.
  float dBase = min(dShelf, dPlaque);

  // Convert normalized distances back to uv units for consistent edge antialiasing and ink.
  float dBaseUv = dBase * R;
  float dConesUv = dCones * R;

  float baseA = fillw(dBaseUv, 0.22);
  float coneA = fillw(dConesUv, 0.16);

  // Shelf & plaque shading: deep hot refractory silhouette (c0 darkened) with a crisp backlit top lip (c1).
  float shelfLip = 1.0 - smoothstep(0.0, 0.11, abs(dBase));
  float topFace = smoothstep(-0.05, 0.02, q.y - shelfY);
  vec3 baseCol = mix(c0 * 0.24, c0 * 0.46, smoothstep(-0.95, shelfY + 0.12, q.y));
  baseCol = mix(baseCol, c1, clamp(shelfLip * (0.65 + 0.35 * topFace) * clamp(0.75 + 0.30 * br, 0.6, 1.15), 0.0, 1.0));
  vec4 outCol = vec4(inked(baseCol, dBaseUv * 1.25), baseA);

  // Cone shading: crisp backlit ceramic silhouette (deep c0 core at base) rising into a hot c1 glaze
  // rim-light and a c2 incandescent tip so all three cones read sharply over the blazing furnace.
  float rimBand = 1.0 - smoothstep(0.0, 0.062 + 0.022 * S, max(-dCones, 0.0));
  float tipHeat = smoothstep(0.62, 1.0, sCone);
  vec3 coneBody = mix(c0 * 0.28, c0 * 0.56, sCone * 0.85);
  coneBody = mix(coneBody, c1, clamp(rimBand * (0.82 + 0.18 * br) + smoothstep(0.28, 0.85, sCone) * 0.45, 0.0, 1.0));
  coneBody = mix(coneBody, c2, tipHeat * clamp(0.32 + 0.34 * br, 0.25, 0.78));

  // Subtle backlit edge shimmer hugging the cones on soft themes without washing out their silhouette.
  float backHalo = (1.0 - S) * EDGE * 0.22 * clamp(br, 0.4, 1.3) * halo(max(dConesUv, 0.0), 0.04 * R);
  vec4 coneLayer = vec4(mix(c1, inked(coneBody, dConesUv * 1.4), coneA), max(coneA, backHalo));

  outCol = kilnOver(coneLayer, outCol);
  return vec4(outCol.rgb, outCol.a * inWin);
}`,
});

/** Soft wobbling heat haze drifting upward over the peephole view. */
export const kilnHaze = defineShape({
  name: 'kiln-haze',
  about:
    'Wobbling convection heat haze rising across the kiln peephole view: smooth shimmering curtains on soft ' +
    'themes and crisp undulating heat-wave lines on flat and pixel themes.',
  params: {
    /** Aperture radius in quad uv units. */
    win: 0.54,
    /** Strength/density of the heat haze (0.1 .. 2.0). */
    amount: 1.0,
    /** Whole wave cycles per period (1 .. 4). */
    cycles: 2.0,
    /** 1 for flat/solid themes, 0 for soft themes. */
    solid: 0,
    /** Aperture open fraction (0..1). */
    open: 1.0,
    /** 1 for reduced motion (gentle still shimmer band). */
    calm: 0,
  },
  thin: '',
  glsl: `
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float op = clamp(p_open, 0.0, 1.0);
  if (op < 0.02 || p_amount < 0.01) return vec4(0.0);
  float S = clamp(p_solid, 0.0, 1.0);
  float R = p_win * op;
  vec2 q = uv / max(R, 1e-4);

  // Convection rises across the upper window and curls slightly above the upper rim.
  vec2 maskQ = q - vec2(0.0, 0.22);
  float rMask = length(maskQ * vec2(1.06, 0.82));
  float inMask = 1.0 - smoothstep(0.68, 1.06, rMask);
  float inMaskFlat = fillw((rMask - 0.98) * R, 0.3);
  float mask = mix(inMask, inMaskFlat, S);
  if (mask < 0.002) return vec4(0.0);

  float cyc = max(1.0, floor(p_cycles + 0.5));
  float phase = (1.0 - clamp(p_calm, 0.0, 1.0)) * TURN * U * cyc;
  float amt = clamp(p_amount, 0.0, 2.2);
  float pitch = 2.5 + 0.45 * cyc;

  // Soft themes: undulating translucent mirage waves wobbling upward across the upper window and rim,
  // slightly lighter right over the cones below so the three silhouettes stay sharp.
  float w1 = sin(q.y * pitch * 2.2 - phase + sin(q.x * 4.2 + phase * 0.5) * 0.95);
  float w2 = sin(q.y * pitch * 1.5 - phase - q.x * 2.8 + 1.6);
  float shimmer = 0.5 + 0.5 * (0.62 * w1 + 0.38 * w2);
  float crest = smoothstep(0.38, 0.94, shimmer);
  float riseWeight = 0.38 + 0.62 * smoothstep(-0.35, 0.72, q.y);
  float softA = mask * crest * clamp(0.42 * amt, 0.0, 0.72) * riseWeight;
  vec3 softCol = mix(c0, c1, (1.0 - crest) * 0.35);
  softCol = mix(softCol, c2, smoothstep(0.80, 1.0, shimmer) * 0.35);

  // Flat & pixel themes: three clean rising vertical S-curve heat-shimmer curls drifting upward in the
  // upper window and curling cleanly past the arch, leaving the cones below uncluttered.
  float dRibbon = 1e4;
  float segAlpha = 0.0;
  for (int i = 0; i < 3; i++) {
    float fi = float(i) - 1.0;
    float cx = fi * 0.42;
    // Vertical span staggered per curl above the witness cones and gently bobbing with the heat cycle.
    float yOff = 0.10 * sin(phase + fi * 2.1);
    float y0 = 0.24 + yOff - 0.05 * abs(fi);
    float y1 = 0.98 + yOff - 0.06 * abs(fi);
    float ySpan = smoothstep(y0 - 0.06, y0 + 0.08, q.y) * (1.0 - smoothstep(y1 - 0.08, y1 + 0.06, q.y));
    float sway = (0.068 + 0.028 * amt) * sin(q.y * (5.2 + 0.9 * cyc) - phase + fi * 1.9);
    float dist = abs(q.x - (cx + sway));
    if (ySpan > 0.05 && dist < dRibbon) {
      dRibbon = dist;
      segAlpha = ySpan;
    }
  }
  float strokeW = (0.036 + 0.018 * clamp(amt, 0.2, 2.0)) * (0.62 + 0.38 * segAlpha);
  float flatLine = stroke(dRibbon * R, max(strokeW * R, 0.75 * PIXEL)) * step(0.22, segAlpha);
  float flatA = flatLine * mask;
  vec3 flatCol = mix(c0, c2, smoothstep(0.45, 0.98, q.y) * 0.28);

  float a = mix(softA, flatA, S);
  vec3 col = mix(softCol, flatCol, S);
  return vec4(col, a);
}`,
});

/** Dark refractory kiln-door collar framing the glowing peephole opening. */
export const kilnRim = defineShape({
  name: 'kiln-rim',
  about:
    'The dark beveled collar of a kiln-door peephole: stays dark around the rim (darkened c0) while catching ' +
    'warm furnace light (c1, c2) on its inner chamfered lip.',
  params: {
    /** Inner aperture radius in quad uv units (matches kilnFurnace.win). */
    win: 0.54,
    /** Thickness multiplier of the dark collar (0.45 .. 1.9). */
    rimWidth: 1.0,
    /** Inner lip light reflection strength (0.4 .. 1.8). */
    bright: 1.0,
    /** 1 for flat/solid themes, 0 for soft themes. */
    solid: 0,
    /** Aperture open fraction (0..1). */
    open: 1.0,
  },
  thin: '',
  glsl: `
vec4 shape(vec2 uv) {
  float op = clamp(p_open, 0.0, 1.0);
  if (op < 0.02) return vec4(0.0);
  float S = clamp(p_solid, 0.0, 1.0);
  float rIn = p_win * op;
  float thick = 0.18 * clamp(p_rimWidth, 0.35, 2.1) * (0.3 + 0.7 * op);
  float rOut = min(rIn + thick, 0.96);

  float r = length(uv);
  float ang = atan(uv.y, uv.x);

  // Subtle cast-iron flange contour (4 gentle bolt/lug swells on the outer collar).
  float lugs = 0.012 * clamp(p_rimWidth, 0.5, 1.6) * cos(ang * 4.0 + 0.785398);
  float dOut = r - (rOut + lugs);
  float dIn = rIn - r;
  float dRing = max(dOut, dIn);
  float a = fillw(dRing, 0.32);
  if (a < 0.002) return vec4(0.0);

  // Normalized radial position across the collar thickness (0 inner lip .. 1 outer edge).
  float t = clamp((r - rIn) / max(rOut - rIn, 1e-4), 0.0, 1.0);
  float br = clamp(p_bright, 0.35, 1.8);

  // Refractory kiln-door collar: stays unmistakably dark around the rim while inheriting every recolour cleanly.
  float grain = 0.90 + 0.18 * vnoise(uv * 9.5 + 3.2) * (1.0 - S * 0.5);
  vec3 outerDark = c0 * (0.20 * grain);
  vec3 midCollar = c0 * (0.31 * grain);
  // Subtle concentric cast-iron bezel ridge near t = 0.55.
  float ridge = 1.0 - smoothstep(0.0, 0.16, abs(t - 0.55));
  vec3 rimCol = mix(midCollar, outerDark, smoothstep(0.45, 0.95, t));
  rimCol = mix(rimCol, c0 * 0.44, ridge * 0.45);

  // Recessed inner chamfer catches bright furnace accent light (c2) along a crisp physical bevel width so
  // thick kiln walls stay authentically dark across their outer collar while the inner lip gleams vividly.
  float lipSpan = clamp(0.068 / max(thick, 1e-4), 0.16, 0.42);
  float lipSoft = 1.0 - smoothstep(0.0, lipSpan, t);
  float lipFlat = 1.0 - step(lipSpan * 0.85, t);
  float lip = mix(lipSoft, lipFlat, S);
  float archBoost = 0.88 + 0.22 * clamp(uv.y / max(rIn, 1e-4), -1.0, 1.0);
  vec3 lipGlow = mix(c2, c1, 0.22) * clamp(0.82 + 0.24 * br * archBoost, 0.6, 1.18);
  rimCol = mix(rimCol, clamp(lipGlow, 0.0, 1.0), lip * 0.92);

  // Four tiny cast-iron collar rivets catching subtle accent glints around the dark flange.
  float rivetAng = mod(ang + 0.785398 + 3.1415926, 1.5707963) - 0.785398;
  float rivetR = mix(rIn, rOut, 0.64);
  float dRivet = length(vec2(r - rivetR, rivetAng * rivetR)) - min(0.024, thick * 0.18);
  float rivetA = fillw(dRivet, 0.22) * step(0.08, thick);
  rimCol = mix(rimCol, c2 * 0.72, rivetA * 0.82);

  // Crisp toon outline along the collar's outer and inner rims.
  float inkD = dRing * max(1.0, 0.09 / max(thick, 1e-4));
  return vec4(inked(rimCol, inkD), a);
}`,
});
