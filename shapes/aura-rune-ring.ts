// Floor rune-circle shapes for aura.rune-ring. Use with space: 'ground'.
// Three composable layers so a game can recolour, resize or switch off the concentric rings, the counter-turning
// rune band and the travelling highlight independently.
// Every animated term reads U (0..1 per layer period) with whole-number turns so a loop closes seamlessly.
import { defineShape } from '../core/define.ts';

const RUNE_HELPERS = `
const float RUNE_TAU = 6.2831853;
vec4 runeOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
float runeSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
  return length(pa - ba * h);
}
`;

/**
 * Two concentric floor circles framing a rune band: an outer ring with compass ticks turning one way and a finer
 * inner ring keeping the centre open. c0 is the main colour, c1 the hot highlight, c2 the deeper edge accent.
 */
export const runeCircles = defineShape({
  name: 'rune-circles',
  about: 'Two concentric floor circles with turning compass notches framing an open rune band.',
  params: {
    outer: 0.84,
    band: 0.32,
    width: 0.024,
    spin: 1,
    turn: 1,
    phase: 0,
    sweep: 2,
    sweepTurn: 1,
    solid: 0,
  },
  glsl: `${RUNE_HELPERS}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float r = length(uv);
  float ang = atan(uv.y, uv.x);

  float rOut = p_outer;
  float rIn = p_outer * (1.0 - clamp(p_band, 0.1, 0.6));
  float halfBand = 0.5 * (rOut - rIn);
  float rawW = max(p_width, 0.0);
  // In toon (S=1, PIXEL=0), cut off just before a thinning line breaks into a 1px dotted hairline;
  // in pixel (PIXEL>0), keep unbroken art-pixel strokes until the curve finishes thinning.
  float cutW = PIXEL > 0.0 ? 0.004 : 1.05 * 0.7071 * length(fwidth(uv));
  float on = step(mix(1e-4, cutW, S), rawW);
  float capW = min(rawW, halfBand * 0.36);
  float wOut = max(capW, 0.72 * PIXEL * S);
  float wIn = max(capW * 0.76, 0.72 * PIXEL * S);

  // Outer circle and inner circle signed distances.
  float dOut = abs(r - rOut) - wOut;
  float dIn = abs(r - rIn) - wIn;

  // Turning compass ticks on the outer circle (8 ticks: 4 longer cardinals, 4 shorter intercardinals)
  // and 4 subtle inner pips so the rotation reads clearly in every theme and at small sizes.
  float rot = RUNE_TAU * (p_spin * U + p_turn + p_phase);
  float cell8 = RUNE_TAU / 8.0;
  float rel = ang - rot;
  float k8 = floor(rel / cell8 + 0.5);
  float ca8 = k8 * cell8 + rot;
  vec2 rad = vec2(cos(ca8), sin(ca8));
  vec2 tanv = vec2(-rad.y, rad.x);
  vec2 qOut = vec2(dot(uv, tanv), dot(uv, rad));
  float isCard = 1.0 - step(0.5, mod(abs(k8), 2.0));
  float tickOut = mix(0.038, 0.068, isCard);
  float tickIn = mix(0.016, 0.028, isCard);
  float dTick = runeSeg(qOut, vec2(0.0, rOut - tickIn), vec2(0.0, rOut + tickOut)) - wOut * 0.82;

  // Subtle inward pips on the inner ring at the 4 cardinal angles.
  float cell4 = RUNE_TAU / 4.0;
  float k4 = floor(rel / cell4 + 0.5);
  float ca4 = k4 * cell4 + rot;
  vec2 rad4 = vec2(cos(ca4), sin(ca4));
  vec2 tan4 = vec2(-rad4.y, rad4.x);
  vec2 qIn = vec2(dot(uv, tan4), dot(uv, rad4));
  float dPip = runeSeg(qIn, vec2(0.0, rIn - 0.042), vec2(0.0, rIn + 0.008)) - wIn * 0.82;

  float dOuter = min(dOut, dTick);
  float dInner = min(dIn, dPip);
  float dAll = min(dOuter, dInner);
  // Keep soft halo cleanly inside the quad border so it never clips.
  float edgeFade = 1.0 - smoothstep(0.88, 0.98, r);

  // Travelling highlight warms the rings where it passes.
  float sweepOn = step(0.5, abs(p_sweep));
  float sweepAng = RUNE_TAU * (p_sweep * U + p_sweepTurn + p_phase * 1.37);
  float lit = sweepOn * pow(0.5 + 0.5 * cos(ang - sweepAng), 5.0);

  // Very subtle recessed glow track strictly between the two concentric circles (soft themes only).
  float inBand = smoothstep(rIn - 0.015, rIn + 0.025, r) * (1.0 - smoothstep(rOut - 0.025, rOut + 0.015, r));
  float trackA = (1.0 - S) * EDGE * inBand * (0.09 + 0.12 * lit) * on;
  vec4 col = vec4(mix(c2, c0, 0.35 + 0.35 * lit), trackA);

  // Crisp stroke coverage for rings + ticks in every theme, plus silky outer glow on soft themes.
  float aa = 0.65 * fwidth(dAll) + 1e-4;
  float solidCov = PIXEL > 0.0 ? step(dAll, 0.0) : (1.0 - smoothstep(-aa, aa, dAll));
  float softCore = fillw(dAll, 0.065);
  float softCov = max(softCore, EDGE * (0.38 + 0.28 * lit) * halo(max(dAll, 0.0), wOut * 2.2 + 0.025) * edgeFade);
  float cov = mix(softCov, solidCov, S) * on;

  // Bright core line: outer circle and compass ticks take primary (c0), inner circle and pips take secondary (c2).
  float hotCore = clamp(1.0 - min(abs(r - rOut), abs(r - rIn)) / max(wOut * 0.65, 0.001), 0.0, 1.0);
  vec3 baseRgb = mix(c0, c2, step(dInner, dOuter));
  vec3 ringRgb = mix(baseRgb, c1, clamp(hotCore * (0.45 * EDGE + 0.5 * lit) + 0.5 * lit, 0.0, 1.0));
  // Proportional ink outline so thin rings keep their bright interior on toon themes.
  float inkD = dAll * max(1.0, 0.11 / max(wOut, 1e-4));
  ringRgb = inked(ringRgb, inkD);

  col = runeOver(vec4(ringRgb, cov), col);
  return col;
}`,
});

