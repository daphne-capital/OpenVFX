// Custom shapes for ui.heap-memory-blocks: the framed heap memory cell grid with occupied/free cells and steady
// first-fit allocation tint, the sliding incoming memory block, and the left-to-right scanning caliper bar.
// All three share the same quad frame so attack/release scaling stays 100% locked together in every theme.
// All GLSL ES 3.00 and WGSL-portable. Every animated term uses U (0..1 per 2 s period) with integer cycles.
import { defineShape } from '../core/define.ts';

/**
 * Framed heap memory grid (`cols x 4` cells): displays recessed empty heap cells, pre-allocated occupied blocks,
 * a clearly visible first-fit empty gap on the active row that lights with target brackets when scanned, and
 * fills with a crisp steady allocation tint once the incoming block snaps into place.
 * c0: allocated blocks & steady fit tint (primary), c1: chassis & empty free-list wells (secondary), c2: address rail & target-gap/fit accents (accent).
 */
export const heapMemoryGrid = defineShape({
  name: 'heap-memory-grid',
  about: 'A framed memory heap grid of occupied and free cells with first-fit gap highlighting and steady allocation tint.',
  params: {
    /** Number of horizontal memory cells per row (5..10, rounded). */
    cols: 8,
    /** Width of the target first-fit gap in cells (2..4, rounded). */
    span: 3,
    /** Left column index of the first-fit gap (integer cell index). */
    gapCol: 3,
    /** Active row index (0..3, integer). */
    gapRow: 1,
    /** Current horizontal scan bar position in grid cell coordinates (0..cols). */
    scanCol: 0,
    /** Highlight strength of the target first-fit gap brackets (0..1). */
    gapFocus: 0,
    /** Steady allocation tint fill progress on the newly claimed cells (0..1). */
    fitted: 0,
    /** Intensity of the steady allocation tint (0.3..1.8). */
    fitTint: 1,
    /** Clean open/close scale factor (1 open, 0 closed). */
    close: 1,
    /** 1 for flat/solid themes, 0 for soft themes. */
    solid: 0,
  },
  thin: '',
  glsl: `
float heapBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  float cl = clamp(p_close, 0.0, 1.0);
  if (cl <= 0.05) return vec4(0.0);

  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  // Grid chassis sits slightly lower inside the shared frame (centred at uv.y = -0.14) to leave clean room for the staging rail above!
  vec2 guv = uv - vec2(0.0, -0.14 * cl);
  float halfW = 0.86 * cl;
  float halfH = 0.54 * cl;
  if (min(halfW, halfH) <= max(0.05, 0.8 * px)) return vec4(0.0);

  // Outer precision memory-bank chassis with chamfered corners.
  float dChassis = heapBox(guv, vec2(halfW, halfH), 0.06 * cl);
  float chassisBody = fill(dChassis);
  float chassisHalo = (1.0 - S) * EDGE * 0.36 * halo(max(dChassis, 0.0), 0.09);

  // Recessed inner heap cell viewport inside the chassis bezel.
  float padX = 0.072 * cl;
  float padY = 0.075 * cl;
  float innerW = max(0.06, halfW - padX);
  float innerH = max(0.05, halfH - padY);

  float rows = 4.0;
  float cols = clamp(floor(p_cols + 0.5), 5.0, 10.0);
  float rowCoord = clamp((guv.y / max(innerH, 1e-4) * 0.5 + 0.5) * rows, 0.0, rows - 0.001);
  float rowLocalY = fract(rowCoord) * 2.0 - 1.0;

  // Left & right row address index ticks painted in c2 (accent).
  float sideNotch = step(abs(abs(guv.x) - (halfW - padX * 0.46)), max(0.02 * cl, 0.65 * PIXEL))
                  * step(abs(rowLocalY), 0.34) * step(abs(guv.y), innerH);

  // Top & bottom chassis guide rails in c2/c0.
  float railTrim = stroke(abs(guv.y) - (halfH - padY * 0.38), max(0.013 * cl, 0.65 * PIXEL))
                 * step(abs(guv.x), innerW) * chassisBody;

  vec2 inGrid = vec2((guv.x / max(innerW, 1e-4)) * 0.5 + 0.5, (guv.y / max(innerH, 1e-4)) * 0.5 + 0.5);
  float insideViewport = step(0.0, inGrid.x) * step(inGrid.x, 1.0) * step(0.0, inGrid.y) * step(inGrid.y, 1.0);

  vec2 cPos = vec2(inGrid.x * cols, inGrid.y * rows);
  vec2 cId = clamp(floor(cPos), vec2(0.0), vec2(cols - 1.0, rows - 1.0));
  vec2 cLoc = fract(cPos) * 2.0 - 1.0;

  float cellHalfX = innerW / cols;
  float cellHalfY = innerH / rows;
  vec2 cellUv = vec2(cLoc.x * cellHalfX, cLoc.y * cellHalfY);
  float gapPx = max(0.011 * cl, 0.45 * PIXEL);
  float dCell = heapBox(cellUv, vec2(max(0.008, cellHalfX - gapPx), max(0.008, cellHalfY - gapPx)), min(0.022 * cl, cellHalfY * 0.26));
  float cellFill = fillw(dCell, 0.26) * insideViewport;
  float cellRim = stroke(dCell + max(0.008, 0.5 * PIXEL), max(0.007, 0.45 * PIXEL)) * cellFill;

  // Deterministic pre-allocated heap map leaving a clear first-fit empty slot at [gapCol .. gapCol + span - 1] on gapRow.
  float gCol = floor(p_gapCol + 0.5);
  float gRow = floor(p_gapRow + 0.5);
  float bSpan = clamp(floor(p_span + 0.5), 2.0, 4.0);
  float inTargetRow = step(abs(cId.y - gRow), 0.1);
  float inTargetGap = inTargetRow * step(gCol - 0.1, cId.x) * step(cId.x, gCol + bSpan - 0.9);
  float flanksGap = inTargetRow * (step(abs(cId.x - (gCol - 1.0)), 0.1) + step(abs(cId.x - (gCol + bSpan)), 0.1));
  float preGapBlocked = inTargetRow * step(cId.x, gCol - 1.1) * step(0.45, fract(cId.x * 0.5 + 0.25));
  float cellHash = hash21(cId + vec2(floor(PLAY * 29.0), floor(PLAY * 17.0)));
  float otherOcc = (1.0 - inTargetRow) * step(0.42, cellHash);
  float isOccupied = clamp(max(flanksGap, max(preGapBlocked, otherOcc)), 0.0, 1.0) * (1.0 - inTargetGap);

  float scanDist = abs((cId.x + 0.5) - p_scanCol);
  float scanWake = exp(-scanDist * scanDist * 1.4) * step(0.05, p_scanCol);

  float tintStrength = clamp(p_fitTint, 0.3, 1.8);
  float fittedNow = inTargetGap * clamp(p_fitted, 0.0, 1.0);
  float gapPulse = inTargetGap * clamp(p_gapFocus, 0.0, 1.0);
  float headerBar = step(0.42, cLoc.y) * cellFill;

  // Chassis base in deep c1 (secondary).
  vec3 col = mix(c1, c0, 0.07);
  col = mix(col, c2, sideNotch * 0.94);
  col = mix(col, mix(c0, c2, 0.58), railTrim * 0.78);

  // Strong contrast between deep recessed empty wells and bright occupied blocks!
  vec3 emptyCol = mix(c1 * 0.48, c0, 0.08 + 0.24 * scanWake);
  emptyCol = mix(emptyCol, c0, cellRim * (0.28 + 0.42 * scanWake));

  vec3 occCol = mix(c1, c0, 0.66 + 0.12 * scanWake);
  occCol = mix(occCol, c2, headerBar * 0.34);
  occCol = mix(occCol, c0, cellRim * 0.68);

  // Target first-fit empty slot: crisp dark empty well framed by bright pulsing c2 (accent) lock brackets!
  vec3 gapTargetCol = mix(emptyCol, c2, 0.2 + 0.32 * gapPulse);
  gapTargetCol = mix(gapTargetCol, c2, cellRim * (0.85 + 0.15 * gapPulse));

  // Seated steady allocation tint on the claimed cells (scaled smoothly by fitTint!).
  float tintMix = clamp(0.45 + 0.38 * tintStrength, 0.35, 1.0);
  vec3 fitCol = mix(c0, c2, clamp(0.32 + 0.26 * (tintStrength - 0.5), 0.18, 0.72));
  fitCol = mix(c1, fitCol, tintMix);
  fitCol = mix(fitCol, c2, headerBar * 0.85);
  fitCol = mix(fitCol, c2, cellRim * 0.9);

  vec3 cellCol = mix(emptyCol, occCol, isOccupied);
  cellCol = mix(cellCol, gapTargetCol, inTargetGap * (1.0 - fittedNow));
  cellCol = mix(cellCol, fitCol, fittedNow);

  col = mix(col, cellCol, cellFill);

  float chassisA = chassisBody * mix(0.9, 1.0, S);
  float alpha = clamp(max(chassisA, chassisHalo), 0.0, 1.0);
  return vec4(inked(col, dChassis), alpha);
}`,
});

