// Shapes for debuff.black-sap-tree-hex ("Hexbark Ash Stripe Creep"):
// 1. hexbarkAshTrunk: young gnarled ash tree trunk with spreading roots, forked upper boughs, creeping ragged hex-sap stripe & bound pale ward cloth.
// 2. hexbarkRootMiasma: flat ground-hugging creeping sap puddle beneath the spreading ash roots.
// 3. hexbarkWardHalo: protective ward-cloth tension seal pulsing where the climbing curse meets the bound ribbon.
import { defineShape } from '../core/define.ts';

/**
 * Young gnarled ash tree trunk with clawed lower roots, forked upper ash boughs, furrowed bark grain,
 * a creeping ragged glossy vertical hex-sap stripe climbing from the roots, and a bound pale ward cloth tied
 * around the upper trunk that halts the curse.
 * Paint with color 'secondary' (ash bark & boughs), color2 'primary' (glossy hex-sap stripe veins & ragged sap rim),
 * color3 'accent' (bound pale ward-cloth ribbon, wrapped folds & fluttering knot tail).
 * Stays strictly inside |uv.x| <= 0.84, |uv.y| <= 0.84.
 */
export const hexbarkAshTrunk = defineShape({
  name: 'hexbark-ash-trunk',
  about: 'A young ash trunk with spreading roots, forked boughs, a creeping ragged hex-sap stripe and a bound pale ward cloth.',
  params: { stripeW: 0.44, climb: 1, barkTone: 1, wardY: 0.30, phase: 0, px: 0 },
  glsl: `float sdSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h);
}

float sdTaperSeg(vec2 p, vec2 a, vec2 b, float ra, float rb) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h) - mix(ra, rb, h);
}

vec4 shape(vec2 uv) {
  if (abs(uv.x) > 0.86 || abs(uv.y) > 0.86) return vec4(0.0);
  float cel = max(step(0.5, p_px), 1.0 - smoothstep(0.1, 0.4, EDGE));
  float sw = clamp(p_stripeW, 0.20, 0.74);
  float cl = clamp(p_climb, 0.05, 1.0);
  float bt = clamp(p_barkTone, 0.45, 1.55);
  float wy = clamp(p_wardY, 0.08, 0.44);

  // Gently curving main ash trunk shaft running from root collar (-0.54) up to the main bough fork (+0.48)
  float bendX = 0.045 * sin(uv.y * 3.1 + 0.35);
  float lx = uv.x - bendX;
  float shaftW = mix(0.28, 0.22, clamp((uv.y + 0.56) / 1.06, 0.0, 1.0)) + 0.014 * sin(uv.y * 14.0);
  float dShaft = max(abs(lx) - shaftW, max(-0.56 - uv.y, uv.y - 0.50));

  // Spreading gnarled ash roots clawing cleanly outward into the soil (y = -0.50 -> -0.78)
  float dRootL = sdTaperSeg(uv, vec2(-0.14, -0.44), vec2(-0.62, -0.74), 0.14, 0.042);
  float dRootC = sdTaperSeg(uv, vec2(-0.02, -0.48), vec2(0.06, -0.78), 0.14, 0.048);
  float dRootR = sdTaperSeg(uv, vec2(0.14, -0.44), vec2(0.64, -0.72), 0.14, 0.042);
  float dRoots = min(dRootL, min(dRootC, dRootR));

  // Forked young ash boughs reaching gracefully upward-left and upward-right (unmistakable tree silhouette!)
  float dBoughL = sdTaperSeg(uv, vec2(-0.08, 0.42), vec2(-0.56, 0.76), 0.145, 0.036);
  float dBoughR = sdTaperSeg(uv, vec2(0.10, 0.42), vec2(0.58, 0.78), 0.135, 0.034);
  float dTwigM = sdTaperSeg(uv, vec2(-0.02, 0.46), vec2(0.08, 0.78), 0.095, 0.028);
  float dTwigL = sdTaperSeg(uv, vec2(-0.34, 0.60), vec2(-0.46, 0.78), 0.055, 0.022);
  float dBoughs = min(min(dBoughL, dBoughR), min(dTwigM, dTwigL));

  float dTrunk = min(dShaft, min(dRoots, dBoughs));
  float trunkMask = fillw(dTrunk, 0.28);

  // Furrowed vertical ash bark grain
  float furrow = 0.5 + 0.5 * sin(lx * 34.0 + fbm(vec2(lx * 6.5 + 5.0, uv.y * 5.0 + 8.0)) * 4.5);
  float barkShade = clamp(mix(0.54 + 0.34 * furrow, 0.68 + 0.24 * step(0.46, furrow), cel) * (0.65 + 0.35 * bt), 0.30, 1.18);

  // Creeping vertical ragged blackened hex-sap stripe climbing from root (-0.74) up to the bound ward cloth (wy - 0.04)
  float maxClimbY = mix(-0.58, wy - 0.04, cl);
  float ragged = 0.048 * sin(uv.y * 26.0 + 0.9) + 0.026 * cos(uv.y * 49.0 - 1.4);
  float stripeHalf = shaftW * sw + ragged;
  float topEdge = maxClimbY + 0.032 * sin(lx * 30.0 + 0.5);
  float dStripeX = abs(lx) - stripeHalf;
  float dStripeY = uv.y - topEdge;
  float dStripe = max(dStripeX, dStripeY);
  float stripeMask = fillw(dStripe, 0.26) * trunkMask;

  // Glossy creeping sap sheen wave travelling smoothly upward along the stripe (seamless over p_phase 0..1)
  float sapWave = 0.5 + 0.5 * sin(uv.y * 14.0 - p_phase * 6.2831853 * 2.0 + lx * 5.0);
  float edgeW = max(mix(0.034, 0.046, cel), PIXEL * 0.85);
  float raggedGloss = (1.0 - smoothstep(edgeW * 0.3, edgeW * 1.15, abs(dStripe))) * trunkMask * step(uv.y, topEdge + 0.04);
  float sapCenterVein = (1.0 - smoothstep(edgeW * 0.32, edgeW * 1.2, abs(lx - 0.035 * sin(uv.y * 11.0)))) * stripeMask;

  // Bound pale ward cloth double-wrapped crisply around the upper trunk at y = wy, with tied knot & full fluttering ribbon tails
  float clothH = max(mix(0.088, 0.105, cel), PIXEL * 1.35);
  float clothTilt = 0.035 * lx;
  float dClothBand = max(abs(uv.y - (wy + clothTilt)) - clothH, abs(lx) - (shaftW + 0.065));
  float clothMask = fillw(dClothBand, 0.26);

  // Tied knot and full fluttering linen tails extending gracefully right (+x) from the ward band
  float tailSway = 0.045 * sin(p_phase * 6.2831853 + 0.8);
  vec2 knotPos = vec2(bendX + shaftW + 0.055, wy + 0.01);
  float dKnot = length(uv - knotPos) - 0.088;
  float dTail1 = sdTaperSeg(uv, knotPos, knotPos + vec2(0.36, -0.22 + tailSway), 0.062, 0.030);
  float dTail2 = sdTaperSeg(uv, knotPos, knotPos + vec2(0.30, 0.11 - tailSway * 0.7), 0.052, 0.025);
  float knotMask = fillw(min(dKnot, min(dTail1, dTail2)), 0.24);
  float wardAll = max(clothMask, knotMask);

  float softHalo = mix(halo(max(dStripe, 0.0), 0.13) * trunkMask * 0.45 + halo(max(dClothBand, 0.0), 0.14) * 0.42, 0.0, cel);
  float quadGuard = (1.0 - smoothstep(0.76, 0.85, abs(uv.x))) * (1.0 - smoothstep(0.76, 0.85, abs(uv.y)));
  float a = clamp(max(max(trunkMask, wardAll), softHalo), 0.0, 1.0) * quadGuard;
  if (a <= 0.002) return vec4(0.0);

  // c0 = secondary (ash bark & forked boughs), c1 = primary (glossy hex-sap stripe sheen & veins), c2 = accent (bound pale ward cloth & tails)
  vec3 barkCol = c0 * barkShade;
  // Sooty darkened sap core tinted by theme roles (never fixed black) with luminous primary gloss & creeping wave
  vec3 sapDark = mix(c0 * 0.16, c1 * 0.52, 0.30 + 0.42 * sapWave);
  vec3 sapCol = mix(sapDark, c1, clamp(raggedGloss * 0.96 + sapCenterVein * (0.50 + 0.36 * sapWave), 0.0, 1.0));
  vec3 col = mix(barkCol, sapCol, clamp(stripeMask + raggedGloss * 0.85, 0.0, 1.0));

  // Crisp ward cloth wrapped cleanly over the bark with woven fold highlights
  float clothCrease = 0.84 + 0.16 * sin((uv.y - wy) * 48.0);
  vec3 wardCol = c2 * clothCrease;
  col = mix(col, wardCol, clamp(wardAll * 0.96, 0.0, 1.0));

  if (trunkMask > 0.42 || wardAll > 0.42) col = inked(col, min(dTrunk, min(dClothBand, dKnot)));
  return vec4(col, a);
}`,
});

