// Shapes for weather.sunbreak-cloth-pull ("Sunbreak Veil Tear"):
// 1. sunbreakVeilSheet: billowing draped cloud-cloth veil that splits along an organic jagged seam and peels open to reveal gold light.
// 2. sunbreakLightShafts: slanted crepuscular sunbeams pouring naturally downward through the torn seam onto the valley below.
// 3. sunbreakGroundPool: sunlit rolling hillside crest glowing warmly where the slanted shafts touch the valley.
import { defineShape } from '../core/define.ts';

/**
 * Draped overcast cloud-cloth sheet with soft billowing upper/lower cloud hems and woven linen folds.
 * Splits along a slightly angled jagged cloth-rip seam and peels back so sunbreak light blazes through the gap.
 * Paint with color 'secondary' (sagging cloud cloth & woven drape folds), color2 'primary' (blazing sunbreak light inside the tear),
 * color3 'accent' (lit frayed cloth hem & curled-back edges).
 * Stays strictly inside |uv.x| <= 0.84, |uv.y| <= 0.84.
 */
export const sunbreakVeilSheet = defineShape({
  name: 'sunbreak-veil-sheet',
  about: 'A billowing overcast cloud-cloth veil splitting along a jagged middle tear so bright sunbreak light pours through.',
  params: { rip: 0, tearLen: 1, goldWidth: 1, phase: 0, px: 0 },
  glsl: `float sdBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

vec4 shape(vec2 uv) {
  if (abs(uv.x) > 0.86 || abs(uv.y) > 0.86) return vec4(0.0);
  float cel = max(step(0.5, p_px), 1.0 - smoothstep(0.1, 0.4, EDGE));
  float rip = clamp(p_rip, 0.0, 1.0);
  float tLen = clamp(p_tearLen, 0.45, 1.55);
  float gw = clamp(p_goldWidth, 0.45, 1.75);

  // Draped cloth catenary sag with organic billowing cloud puffs along top and bottom edges
  float sag = -0.15 * (1.0 - clamp(uv.x * uv.x * 1.35, 0.0, 1.0));
  vec2 p = vec2(uv.x, uv.y - sag);

  // Organic multi-lobe cloud-curtain silhouette with softly tapered draped ends
  float topBillow = 0.085 * sin(uv.x * 5.2 + 0.6) + 0.045 * cos(uv.x * 10.5 - 0.8);
  float botBillow = 0.075 * cos(uv.x * 6.4 - 0.5) + 0.035 * sin(uv.x * 13.0 + p_phase * 2.0);
  float halfH = 0.45 + 0.5 * (topBillow + botBillow);
  float midY = 0.5 * (topBillow - botBillow);
  float endTaper = 0.74 - 0.12 * clamp((p.y * p.y) / 0.22, 0.0, 1.0);
  float dCloth = sdBox(vec2(p.x, p.y - midY), vec2(endTaper, halfH), 0.26);
  float clothMask = fillw(dCloth, 0.30);

  // Organic slightly slanted jagged cloth-tear seam across the sagging veil
  float halfTear = clamp(0.40 * tLen * smoothstep(0.0, 0.55, rip), 0.02, 0.68);
  float xNorm = abs(p.x) / max(halfTear, 0.02);
  float inTearX = 1.0 - smoothstep(0.88, 1.04, xNorm);
  float slantY = p.x * 0.08;
  float jag = 0.048 * sin(p.x * 23.0 + 0.9) + 0.026 * cos(p.x * 47.0 - 1.1);
  float seamY = slantY + jag * smoothstep(0.04, 0.34, rip);

  // Upper & lower torn cloth hems peel open asymmetrically as the rip widens
  float peel = smoothstep(0.12, 1.0, rip);
  float gapProfile = sqrt(max(1.0 - xNorm * xNorm, 0.0));
  float halfGap = (0.018 + 0.20 * gw * peel) * gapProfile * inTearX;

  float dFromSeam = abs(p.y - seamY);
  float dGap = dFromSeam - halfGap;
  float gapMask = fillw(dGap, 0.28) * inTearX * step(0.02, rip);

  // Curled-back frayed cloth rim hugging both peeled sides of the jagged tear
  float rimW = max(mix(0.040, 0.054, cel), PIXEL * 0.88);
  float frayedHem = (1.0 - smoothstep(rimW * 0.3, rimW * 1.15, abs(dGap))) * inTearX * step(0.02, rip) * clothMask;

  // Draped linen weave & vertical hanging cloth-fold shading across the overcast sheet
  float folds = 0.5 + 0.5 * sin(p.x * 16.0 + p.y * 2.5);
  float drape = fbm(vec2(p.x * 4.2 + 7.0 + fract(p_phase) * 4.0, p.y * 5.8 + 5.0));
  float clothShade = mix(0.58 + 0.26 * drape + 0.12 * folds, 0.74 + 0.18 * step(0.5, drape * 0.7 + folds * 0.3), cel);

  // Soft golden sunlight spilling around the rent in soft themes
  float seamGlow = mix(halo(max(dGap, 0.0), 0.18 * gw) * inTearX * smoothstep(0.04, 0.38, rip) * 0.72, 0.0, cel);

  float quadGuard = (1.0 - smoothstep(0.76, 0.85, abs(uv.x))) * (1.0 - smoothstep(0.76, 0.85, abs(uv.y)));
  float a = clamp(max(clothMask, max(gapMask, seamGlow)), 0.0, 1.0) * quadGuard;
  if (a <= 0.002) return vec4(0.0);

  // c0 = secondary (overcast cloud cloth), c1 = primary (blazing sunbreak light inside the tear), c2 = accent (lit frayed hems & sunlit folds)
  vec3 veilCol = c0 * clothShade;
  float nearTear = exp(-pow(max(dGap, 0.0) / 0.24, 2.0)) * inTearX * peel;
  veilCol = mix(veilCol, c2, clamp(nearTear * 0.52 + frayedHem * 0.94, 0.0, 0.96));

  vec3 sunCore = mix(c1, min(c1 * 1.3 + c2 * 0.32, vec3(1.0)), clamp(1.0 - dFromSeam / max(halfGap, 0.02), 0.0, 1.0) * mix(0.74, 0.36, cel));
  vec3 col = mix(veilCol, sunCore, clamp(gapMask * 0.96 + seamGlow * 0.62, 0.0, 1.0));
  if (clothMask > 0.42 && gapMask < 0.3) col = inked(col, max(dCloth, -dGap));
  return vec4(col, a);
}`,
});

