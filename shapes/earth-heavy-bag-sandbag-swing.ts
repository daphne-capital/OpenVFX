// Shapes for earth.heavy-bag-sandbag-swing: hanging canvas heavy bag, steel chain links and ceiling rafter mount.
import { defineShape } from '../core/define.ts';

/**
 * A hanging heavy canvas sandbag: rounded cylindrical silhouette slightly fuller near the base from settled sand,
 * with reinforced top/bottom leather cuffs, a stitched centre target band, subtle canvas weave, and a top shackle ring.
 * c0 = primary canvas shell, c1 = secondary reinforced cuffs & cinch collar, c2 = accent centre target band & straps.
 */
export const heavySandbag = defineShape({
  name: 'heavy-sandbag',
  about: 'A hanging heavy canvas sandbag with reinforced end cuffs, stitched centre target band and top shackle ring.',
  params: {
    width: 0.48,
    height: 0.82,
    band: 0.26,
    bulge: 0.09,
    reveal: 1,
  },
  thin: 'width',
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float flatCut = PIXEL > 0.0 ? 1.1 * PIXEL : max(2.0 * px, 0.045);
  float wBase = p_width * p_reveal;
  float hBase = p_height * p_reveal;
  if ((wBase < flatCut || hBase < flatCut) && EDGE < 0.2) {
    return vec4(0.0);
  }

  // Bag body: vertical capsule shifted slightly down so the top shackle loop fits cleanly inside uv.y <= 0.96.
  vec2 bUv = vec2(uv.x, uv.y + 0.06 * p_reveal);
  // Subtle gravity slump: slightly wider toward the sand-heavy bottom of the bag.
  float yNorm = clamp(bUv.y / max(hBase, 0.001), -1.0, 1.0);
  float rBody = max(wBase * (1.0 + p_bulge * (0.42 - yNorm)), 0.9 * PIXEL);
  float halfSeg = max(hBase - rBody, 0.01);
  vec2 qBody = vec2(abs(bUv.x), max(abs(bUv.y) - halfSeg, 0.0));
  float dBody = length(qBody) - rBody;

  // Top steel D-ring shackle sitting right at the crown of the bag.
  vec2 ringCenter = vec2(0.0, halfSeg + rBody + 0.045 * p_reveal);
  float ringR = max(wBase * 0.28, 1.1 * PIXEL);
  float ringW = max(wBase * 0.1, 0.8 * PIXEL);
  float dShackle = abs(length(bUv - ringCenter) - ringR) - ringW;

  float dAll = min(dBody, dShackle);
  float bodyCover = fill(dBody);
  float shackleCover = fillw(dShackle, max(ringR * 2.4, 0.08));
  float softHalo = EDGE * 0.34 * halo(max(dAll, 0.0), 0.085) * (1.0 - smoothstep(0.84, 0.99, length(uv)));
  float cover = max(max(bodyCover, shackleCover), softHalo);

  // Subtle vertical canvas shading and grain.
  float seedOff = fract(SEED) * 13.0;
  float weave = vnoise(bUv * 15.0 + vec2(seedOff, 2.7));
  float cylShade = 1.0 - 0.3 * clamp((bUv.x / max(rBody, 0.001)) * 0.7 + 0.25, 0.0, 1.0);
  float leftLit = smoothstep(-0.2, 0.85, -bUv.x / max(rBody, 0.001));

  // Regions along the bag height:
  // - Top & bottom reinforced cuffs (|yNorm| > 0.58): c1 (secondary)
  // - Centre target strike band (|yNorm| < p_band): c2 (accent)
  // - Main canvas shell: c0 (primary)
  float inCuff = smoothstep(0.56, 0.62, abs(yNorm));
  float inBand = 1.0 - smoothstep(p_band - 0.03, p_band + 0.03, abs(yNorm));
  // Vertical hanging straps extending up from the top cuff toward the shackle.
  float inStrap = step(0.42, yNorm) * (1.0 - smoothstep(rBody * 0.36, rBody * 0.46, abs(abs(bUv.x) - rBody * 0.36)));

  vec3 canvasRgb = c0 * (0.86 + 0.14 * mix(1.0, weave, EDGE)) * (0.88 + 0.18 * leftLit);
  vec3 cuffRgb = c1 * (0.9 + 0.16 * leftLit);
  vec3 bandRgb = c2 * (0.92 + 0.14 * leftLit);

  vec3 fillRgb = mix(canvasRgb, cuffRgb, clamp(max(inCuff, inStrap), 0.0, 1.0));
  fillRgb = mix(fillRgb, bandRgb, inBand);
  // Subtle stitched seam line along the target band borders.
  float seamD = abs(abs(yNorm) - p_band);
  float seamLine = (1.0 - smoothstep(0.012, 0.032, seamD)) * (0.5 + 0.5 * step(0.4, fract(bUv.x * 14.0)));
  fillRgb = mix(fillRgb, c1 * 0.72, seamLine * 0.55 * cylShade);

  // Shackle uses secondary steel with subtle accent highlight.
  vec3 shackleRgb = mix(c1, c2, 0.35);
  vec3 rawRgb = mix(shackleRgb, fillRgb, smoothstep(0.15, 0.65, bodyCover / max(max(bodyCover, shackleCover), 0.0001)));

  vec3 finalRgb = inked(rawRgb, dBody * max(1.0, 0.075 / max(rBody, 0.001)));
  return vec4(finalRgb, cover);
}`,
});

/**
 * Taut steel chain links running vertically in local uv space from +p_span (swivel eye) to -p_span (bag shackle).
 * c0 = secondary steel links, c1 = core bright metallic glint, c2 = accent swivel ring highlight.
 */
export const hangingChain = defineShape({
  name: 'hanging-chain',
  about: 'A taut steel hanging chain with alternating oval and edge-on links.',
  params: {
    links: 7,
    thickness: 0.21,
    span: 0.92,
    reveal: 1,
  },
  thin: 'thickness',
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float flatCut = PIXEL > 0.0 ? 0.9 * PIXEL : max(1.5 * px, 0.032);
  float thick = p_thickness * p_reveal;
  if (thick < flatCut && EDGE < 0.2) {
    return vec4(0.0);
  }

  float halfSpan = p_span * p_reveal;
  float nLinks = max(floor(p_links + 0.5), 2.0);
  float chainLen = max(halfSpan * 2.0, 0.1);
  float stepY = chainLen / nLinks;
  float yIn = uv.y + halfSpan;
  float linkIdx = clamp(floor(yIn / stepY), 0.0, nLinks - 1.0);
  float cellY = yIn - (linkIdx + 0.5) * stepY;

  // Alternating wide oval links (even) and narrow edge-on connecting links (odd).
  float isEdge = mod(linkIdx, 2.0);
  float linkHalfH = stepY * 0.6;
  float ovalW = max(thick * 0.78, 1.25 * PIXEL);
  float barW = max(thick * 0.38, 0.9 * PIXEL);
  float ringThick = max(thick * 0.3, 0.85 * PIXEL);

  // Oval link: capsule border.
  float segH = max(linkHalfH - ovalW * 0.85, 0.005);
  vec2 qOval = vec2(abs(uv.x), max(abs(cellY) - segH, 0.0));
  float dOval = abs(length(qOval) - ovalW * 0.65) - ringThick;

  // Edge-on link: crisp vertical steel bar.
  float dBar = max(abs(uv.x) - barW, abs(cellY) - linkHalfH * 0.94);

  float dLink = mix(dOval, dBar, isEdge);
  // Clip chain cleanly inside its top and bottom endpoints.
  float dEnds = max(uv.y - halfSpan, -halfSpan - uv.y);
  dLink = max(dLink, dEnds);

  float linkCover = fillw(dLink, max(thick * 2.2, 0.07));
  float edgeFade = (1.0 - smoothstep(0.84, 0.98, abs(uv.y))) * (1.0 - smoothstep(0.82, 0.98, abs(uv.x)));
  float softHalo = EDGE * 0.3 * halo(max(dLink, 0.0), 0.06) * edgeFade;
  float cover = max(linkCover, softHalo);

  float glint = (1.0 - smoothstep(0.0, max(ovalW * 0.9, 0.01), abs(uv.x + ovalW * 0.2))) * (0.4 + 0.4 * EDGE);
  vec3 rgb = mix(c0, c1, glint);
  rgb = inked(rgb, dLink * max(1.0, 0.09 / max(thick, 0.001)));
  return vec4(rgb, cover);
}`,
});