/**
 * Incoming rectangular memory block drawn in the same shared coordinate frame as heapMemoryGrid so attack/release
 * scaling stays 100% locked to the heap chassis with zero floating detachment.
 * c0: hero incoming block body (accent), c1: segmented cell ribs & base tint (primary), c2: crisp snap flash crest (core/primary).
 */
export const heapAllocBlock = defineShape({
  name: 'heap-alloc-block',
  about: 'A segmented incoming memory block positioned in the heap frame that slides into a first-fit gap with a snap flash.',
  params: {
    /** Block centre X in shared quad uv (-0.8..0.8). */
    bx: 0,
    /** Block centre Y in shared quad uv (-0.7..0.7). */
    by: 0.58,
    /** Block half-width in shared quad uv. */
    bw: 0.28,
    /** Block half-height in shared quad uv. */
    bh: 0.11,
    /** Number of cells wide this block covers (2..4, rounded). */
    span: 3,
    /** Snap confirmation flash intensity (0..1). */
    snap: 0,
    /** Steady fit tint factor (0.3..1.8). */
    fitTint: 1,
    /** Clean open/close scale factor (1 open, 0 closed). */
    close: 1,
    /** 1 for flat/solid themes, 0 for soft themes. */
    solid: 0,
  },
  thin: '',
  glsl: `
float allocBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  float cl = clamp(p_close, 0.0, 1.0);
  if (cl <= 0.06) return vec4(0.0);

  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  vec2 center = vec2(p_bx, p_by) * cl;
  float hw = max(0.03, p_bw * cl);
  float hh = max(0.025, p_bh * cl);
  if (min(hw, hh) <= max(0.018, 0.5 * px)) return vec4(0.0);

  vec2 p = uv - center;
  float d = allocBox(p, vec2(hw, hh), min(0.028 * cl, hh * 0.32));
  float body = fillw(d, 0.32);
  float haloA = (1.0 - S) * EDGE * (0.48 + 0.35 * p_snap) * halo(max(d, 0.0), 0.09);

  // Internal cell dividers matching the block's span in heap cells.
  float segs = clamp(floor(p_span + 0.5), 2.0, 4.0);
  float normX = p.x / max(hw, 1e-4);
  float segCoord = (normX * 0.5 + 0.5) * segs;
  float segFrac = fract(segCoord);
  float segEdge = min(segFrac, 1.0 - segFrac) * (2.0 * hw / segs);
  float innerZone = step(abs(normX), 0.86);
  float divLine = stroke(segEdge, max(0.01, 0.65 * PIXEL)) * innerZone * body;

  // Top header notch bar & crisp outer bevel rim.
  float header = step(hh * 0.34, p.y) * body;
  float rim = stroke(d + max(0.012, 0.65 * PIXEL), max(0.008, 0.5 * PIXEL)) * body;

  float tintK = clamp((p_fitTint - 0.3) / 1.5, 0.0, 1.0);
  vec3 col = mix(c1, c0, 0.58 + 0.34 * tintK);
  col = mix(col, c1, divLine * 0.75);
  col = mix(col, c0, header * 0.88);
  col = mix(col, c2, clamp(rim * 0.52 + p_snap * 0.78, 0.0, 1.0));

  float inkD = d * max(1.0, 0.085 / max(hh, 1e-4));
  float alpha = clamp(max(body, haloA), 0.0, 1.0);
  return vec4(inked(col, inkD), alpha);
}`,
});

