// Shapes for earth.dust-revealed-floor-sigil: a worn patch of old bare timber floorboards with seams,
// wood-grain rings and knots, overlaid by a settling pewter powder film that catches every plank seam
// and reveals a hidden geometric floor sigil as a low raking lamp beam skims across the boards.
// Every shape keeps generous margins inside its quad so nothing ever clips a quad border.
import { defineShape } from '../core/define.ts';

const FLOOR_HELPERS = `
float dfRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - max(b - vec2(r), vec2(0.0));
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
float dfSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h);
}
`;

export const timberFloorPlanks = defineShape({
  name: 'timber-floor-planks',
  about:
    'A rounded patch of bare worn timber floorboards with horizontal plank seams, flowing grain rings, knots and framed border: ' +
    'warm grain highlights in c0, aged timber planks in c1, recessed oak trim and knot rings in c2.',
  params: {
    /** Overall open/close scale, 0..1. */
    scale: 1,
    /** Wood-grain and plank seam contrast, 0.35..1.8. */
    grain: 1,
  },
  thin: '',
  glsl: `${FLOOR_HELPERS}
vec4 shape(vec2 uv) {
  float sc = clamp(p_scale, 0.0, 1.0);
  float minSc = EDGE < 0.2 ? 0.16 : 0.02;
  if (sc < minSc) return vec4(0.0);

  vec2 halfB = vec2(0.76 * sc, 0.72 * sc);
  float dFloor = dfRoundBox(uv, halfB, 0.24 * sc);
  float floorCov = fillw(dFloor, EDGE < 0.2 ? 0.12 : 0.22);

  // Outer carved floor medallion border in c2 so all 3 colour roles read clearly even before dust settles.
  float trimW = max(0.056 * sc, PIXEL * 1.45);
  float dTrim = abs(dFloor + trimW * 0.52) - trimW * 0.52;
  float trimCov = fillw(dTrim, EDGE < 0.2 ? 0.12 : 0.20) * floorCov;

  // Five horizontal timber floorboards with crisp dark seams and staggered plank tone variation.
  vec2 q = uv / max(sc, 0.05);
  float plankStep = 0.28;
  float pIdx = floor((q.y + 0.70) / plankStep);
  float inPlank = abs(fract((q.y + 0.70) / plankStep) - 0.5);
  float seamW = max(0.042, PIXEL * 1.6);
  float seamMask = smoothstep(0.5 - seamW, 0.5 - seamW * 0.25, inPlank) * floorCov * (1.0 - trimCov);

  // Flowing timber grain lines & two aged wood knots on opposite boards.
  float k1 = length((q - vec2(-0.34, 0.14)) * vec2(1.0, 2.2));
  float k2 = length((q - vec2(0.36, -0.18)) * vec2(1.0, 2.1));
  float knotDist = min(k1, k2);
  float knotWarp = 0.14 * exp(-knotDist * 6.5);
  float grainWave = 0.5 + 0.5 * sin((q.y * 26.0 + sin(q.x * 4.5 + pIdx * 2.1) * 0.8 + knotWarp * 14.0));
  float knotRing = fillw(abs(knotDist - 0.095) - 0.024, EDGE < 0.2 ? 0.14 : 0.26) * floorCov * (1.0 - trimCov);
  float plankShade = 0.84 + 0.16 * sin(pIdx * 2.7 + 0.6);

  float grAmt = clamp(p_grain, 0.3, 1.8);
  vec3 woodCol = c1 * plankShade * (EDGE > 0.2 ? (0.76 + 0.24 * grainWave) : (0.86 + 0.14 * step(0.52, grainWave)));
  woodCol = mix(woodCol, c0 * 0.85, clamp(grainWave * 0.22 * min(grAmt, 1.4), 0.0, 0.35));
  // Darken plank seams cleanly using darkened c1 (still recolours fully!).
  woodCol = mix(woodCol, c1 * 0.36, seamMask * 0.82);
  woodCol = mix(woodCol, c2 * 0.94, max(trimCov * 0.94, knotRing * 0.78));

  float borderGuard = 1.0 - smoothstep(0.86, 0.96, max(abs(uv.x), abs(uv.y)));
  if (EDGE > 0.2) {
    float a = floorCov * (0.72 + 0.22 * trimCov) * borderGuard;
    return vec4(woodCol, clamp(a, 0.0, 0.95));
  }
  return vec4(inked(woodCol, dFloor), floorCov * borderGuard);
}`,
});