/**
 * Ground-hugging flat elliptical hex-sap puddle seeping outward beneath the spreading ash roots.
 * Squashed cleanly in-shader so it reads as ground sap in every camera view (never a potion-bottle bulb!).
 * Paint with color 'primary' (glossy hex-sap filaments & creeping rim), color2 'secondary' (deep root sap bed),
 * color3 'accent' (subtle cursed root glint).
 * Stays strictly inside |uv.x| <= 0.84, |uv.y| <= 0.84.
 */
export const hexbarkRootMiasma = defineShape({
  name: 'hexbark-root-miasma',
  about: 'A flat ground-hugging dark hex-sap puddle spreading beneath the clawed roots of a cursed ash tree.',
  params: { phase: 0, px: 0 },
  glsl: `vec4 shape(vec2 uv) {
  if (abs(uv.x) > 0.86 || abs(uv.y) > 0.86) return vec4(0.0);
  float cel = max(step(0.5, p_px), 1.0 - smoothstep(0.1, 0.4, EDGE));

  // Flat perspective puddle ellipse (wide horizontally, shallow vertically)
  vec2 q = vec2(uv.x / 0.78, uv.y / 0.30);
  float ang = atan(q.y, q.x);
  float r = length(q);
  float lobes = 0.08 * sin(ang * 5.0 + 0.4) + 0.04 * cos(ang * 9.0 - p_phase * 6.2831853);
  float edgeR = 0.86 + lobes;
  float dPool = (r - edgeR) * 0.42;
  float poolMask = fillw(dPool, 0.30);

  // Glossy outward creeping sap ring along the puddle margin
  float ringW = max(mix(0.036, 0.048, cel), PIXEL * 0.85);
  float rimMask = (1.0 - smoothstep(ringW * 0.3, ringW * 1.15, abs(dPool))) * step(0.12, r);
  float pulseWave = 0.5 + 0.5 * sin(r * 12.0 - p_phase * 6.2831853 * 2.0);
  float softGlow = mix(halo(max(dPool, 0.0), 0.14) * 0.50, 0.0, cel);

  float quadGuard = (1.0 - smoothstep(0.76, 0.85, abs(uv.x))) * (1.0 - smoothstep(0.76, 0.85, abs(uv.y)));
  float a = clamp(max(poolMask * mix(0.76, 1.0, cel), max(rimMask, softGlow)), 0.0, 1.0) * quadGuard;
  if (a <= 0.002) return vec4(0.0);

  vec3 baseCol = mix(c1 * 0.36, c0 * 0.85, clamp(pulseWave * 0.52 + rimMask * 0.88, 0.0, 1.0));
  vec3 col = mix(baseCol, c2, clamp(rimMask * 0.55 * (0.35 + 0.65 * pulseWave), 0.0, 0.72));
  if (poolMask > 0.42) col = inked(col, dPool);
  return vec4(col, a);
}`,
});

