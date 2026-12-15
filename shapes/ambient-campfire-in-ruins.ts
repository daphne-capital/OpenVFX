// Custom shapes for ambient.campfire-in-ruins: broken angular concrete slab with cracked cinderblock ring,
// glowing coal bed, and lively multi-tongue campfire flames. All colours come from c0, c1, c2.
import { defineShape } from '../core/define.ts';

/**
 * Broken concrete slab and ring of chunky cracked cinderblocks whose inner edges glow dull red-orange
 * from the fire and cool slowly when the flames sink.
 * c0: stone & deep inner heat (secondary), c1: warm firelight & heated rims (primary), c2: hottest inner lip (core).
 */
export const cinderblockRing = defineShape({
  name: 'campfire-cinderblock-ring',
  about: 'A fractured concrete slab holding a ring of cracked cinderblocks whose inner faces glow warmly from firelight.',
  params: {
    radius: 0.56,
    thick: 0.24,
    blocks: 7,
    glow: 1,
    pulse: 0.5,
    slab: 0.9,
    seed: 0.3,
  },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = atan(uv.y, uv.x);
  float N = max(floor(p_blocks + 0.5), 4.0);
  float cell = 6.2831853 / N;
  float kBase = floor((a + 3.14159265) / cell);

  // Broken angular concrete slab: 7 flat fractured facets with chipped edges (reads as broken concrete, not a flower).
  float dSlab = -10.0;
  for (int s = 0; s < 7; s++) {
    float fs = float(s);
    float sa = fs * 0.8975979 + p_seed * 6.283 + (hash21(vec2(fs, floor(p_seed * 53.0) + 2.0)) - 0.5) * 0.22;
    float sDist = p_slab * (0.81 + 0.12 * hash21(vec2(fs, floor(p_seed * 89.0) + 5.0)));
    float chip = (vnoise(uv * 7.5 + vec2(fs * 3.1, p_seed * 11.0)) - 0.5) * 0.04;
    float plane = dot(uv, vec2(cos(sa), sin(sa))) - sDist + chip;
    dSlab = max(dSlab, plane);
  }
  // Keep slab cleanly inside quad even with random facets.
  dSlab = max(dSlab, r - 0.95);

  // Sharp concrete fracture cracks radiating from under the blocks toward the slab edge.
  float crackWarp = (vnoise(uv * 6.5 + p_seed * 9.3) - 0.5) * 0.36;
  float crackWave = abs(sin((a + crackWarp) * 5.0 + p_seed * 4.7));
  float crackLine = 1.0 - smoothstep(0.025, 0.11, crackWave);
  float crackSpan = smoothstep(p_radius * 0.75, p_radius * 1.04, r) * (1.0 - smoothstep(p_slab * 0.72, p_slab * 0.9, r));
  float crackMask = crackLine * crackSpan;

  // Evaluate nearest cinderblock and its two immediate neighbours for a continuous, seam-free SDF.
  float dBlocks = 10.0;
  vec2 bestQ = vec2(0.0);
  float bestHx = 0.12;
  float bestHy = 0.16;
  float bestId = 0.0;
  for (int j = -1; j <= 1; j++) {
    float idx = mod(kBase + float(j) + N, N);
    float jA = (hash21(vec2(idx, floor(p_seed * 73.0) + 1.0)) - 0.5) * cell * 0.1;
    float jR = (hash21(vec2(idx, floor(p_seed * 97.0) + 3.0)) - 0.5) * 0.045;
    float ang = (idx + 0.5) * cell - 3.14159265 + jA;
    float rad = p_radius + jR;
    // core/glsl.ts rot2(a) is column-major mat2(c, -s, s, c), so rot2(ang) maps angle ang to +x.
    vec2 q = rot2(ang) * uv - vec2(rad, 0.0);
    float hx = p_thick * 0.5;
    float hy = min(rad * cell * 0.41, p_thick * 1.02);
    float bevel = min(hx, hy) * 0.18;
    vec2 b = abs(q) - vec2(hx - bevel, hy - bevel);
    float dBox = length(max(b, 0.0)) + min(max(b.x, b.y), 0.0) - bevel;
    if (dBox < dBlocks) {
      dBlocks = dBox;
      bestQ = q;
      bestHx = hx;
      bestHy = hy;
      bestId = idx;
    }
  }

  // Twin recessed rectangular cinderblock hollows and diagonal stress cracks.
  vec2 hq = vec2(abs(bestQ.x), abs(abs(bestQ.y) - bestHy * 0.45));
  float dHole = max(hq.x - bestHx * 0.36, hq.y - bestHy * 0.23);
  float holeMask = fillw(dHole, 0.22);
  float crackPos = (hash21(vec2(bestId, 11.7)) - 0.5) * bestHy * 0.7;
  float blockCrack = 1.0 - smoothstep(0.008, 0.028, abs(bestQ.y + bestQ.x * 0.5 - crackPos));
  float hasCrack = step(0.32, hash21(vec2(bestId, 23.1)));

  // All colours derived strictly from c0, c1, c2 so every recolour reaches 100% of the stone and glow.
  vec3 greyC0 = vec3(dot(c0, VFX_LUMA));
  vec3 slabStone = mix(greyC0, c0, 0.34) * 0.38;
  vec3 blockStone = mix(greyC0, c0, 0.56) * 0.56;
  float heatStrength = clamp(p_glow * (0.78 + 0.3 * p_pulse), 0.0, 2.2);

  // Concrete slab: weathered angular concrete with contact shadow under the blocks and dull-red heat near the pit.
  float grit = 0.88 + 0.24 * vnoise(uv * 11.0 + p_seed * 4.0);
  float nearPit = 1.0 - smoothstep(p_radius * 0.68, p_slab * 0.9, r);
  float blockShadow = 1.0 - 0.46 * (1.0 - smoothstep(0.0, 0.075, max(dBlocks, 0.0)));
  vec3 slabRgb = mix(slabStone * grit, mix(c0, c1, 0.35) * 0.85, nearPit * clamp(0.16 + 0.62 * heatStrength, 0.0, 0.95));
  slabRgb *= blockShadow;
  vec3 slabCrackCol = mix(slabStone * 0.45, mix(c0, c1, 0.52), nearPit * clamp(heatStrength * 1.05, 0.0, 1.0));
  slabRgb = mix(slabRgb, slabCrackCol, crackMask * 0.88);
  slabRgb = inked(slabRgb, dSlab);

  // Cinderblocks: cracked masonry blocks whose inner faces glow dull red (c0) warming to bright firelight (c1/c2) at the rim.
  float innerWash = smoothstep(bestHx * 0.65, -bestHx * 0.88, bestQ.x);
  float innerRim = smoothstep(-bestHx * 0.32, -bestHx * 0.98, bestQ.x);
  vec3 blkRgb = mix(blockStone * grit, c0, innerWash * clamp(heatStrength * 0.9, 0.0, 1.0));
  blkRgb = mix(blkRgb, mix(c1, c2, 0.45), innerRim * clamp(heatStrength * 0.95, 0.0, 1.0));
  // Recessed cinderblock twin holes: deep dark core with a warm rim highlight on the fire side.
  blkRgb = mix(blkRgb, slabStone * 0.42 + c0 * (0.24 * heatStrength * innerWash), holeMask * 0.85);
  // Diagonal fracture cracks across blocks glow dull red near the fire and stay dark outside.
  vec3 bCrackCol = mix(slabStone * 0.35, mix(c0, c1, 0.45), innerWash * clamp(heatStrength, 0.0, 1.0));
  blkRgb = mix(blkRgb, bCrackCol, blockCrack * hasCrack * 0.85);
  blkRgb = inked(blkRgb, dBlocks);

  float slabFill = fill(dSlab);
  float blkFill = fillw(dBlocks, 0.5);
  // Subtle warm glow spilling inward from the heated blocks (soft themes only).
  float innerGlow = EDGE * clamp(heatStrength, 0.0, 1.8) * 0.46
    * halo(max(dBlocks, 0.0), 0.14) * (1.0 - smoothstep(p_radius * 0.88, p_radius + p_thick * 0.65, r));

  float slabAlpha = slabFill * mix(1.0, 0.82, EDGE);
  float cover = max(max(slabAlpha, blkFill), innerGlow);
  vec3 rgb = mix(slabRgb, blkRgb, blkFill);
  rgb = mix(mix(c0, c1, 0.55), rgb, clamp(max(slabAlpha, blkFill) / max(cover, 0.0001), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});

/**
 * Irregular bed of charred coals and crossed fuel stubs with breathing glowing ember veins.
 * c0: dark char & deep red coals (secondary), c1: bright glowing veins (primary), c2: white-hot heart pockets (core).
 */
export const coalBed = defineShape({
  name: 'campfire-coal-bed',
  about: 'A glowing bed of charred wood and pulsing ember crevices inside a fire pit.',
  params: {
    radius: 0.8,
    heat: 1,
    flicker: 1,
    seed: 0.4,
  },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = atan(uv.y, uv.x);
  vec2 dirU = vec2(cos(a), sin(a));
  float bump = 0.88 + 0.12 * vnoise(dirU * 2.8 + p_seed * 8.1);
  float dBed = r - p_radius * bump;

  // Charred coal chunks separated by glowing ember cracks.
  float n1 = vnoise(uv * 5.0 + p_seed * 13.7);
  float n2 = vnoise(uv * 10.5 - p_seed * 6.4);
  float lumps = n1 * 0.6 + n2 * 0.4;

  // Seamlessly looping breathing pulse (wraps at U = 0 and U = 1).
  float phase = U * 6.2831853;
  float breath = 0.5 + 0.5 * sin(phase + n1 * 5.0 - r * 3.2);
  float pulseAmt = 1.0 + (breath - 0.5) * 0.5 * clamp(p_flicker, 0.0, 2.0);
  float centerHot = 1.0 - smoothstep(0.0, p_radius * 0.92, r);
  float heat = clamp(p_heat * pulseAmt, 0.0, 2.2);

  float vein = clamp((1.0 - lumps) * (0.48 + 0.82 * centerHot) * (0.35 + 0.72 * heat), 0.0, 1.6);
  float midVein = smoothstep(0.38, 0.78, vein);
  float hotSpot = smoothstep(0.7, 1.06, vein);

  vec3 charCol = mix(vec3(dot(c0, VFX_LUMA)), c0, 0.52) * 0.28;
  vec3 emberCol = mix(charCol, c0, smoothstep(0.08, 0.38, vein));
  emberCol = mix(emberCol, c1, midVein);
  emberCol = mix(emberCol, c2, hotSpot * clamp(heat, 0.0, 1.1));
  emberCol = inked(emberCol, dBed);

  float body = fill(dBed);
  float bloom = EDGE * clamp(heat, 0.0, 1.6) * 0.5 * halo(max(dBed, 0.0), 0.2) * (1.0 - smoothstep(0.86, 1.0, r));
  float cover = max(body, bloom);
  vec3 rgb = mix(c1, emberCol, clamp(body / max(cover, 0.0001), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});

/**
 * Five overlapping sculpted campfire flame tongues with lively wind-licking sway and distinct heat bands.
 * c0: outer licking flame tips (secondary), c1: luminous main flame body (primary), c2: white-hot inner heart (core).
 */
export const flameTongues = defineShape({
  name: 'campfire-flame-tongues',
  about: 'Layered dancing campfire flame tongues with seamless periodic sway, side licks and cel-friendly heat bands.',
  params: {
    height: 0.82,
    width: 0.64,
    flicker: 1,
    seed: 0.2,
  },
  glsl: `float sminFlame(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / max(k, 0.0001), 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

vec4 shape(vec2 uv) {
  float ph1 = U * 6.2831853;
  float ph2 = U * 12.5663706;
  float yBase = -0.78;
  float flk = clamp(p_flicker, 0.0, 2.0);
  float d = 10.0;

  // Five overlapping tongues: central main spire, two wide mid licks, and two lively outer side flicks.
  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    float bx = (i == 0) ? 0.0 : ((i == 1) ? -0.34 * p_width : ((i == 2) ? 0.34 * p_width : ((i == 3) ? -0.58 * p_width : 0.58 * p_width)));
    float th = (i == 0) ? 1.0 : ((i == 1) ? 0.78 : ((i == 2) ? 0.72 : ((i == 3) ? 0.5 : 0.46)));
    float tw = (i == 0) ? 0.68 : ((i == 1) ? 0.48 : ((i == 2) ? 0.46 : ((i == 3) ? 0.34 : 0.32)));
    float lean = (i == 0) ? 0.0 : ((i == 1) ? -0.06 : ((i == 2) ? 0.08 : ((i == 3) ? -0.14 : 0.14)));

    float bob = 1.0 + flk * (0.18 * sin(ph1 + fi * 1.9 + p_seed * 6.283) + 0.08 * cos(ph2 - fi * 2.3));
    float len = max(0.05, 1.48 * p_height * th * bob);
    float ht = clamp((uv.y - yBase) / len, 0.0, 1.0);

    // Lively S-curve dance + slight outward curl on outer tongues; frequencies are whole multiples of TAU.
    float sway = lean * ht + flk * (0.18 * sin(ph1 + fi * 1.75 - ht * 4.8 + p_seed * 6.283)
      + 0.075 * sin(ph2 - fi * 1.4 - ht * 7.6 + p_seed * 3.1)) * pow(max(ht, 0.0001), 0.78);

    // Rounded seated base swelling near ht = 0.2, tapering sharply into curling pointed flame tips.
    float belly = 0.48 + 0.85 * sin(ht * 3.14159265);
    float prof = max(0.01, p_width * tw * pow(max(1.0 - ht, 0.0001), 0.78) * belly);
    float roundR = min(prof * 0.4, 0.05);
    float dx = abs(uv.x - (bx + sway)) - (prof - roundR);
    float dy = max(yBase - uv.y, uv.y - (yBase + len)) + roundR;
    float dT = length(max(vec2(dx, dy), 0.0)) + min(max(dx, dy), 0.0) - roundR;
    d = (i == 0) ? dT : sminFlame(d, dT, 0.075 * p_width);
  }

  float hNorm = clamp((uv.y - yBase) / max(1.48 * p_height, 0.08), 0.0, 1.0);
  // Crisp cel-shaded bands on flat themes (EDGE <= 0.2), smooth luminous gradient on soft themes.
  float bandSoft = mix(0.012, 0.095, EDGE);
  // Bold outer flame tongues & tips in c0 (secondary), luminous body in c1 (primary), hot inner heart in c2 (core).
  float midCut = -0.105 * p_width - 0.055 * hNorm;
  float coreCut = -0.175 * p_width - 0.14 * hNorm;
  float midMask = 1.0 - smoothstep(midCut - bandSoft, midCut + bandSoft, d);
  float coreMask = (1.0 - smoothstep(coreCut - bandSoft, coreCut + bandSoft, d)) * (1.0 - smoothstep(0.32, 0.62, hNorm));

  vec3 rgb = mix(c0, c1, midMask);
  rgb = mix(rgb, c2, coreMask);
  rgb = inked(rgb, d);

  float body = fill(d);
  float edgeFade = 1.0 - smoothstep(0.84, 0.99, max(abs(uv.x), abs(uv.y)));
  float glowA = EDGE * 0.48 * halo(max(d, 0.0), 0.22) * edgeFade;
  float cover = max(body, glowA);
  vec3 outRgb = mix(c1, rgb, clamp(body / max(cover, 0.0001), 0.0, 1.0));
  return vec4(outRgb, cover);
}`,
});
