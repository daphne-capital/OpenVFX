// Shapes for ambient.shoe-last-carving: a rough-hewn hornbeam timber block, stepped concentric foot-last scribe ridges,
// and the carver's marking gauge gliding along the outline. Every animated term reads U (0..1) with integer laps and
// uses PLAY for per-play grain variation so sustained loops repeat with no seam.
import { defineShape } from '../core/define.ts';

// Shared isotropic coordinate scale for the block and ridges quads (half-size = blockSize * [1.18, 0.82]).
// Keeping both shapes in the same p = uv * vec2(1.18, 0.82) space guarantees pixel-exact alignment with the TS contour.
const LAST_SDF_GLSL = `
float sminLast(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / max(k, 1e-4), 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}
float segLast(vec2 p, vec2 a, vec2 b, float r) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-4), 0.0, 1.0);
  return length(pa - ba * h) - r;
}
float footLastSdf(vec2 p) {
  float heel = length(p - vec2(-0.54, -0.04)) - 0.19;
  float waist = segLast(p, vec2(-0.48, -0.04), vec2(0.14, 0.025), 0.132);
  float ball = length(p - vec2(0.26, 0.02)) - 0.255;
  float toe = length(p - vec2(0.55, 0.055)) - 0.165;
  float d = sminLast(heel, waist, 0.11);
  d = sminLast(d, ball, 0.14);
  return sminLast(d, toe, 0.10);
}
float blockBlankSdf(vec2 p, float rough, float phase) {
  vec2 q = abs(p) - vec2(0.98, 0.62);
  float boxD = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.05;
  float chamf = (abs(p.x) + abs(p.y) - 1.48) * 0.70710678;
  float edgeD = max(boxD, chamf);
  vec2 np = mod(p * 3.4 + vec2(phase * 7.3, phase * 4.1), 16.0);
  float hewn = (vnoise(np) - 0.5) * 0.032 * rough;
  return edgeD + hewn;
}
vec2 turnBlock(vec2 p, float turnVal) {
  float t = 1.0 - clamp(turnVal, 0.0, 1.0);
  vec2 r = rot2(t * 0.55) * p;
  r.y /= max(0.32, cos(t * 1.15));
  return r;
}
vec4 overLast(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
`;

export const hornbeamBlock = defineShape({
  name: 'hornbeam-block',
  about:
    'A rough-hewn chamfered hornbeam timber block: c0 body wood, c1 longitudinal grain and bevel catchlight, c2 end-grain chamfer notches.',
  params: {
    grain: 1,
    solid: 0,
    phase: 0,
    tone: 1,
    turn: 1,
  },
  thin: '',
  glsl: `${LAST_SDF_GLSL}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  vec2 p = turnBlock(uv * vec2(1.18, 0.82), p_turn);
  float d = blockBlankSdf(p, clamp(p_grain, 0.2, 2.0), p_phase);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  // Body coverage: solid and legible on both dark and light backdrops.
  float bodyA = fill(d);
  float outerGlow = (1.0 - S) * EDGE * 0.28 * halo(max(d, 0.0), 0.08);

  // Subtle wavy hornbeam wood-grain bands running lengthwise along x.
  vec2 gUv = mod(vec2(p.x * 1.9 + p_phase * 5.0, p.y * 5.4 + p_phase * 3.1), 16.0);
  float warp = (vnoise(gUv) - 0.5) * 2.2;
  float wave = 0.5 + 0.5 * sin(p.y * 23.0 + warp * 1.4 + p_phase * 6.2831853);
  float fine = 0.5 + 0.5 * sin(p.y * 52.0 - warp * 2.1 + p.x * 2.5);
  float grainAmt = clamp(p_grain, 0.0, 2.0);
  float bandSoft = smoothstep(0.42, 0.86, mix(wave, fine, 0.35)) * clamp(grainAmt * 0.52, 0.0, 0.85);
  float bandFlat = step(0.68 - clamp(grainAmt * 0.14, 0.0, 0.28), mix(wave, fine, 0.28)) * step(0.18, grainAmt);
  float grainMix = mix(bandSoft, bandFlat * 0.55, S);

  // Chamfered rough-hewn rim bevel around the blank edge.
  float bevelW = 0.07 + 0.028 * clamp(grainAmt, 0.2, 2.0);
  float bevelMask = smoothstep(-bevelW, -bevelW * 0.22, d) * step(d, 0.02);
  float topEdge = smoothstep(-0.2, 0.65, p.y - p.x * 0.25);

  // End-grain chamfer facets near the left and right sawn ends of the hornbeam blank.
  float endCap = smoothstep(0.58, 0.90, abs(p.x)) * (0.55 + 0.45 * bevelMask);
  float endStripes = step(0.42, fract(p.y * 7.5 + p_phase * 3.0));
  float endMix = endCap * mix(0.62, 0.80 * endStripes, S);

  // Compose wood colour from c0 (secondary body), c1 (primary grain/bevel), c2 (accent rim & end-grain).
  vec3 wood = mix(c0, c1, grainMix * 0.62);
  wood = mix(wood, mix(c1, c2, mix(0.52, 0.25, S)), bevelMask * mix(0.42 + 0.36 * topEdge, 0.54, S));
  wood = mix(wood, c2, clamp(endMix * (0.55 + 0.28 * grainAmt), 0.0, 0.88));

  // Subtle face vignette so the scribed pale foot outline pops cleanly in the middle of the block.
  float centerQuiet = 1.0 - (1.0 - S) * 0.16 * (1.0 - clamp(length(p * vec2(0.8, 1.1)), 0.0, 1.0));
  wood *= centerQuiet;

  // Keep ink outline crisp on the outer rough timber silhouette.
  float alpha = max(bodyA * mix(0.88, 1.0, S), outerGlow);
  vec3 rgb = mix(c1, inked(wood, d * max(1.0, 0.055 / max(px, 0.02))), clamp(p_tone, 0.0, 1.0));
  return vec4(rgb, clamp(alpha, 0.0, 1.0));
}`,
});

