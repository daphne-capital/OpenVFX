// Shapes for a character or object rebuilt from data:
// - `dataGrid`: wireframe grid of thin lines revealed from bottom up behind a rising scan line.
// - `dataBlocks`: crisp square voxel blocks snapping into grid slots behind the scan line, then melting together.
// - `dataColumn`: the smooth luminous body column the snapped blocks melt into before vanishing cleanly.
import { defineShape } from '../core/define.ts';

/**
 * A wireframe grid of thin straight lines (`cols` by `rows`) inside `[-0.84, 0.84]` of the quad,
 * revealed from bottom up to `reveal` (0..1) and heating to `c1` near the rising scan front.
 * Uses `c0` for the outer frame, `c2` for inner grid divisions, and `c1` near the scan edge.
 * Thins cleanly to zero when `width` drops below ~1.5 pixels, leaving no hairlines or flat-theme ghosts.
 */
export const dataGrid = defineShape({
  name: 'data-grid',
  about: 'A wireframe grid of thin c0/c2 lines revealed bottom-up to `reveal`, glowing c1 at the scan front.',
  params: { cols: 4, rows: 6, width: 0.032, reveal: 1, hot: 0, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float span = 0.84;
  vec2 q = uv / span;
  vec2 unit = SIZE * span;
  float cx = max(1.0, floor(p_cols + 0.5));
  float cy = max(1.0, floor(p_rows + 0.5));
  float gx = (q.x + 1.0) * 0.5 * cx;
  float gy = (q.y + 1.0) * 0.5 * cy;
  float dx = abs(gx - clamp(floor(gx + 0.5), 0.0, cx)) * 2.0 / cx;
  float dy = abs(gy - clamp(floor(gy + 0.5), 0.0, cy)) * 2.0 / cy;

  // Distance in units to nearest grid segment, clipped cleanly to the box border.
  float dV = max(dx * unit.x, (abs(q.y) - 1.0) * unit.y);
  float dH = max(dy * unit.y, (abs(q.x) - 1.0) * unit.x);
  float dl = min(dV, dH) / max(SIZE.y, 0.001);

  // Outer perimeter distance to tint the box frame in c0 and inner mesh lines in c2.
  vec2 bd = abs(q) - 1.0;
  float dBox = abs(length(max(bd, 0.0)) + min(max(bd.x, bd.y), 0.0)) * min(unit.x, unit.y) / max(SIZE.y, 0.001);
  float isFrame = 1.0 - smoothstep(0.0, 0.03, dBox - dl);

  float hw = p_width * 0.5 / max(SIZE.y, 0.001);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float alive = step(max(0.002, 0.85 * px), hw);
  float cut = -1.0 + 2.0 * clamp(p_reveal, 0.0, 1.0);
  float shown = (1.0 - smoothstep(cut - 0.012, cut + 0.012, q.y)) * step(0.005, p_reveal);

  float lineCov = stroke(dl, max(hw, 0.75 * PIXEL)) * alive * shown;
  float edgeFade = 1.0 - smoothstep(0.86, 0.97, max(abs(uv.x), abs(uv.y)));
  float glowA = EDGE * p_bloom * 0.42 * halo(max(dl - hw, 0.0), 0.06) * alive * shown * edgeFade;

  float heat = clamp(p_hot * exp(-abs(q.y - cut) * 7.0), 0.0, 1.0);
  vec3 baseCol = mix(c2, c0, 0.28 + 0.72 * isFrame);
  vec3 col = mix(baseCol, c1, heat);
  return vec4(col, max(lineCov, glowA));
}`,
});

/**
 * A digital voxel grid of square blocks inside `[-0.84, 0.84]` of the quad that snaps into place
 * cell-by-cell behind the rising `scan` height (0..1), then fuses (`melt` 0..1) into a unified body
 * before shrinking away cleanly via `width` (leaving zero alpha ghosts in toon or pixel themes).
 */
export const dataBlocks = defineShape({
  name: 'data-blocks',
  about: 'Square digital blocks snapping into a grid behind a rising scan line, then melting together.',
  params: { cols: 5, rows: 9, scan: 1, melt: 0, width: 1, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float span = 0.84;
  float wScale = clamp(p_width, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float alive = step(max(0.012, px * 1.4), wScale * span) * step(0.005, p_scan);

  vec2 q = vec2(uv.x / max(span * wScale, 0.001), uv.y / span);
  float cx = max(2.0, floor(p_cols + 0.5));
  float cy = max(3.0, floor(p_rows + 0.5));

  // Normalize to cell coordinates in [0..cx] x [0..cy].
  vec2 g = (q + 1.0) * 0.5 * vec2(cx, cy);
  vec2 cell = floor(g);
  vec2 f = fract(g) - 0.5;
  float inBox = step(0.0, cell.x) * step(cell.x, cx - 0.5) * step(0.0, cell.y) * step(cell.y, cy - 0.5);

  float seedKey = floor(SEED * 89.0);
  float h1 = hash21(cell + vec2(seedKey, 11.3));
  float h2 = hash21(cell + vec2(37.7, seedKey + 5.1));

  // Slightly taper the very top corners so the assembled block volume reads as a spawned figure/pod.
  float rowT = (cell.y + 0.5) / cy;
  float colDist = abs((cell.x + 0.5) / cx - 0.5) * 2.0;
  float cornerCut = step(0.86, rowT) * step(0.72, colDist);
  float exists = inBox * (1.0 - cornerCut);

  // Per-cell snap timing right behind the rising scan line.
  float cellLag = (h1 * 0.14 + colDist * 0.06) * (1.0 - p_melt);
  float arrive = clamp((p_scan - rowT + 0.14 - cellLag) / 0.15, 0.0, 1.0);
  float snap = 1.0 - (1.0 - arrive) * (1.0 - arrive) * (1.0 - arrive);

  // Crisp horizontal slide-in right as each block snaps into its grid slot.
  float sideSign = (cell.x + 0.5) >= cx * 0.5 ? 1.0 : -1.0;
  vec2 fSnap = f - vec2(sideSign * (1.0 - snap) * 0.42, 0.0);

  // As melt goes 0 -> 1, block gaps close seamlessly from 0.38 to 0.52 so blocks fuse into a smooth body.
  float halfCell = mix(0.38, 0.52, p_melt) * snap;
  vec2 bd = (abs(fSnap) - halfCell) * (2.0 * span / vec2(cx / max(wScale, 0.001), cy));
  float dCell = length(max(bd, 0.0)) + min(max(bd.x, bd.y), 0.0);

  // Outer silhouette clamp so melted cells never spill outside the box.
  vec2 boxD = (abs(q) - 1.0) * vec2(span * wScale, span);
  float dOuter = length(max(boxD, 0.0)) + min(max(boxD.x, boxD.y), 0.0);
  float d = max(dCell, dOuter) + (1.0 - exists * step(0.05, snap)) * 2.0;

  float solidCov = fill(d) * alive;
  float edgeFade = 1.0 - smoothstep(0.86, 0.97, max(abs(uv.x), abs(uv.y)));
  float glowA = EDGE * p_bloom * 0.42 * halo(max(d, 0.0), 0.085) * alive * edgeFade;

  // Freshly snapped blocks flash bright c1 (core); settled tiles show luminous c0 (primary) and c2 (secondary) facets.
  float fresh = (1.0 - smoothstep(0.0, 0.34, p_scan - rowT)) * (1.0 - p_melt);
  float innerBevel = (1.0 - smoothstep(0.15, 0.42, max(abs(fSnap.x), abs(fSnap.y)))) * (1.0 - p_melt);
  float tileTone = mix(step(0.38, h2), 0.55, p_melt);
  vec3 tileCol = mix(c2, c0, 0.25 + 0.75 * tileTone);
  float centerGlow = (1.0 - clamp(abs(q.x), 0.0, 1.0)) * p_melt * 0.42;
  vec3 col = mix(tileCol, c1, clamp(fresh * 0.72 + innerBevel * 0.24 + centerGlow, 0.0, 1.0));

  float inkD = d * max(1.0, 0.10 / max(wScale, 0.01));
  vec3 shaded = mix(c0, inked(col, inkD), clamp(solidCov / max(max(solidCov, glowA), 0.0001), 0.0, 1.0));
  return vec4(shaded, max(solidCov, glowA));
}`,
});

