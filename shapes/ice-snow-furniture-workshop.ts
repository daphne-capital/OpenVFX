import { defineShape } from '../core/define.ts';

/**
 * 3/4-perspective pressed block of packed drift snow resting on a winter workshop bench.
 * Shows horizontal compaction grain layers (grain), a clean luminous pale saw-cut seam slicing
 * down to depth (depth) as (cut) advances, subtle slab parting (part), and a soft snow-crystal heap
 * accumulating along the bench base (heap).
 */
export const pressedSnowBlock = defineShape({
  name: 'pressed-snow-block',
  about: 'A pressed drift-snow block being sawn: c0 sunlit snow top & bench heap, c1 shaded snow face & compaction grain, c2 fresh pale cut seam.',
  params: {
    cut: 0,
    depth: 0.72,
    grain: 1.0,
    part: 0,
    heap: 0,
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float cutP = clamp(p_cut, 0.0, 1.0);
  float dep = clamp(p_depth, 0.2, 1.0);
  float gr = clamp(p_grain, 0.15, 2.2);
  float partAmt = clamp(p_part, 0.0, 0.22);
  float heapAmt = clamp(p_heap, 0.0, 1.0);
  float flatMode = step(0.5, p_solid);

  float aa = max(0.015, PIXEL * 0.65);

  // Split line sits slightly right of center (cutX = 0.08) so the saw slices off a neat bench-plank section.
  float cutX = 0.08;
  float splitShift = partAmt * smoothstep(0.65, 1.0, cutP);
  float sideSign = step(cutX, uv.x);
  vec2 bp = vec2(uv.x - sideSign * splitShift, uv.y);

  // Keep full block + bench heap well inside [-0.66, 0.66] x [-0.38, 0.48] so soft halos never touch quad edges.
  float halfW = 0.52;
  float topY = 0.46;
  float frontTopY = 0.26;
  float botY = -0.28;

  // Front vertical face (bp.y in [botY, frontTopY]) + angled 3/4 top bevel (bp.y in [frontTopY, topY]).
  float topT = clamp((bp.y - frontTopY) / (topY - frontTopY), 0.0, 1.0);
  float topSkewX = bp.x - topT * 0.09;
  float curHalfW = mix(halfW, halfW * 0.94, topT);
  vec2 qBlock = vec2(abs(topSkewX) - curHalfW, max(bp.y - topY, botY - bp.y));
  float dBlock = length(max(qBlock, 0.0)) + min(max(qBlock.x, qBlock.y), 0.0) - 0.025;

  // Saw-cut pale seam region along x = cutX from topY down to activeTipY as cutP advances.
  float seamTopY = topY + 0.01;
  float seamLen = (topY - botY) * (0.28 + 0.68 * dep);
  float activeTipY = seamTopY - seamLen * cutP;
  float kerfCenterX = cutX + splitShift * 0.5;
  float kerfHalfW = 0.036 + splitShift * 0.50;
  float dKerf = max(abs(uv.x - kerfCenterX) - kerfHalfW, max(uv.y - seamTopY, activeTipY - uv.y));

  // Soft snow-crystal heap accumulating along the bench base under the cut line (true Euclidean SDF: zero quad clipping!).
  vec2 hp = uv - vec2(cutX + 0.02, botY - 0.04);
  vec2 qHeap = abs(hp) - vec2(0.16 + 0.18 * heapAmt, 0.02 + 0.055 * heapAmt);
  float dHeap = length(max(qHeap, 0.0)) + min(max(qHeap.x, qHeap.y), 0.0) - 0.032;

  // Outer silhouette combines block + growing bench crystal heap (never breaks signed distance at cutP = 0!).
  float dAll = heapAmt > 0.03 ? min(dBlock, dHeap) : dBlock;

  float inBlock = fill(dBlock);
  float inHeap = fill(dHeap) * smoothstep(0.02, 0.14, heapAmt);
  float inAll = max(inBlock, inHeap);
  float isTopFace = smoothstep(frontTopY - aa, frontTopY + aa, bp.y);

  // Horizontal pressed drift-snow compaction strata across the front face (controlled by grain!).
  float layerWave = 0.5 + 0.5 * sin(bp.y * (26.0 + 18.0 * gr) + sin(bp.x * 8.0) * 0.6);
  float fineGrain = 0.5 + 0.5 * sin(bp.y * 62.0 + bp.x * 14.0);
  float grainAmt = clamp(gr * 0.48, 0.10, 0.84);

  // Front face: rich shaded ice-blue snow (c1) striated with pale compaction layers (c0).
  vec3 frontCol = mix(c1, mix(c1, c0, 0.58), layerWave * grainAmt);
  if (PIXEL < 0.07) {
    frontCol = mix(frontCol, c0, fineGrain * grainAmt * 0.24);
  }
  frontCol = mix(frontCol, mix(c1, c0, 0.14), smoothstep(-0.35, 0.55, bp.x) * 0.32);

  // Top bevel face: bright sunlit packed snow (c0) with soft c1 drift edge.
  vec3 topCol = mix(c0, mix(c0, c1, 0.34), smoothstep(0.0, 1.0, topT) * 0.46);

  vec3 blockCol = mix(frontCol, topCol, isTopFace);
  // Crisp highlight lip along the front-top shoulder edge.
  float shoulder = 1.0 - smoothstep(0.014, 0.034, abs(bp.y - frontTopY));
  blockCol = mix(blockCol, c0, shoulder * 0.65);

  // Clean luminous pale saw-cut seam slicing cleanly down the snow block (c2 + c0 fresh ice lip).
  float seamReveal = smoothstep(0.02, 0.10, cutP);
  float seamEdge = (1.0 - smoothstep(0.0, 0.085, max(dKerf, 0.0))) * seamReveal;
  float seamCore = (1.0 - smoothstep(-0.008, 0.026, dKerf)) * seamReveal;
  blockCol = mix(blockCol, mix(c2, c0, 0.30), clamp(seamEdge * 0.80, 0.0, 0.94));
  blockCol = mix(blockCol, c2, clamp(seamCore * 0.98, 0.0, 1.0));

  // Bench crystal heap: fresh frosted c2/c0 crystals settling over shaded c1 snow base.
  float heapTop = smoothstep(botY - 0.10, botY + 0.03, uv.y);
  vec3 heapCol = mix(c1, mix(c2, c0, 0.45), 0.45 + 0.52 * heapTop);

  vec3 surfCol = mix(blockCol, heapCol, inHeap * (1.0 - inBlock * 0.52));
  vec3 col = inked(surfCol, dAll);

  // Soft icy glow halo around the block (tightly contained inside the quad with zero bottom-edge clipping).
  float blockGlow = EDGE * (1.0 - flatMode) * 0.46 * halo(max(dAll, 0.0), 0.14);
  float seamGlow = EDGE * (1.0 - flatMode) * (0.56 * cutP) * halo(max(dKerf, 0.0), 0.12) * (0.25 + 0.75 * inBlock);
  vec3 haloCol = mix(c1, c2, clamp(seamGlow / max(blockGlow + seamGlow, 0.001), 0.0, 0.72));

  vec3 outCol = mix(haloCol, col, inAll);
  outCol = mix(outCol, mix(c2, c0, 0.52), clamp(seamGlow * 0.58, 0.0, 0.72) * inBlock);

  float outA = max(inAll, max(blockGlow, seamGlow));
  if (flatMode > 0.5) {
    outA = inAll;
  }
  return vec4(outCol, outA);
}`,
});

/**
 * Long winter-workshop snow saw with bold tapered steel blade, serrated cutting teeth,
 * and a chunky contoured carpenter handle grip that reads cleanly across neon, toon, and pixel.
 */
export const snowSawBlade = defineShape({
  name: 'snow-saw-blade',
  about: 'A long toothed snow saw: c0 bright steel blade, c1 carved handle and shadowed teeth, c2 friction-lit cutting edge.',
  params: {
    bite: 0,
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float bt = clamp(p_bite, 0.0, 1.0);
  float flatMode = step(0.5, p_solid);
  float aa = max(0.015, PIXEL * 0.65);

  // Bold tapered steel blade from x = -0.64 to x = +0.30 so toon & pixel keep crisp visible steel inside ink.
  float bladeT = clamp((uv.x + 0.64) / 0.94, 0.0, 1.0);
  float bladeHalfH = mix(0.11, 0.20, bladeT);
  float toothWave = 0.042 * step(0.0, sin(uv.x * 34.0)) * step(-0.60, uv.x) * step(uv.x, 0.24);
  float bladeBot = -bladeHalfH - toothWave;
  float bladeTop = bladeHalfH;
  float dBlade = max(max(-0.64 - uv.x, uv.x - 0.30), max(uv.y - bladeTop, bladeBot - uv.y)) - 0.016;

  // Chunky contoured saw handle on the right (x in [+0.28, +0.66]).
  vec2 qHandle = abs(uv - vec2(0.47, 0.04)) - vec2(0.16, 0.24);
  float dHandle = length(max(qHandle, 0.0)) + min(max(qHandle.x, qHandle.y), 0.0) - 0.045;
  vec2 qHole = abs(uv - vec2(0.49, 0.04)) - vec2(0.06, 0.09);
  float dHole = length(max(qHole, 0.0)) + min(max(qHole.x, qHole.y), 0.0) - 0.02;
  if (PIXEL < 0.07) {
    dHandle = max(dHandle, -dHole);
  }

  float dAll = min(dBlade, dHandle);
  float inAll = fill(dAll);
  float inHandle = 1.0 - smoothstep(-aa, aa, dHandle);

  // Gleaming blade steel (c0 top spine -> c1 shaded lower half) with friction-bright c2 teeth edge.
  float bladeGrad = smoothstep(bladeBot, bladeTop, uv.y);
  vec3 steelCol = mix(mix(c1, c0, 0.35), c0, 0.38 + 0.62 * bladeGrad);
  float teethEdge = (1.0 - smoothstep(0.0, 0.085, abs(uv.y - bladeBot))) * (0.48 + 0.52 * bt);
  steelCol = mix(steelCol, c2, clamp(teethEdge, 0.0, 0.94));

  // Carved painted carpenter saw handle (vivid c2 accent grip with c1 shadowed underside).
  vec3 handleCol = mix(mix(c2, c1, 0.35), c2, smoothstep(-0.18, 0.24, uv.y) * 0.85);

  vec3 bodyCol = mix(steelCol, handleCol, inHandle);
  vec3 col = inked(bodyCol, dAll);

  float edgeGlow = EDGE * (1.0 - flatMode) * (0.28 + 0.42 * bt) * halo(max(dAll, 0.0), 0.16);
  vec3 outCol = mix(mix(c0, c2, bt * 0.7), col, inAll);

  float outA = max(inAll, edgeGlow);
  if (flatMode > 0.5) {
    outA = inAll;
  }
  return vec4(outCol, outA);
}`,
});
