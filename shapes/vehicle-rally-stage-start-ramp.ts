// Custom shapes for vehicle.rally-stage-start-ramp: painted timber start ramp with diagonal rally
// hazard stripes and tyre-tread bite imprint, plus the expanding gravel bite ring settling into a crescent.
// All colours derive strictly from c0, c1, c2.
import { defineShape } from '../core/define.ts';

/**
 * Painted timber start ramp deck lying on the ground: horizontal wooden planks, painted rally hazard
 * edge stripes, a bright start chalk line, and a dark ribbed tyre-tread bite mark pressed onto the wood.
 * c0: warm painted timber planks (primary), c1: plank seams & pressed rubber tread mark (secondary),
 * c2: painted diagonal hazard stripes & start chalk line (accent).
 */
export const timberRamp = defineShape({
  name: 'rally-timber-ramp',
  about: 'A section of painted timber rally start ramp with plank seams, hazard edge stripes and a tyre tread bite mark.',
  params: {
    bite: 1,
    stripes: 5,
    reveal: 1,
    seed: 0.2,
  },
  glsl: `float sdBoxR(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

vec4 shape(vec2 uv) {
  float biteAmt = clamp(p_bite, 0.2, 2.0);
  float N = max(floor(p_stripes + 0.5), 3.0);
  float rev = clamp(p_reveal, 0.0, 1.0);

  // Beveled timber ramp deck angled slightly in layout with a bold right-hand (+x) ramp lip.
  float dDeck = sdBoxR(uv - vec2(-0.08, 0.0), vec2(0.76, 0.66), 0.06);

  // Horizontal weathered timber planks and subtle wood grain streaks.
  float plankIdx = floor((uv.y + 0.66) * 5.2);
  float plankFrac = fract((uv.y + 0.66) * 5.2);
  float plankSeam = 1.0 - smoothstep(0.03, 0.1, min(plankFrac, 1.0 - plankFrac));
  float plankTone = 0.84 + 0.28 * hash21(vec2(plankIdx, floor(p_seed * 41.0) + 1.0));
  float grain = 0.9 + 0.2 * vnoise(vec2(uv.x * 4.5 + p_seed * 7.0, uv.y * 24.0));

  // Diagonal painted rally hazard stripe band along the forward (+x) ramp edge.
  float edgeBand = smoothstep(0.38, 0.44, uv.x) * (1.0 - smoothstep(0.64, 0.7, uv.x));
  float stripeWave = fract((uv.y + uv.x * 0.65 + 1.0) * N * 0.65);
  float hazardMask = step(0.46, stripeWave) * edgeBand;
  // Crisp painted start chalk line running vertically just behind the hazard lip.
  float chalkLine = (1.0 - smoothstep(0.015, 0.045, abs(uv.x - 0.30))) * smoothstep(-0.62, -0.54, uv.y) * (1.0 - smoothstep(0.54, 0.62, uv.y));

  // Pressed ribbed tyre-tread bite imprint emerging on the timber as the wheel rolls onto the ramp.
  float treadLen = mix(0.18, 0.54, rev);
  float dTread = sdBoxR(uv - vec2(-0.18 + 0.16 * rev, 0.0), vec2(treadLen * 0.5, 0.24), 0.04);
  float treadFill = fillw(dTread, 0.3);
  float chevron = abs(fract((uv.x * 11.0) + abs(uv.y) * 4.5) - 0.5) * 2.0;
  float lugMask = smoothstep(0.28, 0.55, chevron) * treadFill * clamp(0.45 + 0.55 * biteAmt, 0.3, 1.2);

  // All colours derived strictly from c0, c1, c2 so recolouring reaches 100% of planks, stripes and tread.
  vec3 woodCol = mix(c1 * 0.68, c0 * 0.78, 0.52) * (plankTone * grain);
  vec3 seamCol = mix(vec3(dot(c1, VFX_LUMA)), c1, 0.62) * 0.34;
  vec3 deckRgb = mix(woodCol, seamCol, plankSeam * 0.78);
  // Painted hazard strip backing & bright diagonal stripes in c2 (accent).
  deckRgb = mix(deckRgb, seamCol * 0.85, edgeBand * 0.65);
  deckRgb = mix(deckRgb, c2 * 1.04, hazardMask * 0.92);
  // Bright start chalk line in c2/c0.
  deckRgb = mix(deckRgb, mix(c2, c0, 0.45) * 1.12, chalkLine * 0.82);
  // Pressed tyre tread bite groove darkened in deep c1 with sharp raised chevron edges.
  vec3 rubberDark = mix(vec3(dot(c1, VFX_LUMA)), c1, 0.58) * 0.26;
  deckRgb = mix(deckRgb, rubberDark, lugMask * 0.85);
  deckRgb = mix(deckRgb, c0 * 1.08, (1.0 - smoothstep(0.0, 0.06, abs(dTread))) * clamp(biteAmt * 0.55, 0.0, 0.9) * rev);
  deckRgb = inked(deckRgb, dDeck);

  float body = fillw(dDeck, 0.5);
  float alpha = body * mix(1.0, 0.92, EDGE);
  return vec4(deckRgb, alpha);
}`,
});