/**
 * Stationary horizontal ceiling rafter bracket and swivel eye ring anchored at the pendulum pivot.
 * Stays level on the overhead beam while the chain swings freely beneath its swivel ring.
 */
export const rafterMount = defineShape({
  name: 'rafter-mount',
  about: 'A level overhead ceiling beam bracket and swivel eye ring that anchors a hanging chain.',
  params: {
    reveal: 1,
  },
  thin: 'reveal',
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float flatCut = PIXEL > 0.0 ? 0.9 * PIXEL : max(1.5 * px, 0.04);
  float s = p_reveal;
  if (s * 0.35 < flatCut && EDGE < 0.2) {
    return vec4(0.0);
  }

  // Level steel mounting plate bolted above the pivot origin (uv.y = +0.22).
  vec2 pUv = uv - vec2(0.0, 0.22 * s);
  float plateW = max(0.76 * s, 2.5 * PIXEL);
  float plateH = max(0.18 * s, 1.0 * PIXEL);
  float dPlate = max(abs(pUv.x) - plateW, abs(pUv.y) - plateH);

  // Swivel eye ring centred right at the pivot (0, 0).
  float eyeR = max(0.24 * s, 1.2 * PIXEL);
  float eyeW = max(0.095 * s, 0.85 * PIXEL);
  float dEye = abs(length(uv) - eyeR) - eyeW;

  float dAll = min(dPlate, dEye);
  float plateCover = fillw(dPlate, 0.22);
  float eyeCover = fillw(dEye, 0.2);
  float softHalo = EDGE * 0.3 * halo(max(dAll, 0.0), 0.12);
  float cover = max(max(plateCover, eyeCover), softHalo);

  vec3 plateRgb = mix(c2, c1, 0.25 * EDGE);
  vec3 eyeRgb = mix(c0, c1, 0.35 * EDGE);
  vec3 rgb = mix(eyeRgb, plateRgb, smoothstep(0.2, 0.7, plateCover / max(max(plateCover, eyeCover), 0.0001)));
  rgb = inked(rgb, dAll * 1.4);
  return vec4(rgb, cover);
}`,
});