/**
 * Natural slanted crepuscular sunbreak rays pouring down-right through the torn cloud gap onto the valley hills.
 * Branchless 7-step loop (no break/continue) for derivative-safe WGSL/WebGL2 rendering.
 * Paint with color 'primary' (warm golden sunbeams), color2 'accent' (bright ray hearts), color3 'secondary' (soft atmospheric beam edge).
 * Stays strictly inside |uv.x| <= 0.84, |uv.y| <= 0.84.
 */
export const sunbreakLightShafts = defineShape({
  name: 'sunbreak-light-shafts',
  about: 'Natural slanted crepuscular sunbreak rays pouring downward from a torn cloud seam onto the hills below.',
  params: { open: 0, rayCount: 5, goldWidth: 1, phase: 0, px: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float op = clamp(p_open, 0.0, 1.0);
  if (op <= 0.005 || abs(uv.x) > 0.86 || abs(uv.y) > 0.86) return vec4(0.0);
  float cel = max(step(0.5, p_px), 1.0 - smoothstep(0.1, 0.4, EDGE));
  float nR = clamp(floor(p_rayCount + 0.5), 3.0, 7.0);
  float gw = clamp(p_goldWidth, 0.45, 1.75);

  // Vertical descent from the torn cloud seam (+0.68) down onto the valley floor (-0.78)
  float drop = clamp((0.68 - uv.y) / 1.44, 0.0, 1.0);
  float inY = step(uv.y, 0.70) * step(-0.80, uv.y);
  float reach = mix(0.12, 1.0, op);
  float vertEnv = smoothstep(0.0, 0.14, drop) * (1.0 - smoothstep(reach * 0.62, reach, drop)) * inY;
  if (vertEnv <= 0.002) return vec4(0.0);

  float accA = 0.0;
  vec3 accCol = vec3(0.0);

  for (int i = 0; i < 7; i++) {
    float fi = float(i);
    float onMask = step(fi + 0.5, nR);
    float uIdx = (fi / max(nR - 1.0, 1.0)) * 2.0 - 1.0;
    float h = fract(sin(fi * 17.31 + 2.71) * 43758.5453);

    // Organic spacing & gentle golden-hour rightward slant (~14 deg) so rays read as real sky sunbeams!
    float topX = uIdx * clamp(0.24 * gw, 0.10, 0.36) + (h - 0.5) * 0.07 - 0.10;
    float slope = 0.22 + uIdx * clamp(0.26 * gw, 0.12, 0.38) + (h - 0.5) * 0.05;
    float rayX = topX + slope * drop;
    float dx = abs(uv.x - rayX);

    // Organic ray thickness & reach variation per beam
    float rayLen = mix(0.76, 1.0, h);
    float rayEnv = vertEnv * (1.0 - smoothstep(rayLen * 0.65, rayLen, drop));
    float shimmer = 0.82 + 0.18 * sin(p_phase * 6.2831853 + fi * 1.9);
    float rayW = max((0.036 + 0.072 * drop) * (0.62 + 0.38 * gw) * mix(0.78, 1.24, h) * shimmer, PIXEL * 0.92);
    float core = 1.0 - smoothstep(rayW * 0.35, rayW * 1.15, dx);
    float softRay = mix(exp(-pow(dx / max(rayW * 1.65, 0.02), 2.0)) * 0.68, 0.0, cel);

    float rA = cel > 0.5 ? step(0.45, core) * step(0.20, rayEnv) : clamp(max(core * 0.78, softRay) * rayEnv, 0.0, 1.0);
    rA *= onMask;

    // Alternate golden primary (c0) and bright accent (c1) beams so multi-colour palettes glow richly
    float isAcc = step(0.48, fract(fi * 0.5 + 0.1));
    vec3 rCol = mix(c0, c1, isAcc * 0.72 + core * 0.25);
    rCol = mix(rCol, c2, (1.0 - core) * 0.26);

    float w = rA * (1.0 - accA * 0.45);
    accCol += rCol * w;
    accA = clamp(accA + w, 0.0, 1.0);
  }

  float quadGuard = (1.0 - smoothstep(0.74, 0.85, abs(uv.x))) * (1.0 - smoothstep(0.74, 0.85, abs(uv.y)));
  float outA = accA * quadGuard;
  if (outA <= 0.002) return vec4(0.0);
  return vec4(accCol / max(accA, 0.001), outA);
}`,
});

/**
 * Sunlit rolling hillside ridge blooming warmly where the slanted sunbreak shafts land in the valley.
 * Soft un-outlined sunlit meadow crest so toon/pixel reads as landscape light rather than a hard saucer!
 * Paint with color 'accent' (bright sunlit hill crest), color2 'primary' (warm golden meadow slope),
 * color3 'secondary' (shadowed valley base).
 * Stays strictly inside |uv.x| <= 0.84, |uv.y| <= 0.84.
 */
export const sunbreakGroundPool = defineShape({
  name: 'sunbreak-ground-pool',
  about: 'A sunlit rolling hillside crest glowing warmly where golden shafts spill onto the valley below.',
  params: { open: 0, goldWidth: 1, phase: 0, px: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float op = clamp(p_open, 0.0, 1.0);
  if (op <= 0.005 || abs(uv.x) > 0.86 || abs(uv.y) > 0.86) return vec4(0.0);
  float cel = max(step(0.5, p_px), 1.0 - smoothstep(0.1, 0.4, EDGE));
  float gw = clamp(p_goldWidth, 0.45, 1.75);

  // Gently undulating sunlit valley hill crest curving smoothly down at its flanks (no flat rectangular base!)
  float xSpan = clamp(0.56 + 0.18 * gw, 0.48, 0.78) * mix(0.4, 1.0, op);
  float xRel = (uv.x - 0.08) / max(xSpan, 0.1);
  float xClamped = clamp(xRel, -1.0, 1.0);
  float hillTop = 0.26 * cos(xClamped * 1.570796) + 0.045 * sin(uv.x * 7.0 + 0.6);
  float hillBot = -0.34 + 0.30 * xClamped * xClamped;

  float xMask = 1.0 - smoothstep(0.72, 1.0, abs(xRel));
  float topEdge = 1.0 - smoothstep(-0.04, 0.06, uv.y - hillTop);
  float botEdge = smoothstep(hillBot - 0.04, hillBot + mix(0.28, 0.08, cel), uv.y);
  float ridgeBand = (1.0 - smoothstep(0.02, 0.16, abs(uv.y - hillTop))) * xMask;

  float shimmer = 0.5 + 0.5 * sin(uv.x * 9.0 - p_phase * 6.2831853);
  float bodyRaw = xMask * topEdge * botEdge;
  float bodyMask = cel > 0.5 ? step(0.45, bodyRaw) : bodyRaw * 0.85;
  float softGlow = mix(exp(-pow(abs(uv.y - hillTop) / 0.16, 2.0)) * xMask * botEdge * 0.55, 0.0, cel);

  float quadGuard = (1.0 - smoothstep(0.75, 0.85, abs(uv.x))) * (1.0 - smoothstep(0.75, 0.85, abs(uv.y)));
  float a = clamp(max(bodyMask, softGlow), 0.0, 1.0) * quadGuard;
  if (a <= 0.002) return vec4(0.0);

  // Bright sunlit crest (c0 = accent), warm meadow slope (c1 = primary), shaded valley foot (c2 = secondary)
  float heightT = clamp((uv.y - hillBot) / max(hillTop - hillBot, 0.1), 0.0, 1.0);
  vec3 col = mix(c2 * 0.82, c1, smoothstep(0.1, 0.72, heightT));
  col = mix(col, c0, clamp(ridgeBand * 0.92 + heightT * shimmer * 0.35 + softGlow * 0.5, 0.0, 0.96));
  return vec4(col, a);
}`,
});