export const powderSigilFilm = defineShape({
  name: 'powder-sigil-film',
  about:
    'A settling pewter powder film dusting the floorboards, catching every plank seam and revealing a hidden ' +
    'geometric floor sigil as a low raking lamp beam sweeps diagonally across the grain: ' +
    'settled pale powder coat in c0, bright lamp-raked highlight core in c1, revealed floor sigil grooves in c2.',
  params: {
    /** Powder settling progress, 0..1. */
    settle: 0.85,
    /** Powder fineness (0.35 coarse speckled grit .. 1.8 silky fine film). */
    fineness: 1,
    /** Luminance and prominence of the revealed floor sigil, 0.35..1.8. */
    sigilGlow: 1,
    /** Raking lamp sweep position (-1.2 .. +1.2). */
    rake: 0,
    /** Raking lamp strength (0 .. 1.8). */
    rakeStrength: 1,
    /** Overall open/close scale, 0..1. */
    scale: 1,
  },
  thin: '',
  glsl: `${FLOOR_HELPERS}
vec4 shape(vec2 uv) {
  float sc = clamp(p_scale, 0.0, 1.0);
  float st = clamp(p_settle, 0.0, 1.0);
  float minSc = EDGE < 0.2 ? 0.16 : 0.02;
  if (sc < minSc || st < 0.03) return vec4(0.0);

  vec2 q = uv / max(sc, 0.05);
  vec2 maxB = vec2(0.70, 0.66);
  float dBounds = dfRoundBox(q, maxB, 0.20);

  // Expanding uneven powder cloud footprint that settles into an even pale film over the boards.
  float fin = clamp(p_fineness, 0.3, 1.9);
  float speckFreq = mix(9.0, 24.0, clamp((fin - 0.35) / 1.45, 0.0, 1.0));
  float dustTex = vnoise(q * speckFreq + PLAY * 5.7);
  float spreadR = mix(0.18, 0.88, st);
  float dFilm = max(length(q * vec2(0.95, 1.02)) - spreadR + (1.0 - st) * 0.14 * (dustTex - 0.5), dBounds);
  float filmCov = fillw(dFilm * sc, EDGE < 0.2 ? 0.14 : 0.36);

  // Settled powder caught inside the horizontal plank seams!
  float inPlank = abs(fract((q.y + 0.70) / 0.28) - 0.5);
  float seamCatch = smoothstep(0.45, 0.49, inPlank) * filmCov;

  // ---- Original geometric floor sigil hidden in the boards & uncovered by the settled dust!
  // Spacious, crisp occult geometry so every stroke reads clearly in neon, toon, AND chunky pixel art.
  float r = length(q);
  float sw = max(0.026, PIXEL * 0.60);
  float dRingOut = abs(r - 0.56) - sw;
  float dRingIn = abs(r - 0.20) - sw * 0.85;
  // Inscribed diamond lattice connecting the four cardinal points on the outer ring.
  vec2 qr = vec2(q.x + q.y, q.y - q.x) * 0.70710678;
  float dDia = abs(max(abs(qr.x), abs(qr.y)) - 0.395) - sw * 0.85;
  // Four outer cardinal sighting bars bridging inner ring (0.20) to outer ring (0.56) — keeps centre open & clean!
  float dCross = min(
    min(dfSeg(q, vec2(-0.56, 0.0), vec2(-0.20, 0.0)), dfSeg(q, vec2(0.20, 0.0), vec2(0.56, 0.0))),
    min(dfSeg(q, vec2(0.0, -0.56), vec2(0.0, -0.20)), dfSeg(q, vec2(0.0, 0.20), vec2(0.0, 0.56)))
  ) - sw * 0.78;
  // Four corner brass rivet-pin dots tucked outside the diamond.
  float dPins = length(abs(q) - vec2(0.46, 0.46)) - max(0.048, PIXEL * 1.1);

  float dSigil = min(min(min(dRingOut, dRingIn), dDia), min(dCross, dPins));
  float reveal = smoothstep(0.16, 0.88, st);
  // Centre the inward feather on the cut. Snapped art pixels already have hard edges.
  float cut = dSigil * sc;
  float aa = PIXEL > 0.0 ? 0.0 : max(fwidth(cut) * 0.75 + 0.0005, EDGE * 0.012);
  float line = fillw(cut - aa, 0.10);
  float lip = fillw(cut - aa - 0.026 * sc, 0.10);
  // The centre of the eye is a smooth pool of powder, not another strip of wood grain.
  float eye = 1.0 - smoothstep(0.14, 0.20, r);
  float bed = max(eye, halo(max(dSigil, 0.0), 0.13)) * reveal;

  // Low raking lamp beam skimming diagonally across the dusted boards, picking out every seam & groove!
  float diag = q.x * 0.82 + q.y * 0.57;
  float rStr = clamp(p_rakeStrength, 0.0, 1.9);
  float dRake = abs(diag - p_rake) - 0.16;
  float rakeCov = fillw(dRake * sc, EDGE < 0.2 ? 0.14 : 0.45) * filmCov * min(rStr, 1.5);

  float sg = clamp(p_sigilGlow, 0.3, 1.9);
  float finNorm = clamp((fin - 0.35) / 1.45, 0.0, 1.0);
  float grainClump = mix(0.66 + 0.34 * dustTex, 0.88 + 0.12 * dustTex, finNorm);

  // Pale settled pewter powder coat in c0, blazing carved sigil grooves in c2, lamp-raked highlight in c1.
  vec3 filmCol = c0 * grainClump;
  filmCol = mix(filmCol, c2, clamp(seamCatch * 0.82, 0.0, 0.92));
  vec3 sigilCol = mix(c2, c1, clamp(0.08 + 0.26 * rakeCov, 0.0, 0.44));
  vec3 powder = mix(filmCol, c0 * 0.9, bed);
  powder = mix(powder, mix(c2, c1, 0.35), rakeCov * 0.40);
  vec3 recess = c2 * 0.18;
  vec3 inlay = sigilCol * (0.70 + 0.42 * sg);
  vec3 carved = mix(recess, inlay, line);
  vec3 surface = mix(powder, carved, lip * reveal);
  float borderGuard = 1.0 - smoothstep(0.86, 0.96, max(abs(uv.x), abs(uv.y)));
  if (EDGE > 0.2) {
    float a = filmCov * mix(0.28 + 0.18 * st + 0.22 * seamCatch, 1.0, max(bed, lip * reveal));
    return vec4(surface, a * borderGuard);
  }
  // On flat/toon/pixel themes: crisp opaque powder speckles letting the wood planks breathe + bold carved sigil & seams!
  float flatDust = filmCov * step(mix(0.62, 0.42, finNorm), dustTex + st * 0.26);
  float flatMask = max(filmCov * step(0.35, bed), max(seamCatch, flatDust));
  return vec4(surface, flatMask * borderGuard);
}`,
});