/**
 * Protective ward-cloth tension halo pulsing gently around the bound ribbon where the climbing hex halts.
 * Paint with color 'accent' (ward cloth seal), color2 'primary' (clashing sap sheen), color3 'secondary' (bark reflection).
 * Stays strictly inside |uv| <= 0.84.
 */
export const hexbarkWardHalo = defineShape({
  name: 'hexbark-ward-halo',
  about: 'A pulsing protective ward halo ringing the bound cloth band that halts the climbing black-sap hex.',
  params: { prog: 0.5, px: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float pr = clamp(p_prog, 0.0, 1.0);
  if (abs(uv.x) > 0.86 || abs(uv.y) > 0.86) return vec4(0.0);
  float cel = max(step(0.5, p_px), 1.0 - smoothstep(0.1, 0.4, EDGE));

  // Wide horizontal elliptical ward seal hugging the bound cloth around the trunk
  vec2 q = vec2(uv.x / 0.72, uv.y / 0.28);
  float r = length(q);
  float rad = mix(0.45, 0.96, pr);
  float w = max(mix(0.055, 0.082, cel) * (1.0 - 0.45 * pr), PIXEL * 0.9);
  float d = abs(r - rad) - w;
  float mask = fillw(d, 0.28);
  float softGlow = mix(halo(max(d, 0.0), 0.20) * 0.58, 0.0, cel);

  float quadGuard = (1.0 - smoothstep(0.75, 0.85, abs(uv.x))) * (1.0 - smoothstep(0.75, 0.85, abs(uv.y)));
  float a = clamp(max(mask, softGlow), 0.0, 1.0) * quadGuard;
  if (a <= 0.002) return vec4(0.0);

  vec3 col = mix(c0, c1, clamp(0.25 + 0.45 * pr, 0.0, 0.85));
  col = mix(col, c2, clamp(softGlow * 0.4, 0.0, 0.45));
  return vec4(col, a);
}`,
});
