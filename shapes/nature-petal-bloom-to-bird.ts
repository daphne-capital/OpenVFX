// Custom shapes for nature.petal-bloom-to-bird: hinged peony petals creasing and curling into narrow feathers,
// and the sleek petal-formed bird silhouette lifting out of the completed fold.
import { defineShape } from '../core/define.ts';

export const petalFoldBloom = defineShape({
  name: 'nature-petal-bloom-to-bird-petal',
  about:
    'Hinged peony petals tilting on hidden base hinges as their central midrib veins sharpen into glowing creases and their outer edges curl inward into narrow feather blades: c0 petal face, c1 cupped base and curled rim, c2 midrib crease and floral heart.',
  params: { hinges: 5, fold: 0, vein: 1, curl: 1, vis: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float vis = clamp(p_vis, 0.0, 1.0);
  if (vis < 0.02) return vec4(0.0);
  float fold = clamp(p_fold, 0.0, 1.0);
  float vein = clamp(p_vein, 0.3, 2.0);
  float curl = clamp(p_curl, 0.35, 1.8);
  float nPetals = clamp(floor(p_hinges + 0.5), 3.0, 7.0);
  float soft = clamp(EDGE * 2.5, 0.0, 1.0);

  // Soft edge margin keeps every lobe and halo cleanly inside the quad (no quad-edge clipping).
  float edgeFade = 1.0 - smoothstep(0.78, 0.95, max(abs(uv.x), abs(uv.y)));
  if (edgeFade < 0.002) return vec4(0.0);

  // Hidden base hinge hub sits low in the blossom cup and lifts as the petals tilt wing-ward.
  vec2 hub = vec2(0.0, -0.34 + 0.24 * fold);
  vec2 q = uv - hub;

  float dMin = 10.0;
  float rimMask = 0.0;
  float cupMask = 0.0;
  float veinMask = 0.0;
  float barbMask = 0.0;

  // Evaluate up to 7 hinged peony petals (fixed bound <= 8 for WGSL portability).
  for (int i = 0; i < 7; i++) {
    float fi = float(i);
    float onPetal = step(fi + 0.5, nPetals);
    float s = (nPetals > 1.5) ? (2.0 * fi / (nPetals - 1.0) - 1.0) : 0.0;
    float absS = abs(s);

    // Wide cupped peony rosette -> hinged petals tilt into swept bilateral wing feathers.
    float openAng = s * 1.38;
    float foldAng = s * (1.18 - 0.14 * curl * (1.0 - absS));
    float ang = mix(openAng, foldAng, fold);

    vec2 lp = rot2(-ang) * q;

    // Bold heroic peony petals that elongate and flatten into sleek flight feathers.
    float len = (0.64 + 0.14 * (1.0 - absS * 0.55) + 0.12 * fold) * (0.30 + 0.70 * vis);
    float t = clamp(lp.y / max(len, 0.04), 0.0, 1.0);

    // Graceful inward edge-curl sweep along the feather axis as fold builds.
    lp.x += s * 0.11 * curl * fold * t * t;

    // Broad scalloped peony lobe -> narrow pointed feather blade.
    float peonyProf = pow(sin(t * 3.14159265), 0.62) * (0.78 + 0.34 * t) * (1.0 - 0.09 * (1.0 - fold) * cos(t * 9.4247));
    float featherProf = pow(sin(t * 3.14159265), 0.88) * (1.0 - 0.28 * t);
    float wOpen = (0.285 - 0.018 * (nPetals - 5.0)) * (0.30 + 0.70 * vis);
    float wFold = (0.105 / (0.72 + 0.28 * curl)) * (0.30 + 0.70 * vis);
    float halfW = mix(wOpen * peonyProf, wFold * featherProf, fold) + 0.028 * (1.0 - t) * vis;

    float dx = abs(lp.x) - halfW;
    float dy = lp.y < 0.0 ? -lp.y : (lp.y > len ? lp.y - len : 0.0);
    float dP = length(vec2(max(dx, 0.0), dy)) + min(max(dx, max(-lp.y, lp.y - len)), 0.0);
    dP = mix(10.0, dP, onPetal);

    if (dP < dMin) {
      dMin = dP;
      float normX = abs(lp.x) / max(halfW, 0.014);
      // Curled outer edge band deepens inward as fold & curl tighten the petal into a feather.
      float rimStart = clamp(0.64 - 0.24 * fold * (0.5 + 0.5 * curl), 0.32, 0.70);
      rimMask = smoothstep(rimStart, 0.88, normX);
      // Cupped peony base throat around the hidden hinge.
      cupMask = 1.0 - smoothstep(0.10, 0.44 - 0.10 * fold, t);
      // Central midrib vein sharpens into a crisp glowing feather crease from hinge base to tip.
      float vWidth = (0.018 + 0.026 * vein * (0.40 + 0.60 * fold)) * (1.0 - 0.26 * t) * (0.45 + 0.55 * vis);
      float vLenMask = smoothstep(0.02, 0.08, t) * (1.0 - smoothstep(0.88, 0.99, t));
      veinMask = (1.0 - smoothstep(vWidth * 0.45, vWidth * 1.45, abs(lp.x))) * vLenMask;
      // Diagonal feather-barb creases radiating outward from the sharpened midrib.
      float barbWave = sin((lp.y * 24.0 - abs(lp.x) * (28.0 + 14.0 * curl)) * 1.15);
      float barbLine = smoothstep(0.58 - 0.14 * clamp(vein, 0.3, 1.8), 0.90, barbWave);
      barbMask = barbLine * smoothstep(0.14, 0.82, normX) * (1.0 - smoothstep(0.84, 0.96, normX)) * vLenMask * (0.30 + 0.70 * fold);
    }
  }

  // Sculpted peony floral heart / hidden base hinge clasp.
  float heartR = (0.155 - 0.055 * fold) * (0.30 + 0.70 * vis);
  float dHeart = length(q) - heartR;
  float dCollar = abs(length(q) - heartR * 1.26) - 0.028 * vis;

  float dUnion = min(dMin, dHeart);
  // Proportionally crisp edge so narrow folded feathers stay razor-clean even in soft/neon themes.
  float bodyFill = fillw(dUnion, 0.32);
  float heartFill = fillw(dHeart, 0.30);
  float collarFill = fillw(dCollar, 0.25);

  // Rich 3-role painting: c0 (primary) petal face, c1 (secondary) curled rim & cupped throat, c2 (accent) midrib crease & heart.
  vec3 col = c0;
  float secShare = clamp(max(rimMask, cupMask * 0.94), 0.0, 1.0);
  float secBlend = mix(step(0.45, secShare), secShare, soft * 0.65);
  col = mix(col, c1, secBlend * 0.94);

  float accVein = clamp(veinMask * (0.92 + 0.28 * vein) + barbMask * 0.72 * clamp(vein * 0.80, 0.35, 1.15), 0.0, 1.0);
  float accBlend = mix(step(0.40, accVein), accVein, soft * 0.65);
  col = mix(col, c2, accBlend);

  col = mix(col, c1, collarFill * 0.88);
  col = mix(col, c2, heartFill * 0.96);
  col = inked(col, dUnion);

  float glowA = halo(max(dUnion, 0.0), 0.18 * vis) * 0.44 * soft * vis;
  float creaseGlow = halo(max(dMin, 0.0), 0.08 * vis) * veinMask * 0.48 * soft * vein * vis;
  vec3 glowCol = mix(mix(c0, c1, 0.45), c2, 0.45 + 0.25 * fold);

  float a = clamp(max(bodyFill, glowA), 0.0, 1.0) * edgeFade;
  vec3 rgb = mix(glowCol, col, clamp(bodyFill / max(a, 1e-4), 0.0, 1.0));
  rgb += c2 * creaseGlow * (1.0 - bodyFill * 0.3);
  return vec4(rgb, a);
}`,
});

export const petalBirdCrest = defineShape({
  name: 'nature-petal-bloom-to-bird-bird',
  about:
    'Iconic soaring swallow silhouette formed from folded peony petals, with wide arched crescent wings, glowing feather quills, slender head, and delicate forked tail: c0 main wings, c1 luminous quill spine and chest core, c2 swept wingtips and tail.',
  params: { flap: 0, vein: 1, spread: 1, vis: 1 },
  glsl: `float segDistB(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h);
}

vec4 shape(vec2 uv) {
  float vis = clamp(p_vis, 0.0, 1.0);
  if (vis < 0.02) return vec4(0.0);
  float flap = clamp(p_flap, 0.0, 1.0);
  float vein = clamp(p_vein, 0.3, 2.0);
  float spread = clamp(p_spread, 0.5, 1.6);
  float soft = clamp(EDGE * 2.5, 0.0, 1.0);

  float edgeFade = 1.0 - smoothstep(0.78, 0.95, max(abs(uv.x), abs(uv.y)));
  if (edgeFade < 0.002) return vec4(0.0);

  float sc = 0.24 + 0.76 * vis;
  vec2 p = uv / max(sc, 0.08);
  vec2 q = vec2(abs(p.x), p.y);

  // Majestic swallow wingbeat: opens quickly from folded feather-crest into a wide soaring gull-wing arch!
  float openAmt = smoothstep(0.0, 0.35, flap);
  float glideBeat = sin(flap * 3.14159265 * 1.15);
  float spanX = mix(0.42, 0.74, openAmt) * clamp(0.78 + 0.22 * spread, 0.76, 1.06);
  float wristY = mix(0.30, 0.24, openAmt) + 0.08 * glideBeat;
  float tipY = mix(0.42, 0.08, openAmt) + 0.20 * smoothstep(0.45, 0.95, flap);

  // Sweeping arched swallow wing: shoulder -> raised wrist -> sharp swept-back primary tip.
  vec2 wRoot = vec2(0.04, 0.04);
  vec2 wWrist = vec2(spanX * 0.46, wristY);
  vec2 wTip = vec2(spanX, tipY);

  float h1 = clamp(dot(q - wRoot, wWrist - wRoot) / max(dot(wWrist - wRoot, wWrist - wRoot), 1e-5), 0.0, 1.0);
  float dW1 = length((q - wRoot) - (wWrist - wRoot) * h1) - mix(0.125, 0.105, h1);

  float h2 = clamp(dot(q - wWrist, wTip - wWrist) / max(dot(wTip - wWrist, wTip - wWrist), 1e-5), 0.0, 1.0);
  float dW2 = length((q - wWrist) - (wTip - wWrist) * h2) - mix(0.102, 0.015, pow(h2, 0.82));

  // Layered secondary petal-feathers along the trailing edge give unmistakable avian plumage.
  vec2 wMidTrail = vec2(spanX * 0.56, wristY - 0.19);
  float h3 = clamp(dot(q - wRoot, wMidTrail - wRoot) / max(dot(wMidTrail - wRoot, wMidTrail - wRoot), 1e-5), 0.0, 1.0);
  float dW3 = length((q - wRoot) - (wMidTrail - wRoot) * h3) - mix(0.092, 0.018, h3);

  vec2 wInnerTrail = vec2(spanX * 0.30, wristY - 0.25);
  float h4 = clamp(dot(q - wRoot, wInnerTrail - wRoot) / max(dot(wInnerTrail - wRoot, wInnerTrail - wRoot), 1e-5), 0.0, 1.0);
  float dW4 = length((q - wRoot) - (wInnerTrail - wRoot) * h4) - mix(0.085, 0.020, h4);

  float dWing = min(min(dW1, dW2), min(dW3, dW4));

  // Slender aerodynamic swallow torso + pointed head/beak pointing cleanly skyward (+Y).
  float bT = clamp((p.y + 0.16) / 0.54, 0.0, 1.0);
  float bodyW = sin(bT * 3.14159265) * (0.095 + 0.03 * (1.0 - bT));
  float dBodyX = abs(p.x) - bodyW;
  float dBodyY = p.y < -0.16 ? (-0.16 - p.y) : (p.y > 0.38 ? p.y - 0.38 : 0.0);
  float dBody = length(vec2(max(dBodyX, 0.0), dBodyY)) + min(max(dBodyX, max(-0.16 - p.y, p.y - 0.38)), 0.0);

  // Delicate, sleek forked swallow tail streamers (narrow & graceful so the sweeping wings dominate).
  vec2 tRoot = vec2(0.015, -0.11);
  vec2 tTip = vec2(0.11 + 0.025 * openAmt, -0.39);
  float ht = clamp(dot(q - tRoot, tTip - tRoot) / max(dot(tTip - tRoot, tTip - tRoot), 1e-5), 0.0, 1.0);
  float dTail = length((q - tRoot) - (tTip - tRoot) * ht) - mix(0.028, 0.008, ht);

  float dBird = min(min(dWing, dBody), dTail) * sc;
  // Crisp feather-detail edge so the soaring swallow stays sharp and sculpted even in soft/neon themes.
  float birdFill = fillw(dBird, 0.24);

  // Colour regions: c0 (accent) main wings & chest, c2 (secondary) outer wingtips & forked tail, c1 (core) quill spines.
  vec3 col = c0;
  float outerMask = smoothstep(spanX * 0.40, spanX * 0.74, q.x);
  float tailMask = step(dTail, min(dBody, dWing) + 0.012);
  float secMask = clamp(max(outerMask, tailMask), 0.0, 1.0);
  col = mix(col, c2, mix(step(0.45, secMask), secMask, soft * 0.65) * 0.94);

  // Glowing feather quills along wing leading edge + central spine (scaled by veinDepth).
  float quillW = (0.018 + 0.020 * vein) * sc;
  float dQuill1 = segDistB(q, wRoot, wWrist) * sc;
  float dQuill2 = segDistB(q, wWrist, wTip) * sc;
  float dSpine = segDistB(p, vec2(0.0, -0.13), vec2(0.0, 0.34)) * sc;
  float dQuill = min(min(dQuill1, dQuill2), dSpine);
  float quillMask = 1.0 - smoothstep(quillW * 0.35, quillW * 1.15, dQuill);

  // Crisp feather barb streaks fanning across the wings.
  float barbWave = sin((q.x * 24.0 - q.y * 20.0) * 1.15);
  float barbMask = smoothstep(0.60 - 0.14 * clamp(vein, 0.3, 1.8), 0.90, barbWave) * smoothstep(0.10, 0.28, q.x) * (1.0 - tailMask);
  float coreMask = clamp(quillMask + barbMask * 0.62 * clamp(vein * 0.72, 0.3, 1.05), 0.0, 1.0);
  col = mix(col, c1, mix(step(0.42, coreMask), coreMask, soft * 0.60));

  col = inked(col, dBird);

  float glowA = halo(max(dBird, 0.0), 0.15 * sc) * 0.42 * soft * vis;
  vec3 glowCol = mix(mix(c0, c2, outerMask * 0.65), c1, 0.40);

  float a = clamp(max(birdFill, glowA), 0.0, 1.0) * edgeFade;
  vec3 rgb = mix(glowCol, col, clamp(birdFill / max(a, 1e-4), 0.0, 1.0));
  rgb += c1 * quillMask * 0.28 * soft * birdFill;
  return vec4(rgb, a);
}`,
});
