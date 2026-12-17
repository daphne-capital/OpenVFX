// Window flash shapes: architectural casement window frame, mullioned pane flash, diagonal glass sheen,
// specular catchlight star, and outer reflected light spill.
import { defineShape } from '../core/define.ts';

/**
 * Architectural window frame with outer casing, protruding bottom sill, and crisp interior mullions
 * dividing cols x rows open panes. Transparent pane openings keep flat themes razor-sharp with zero
 * solid-block muddiness, while soft themes add a whisper of cool tinted glass inside the panes.
 * c0 is frame/mullion body (secondary), c1 is lit inner bevel & sill highlight (primary),
 * c2 is flash-lit specular rim along sill and mullions (accent).
 */
export const windowFrame = defineShape({
  name: 'window-frame',
  about: 'A rectangular casement window frame with divided glass panes and a sill that catches reflected light.',
  params: {
    hx: 0.52,
    hy: 0.64,
    cols: 2,
    rows: 2,
    frameW: 0.068,
    barW: 0.036,
    flash: 0,
    reveal: 1,
  },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float rev = clamp(p_reveal, 0.0, 1.0);
  float live = step(0.08, rev);
  float s = mix(0.28, 1.0, rev);
  vec2 p = uv / max(s, 0.05);

  float hx = max(p_hx, 0.14);
  float hy = max(p_hy, 0.14);
  float pixScale = PIXEL / max(s, 0.25);
  float fw = max(p_frameW, pixScale * 1.45);
  float bw = max(p_barW, pixScale * 1.25);

  // Outer window casing box.
  vec2 dOuterV = abs(p) - vec2(hx, hy);
  float dOuter = length(max(dOuterV, 0.0)) + min(max(dOuterV.x, dOuterV.y), 0.0);

  // Protruding bottom window sill ledge.
  float sillH = fw * 0.55;
  vec2 sillP = p - vec2(0.0, -hy - sillH * 0.32);
  vec2 dSillV = abs(sillP) - vec2(hx + fw * 0.64, sillH);
  float dSill = length(max(dSillV, 0.0)) + min(max(dSillV.x, dSillV.y), 0.0);

  float dWhole = min(dOuter, dSill);

  // Inner glass opening box.
  float ix = max(hx - fw, 0.06);
  float iy = max(hy - fw, 0.06);
  vec2 dInnerV = abs(p) - vec2(ix, iy);
  float dInner = length(max(dInnerV, 0.0)) + min(max(dInnerV.x, dInnerV.y), 0.0);

  // Interior mullions dividing the glass into cols x rows panes.
  float cols = max(1.0, floor(p_cols + 0.5));
  float rows = max(1.0, floor(p_rows + 0.5));
  vec2 gUv = (p + vec2(ix, iy)) / vec2(2.0 * ix, 2.0 * iy);
  float cellW = (2.0 * ix) / cols;
  float cellH = (2.0 * iy) / rows;

  float distColBar = cols > 1.5
    ? abs(fract(gUv.x * cols + 0.5) - 0.5) * cellW
    : 10.0;
  float distRowBar = rows > 1.5
    ? abs(fract(gUv.y * rows + 0.5) - 0.5) * cellH
    : 10.0;
  float notOuterX = step(cellW * 0.35, ix - abs(p.x));
  float notOuterY = step(cellH * 0.35, iy - abs(p.y));
  float dBarX = mix(10.0, distColBar - bw * 0.5, notOuterX);
  float dBarY = mix(10.0, distRowBar - bw * 0.5, notOuterY);
  float dMullion = max(min(dBarX, dBarY), dInner);

  // Solid frame = outer casing + sill - glass opening, unioned with interior mullions.
  float dFrameOnly = max(dWhole, -dInner);
  float dWood = min(dFrameOnly, dMullion);

  float softAmt = smoothstep(0.08, 0.35, EDGE);
  float woodCov = fillw(dWood, max(bw * 1.4, 0.05)) * live;

  // In soft themes only, give the glass panes a faint cool translucent backing; in flat themes leave panes clean open
  // cutouts so the frame and mullions stay crisp and never turn into a flat solid rectangle.
  float wholeCov = fillw(dWhole, 0.10) * live;
  float glassMask = clamp(wholeCov - woodCov, 0.0, 1.0);
  float glassA = softAmt * (0.24 + 0.20 * p_flash);
  float cov = max(woodCov, glassMask * glassA) * step(1.2 * px, s);

  // Lit inner bevel and sill top catching the brief reflected flash.
  float bevel = smoothstep(fw * 0.65, 0.0, abs(dInner)) * step(-0.2, p.y / hy + 0.35);
  float sillTop = smoothstep(sillH * 0.85, 0.0, abs(p.y + hy + sillH * 0.02)) * step(abs(p.x), hx + fw * 0.55);
  float mullionLit = smoothstep(bw * 0.75, 0.0, abs(dMullion)) * p_flash;
  float rimLit = clamp(bevel * 0.55 + sillTop * 0.85 + mullionLit * 0.45, 0.0, 1.0);

  vec3 woodCol = mix(c0, c1, 0.22 + 0.35 * rimLit);
  woodCol = mix(woodCol, c2, rimLit * (0.24 + 0.52 * p_flash));

  float paneGrad = clamp(0.5 + 0.35 * (p.y / hy) - 0.18 * (p.x / hx), 0.0, 1.0);
  vec3 glassCol = mix(c0, c1, 0.38 + 0.32 * paneGrad + 0.20 * p_flash);
  vec3 baseCol = mix(glassCol, woodCol, clamp(woodCov / max(cov, 0.0001), 0.0, 1.0));

  // Crisp ink outline on both outer casing and interior pane cutouts/mullions.
  float inkD = dWood * max(1.0, 0.11 / max(bw, 0.02));
  vec3 rgb = inked(baseCol, inkD);
  return vec4(rgb, cov * live);
}`,
});

/**
 * Brief luminous light flash across divided window glass panes, masked cleanly to the pane grid
 * so it still reads as window-pane light even when the window frame object is switched off.
 * On flat themes it wipes radially out from the hot reflection corner cleanly to 0 (no floating dots or ghosts).
 * c0 is main reflected flash (primary), c1 is hot specular peak (core), c2 is outer pane edge tint (secondary).
 */
export const windowPaneFlash = defineShape({
  name: 'window-pane-flash',
  about: 'A brief luminous flash illuminating divided window glass panes with mullion gaps.',
  params: {
    hx: 0.45,
    hy: 0.57,
    cols: 2,
    rows: 2,
    gap: 0.044,
    flash: 1,
    hotX: 0.24,
    hotY: 0.24,
    angle: 0.61,
    bloom: 1,
  },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float fl = clamp(p_flash, 0.0, 1.0);
  float softAmt = smoothstep(0.08, 0.35, EDGE);
  float live = step(mix(0.16, 0.03, softAmt), fl);

  float hx = max(p_hx, 0.1);
  float hy = max(p_hy, 0.1);
  float cols = max(1.0, floor(p_cols + 0.5));
  float rows = max(1.0, floor(p_rows + 0.5));
  float gap = max(p_gap, PIXEL * 1.15);

  // Per-pane signed distance with crisp mullion gaps.
  float cellW = (2.0 * hx) / cols;
  float cellH = (2.0 * hy) / rows;
  vec2 rel = uv + vec2(hx, hy);
  vec2 cellIdx = clamp(floor(rel / vec2(cellW, cellH)), vec2(0.0), vec2(cols - 1.0, rows - 1.0));
  vec2 cellCenter = -vec2(hx, hy) + (cellIdx + 0.5) * vec2(cellW, cellH);

  float paneHx = max(cellW * 0.5 - gap * 0.5, 0.02);
  float paneHy = max(cellH * 0.5 - gap * 0.5, 0.02);
  vec2 dPaneV = abs(uv - cellCenter) - vec2(paneHx, paneHy);
  float dPane = length(max(dPaneV, 0.0)) + min(max(dPaneV.x, dPaneV.y), 0.0);

  vec2 dBoxV = abs(uv) - vec2(hx, hy);
  float dBox = length(max(dBoxV, 0.0)) + min(max(dBoxV.x, dBoxV.y), 0.0);
  float dGrid = max(dPane, dBox);

  // Hot reflection focus point across the window panes.
  vec2 hotPos = vec2(p_hotX * hx, p_hotY * hy);
  float maxSpan = length(vec2(hx * 2.0, hy * 2.0));
  float distFromHot = length(uv - hotPos);
  float hotSpot = clamp(1.0 - distFromHot / max(maxSpan * 0.72, 0.25), 0.0, 1.0);

  // On flat themes, wipe the glass flash cleanly along a crisp diagonal band aligned with the reflection angle
  // so it looks like cel-shaded glass glare and shrinks to zero without circular cutouts or ghosts.
  float ca = cos(p_angle);
  float sa = sin(p_angle);
  float diagU = (uv.x - hotPos.x * 0.45) * ca + (uv.y - hotPos.y * 0.45) * sa;
  float flatHalf = maxSpan * 0.56 * clamp(fl * 1.18 - 0.12, 0.0, 1.05);
  float dFlatClip = abs(diagU) - flatHalf;
  float d = mix(max(dGrid, dFlatClip), dGrid, softAmt);

  float paneBias = 0.84 + 0.16 * hash21(cellIdx + floor(SEED * 37.0));
  float lit = clamp((0.38 + 0.62 * hotSpot) * paneBias * fl, 0.0, 1.0);

  float body = fillw(d, max(min(paneHx, paneHy) * 0.4, 0.05)) * live * step(1.5 * px, mix(flatHalf, 1.0, softAmt));
  float edgeFade = 1.0 - smoothstep(0.84, 0.99, max(abs(uv.x), abs(uv.y)));
  float bodyA = body * mix(1.0, 0.18 + 0.80 * lit, softAmt);
  float glowA = EDGE * p_bloom * 0.44 * fl * halo(max(dGrid, 0.0), 0.15) * edgeFade * live;
  float cov = max(bodyA, glowA);

  // Colour bands: vivid c0 primary body, hot c1 specular focus, c2 secondary outer shading.
  vec3 softCol = mix(c2, c0, smoothstep(0.10, 0.50, hotSpot));
  softCol = mix(softCol, c1, smoothstep(0.46, 0.90, hotSpot * fl));
  vec3 crispCol = mix(c2, c0, step(0.30, hotSpot));
  crispCol = mix(crispCol, c1, step(0.64, hotSpot * (0.45 + 0.55 * fl)));
  vec3 baseCol = mix(crispCol, softCol, softAmt);

  float inkD = d * max(1.0, 0.13 / max(min(paneHx, paneHy), 0.03));
  vec3 filledRgb = inked(baseCol, inkD);
  vec3 rgb = mix(c0, filledRgb, clamp(bodyA / max(cov, 0.0001), 0.0, 1.0));
  return vec4(rgb, cov);
}`,
});