/**
 * Thin vertical First-Fit Scanning Bar drawn in the same shared coordinate frame as heapMemoryGrid so attack/release
 * scaling stays 100% locked onto the top and bottom grid rails in every theme.
 * c0: rail calipers & active bar glow (accent), c1: scanning beam body (primary), c2: hot centre filament (core/primary).
 */
export const heapScanBar = defineShape({
  name: 'heap-scan-bar',
  about: 'A thin vertical first-fit scanning bar with top and bottom rail calipers in the shared heap frame.',
  params: {
    /** Horizontal scan bar position in shared quad uv (-0.8..0.8). */
    sx: 0,
    /** Half-width of the vertical beam in shared quad uv. */
    beamW: 0.022,
    /** Pause/lock pulse strength when aligned on a first-fit gap (0..1). */
    locked: 0,
    /** Clean open/close scale factor (1 open, 0 closed). */
    close: 1,
    /** 1 for flat/solid themes, 0 for soft themes. */
    solid: 0,
  },
  thin: '',
  glsl: `
float barBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  float cl = clamp(p_close, 0.0, 1.0);
  if (cl <= 0.06) return vec4(0.0);

  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  vec2 p = uv - vec2(p_sx * cl, -0.14 * cl);
  float bw = max(p_beamW * cl, 0.65 * PIXEL);
  float bh = 0.56 * cl;
  if (bh <= max(0.05, 1.0 * px)) return vec4(0.0);

  // Main thin vertical scan beam spanning the heap chassis height.
  float dBeam = barBox(p, vec2(bw, bh), min(bw * 0.45, 0.015));

  // Top & bottom rail calipers gripping the top and bottom rails of the heap chassis.
  float calW = max(bw * 2.4, 0.048 * cl);
  float calH = 0.055 * cl;
  vec2 cp = vec2(p.x, abs(p.y) - (bh + calH * 0.42));
  float dCaliper = barBox(cp, vec2(calW, calH), 0.016 * cl);

  float dAll = min(dBeam, dCaliper);
  float beamBody = fillw(dBeam, 0.18);
  float calBody = fillw(dCaliper, 0.22);
  float body = max(beamBody, calBody);
  float haloA = (1.0 - S) * EDGE * (0.52 + 0.35 * p_locked) * halo(max(dAll, 0.0), 0.11);

  float coreLine = stroke(p.x, max(bw * 0.4, 0.55 * PIXEL)) * beamBody;

  vec3 col = mix(c1, c0, 0.4 + 0.52 * p_locked);
  col = mix(col, c2, clamp(coreLine * 0.85 + p_locked * 0.35, 0.0, 1.0));
  col = mix(col, c0, calBody * 0.94);
  col = mix(col, c2, calBody * p_locked * 0.45);

  float inkD = dAll * max(1.0, 0.085 / max(bw, 1e-4));
  float alpha = clamp(max(body, haloA), 0.0, 1.0);
  return vec4(inked(col, inkD), alpha);
}`,
});