export const hornbeamRidges = defineShape({
  name: 'hornbeam-ridges',
  about:
    'A foot-last outline scribed into a hornbeam block with stepped concentric ridges that deepen behind the moving marking gauge.',
  params: {
    depth: 1,
    steps: 4,
    spread: 1,
    laps: 1,
    solid: 0,
    reveal: 1,
    active: 1,
    phase: 0,
    turn: 1,
  },
  thin: '',
  glsl: `${LAST_SDF_GLSL}
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  vec2 p = turnBlock(uv * vec2(1.18, 0.82), p_turn);
  float d = footLastSdf(p);
  float blkD = blockBlankSdf(p, 1.0, p_phase);
  // Keep carved ridges cleanly inside the timber blank boundary.
  float inBlock = 1.0 - smoothstep(-0.04, 0.015, blkD);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  // Perimeter angle 0..1 starting at the heel (-PI) and sweeping round the foot outline.
  float ang = atan(p.y, p.x);
  float angNorm = fract((ang + 3.14159265) / TURN);
  float laps = max(1.0, floor(p_laps + 0.5));
  float head = fract(U * laps);
  float behind = fract(head - angNorm);
  float wake = exp(-behind * 3.8) * p_active;

  // Discrete stepped deepening ratchet (4 steps per lap) so the deepening reads clearly across frames.
  float stepPulse = 0.72 + 0.28 * (floor(fract(U * laps) * 4.0) / 3.0);
  float depthK = clamp(p_depth, 0.35, 2.2);
  float revealMask = step(0.99, p_reveal) + (1.0 - step(0.99, p_reveal)) * smoothstep(0.0, 0.08, p_reveal - angNorm);

  // Inner carved sole recess: gentle highlight inside the foot outline so the shoe last silhouette pops immediately.
  float soleMask = fill(d) * inBlock * revealMask;
  float innerRim = smoothstep(-0.085 * depthK, -0.01, d) * soleMask;
  vec4 col = vec4(mix(c0, c1, 0.35 * innerRim), soleMask * mix(0.24 + 0.22 * innerRim, 0.0, S) * clamp(depthK * 0.72, 0.35, 1.0));

  // Stepped concentric carved ridges stepping outward from the scribed outline (up to 6 visible steps).
  float gap = 0.044 * clamp(p_spread, 0.35, 2.0);
  float ridgeW = max((0.009 + 0.006 * depthK) * mix(1.0, 1.25, S), max(0.95 * px, 0.9 * PIXEL * S));
  float stepsN = clamp(floor(p_steps + 0.5), 1.0, 6.0);
  for (int i = 1; i <= 6; i++) {
    float fi = float(i);
    float on = step(fi, stepsN + 0.5);
    float rDist = abs(d - fi * gap);
    float fracIdx = (fi - 1.0) / max(stepsN - 1.0, 1.0);
    float fadeIdx = 1.0 - fracIdx * 0.45;
    float wStep = ridgeW * (0.76 + 0.26 * fadeIdx) * (0.86 + 0.22 * wake);
    float lineSoft = max(stroke(rDist, wStep), EDGE * 0.52 * halo(rDist, wStep * 2.1));
    float aa = 0.5 * fwidth(rDist) + 1e-5;
    float lineFlat = PIXEL > 0.0 ? stroke(rDist, wStep) : (1.0 - smoothstep(wStep - aa, wStep + aa, rDist));
    float rCov = mix(lineSoft, lineFlat, S) * on * inBlock * revealMask;
    float rAlpha = rCov * mix((0.56 + 0.38 * wake) * fadeIdx * stepPulse, 1.0, S);
    // Alternate ridge tone smoothly from c0 (primary) toward c2 (accent) with fresh c1 (core) wake sheen.
    vec3 rCol = mix(c0, c2, 0.22 + fracIdx * 0.74);
    rCol = mix(rCol, c1, wake * 0.48 * fadeIdx);
    col = overLast(vec4(rCol, clamp(rAlpha, 0.0, 1.0)), col);
  }

  // Primary scribed groove right on d = 0: crisp carved channel without dark-ink muddying in flat themes.
  float grooveW = max((0.018 + 0.013 * depthK) * mix(1.0, 1.32, S), max(1.15 * px, 1.05 * PIXEL * S));
  float dGroove = abs(d) - grooveW * 0.5;
  float grooveCov = max(fill(dGroove), (1.0 - S) * EDGE * 0.65 * halo(max(dGroove, 0.0), grooveW * 2.3));
  vec3 grooveCol = mix(c0, c1, clamp(0.5 + 0.5 * wake, 0.0, 1.0));
  col = overLast(vec4(grooveCol, clamp(grooveCov * inBlock * revealMask, 0.0, 1.0)), col);

  // Crisp inner pale scribe hairline right down the centre of the groove (the thin pale line).
  float hairW = max(grooveW * 0.42, max(0.85 * px, 0.9 * PIXEL * S));
  float hairCov = stroke(d, hairW) * inBlock * revealMask;
  col = overLast(vec4(c1, clamp(hairCov * mix(0.9 + 0.1 * wake, 1.0, S), 0.0, 1.0)), col);

  return vec4(col.rgb, clamp(col.a, 0.0, 1.0));
}`,
});