/**
 * A counter-turning band of 6 distinct simple geometric runes sitting between the two concentric circles.
 * Each glyph lights up brightly in turn as the travelling highlight sweeps past it.
 */
export const runeGlyphs = defineShape({
  name: 'rune-glyphs',
  about: 'A turning band of simple angular rune glyphs lit in turn by a travelling highlight.',
  params: {
    outer: 0.84,
    band: 0.32,
    glyphs: 12,
    stroke: 0.015,
    spin: -1,
    turn: 1,
    phase: 0,
    sweep: 2,
    sweepTurn: 1,
    scale: 1,
    solid: 0,
  },
  glsl: `${RUNE_HELPERS}
// Six simple open angular rune shapes in local tangent/radial coordinates (gw half-width, gh half-height).
float runeGlyphDist(vec2 q, float gw, float gh, int g) {
  if (g == 0) {
    // Spear: vertical stem with upward chevron.
    float d = runeSeg(q, vec2(0.0, -gh), vec2(0.0, gh));
    d = min(d, runeSeg(q, vec2(-gw, 0.18 * gh), vec2(0.0, gh)));
    return min(d, runeSeg(q, vec2(gw, 0.18 * gh), vec2(0.0, gh)));
  }
  if (g == 1) {
    // Fork: vertical stem branching into a Y.
    float d = runeSeg(q, vec2(0.0, -gh), vec2(0.0, 0.85 * gh));
    d = min(d, runeSeg(q, vec2(-gw, gh), vec2(0.0, -0.05 * gh)));
    return min(d, runeSeg(q, vec2(gw, gh), vec2(0.0, -0.05 * gh)));
  }
  if (g == 2) {
    // Lozenge: hollow diamond (symmetric in both axes).
    return runeSeg(abs(q), vec2(0.0, gh), vec2(gw, 0.0));
  }
  if (g == 3) {
    // Sigil: crisp angular Z/lightning stroke.
    float d = runeSeg(q, vec2(-0.78 * gw, gh), vec2(0.78 * gw, 0.16 * gh));
    d = min(d, runeSeg(q, vec2(0.78 * gw, 0.16 * gh), vec2(-0.78 * gw, -0.16 * gh)));
    return min(d, runeSeg(q, vec2(-0.78 * gw, -0.16 * gh), vec2(0.78 * gw, -gh)));
  }
  if (g == 4) {
    // Gate: twin upright pillars linked by a slanted crossbar.
    float d = runeSeg(q, vec2(-0.72 * gw, -gh), vec2(-0.72 * gw, gh));
    d = min(d, runeSeg(q, vec2(0.72 * gw, -gh), vec2(0.72 * gw, gh)));
    return min(d, runeSeg(q, vec2(-0.72 * gw, 0.35 * gh), vec2(0.72 * gw, -0.35 * gh)));
  }
  // Staff: upright line with two descending flags.
  float d = runeSeg(q, vec2(-0.58 * gw, -gh), vec2(-0.58 * gw, gh));
  d = min(d, runeSeg(q, vec2(-0.58 * gw, gh), vec2(0.78 * gw, 0.25 * gh)));
  return min(d, runeSeg(q, vec2(-0.58 * gw, 0.12 * gh), vec2(0.78 * gw, -0.52 * gh)));
}

vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float r = length(uv);
  float ang = atan(uv.y, uv.x);

  float rOut = p_outer;
  float rIn = p_outer * (1.0 - clamp(p_band, 0.1, 0.6));
  float rMid = 0.5 * (rOut + rIn);
  float halfBand = 0.5 * (rOut - rIn);

  float rawW = max(p_stroke, 0.0);
  float sc = max(p_scale, 0.0);
  float cutW = PIXEL > 0.0 ? 0.003 : 0.85 * 0.7071 * length(fwidth(uv));
  float on = step(mix(1e-4, cutW, S), rawW) * step(0.18, sc);
  if (on < 0.5) return vec4(0.0);

  // Polar cell index, wrapped modulo n so there is never a seam at +-pi or across loop periods.
  float n = max(4.0, floor(p_glyphs + 0.5));
  float cell = RUNE_TAU / n;
  float rot = RUNE_TAU * (p_spin * U + p_turn + p_phase);
  float idx = floor((ang - rot) / cell + 0.5);
  float id = mod(idx, n);
  float ca = idx * cell + rot;

  // Local Euclidean tangent/radial frame at the cell centre.
  vec2 rad = vec2(cos(ca), sin(ca));
  vec2 tanv = vec2(-rad.y, rad.x);
  vec2 delta = uv - rMid * rad;
  vec2 q = vec2(dot(delta, tanv), dot(delta, rad));

  // Size each glyph so it sits comfortably inside the band and never crowds its neighbour.
  // Pixel themes give slightly taller glyphs so each rune spans enough art pixels to read cleanly.
  float pxBoost = PIXEL > 0.0 ? 1.18 : 1.0;
  float arcHalf = rMid * cell * 0.35;
  float gh = min(halfBand * 0.58 * pxBoost, arcHalf * 1.15) * sc;
  float gw = min(gh * 0.72, arcHalf * 0.82) * sc;

  int g = int(floor(mod(id, 6.0) + 0.001));
  float dLine = runeGlyphDist(q, gw, gh, g);

  // Travelling highlight lights each glyph as a unit as it passes its cell centre.
  float sweepOn = step(0.5, abs(p_sweep));
  float sweepAng = RUNE_TAU * (p_sweep * U + p_sweepTurn + p_phase * 1.37);
  float lit = sweepOn * pow(0.5 + 0.5 * cos(ca - sweepAng), 5.0);

  // Stroke widens subtly when lit, capped relative to the glyph size so narrow bands with thick strokes stay crisp.
  // In pixel themes keep strokes just over 0.5 art pixels so runes stay distinct instead of clumping.
  float wBase = min(rawW * (1.0 + 0.16 * lit), min(gh, gw) * 0.42);
  float w = max(wBase, 0.54 * PIXEL * S);
  float d = dLine - w;

  float edgeFade = 1.0 - smoothstep(0.88, 0.98, r);
  float aa = 0.65 * fwidth(d) + 1e-4;
  float solidCov = PIXEL > 0.0 ? step(d, 0.0) : (1.0 - smoothstep(-aa, aa, d));
  // Crisp stroke core in neon + silky outer halo that brightens when the travelling highlight passes.
  float softCore = stroke(dLine, w);
  float softCov = max(softCore, EDGE * (0.28 + 0.62 * lit) * halo(max(d, 0.0), w * 2.4 + 0.022) * edgeFade);
  float cov = mix(softCov, solidCov, S);

  // Mask strictly to the band region so stray tails never cross the concentric circles.
  float bandMask = smoothstep(rIn + 0.004, rIn + 0.02, r) * (1.0 - smoothstep(rOut - 0.02, rOut - 0.004, r));
  cov *= mix(bandMask, step(rIn + 0.006, r) * step(r, rOut - 0.006), S);

  // Colour: alternating primary (c0) and secondary (c2) glyphs, shifting cleanly to bright c1 when the highlight hits.
  float alt = step(0.5, mod(id, 2.0));
  vec3 restRgb = mix(c0, c2, alt);
  vec3 litRgb = mix(restRgb, c1, clamp(0.18 * EDGE + 0.88 * lit, 0.0, 1.0));
  vec3 rgb = mix(mix(restRgb, c1, 0.25 * EDGE), litRgb, sweepOn);
  // Subtle dark rim on toon runes only; thin strokes keep their bright centre.
  if (S > 0.5 && PIXEL < 0.5) {
    float inkD = d * max(1.0, 0.14 / max(w, 1e-4));
    rgb = inked(rgb, inkD);
  }
  return vec4(rgb, cov * mix(0.72 + 0.28 * lit, 1.0, S));
}`,
});