/**
 * Diagonal specular sheen band sweeping across the divided glass panes: a bright primary reflection bar
 * paired with a thin parallel double-glazing echo stripe, clipped cleanly to the window panes.
 * c0 is main sheen colour (accent), c1 is hot inner specular ridge (core), c2 is parallel echo stripe (primary).
 */
export const windowSheen = defineShape({
  name: 'window-sheen',
  about: 'A diagonal specular reflection sheen and thin parallel glass echo sweeping across window panes.',
  params: {
    hx: 0.45,
    hy: 0.57,
    cols: 2,
    rows: 2,
    gap: 0.044,
    pos: 0,
    width: 0.24,
    angle: 0.61,
    split: 0.20,
    bloom: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float w = max(p_width, 0.0);
  float live = step(1.5 * px, w);

  float hx = max(p_hx, 0.1);
  float hy = max(p_hy, 0.1);
  float cols = max(1.0, floor(p_cols + 0.5));
  float rows = max(1.0, floor(p_rows + 0.5));
  float gap = max(p_gap, PIXEL * 1.0);

  // Clip strictly to glass panes with crisp mullion gaps.
  float cellW = (2.0 * hx) / cols;
  float cellH = (2.0 * hy) / rows;
  vec2 rel = uv + vec2(hx, hy);
  vec2 cellIdx = clamp(floor(rel / vec2(cellW, cellH)), vec2(0.0), vec2(cols - 1.0, rows - 1.0));
  vec2 cellCenter = -vec2(hx, hy) + (cellIdx + 0.5) * vec2(cellW, cellH);
  vec2 dPaneV = abs(uv - cellCenter) - vec2(max(cellW * 0.5 - gap * 0.5, 0.02), max(cellH * 0.5 - gap * 0.5, 0.02));
  float dPane = length(max(dPaneV, 0.0)) + min(max(dPaneV.x, dPaneV.y), 0.0);
  vec2 dBoxV = abs(uv) - vec2(hx, hy);
  float dBox = length(max(dBoxV, 0.0)) + min(max(dBoxV.x, dBoxV.y), 0.0);
  float dGlass = max(dPane, dBox);

  // Rotate coordinates by sweep angle so the specular band travels along local x.
  float ca = cos(p_angle);
  float sa = sin(p_angle);
  float uLine = uv.x * ca + uv.y * sa;
  float vLine = -uv.x * sa + uv.y * ca;

  // Main glossy band + thinner parallel double-pane reflection echo behind it.
  float mainHalf = w * 0.5;
  float echoHalf = max(w * 0.19, PIXEL * 0.78);
  float dMain = abs(uLine - p_pos) - mainHalf;
  float dEcho = abs(uLine - (p_pos - p_split - w * 0.55)) - echoHalf;
  float dBand = min(dMain, dEcho);
  float d = max(dBand, dGlass);

  float body = fillw(d, max(w * 0.55, 0.04)) * live;
  float edgeFade = 1.0 - smoothstep(0.86, 0.99, max(abs(uv.x), abs(uv.y)));
  float glowA = EDGE * p_bloom * 0.48 * halo(max(d, 0.0), 0.085) * edgeFade * live;
  float cov = max(body, glowA);

  // Colour: crisp accent main band with hot core specular ridge, and primary echo stripe.
  float isEcho = step(dEcho, dMain);
  float crest = 1.0 - clamp(abs(uLine - p_pos) / max(mainHalf, 0.001), 0.0, 1.0);
  float alongFade = 0.75 + 0.25 * cos(clamp(vLine * 1.5, -1.5, 1.5));
  float softAmt = smoothstep(0.08, 0.35, EDGE);

  vec3 softMain = mix(c0, c1, smoothstep(0.24, 0.82, crest * alongFade));
  vec3 crispMain = mix(c0, c1, step(0.52, crest));
  vec3 mainCol = mix(crispMain, softMain, softAmt);
  vec3 echoCol = mix(c2, c1, 0.30 * alongFade);
  vec3 baseCol = mix(mainCol, echoCol, isEcho);

  float inkD = d * max(1.0, 0.12 / max(mainHalf, 0.025));
  vec3 filledRgb = inked(baseCol, inkD);
  vec3 rgb = mix(c0, filledRgb, clamp(body / max(cov, 0.0001), 0.0, 1.0));
  return vec4(rgb, cov);
}`,
});

/**
 * Sharp specular 4-point catchlight star with a sleek horizontal anamorphic lens glint
 * flaring where the reflection strikes the glass corner.
 * c0 is mid star rays (primary), c1 is hot core centre (core), c2 is outer ray tips & lens streak (accent).
 */
export const windowCatchlight = defineShape({
  name: 'window-catchlight',
  about: 'A sharp 4-point specular reflection star with a horizontal anamorphic glass flare streak.',
  params: {
    reach: 0.9,
    width: 0.125,
    streak: 1.06,
    hub: 0.17,
    bloom: 1,
  },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float len = max(p_reach, 0.0);
  float live = step(1.5 * px, max(len, p_hub));
  float safeLen = max(len, 0.001);

  vec2 q = abs(uv);
  // Horizontal & vertical tapered concave needles (horizontal elongated for anamorphic glass glint).
  float lenX = safeLen * clamp(p_streak, 0.5, 1.12);
  float lenY = safeLen * 0.84;
  float ux = clamp(q.x / max(lenX, 0.001), 0.0, 1.0);
  float uy = clamp(q.y / max(lenY, 0.001), 0.0, 1.0);

  float minW = PIXEL > 0.0 ? 0.75 * PIXEL : 0.0;
  float wx = max(p_width * (1.0 - ux) * (1.0 - ux * 0.72), minW * smoothstep(0.0, 0.28, 1.0 - ux));
  float wy = max(p_width * 0.92 * (1.0 - uy) * (1.0 - uy * 0.72), minW * smoothstep(0.0, 0.28, 1.0 - uy));

  vec2 dxV = vec2(q.x - lenX, q.y - wx);
  float dH = length(max(dxV, 0.0)) + min(max(dxV.x, dxV.y), 0.0);
  vec2 dyV = vec2(q.y - lenY, q.x - wy);
  float dV = length(max(dyV, 0.0)) + min(max(dyV.x, dyV.y), 0.0);
  float dRays = min(dH, dV);

  // Faceted diamond hub at the glint origin.
  float rDia = (q.x + q.y) * 0.74;
  float dHub = rDia - p_hub;
  float k = max(p_hub * 0.45, 0.025);
  float h = clamp(0.5 + 0.5 * (dHub - dRays) / k, 0.0, 1.0);
  float d = mix(dHub, dRays, h) - k * h * (1.0 - h);

  float body = fillw(d, max(p_width * 1.8, 0.06)) * live;
  float edgeFade = 1.0 - smoothstep(0.86, 0.99, length(uv));
  float glowA = EDGE * p_bloom * 0.58 * halo(max(d, 0.0), 0.13) * edgeFade * live;
  float cov = max(body, glowA);

  float rNorm = clamp(length(uv) / safeLen, 0.0, 1.0);
  float softAmt = smoothstep(0.08, 0.35, EDGE);
  vec3 softCol = mix(c1, c0, smoothstep(0.08, 0.34, rNorm));
  softCol = mix(softCol, c2, smoothstep(0.40, 0.80, rNorm));
  vec3 crispCol = mix(c1, c0, step(0.24, rNorm));
  crispCol = mix(crispCol, c2, step(0.50, rNorm));
  vec3 baseCol = mix(crispCol, softCol, softAmt);

  float localW = max(p_width * (1.0 - rNorm * 0.65), p_hub * (1.0 - smoothstep(0.0, 0.25, rNorm)));
  float inkD = d * max(1.0, 0.13 / max(localW, 0.02));
  vec3 filledRgb = inked(baseCol, inkD);
  vec3 rgb = mix(c2, filledRgb, clamp(body / max(cov, 0.0001), 0.0, 1.0));
  return vec4(rgb, cov);
}`,
});

