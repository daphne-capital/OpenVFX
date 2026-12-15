// Shapes for ui.calculator-lcd-digits: calculator socket & sliding dome shadow, rubber dome keycap with 7-segment LCD digit,
// and expanding rounded-square press flash that thins cleanly into a ring.
import { defineShape } from '../core/define.ts';

/**
 * Recessed calculator key socket bezel and sliding dome drop-shadow cradle.
 * As the keycap presses down (p_squash 0..1), the dome shadow slides snugly under the key; as it springs back, the shadow slides out below.
 * c0: faceplate housing & dome shadow base (secondary); c1: machined bevel highlight & corner pips (accent); c2: recessed contact glow (primary).
 */
export const calcKeySocket = defineShape({
  name: 'calc-key-socket',
  about:
    'Recessed calculator keypad socket with a sliding rubber-dome shadow: c0 housing & shadow, c1 bevel accents, c2 inner contact rim.',
  params: {
    /** Depression depth of the rubber dome (0 = raised, 1 = fully pressed). */
    squash: 0,
    /** Contact glow brightness inside the recessed well (0..1.8). */
    glow: 0.5,
    /** Solid opening/closing scale (0..1). */
    open: 1,
    /** 1 for flat/opaque styles (fx.look.solid > 0), 0 for soft translucent glow. */
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float op = clamp(p_open, 0.0, 1.0);
  if (op <= mix(0.02, 0.16, S)) return vec4(0.0);

  vec2 p = uv / max(op, 0.05);
  float sq = clamp(p_squash, 0.0, 1.4);

  // Outer rounded-square calculator key bezel housing.
  vec2 qOut = abs(p) - vec2(0.68, 0.64);
  float dOuter = (length(max(qOut, vec2(0.0))) + min(max(qOut.x, qOut.y), 0.0) - 0.16) * op;

  // Inner recessed socket well where the rubber dome sits.
  vec2 qWell = abs(p - vec2(0.0, 0.02)) - vec2(0.50, 0.46);
  float dWell = (length(max(qWell, vec2(0.0))) + min(max(qWell.x, qWell.y), 0.0) - 0.12) * op;

  // Sliding dome shadow beneath the lower keycap lip: bold and deep when raised, tucks cleanly under when squashed!
  float shadowShift = mix(-0.22, -0.02, clamp(sq, 0.0, 1.0));
  vec2 qSh = abs(p - vec2(0.0, shadowShift)) - vec2(0.50, 0.44);
  float dShadow = (length(max(qSh, vec2(0.0))) + min(max(qSh.x, qSh.y), 0.0) - 0.12) * op;

  float body = fill(dOuter);
  float inWell = 1.0 - smoothstep(-0.02, 0.02, dWell);
  float inShadow = 1.0 - smoothstep(-0.025, 0.025, dShadow);

  // Chamfered top bezel rim & 4 subtle corner fastener pips in c1 (accent).
  float bezelRim = (1.0 - smoothstep(0.0, mix(0.08, 0.055, S), abs(dOuter + 0.05 * op))) * smoothstep(-0.5, 0.4, p.y);
  vec2 cornerP = abs(p) - vec2(0.68, 0.64);
  float dPip = length(cornerP) - 0.045;
  float pips = 1.0 - smoothstep(-0.015, 0.015, dPip);

  // Contact rim glow peeking inside the recessed well during key click (c2 primary).
  float wellEdge = (1.0 - smoothstep(0.0, mix(0.09, 0.06, S), abs(dWell))) * clamp(p_glow, 0.0, 1.8);

  // Shade housing in c0 (secondary), visibly darker inside the sliding dome shadow cradle, crisp accents in c1.
  vec3 housing = mix(c0, c0 * 0.48, clamp(inWell * 0.45 + inShadow * 0.65, 0.0, 1.0));
  housing = mix(housing, c1, clamp(bezelRim * 0.72 + pips * 0.85, 0.0, 1.0));
  housing = mix(housing, c2, clamp(wellEdge * 0.75, 0.0, 1.0));

  float boxMask = 1.0 - smoothstep(0.86, 0.99, max(abs(uv.x), abs(uv.y)));
  float haloA = (1.0 - S) * EDGE * 0.32 * halo(max(dOuter, 0.0), 0.14) * boxMask * op;
  float cover = max(body, haloA);
  vec3 bodyInked = inked(housing, dOuter);
  vec3 finalRgb = mix(c2, bodyInked, clamp(body / max(cover, 1e-4), 0.0, 1.0));
  return vec4(finalRgb, cover);
}`,
});

/**
 * Tactile rubber-dome calculator keycap with sculpted bevel skirt, crisp 7-segment LCD digit (0..9) + decimal dot,
 * and a spreading face flash on contact.
 * c0: rubber keycap face & skirt (primary); c1: hot contact flash & lit digit core (core); c2: crisp 7-segment LCD glyph & top chamfer (accent).
 */
export const calcRubberKey = defineShape({
  name: 'calc-rubber-key',
  about:
    'A sculpted rubber calculator keycap with a 7-segment LCD digit (0..9) and spreading face flash: c0 rubber cap, c1 press flash, c2 LCD digit & bevel.',
  params: {
    /** Depression depth (0 = raised, 1 = bottomed out) driving slight rubber bulge and skirt compression. */
    squash: 0,
    /** Contact flash spread across the printed face (0..1.8). */
    flash: 0,
    /** Digit 0..9 displayed in 7-segment LCD bars (rounded). */
    digit: 5,
    /** Solid opening/closing scale (0..1). */
    open: 1,
    /** 1 for flat/opaque styles (fx.look.solid > 0), 0 for soft translucent glow. */
    solid: 0,
  },
  glsl: `
// Signed distance to a rounded 7-segment bar segment from a to b.
float lcdBar(vec2 p, vec2 a, vec2 b, float w) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-4), 0.0, 1.0);
  return length(pa - ba * h) - w;
}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float op = clamp(p_open, 0.0, 1.0);
  if (op <= mix(0.02, 0.16, S)) return vec4(0.0);

  float sq = clamp(p_squash, 0.0, 1.4);
  float fl = clamp(p_flash, 0.0, 1.8);
  // Subtle rubber dome horizontal bulge when squashed down.
  vec2 bulge = vec2(1.0 + 0.07 * sq, 1.0 - 0.04 * sq);
  vec2 p = uv / max(op, 0.05) / bulge;

  // Lower rubber skirt & raised concave top face.
  float skirtDrop = mix(0.11, 0.03, clamp(sq, 0.0, 1.0));
  vec2 qSkirt = abs(p - vec2(0.0, -skirtDrop * 0.5)) - vec2(0.56, 0.50 + skirtDrop * 0.5);
  float dCap = (length(max(qSkirt, vec2(0.0))) + min(max(qSkirt.x, qSkirt.y), 0.0) - 0.15) * op;

  vec2 qFace = abs(p - vec2(0.0, skirtDrop * 0.45)) - vec2(0.46, 0.40);
  float dFace = (length(max(qFace, vec2(0.0))) + min(max(qFace.x, qFace.y), 0.0) - 0.12) * op;

  float body = fill(dCap);
  float onFace = 1.0 - smoothstep(-0.025, 0.025, dFace);
  float faceRim = 1.0 - smoothstep(0.0, mix(0.075, 0.05, S), abs(dFace));

  // 7-segment LCD digit centered on the raised key face (0..9, pure WGSL-portable arithmetic).
  int dg = int(clamp(floor(p_digit + 0.5), 0.0, 9.0));
  vec2 dp = (p - vec2(-0.04, skirtDrop * 0.45)) * 1.18;
  float bw = 0.052;
  float segA = lcdBar(dp, vec2(-0.17, 0.30), vec2(0.17, 0.30), bw);
  float segB = lcdBar(dp, vec2(0.20, 0.25), vec2(0.20, 0.04), bw);
  float segC = lcdBar(dp, vec2(0.20, -0.04), vec2(0.20, -0.25), bw);
  float segD = lcdBar(dp, vec2(-0.17, -0.30), vec2(0.17, -0.30), bw);
  float segE = lcdBar(dp, vec2(-0.20, -0.04), vec2(-0.20, -0.25), bw);
  float segF = lcdBar(dp, vec2(-0.20, 0.25), vec2(-0.20, 0.04), bw);
  float segG = lcdBar(dp, vec2(-0.16, 0.0), vec2(0.16, 0.0), bw);

  // Bit masks per digit (0..9): standard 7-segment layout (a=1, b=2, c=4, d=8, e=16, f=32, g=64).
  int mask = 109; // default 5
  if (dg == 0) mask = 63;
  else if (dg == 1) mask = 6;
  else if (dg == 2) mask = 91;
  else if (dg == 3) mask = 79;
  else if (dg == 4) mask = 102;
  else if (dg == 5) mask = 109;
  else if (dg == 6) mask = 125;
  else if (dg == 7) mask = 7;
  else if (dg == 8) mask = 127;
  else if (dg == 9) mask = 111;

  float dDig = 10.0;
  if ((mask & 1) != 0) dDig = min(dDig, segA);
  if ((mask & 2) != 0) dDig = min(dDig, segB);
  if ((mask & 4) != 0) dDig = min(dDig, segC);
  if ((mask & 8) != 0) dDig = min(dDig, segD);
  if ((mask & 16) != 0) dDig = min(dDig, segE);
  if ((mask & 32) != 0) dDig = min(dDig, segF);
  if ((mask & 64) != 0) dDig = min(dDig, segG);
  // Crisp LCD decimal point in bottom-right of key face.
  float dDot = length(dp - vec2(0.32, -0.28)) - 0.055;
  dDig = min(dDig, dDot);

  float digitFill = 1.0 - smoothstep(-0.02, 0.02, dDig);

  // Sculpted rubber keycap shading: slightly darker lower skirt, vivid c0 face, c2 bevel highlight & bold LCD digit.
  vec3 capRgb = mix(c0 * 0.78, c0, onFace);
  capRgb = mix(capRgb, c2, clamp(faceRim * 0.58 * smoothstep(-0.4, 0.5, p.y), 0.0, 1.0));

  // Spreading rounded-square press flash across the key face matching the keycap silhouette.
  vec2 fp = abs(p - vec2(0.0, skirtDrop * 0.45));
  float rFace = max(fp.x, fp.y) * 1.15 + length(fp) * 0.35;
  float flashWave = clamp((1.0 - rFace * 0.95) * fl, 0.0, 1.0) * onFace;
  capRgb = mix(capRgb, c1, mix(flashWave * 0.78, step(0.35, flashWave) * 0.85, S));

  // Printed 7-segment LCD digit pops crisply in c2 (accent), lighting toward c1 (core) right at flash peak.
  vec3 digitCol = mix(c2, c1, clamp(fl * 0.45, 0.0, 0.55));
  capRgb = mix(capRgb, digitCol, digitFill);

  float boxMask = 1.0 - smoothstep(0.86, 0.99, max(abs(uv.x), abs(uv.y)));
  float haloA = (1.0 - S) * EDGE * (0.25 + 0.45 * clamp(fl, 0.0, 1.2)) * halo(max(dCap, 0.0), 0.16) * boxMask * op;
  float cover = max(body, haloA);
  vec3 bodyInked = inked(capRgb, dCap);
  vec3 finalRgb = mix(c1, bodyInked, clamp(body / max(cover, 1e-4), 0.0, 1.0));
  return vec4(finalRgb, cover);
}`,
});

/**
 * Rounded-square key-press flash that begins as a bright face wash and thins smoothly outward into a crisp ring
 * as the rubber key springs back.
 * c0: hot inner flash (core); c1: primary ring band (primary); c2: outer accent rim (accent).
 */
export const calcPressRing = defineShape({
  name: 'calc-press-ring',
  about:
    'A rounded-square press flash that opens from a face wash and thins into an expanding ring: c0 core flash, c1 ring body, c2 outer rim.',
  params: {
    /** Outer rounded-square half-size in uv units (0.3..0.88). */
    radius: 0.65,
    /** Ring thickness in uv units; when >= radius draws a filled face flash, thinning cleanly to 0. */
    width: 0.25,
    /** Glow bloom multiplier (0.3..1.8). */
    bloom: 1,
    /** 1 for flat/opaque styles (fx.look.solid > 0), 0 for soft translucent glow. */
    solid: 0,
  },
  thin: 'width',
  glsl: `vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float rad = clamp(p_radius, 0.20, 0.90);
  float w = max(p_width, 0.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float minW = mix(0.004, max(0.032, 0.75 * px), S);
  if (w <= minW) return vec4(0.0);

  // Always keep a clean hollow interior around the printed LCD digit so flat styles never obscure the key face.
  float innerR = max(rad * 0.60, rad - w);
  float corner = rad * 0.22;
  vec2 qOut = abs(uv) - vec2(rad - corner, (rad - corner) * 0.92);
  float dOut = length(max(qOut, vec2(0.0))) + min(max(qOut.x, qOut.y), 0.0) - corner;

  float cIn = innerR * 0.22;
  vec2 qIn = abs(uv) - vec2(innerR - cIn, (innerR - cIn) * 0.92);
  float dIn = length(max(qIn, vec2(0.0))) + min(max(qIn.x, qIn.y), 0.0) - cIn;
  float dRing = max(dOut, -dIn);

  float body = fill(dRing);
  // Shade from c0 (core) inside to c1 (primary) mid-band and c2 (accent) outer edge.
  float tBand = clamp((dOut + w) / max(w, 0.01), 0.0, 1.0);
  vec3 col = mix(c0, c1, smoothstep(0.15, 0.65, tBand));
  col = mix(col, c2, smoothstep(0.65, 0.96, tBand));

  float boxMask = 1.0 - smoothstep(0.86, 0.99, max(abs(uv.x), abs(uv.y)));
  float haloA = (1.0 - S) * EDGE * 0.55 * clamp(p_bloom, 0.3, 1.8) * halo(max(dRing, 0.0), w * 1.4 + 0.06) * boxMask;

  float cover = max(body, haloA);
  float inkD = dRing * max(1.0, 0.11 / max(w, 0.02));
  vec3 bodyInked = inked(col, inkD);
  vec3 finalRgb = mix(c1, bodyInked, clamp(body / max(cover, 1e-4), 0.0, 1.0));
  return vec4(finalRgb, cover);
}`,
});