/**
 * The soft travelling highlight orbiting the rune band. Soft themes draw a glowing luminous arc;
 * flat themes draw a crisp tapering comet-arc accent hugging the outer edge of the rune band.
 */
export const runeSweep = defineShape({
  name: 'rune-sweep',
  about: 'A soft highlight arc travelling round a rune ring.',
  params: {
    outer: 0.84,
    band: 0.32,
    sweep: 2,
    sweepTurn: 1,
    phase: 0,
    strength: 1,
    solid: 0,
  },
  glsl: `${RUNE_HELPERS}
vec4 shape(vec2 uv) {
  float sweepOn = step(0.5, abs(p_sweep)) * step(0.02, p_strength);
  if (sweepOn < 0.5) return vec4(0.0);

  float S = clamp(p_solid, 0.0, 1.0);
  float r = length(uv);
  float ang = atan(uv.y, uv.x);

  float rOut = p_outer;
  float rIn = p_outer * (1.0 - clamp(p_band, 0.1, 0.6));
  float rMid = 0.5 * (rOut + rIn);
  float halfBand = 0.5 * (rOut - rIn);

  float sweepAng = RUNE_TAU * (p_sweep * U + p_sweepTurn + p_phase * 1.37);
  float diff = mod(ang - sweepAng + 3.14159265, RUNE_TAU) - 3.14159265;
  float arc = pow(0.5 + 0.5 * cos(diff), 7.0);

  // Soft themes: a silky radial glow arc sweeping around the rune band, fading cleanly before the quad edge.
  float radial = halo(abs(r - rMid), halfBand * 0.95 + 0.03) * (1.0 - smoothstep(0.88, 0.98, r));
  float softA = radial * arc * 0.44 * clamp(p_strength, 0.0, 1.4);
  vec3 softRgb = mix(c0, c1, clamp(arc * radial * 1.15, 0.0, 1.0));

  // Flat themes: a crisp solid tapering gleam gliding along the outer circle rim so it never crowds the glyphs.
  float arcSpan = 0.52;
  float taper = clamp(1.0 - abs(diff) / arcSpan, 0.0, 1.0);
  float rawW = 0.022 * taper * taper * p_strength;
  float cutW = PIXEL > 0.0 ? 0.003 : 0.9 * 0.7071 * length(fwidth(uv));
  float wFlat = max(rawW, 0.72 * PIXEL);
  float dFlat = abs(r - rOut) - wFlat;
  float aa = 0.65 * fwidth(dFlat) + 1e-4;
  float flatA = (PIXEL > 0.0 ? step(dFlat, 0.0) : (1.0 - smoothstep(-aa, aa, dFlat))) * step(cutW, rawW);
  vec3 flatRgb = mix(c0, c1, smoothstep(0.15, 0.75, taper));

  return vec4(mix(softRgb, flatRgb, S), mix(softA, flatA, S));
}`,
});