export const markingGauge = defineShape({
  name: 'marking-gauge',
  about:
    'A woodworker marking gauge with fence stock (c0), graduated stem (c2) and bright scribe pin (c1) resting at uv = (0, 0).',
  params: {
    solid: 0,
    depth: 1,
    active: 1,
  },
  thin: '',
  glsl: `${LAST_SDF_GLSL}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  // Stem (horizontal bar from the scribe pin at 0,0 outward along +x).
  vec2 stemQ = abs(uv - vec2(0.36, 0.0)) - vec2(0.45, 0.13);
  float dStem = length(max(stemQ, 0.0)) + min(max(stemQ.x, stemQ.y), 0.0) - 0.03;

  // Fence stock (perpendicular block riding along the timber edge at x = +0.40).
  vec2 fenceQ = abs(uv - vec2(0.40, 0.0)) - vec2(0.17, 0.60);
  float dFence = length(max(fenceQ, 0.0)) + min(max(fenceQ.x, fenceQ.y), 0.0) - 0.045;

  // Brass thumbscrew boss on the fence.
  float dKnob = length(uv - vec2(0.40, 0.0)) - 0.15;

  // Sharp steel scribe pin & contact diamond right at the origin (0, 0).
  vec2 pq = abs(uv);
  float dPin = (pq.x + pq.y) * 0.70710678 - (0.16 + 0.035 * clamp(p_depth, 0.4, 2.0));

  float stemA = fill(dStem);
  float fenceA = fill(dFence);
  float knobA = fill(dKnob);
  float pinA = max(fill(dPin), (1.0 - S) * EDGE * 0.85 * p_active * halo(max(dPin, 0.0), 0.25));

  // Stepped graduation ticks along the gauge stem.
  float tickZone = step(0.14, uv.x) * step(uv.x, 0.76) * step(abs(uv.y), 0.085);
  float tickMark = step(0.65, fract(uv.x * 10.0)) * tickZone;

  vec4 col = vec4(0.0);
  vec3 stemCol = mix(c2, c1, tickMark * 0.72);
  col = overLast(vec4(inked(stemCol, dStem), stemA), col);

  // Fence painted boldly in c0 (accent) with subtle c2 chamfer stripe.
  float fenceEdge = smoothstep(-0.08, 0.0, dFence);
  vec3 fenceCol = mix(c0, c2, fenceEdge * 0.35);
  col = overLast(vec4(inked(fenceCol, dFence), fenceA), col);

  // Thumbscrew & bright scribe pin in c1 (core) + c0 (accent) rim.
  col = overLast(vec4(inked(mix(c1, c0, 0.3), dKnob), knobA), col);
  float pinCore = fill(dPin + max(0.045, 0.5 * px));
  col = overLast(vec4(mix(c0, c1, 0.55 + 0.45 * pinCore), clamp(pinA, 0.0, 1.0)), col);

  return vec4(col.rgb, clamp(col.a, 0.0, 1.0));
}`,
});