/**
 * Reflected light spill around the window: a soft rectangular bounce glow in soft themes,
 * and crisp graphic corner flash rays in flat themes (toon/pixel) that shrink cleanly to zero.
 * c0 is outer spill/ray colour (accent), c1 is inner bounce glow (primary), c2 is warm mid tone (secondary).
 */
export const windowSpill = defineShape({
  name: 'window-spill',
  about: 'Outer reflected light spill around a window: soft bounce glow in soft themes, crisp corner flash ticks in flat themes.',
  params: {
    hx: 0.44,
    hy: 0.54,
    strength: 1,
    reach: 0.28,
  },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float st = clamp(p_strength, 0.0, 1.0);
  float live = step(0.06, st);
  float softAmt = smoothstep(0.08, 0.35, EDGE);

  float hx = max(p_hx, 0.14);
  float hy = max(p_hy, 0.14);
  vec2 dBoxV = abs(uv) - vec2(hx, hy);
  float dBox = length(max(dBoxV, 0.0)) + min(max(dBoxV.x, dBoxV.y), 0.0);

  // Soft-theme path: smooth luminous rectangular bounce halo radiating from the window panes.
  float edgeFade = 1.0 - smoothstep(0.84, 0.99, max(abs(uv.x), abs(uv.y)));
  float softGlow = halo(max(dBox, 0.0), max(p_reach, 0.08)) * edgeFade * st * 0.74;
  float softInner = clamp(1.0 - max(dBox, 0.0) / max(p_reach, 0.08), 0.0, 1.0);
  vec3 softCol = mix(c0, c2, smoothstep(0.15, 0.60, softInner));
  softCol = mix(softCol, c1, smoothstep(0.55, 0.95, softInner));

  // Flat-theme path: 4 crisp graphic corner reflection ticks that shoot out and shrink cleanly to 0 (zero grey blob).
  vec2 q = abs(uv);
  vec2 corner = vec2(hx + 0.04, hy + 0.04);
  vec2 rel = q - corner;
  vec2 dir = normalize(vec2(1.0, 1.0));
  float along = dot(rel, dir);
  float perp = abs(rel.x * dir.y - rel.y * dir.x);
  float rayLen = p_reach * 0.96 * st;
  float rayStart = 0.03 + 0.08 * (1.0 - st);
  float tRay = clamp((along - rayStart) / max(rayLen, 0.001), 0.0, 1.0);
  float rayHalfW = max((0.058 * st) * (1.0 - tRay * 0.65), PIXEL > 0.0 ? 0.72 * PIXEL : 0.0);
  float dAlong = max(rayStart - along, along - (rayStart + rayLen));
  float dPerp = perp - rayHalfW;
  float dTick = length(max(vec2(dAlong, dPerp), 0.0)) + min(max(dAlong, dPerp), 0.0);

  // Crisp outer side glint bars halfway along left/right edges.
  vec2 sideRel = vec2(q.x - (hx + 0.07), q.y);
  float sideLen = p_reach * 0.66 * st;
  float sideStart = 0.02 + 0.06 * (1.0 - st);
  float tSide = clamp((sideRel.x - sideStart) / max(sideLen, 0.001), 0.0, 1.0);
  float sideHalfW = max((0.044 * st) * (1.0 - tSide * 0.6), PIXEL > 0.0 ? 0.72 * PIXEL : 0.0);
  float dSideA = max(sideStart - sideRel.x, sideRel.x - (sideStart + sideLen));
  float dSideP = sideRel.y - sideHalfW;
  float dSide = length(max(vec2(dSideA, dSideP), 0.0)) + min(max(dSideA, dSideP), 0.0);

  float dGraphic = min(dTick, dSide);
  float flatBody = fillw(dGraphic, 0.05) * step(1.6 * px, rayLen) * live;
  vec3 flatBase = mix(c1, c0, step(0.35, tRay));
  flatBase = mix(flatBase, c2, step(dSide, dTick));
  float inkD = dGraphic * max(1.0, 0.14 / max(rayHalfW, 0.02));
  vec3 flatCol = inked(flatBase, inkD);

  float cov = mix(flatBody, softGlow * live, softAmt);
  vec3 rgb = mix(flatCol, softCol, softAmt);
  return vec4(rgb, cov);
}`,
});