/**
 * Pressed gravel bite ring expanding outward from under the tyre tread and settling into a
 * granular raised crescent berm along the forward (+x) ramp edge.
 * c0: bright gravel crest & lit pebbles (primary), c1: shaded gravel trough & grit shadow (secondary),
 * c2: crisp chalk-dusted crescent edge highlight (accent).
 */
export const gravelBiteRing = defineShape({
  name: 'rally-gravel-crescent',
  about: 'A ring of loose gravel pressed outward from under a tyre that settles into a granular crescent along the ramp edge.',
  params: {
    spread: 0.75,
    bite: 1,
    settle: 0.5,
    seed: 0.3,
  },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = atan(uv.y, uv.x);
  float sp = clamp(p_spread, 0.15, 0.84);
  float biteAmt = clamp(p_bite, 0.2, 2.0);
  float setl = clamp(p_settle, 0.0, 1.0);

  // Forward-biased crescent arc hugging the ramp edge (+x, angle near 0): early full bite ring tapers cleanly into a neat crescent.
  float arcBias = smoothstep(-1.72, -0.58, -abs(a));
  float crescentKeep = mix(1.0, arcBias, setl);
  // Slight organic granular wobble along the gravel berm.
  vec2 dirU = vec2(cos(a), sin(a));
  float grainN = vnoise(uv * 18.0 + p_seed * 13.1);
  float lumpN = vnoise(dirU * 6.5 + p_seed * 5.7);
  float rad = sp * (0.94 + 0.08 * lumpN);
  // Taper thickness cleanly to 0 toward the crescent tips so flat themes never draw a skinny ink noodle behind the tyre.
  float thick = (0.095 + 0.055 * clamp(biteAmt, 0.3, 1.6)) * crescentKeep;
  float tipMask = smoothstep(0.18, 0.42, crescentKeep);

  float dArc = abs(r - rad) - thick;
  float dShape = dArc + (1.0 - tipMask) * 0.35;

  // Granular pebble stipple inside the gravel crescent.
  float pebbles = smoothstep(0.32, 0.74, grainN);
  float innerRim = smoothstep(rad + thick * 0.5, rad - thick * 0.6, r);

  vec3 gritDark = mix(vec3(dot(c1, VFX_LUMA)), c1, 0.6) * 0.48;
  vec3 gritRgb = mix(gritDark, c0, 0.38 + 0.55 * pebbles);
  gritRgb = mix(gritRgb, c2, innerRim * (0.35 + 0.4 * pebbles));
  gritRgb = inked(gritRgb, dShape);

  float body = fillw(dShape, 0.42) * tipMask;
  float edgeFade = 1.0 - smoothstep(0.84, 0.99, r);
  float dustHalo = EDGE * 0.32 * halo(max(dShape, 0.0), 0.14) * tipMask * edgeFade;
  float cover = max(body, dustHalo);
  vec3 outRgb = mix(mix(c0, c2, 0.4), gritRgb, clamp(body / max(cover, 0.0001), 0.0, 1.0));
  return vec4(outRgb, cover);
}`,
});
