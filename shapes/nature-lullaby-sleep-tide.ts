// Shapes for nature.lullaby-sleep-tide: a windswept hillside meadow of slender swaying barley stalks
// and nodding grain heads riding seamless travelling blue lullaby swells toward the far hedge,
// plus a soft lifted crest-light mist that rises on each passing wave before settling into the furrows.
// Every shape stays cleanly inset inside its quad so nothing ever clips a quad border.
import { defineShape } from '../core/define.ts';

export const barleyFieldSwell = defineShape({
  name: 'barley-field-swell',
  about:
    'A windswept hillside of layered meadow furrows and slender nodding barley stalks bending in seamless travelling ' +
    'lullaby swells toward a distant hedge: wave-lit barley & stalks in c0, shaded twilight furrows & far hedge in c1, ' +
    'lifted crest glow and sunlit grain ears in c2.',
  params: {
    /** Vertical lift amplitude of the travelling swells, 0.3..1.8. */
    height: 1,
    /** Spatial wavelength of the travelling swells, 0.55..1.8. */
    period: 1,
    /** Whole integer wave cycles per loop period (1..3) so the animation loops seamlessly. */
    cycles: 2,
    /** Depth of the shaded twilight furrows and cool blue shadow contrast, 0.35..1.8. */
    depth: 1,
    /** Number of swaying barley stalks and nodding grain ears across the foreground row, 6..18. */
    stalks: 12,
  },
  thin: '',
  glsl: `
float bsSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h);
}

vec4 shape(vec2 uv) {
  float hAmp = clamp(p_height, 0.25, 1.9);
  float per = clamp(p_period, 0.45, 2.0);
  float cyc = clamp(floor(p_cycles + 0.5), 1.0, 4.0);
  float dep = clamp(p_depth, 0.3, 1.9);
  float stN = clamp(floor(p_stalks + 0.5), 6.0, 18.0);

  // Seamless travelling wave phase across x: exact integer multiple of 2*PI over U in [0, 1].
  float phase = U * 6.2831853 * cyc;
  float k = 4.6 / max(per, 0.45);
  float amp = 0.095 * hAmp;

  // Grounded flat-bottom meadow terrace (gently tapered grassy flanks, zero clam/bowl curve!).
  float x2 = uv.x * uv.x;
  float groundY = -0.60 + 0.06 * x2;
  float flankDrop = smoothstep(0.45, 0.84, abs(uv.x)) * 0.52;
  float dSide = abs(uv.x) - 0.80;

  // ---- Layer A (far back): Low far hedge bank & distant twilight pasture rising toward the right side.
  float wBack = sin(uv.x * k * 0.80 - phase + 1.4);
  float hedgeBush = (0.065 * sin(uv.x * 11.0 + 0.6) + 0.040 * cos(uv.x * 19.0)) * smoothstep(-0.55, 0.50, uv.x);
  float yBack = 0.16 + amp * 0.38 * wBack + hedgeBush - flankDrop;
  float dBack = max(max(uv.y - yBack, groundY - uv.y), dSide);
  float backCov = fillw(dBack, EDGE < 0.2 ? 0.11 : 0.26);

  // ---- Layer B (mid-field): Smooth rolling barley swell hill (gentle liquid wave crest, no sharp teeth!).
  float wMid = sin(uv.x * k - phase);
  float yMid = -0.05 + amp * 0.92 * wMid - flankDrop * 0.85;
  float dMid = max(max(uv.y - yMid, groundY - uv.y), dSide);
  float midCov = fillw(dMid, EDGE < 0.2 ? 0.11 : 0.24);
  float midCrest = smoothstep(-0.25, 0.85, wMid) * smoothstep(yMid - 0.26, yMid - 0.01, uv.y) * midCov;

  // ---- Layer C (foreground meadow floor): Rich shaded furrow mound beneath the tall swaying barley stalks.
  float wFront = sin(uv.x * k * 1.08 - phase - 0.85);
  float yFront = -0.28 + amp * 1.05 * wFront - flankDrop * 0.68;
  float dFront = max(max(uv.y - yFront, groundY - uv.y), dSide);
  float frontCov = fillw(dFront, EDGE < 0.2 ? 0.10 : 0.22);
  float furrowRibbon = 0.5 + 0.5 * sin((uv.y - yFront) * 18.0 + wFront * 1.6);

  // ---- Layer D (hero botanical stalks!): Individual slender bending barley stems & plump nodding grain ears!
  // Evaluate both current cell idx and left neighbour idx - 1 so rightward-leaning stalks and ears never clip a cell edge.
  float span = 1.18;
  float cellW = span / stN;
  float sx = uv.x + span * 0.5;
  float idx0 = clamp(floor(sx / max(cellW, 0.01)), 0.0, stN - 1.0);
  float idx1 = max(idx0 - 1.0, 0.0);

  float cx0 = (idx0 + 0.5) * cellW - span * 0.5;
  float wSt0 = sin(cx0 * k * 1.08 - phase - 0.85);
  float push0 = 0.045 + 0.070 * (0.5 + 0.5 * wSt0) * hAmp;
  float flk0 = smoothstep(0.42, 0.78, abs(cx0)) * 0.34;
  float by0 = -0.30 + amp * 0.85 * wSt0 - flk0;
  float th0 = (0.48 + 0.09 * sin(idx0 * 2.37 + 0.5) + 0.08 * hAmp * (0.5 + 0.5 * wSt0)) * (1.0 - flk0 * 0.7);
  vec2 b0 = vec2(cx0, by0);
  vec2 m0 = vec2(cx0 + push0 * 0.45, by0 + th0 * 0.55);
  vec2 t0 = vec2(cx0 + push0 * 1.15, by0 + th0);
  float stemW = max(min(cellW * 0.16, 0.020), PIXEL * 0.80);
  float dStem0 = min(bsSeg(uv, b0, m0), bsSeg(uv, m0, t0)) - stemW;
  vec2 ed0 = normalize(vec2(push0 * 0.95 + 0.09, th0 * 0.45));
  vec2 ep0 = uv - (t0 + ed0 * 0.055);
  float earL = max(min(cellW * 0.68, 0.096), 0.048);
  float earW = max(min(cellW * 0.34, 0.048), 0.024);
  float dEar0 = (length(vec2(dot(ep0, ed0) / earL, dot(ep0, vec2(-ed0.y, ed0.x)) / earW)) - 1.0) * earW;

  float cx1 = (idx1 + 0.5) * cellW - span * 0.5;
  float wSt1 = sin(cx1 * k * 1.08 - phase - 0.85);
  float push1 = 0.045 + 0.070 * (0.5 + 0.5 * wSt1) * hAmp;
  float flk1 = smoothstep(0.42, 0.78, abs(cx1)) * 0.34;
  float by1 = -0.30 + amp * 0.85 * wSt1 - flk1;
  float th1 = (0.48 + 0.09 * sin(idx1 * 2.37 + 0.5) + 0.08 * hAmp * (0.5 + 0.5 * wSt1)) * (1.0 - flk1 * 0.7);
  vec2 b1 = vec2(cx1, by1);
  vec2 m1 = vec2(cx1 + push1 * 0.45, by1 + th1 * 0.55);
  vec2 t1 = vec2(cx1 + push1 * 1.15, by1 + th1);
  float dStem1 = min(bsSeg(uv, b1, m1), bsSeg(uv, m1, t1)) - stemW;
  vec2 ed1 = normalize(vec2(push1 * 0.95 + 0.09, th1 * 0.45));
  vec2 ep1 = uv - (t1 + ed1 * 0.055);
  float dEar1 = (length(vec2(dot(ep1, ed1) / earL, dot(ep1, vec2(-ed1.y, ed1.x)) / earW)) - 1.0) * earW;

  float dStem = min(dStem0, dStem1);
  float dEar = min(dEar0, dEar1);
  float inField = step(abs(uv.x), 0.70);
  float stemCov = fillw(dStem, EDGE < 0.2 ? 0.10 : 0.24) * inField;
  float earCov = fillw(dEar, EDGE < 0.2 ? 0.10 : 0.24) * inField;
  float stalkCov = max(stemCov, earCov);
  float stalkLift = smoothstep(-0.20, 0.90, mix(wSt0, wSt1, step(dEar1, dEar0)));

  // Rich 3-role painting (c0 primary blue-wave lit meadow, c1 secondary deep twilight furrows/hedge, c2 accent lifted crest & grain ears).
  float furDark = clamp(0.92 - 0.24 * min(dep, 1.5), 0.48, 0.92);
  vec3 backCol = mix(c1 * furDark, c0, clamp(0.16 + 0.24 * (0.5 + 0.5 * wBack), 0.0, 0.58));
  vec3 midCol = mix(c1 * (0.86 - 0.16 * min(dep, 1.4)), c0, clamp(0.45 + 0.42 * (0.5 + 0.5 * wMid), 0.0, 0.94));
  midCol = mix(midCol, c2, clamp(midCrest * 0.88, 0.0, 0.95));

  vec3 frontCol = mix(c1 * furDark, c0, clamp(0.24 + 0.42 * furrowRibbon * (0.45 + 0.55 * (0.5 + 0.5 * wFront)), 0.0, 0.84));
  vec3 stemCol = mix(c0, c2, clamp(0.42 + 0.48 * stalkLift, 0.0, 0.92));
  vec3 earCol = mix(c0, c2, clamp(0.74 + 0.24 * stalkLift, 0.0, 0.98));

  float hillCov = max(backCov, max(midCov, frontCov));
  float totalCov = max(hillCov, stalkCov);
  vec3 col = backCol;
  col = mix(col, midCol, midCov);
  col = mix(col, frontCol, frontCov);
  col = mix(col, stemCol, stemCov);
  col = mix(col, earCol, earCov);

  float borderGuard = 1.0 - smoothstep(0.84, 0.96, max(abs(uv.x), abs(uv.y)));
  if (EDGE > 0.2) {
    float dOuter = min(min(dBack, min(dMid, dFront)), min(dStem, dEar));
    float crestHalo = EDGE * 0.40 * (0.4 + 0.6 * min(hAmp, 1.4)) * halo(max(dOuter, 0.0), 0.09);
    float a = max(totalCov * (0.86 + 0.12 * max(earCov, midCrest)), crestHalo) * borderGuard;
    return vec4(col, clamp(a, 0.0, 0.98));
  }
  float dInk = min(min(dBack, min(dMid, dFront)), min(dStem, dEar));
  return vec4(inked(col, dInk), totalCov * borderGuard);
}`,
});