/**
 * A smooth luminous holographic column the snapped blocks melt into after the top flash,
 * tinted c0 (primary) through its body, c2 (accent/secondary) on its rim, and a focused c1 core.
 * Vanishes cleanly by shrinking `width` to 0 so flat themes show zero ghosts or checkerboards.
 */
export const dataColumn = defineShape({
  name: 'data-column',
  about: 'A smooth glowing digital column of c0/c2 light with a focused c1 core that thins cleanly to zero.',
  params: { width: 0.72, top: 0.84, soft: 1, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float hw = max(p_width, 0.0);
  float spanY = 0.84;
  float topY = -spanY + 2.0 * spanY * clamp(p_top, 0.0, 1.0);
  vec2 c = vec2(0.0, (topY - spanY) * 0.5);
  vec2 hs = vec2(hw, (topY + spanY) * 0.5);
  float rr = min(hs.x, hs.y) * 0.14;
  vec2 d2 = abs(uv - c) - hs + rr;
  float d = length(max(d2, 0.0)) + min(max(d2.x, d2.y), 0.0) - rr;

  float x01 = clamp(abs(uv.x) / max(hw, 0.001), 0.0, 1.0);
  float mid = 1.0 - x01 * x01;
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float alive = step(max(0.008, px * 1.4), hw) * step(0.02, p_top);

  // Subtle horizontal holographic shimmer lines in soft themes only.
  float scanWave = 1.0 - EDGE * p_soft * 0.12 * (0.5 + 0.5 * sin(uv.y * 28.0 - T * 16.0));
  float body = fill(d) * mix(1.0, (0.35 + 0.65 * mid) * scanWave, EDGE * p_soft) * alive;
  float edgeFade = 1.0 - smoothstep(0.86, 0.97, max(abs(uv.x), abs(uv.y)));
  float glowA = EDGE * p_bloom * 0.45 * halo(max(d, 0.0), 0.13) * alive * edgeFade;

  // Rich coloured body (c2 rim -> c0 main -> focused c1 centre stripe) so it never blows out to flat white or beige.
  vec3 col = mix(c2, c0, 0.22 + 0.78 * sqrt(mid));
  col = mix(col, c1, clamp(pow(mid, 2.2) * 0.56, 0.0, 1.0));
  float inkD = d * max(1.0, 0.10 / max(hw, 0.01));
  vec3 painted = mix(c2, inked(col, inkD), clamp(body / max(max(body, glowA), 0.0001), 0.0, 1.0));
  return vec4(painted, max(body, glowA));
}`,
});