export const lullabyLightVeil = defineShape({
  name: 'lullaby-light-veil',
  about:
    'Soft rising pillars of moonlit lullaby mist lifting vertically off each passing barley wave crest before ' +
    'sinking gently back into the shaded furrows: lifted crest light in c0, cool night tide glow in c1, bright gleam in c2.',
  params: {
    /** Vertical lift amplitude matching the rolling swells, 0.3..1.8. */
    height: 1,
    /** Spatial wavelength matching the rolling swells, 0.55..1.8. */
    period: 1,
    /** Whole integer wave cycles per loop period (1..3). */
    cycles: 2,
    /** Richness of the cool sleep-tide glow, 0.35..1.8. */
    depth: 1,
  },
  thin: '',
  glsl: `
vec4 shape(vec2 uv) {
  float hAmp = clamp(p_height, 0.25, 1.9);
  float per = clamp(p_period, 0.45, 2.0);
  float cyc = clamp(floor(p_cycles + 0.5), 1.0, 4.0);
  float dep = clamp(p_depth, 0.3, 1.9);

  float phase = U * 6.2831853 * cyc;
  float k = 4.6 / max(per, 0.45);
  float w = sin(uv.x * k - phase);
  float crest = pow(clamp(0.5 + 0.5 * w, 0.0, 1.0), 1.6);

  // Feathered vertical glow plumes lifting right off each travelling crest peak (never a solid floating lid!).
  float xEnv = 1.0 - smoothstep(0.45, 0.80, abs(uv.x));
  float baseLine = -0.34 + 0.08 * hAmp * w;
  float plumeTop = baseLine + (0.28 + 0.44 * hAmp) * (0.25 + 0.75 * crest) * xEnv;
  float dPlume = max(max(uv.y - plumeTop, baseLine - uv.y), abs(uv.x) - 0.78);

  float borderGuard = 1.0 - smoothstep(0.84, 0.96, max(abs(uv.x), abs(uv.y)));
  if (EDGE > 0.2) {
    float vFade = smoothstep(plumeTop + 0.14, baseLine + 0.06, uv.y) * smoothstep(baseLine - 0.10, baseLine + 0.12, uv.y);
    float glowAmt = vFade * (0.26 + 0.74 * crest) * xEnv * min(0.65 + 0.40 * dep, 1.15);
    vec3 col = mix(c1, c0, clamp(0.35 + 0.55 * crest, 0.0, 0.95));
    col = mix(col, c2, clamp(crest * vFade * 0.85, 0.0, 0.96));
    return vec4(col, clamp(glowAmt * 0.72 * borderGuard, 0.0, 0.78));
  }

  // On flat/toon/pixel themes: draw delicate arched lullaby wind-crest wisps hovering above the travelling wave peaks!
  float wispY = 0.05 + 0.16 * hAmp * w - 0.18 * (uv.x * uv.x);
  float wispW = max(0.036 * crest * xEnv, PIXEL * 1.15);
  float dWisp = max(abs(uv.y - wispY) - wispW, abs(uv.x) - 0.68);
  // Only paint where crest > 0.25 so the lifted light breaks into airy gliding moon-wisps riding each wave crest!
  float wispCov = fillw(dWisp, 0.10) * step(0.26, crest) * step(0.06, xEnv);
  vec3 flatCol = mix(c0, c2, clamp(0.45 + 0.50 * crest, 0.0, 0.96));
  return vec4(flatCol, wispCov * borderGuard);
}`,
});
