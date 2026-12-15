// Custom shapes for earth.dune-fixation-sandbag-grid:
// 1. duneCheckerMesh: woven straw checkerboard strip unfurling behind the advancing roll with a tension ripple.
// 2. duneMeshRoll: cylindrical roll of woven straw mesh that rotates and shrinks as it unspools.
// 3. duneSandbagRow: plump stitched sandbag anchor rows pinning each column of the mesh along both borders.
import { defineShape } from '../core/define.ts';

/** Woven checkerboard straw mesh strip unrolling along +x. */
export const duneCheckerMesh = defineShape({
  name: 'dune-checker-mesh',
  about:
    'A woven checkerboard strip of straw mesh unrolling from left to right behind the roll front. ' +
    'c0 paints the braided grid walls and warp weaves, c1 the filled alternating checker panels, c2 the corner lashings and cross-ties.',
  params: {
    /** How far across the strip the mesh has unrolled, 0..1. */
    progress: 1,
    /** Number of checker columns along x. */
    cols: 5,
    /** Number of checker rows across y. */
    rows: 3,
    /** Weave tautness and press-ripple crispness, 0.1..1.5. */
    tension: 0.65,
    /** Sand-settling wave bury/shrink at the end, 0..1. */
    sink: 0,
    /** 1 for flat themes with no see-through paint, 0 for soft themes. */
    solid: 0,
    /** Line thickness multiplier for hard-edged/chunky styles. */
    line: 1,
  },
  thin: '',
  glsl: `
float sdBoxDune(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  float sink = clamp(p_sink, 0.0, 1.0);
  if (sink >= 0.99) return vec4(0.0);

  float S = clamp(p_solid, 0.0, 1.0);
  float prog = clamp(p_progress, 0.0, 1.0);
  float xStart = -0.90;
  float xEnd = 0.90;
  float frontX = mix(xStart, xEnd, prog);
  if (frontX <= xStart + 0.015) return vec4(0.0);

  // Press-down tension ripple right behind the advancing roll, plus gentle slack wave when tension is low.
  float behind = max(0.0, frontX - uv.x);
  float ripple = exp(-behind * 4.2) * sin(behind * 18.0) * (0.014 + 0.036 * p_tension);
  float slack = max(0.0, 0.88 - p_tension * 0.88) * 0.042 * sin(uv.x * 7.2 + uv.y * 4.8 + PLAY * 6.2831853);

  float cols = max(2.0, floor(p_cols + 0.5));
  float rows = max(2.0, floor(p_rows + 0.5));
  float cellW = (xEnd - xStart) / cols;
  float yBase = 0.68;
  float cellH = (yBase * 2.0) / rows;

  float gxRaw = (uv.x - xStart) / cellW;
  float ixCol = clamp(floor(gxRaw), 0.0, cols - 1.0);
  float colAlong = (ixCol + 0.5) / cols;

  // Column-by-column burial wave from left to right: each full column tucks cleanly into the dune sand
  // without ever slicing a single column into a skinny vertical bar.
  float wavePos = mix(-0.22, 1.24, sink);
  float localSink = clamp((wavePos - colAlong) / 0.34, 0.0, 1.0);
  float shrink = clamp(1.0 - localSink, 0.0, 1.0);
  if (shrink <= (S > 0.5 ? 0.28 : 0.03)) return vec4(0.0);

  vec2 p = vec2(uv.x, uv.y + (ripple + slack) * shrink);
  float yHalf = yBase * (0.76 + 0.24 * shrink);

  vec2 boxCenter = vec2(0.5 * (xStart + frontX), 0.0);
  vec2 boxHalf = vec2(0.5 * (frontX - xStart), yHalf);
  float dStrip = sdBoxDune(p - boxCenter, boxHalf, 0.025 * shrink);

  // Hard clip everything outside the unrolled strip (plus small margin for soft-theme edge halo only).
  if (dStrip > 0.10) return vec4(0.0);
  float insideStrip = fillw(dStrip, 0.42);
  if (insideStrip <= 0.002 && S > 0.5) return vec4(0.0);

  float gx = (p.x - xStart) / cellW;
  float gy = (p.y + yBase) / cellH;
  float ix = floor(gx);
  float iy = floor(gy);
  float fxC = fract(gx) - 0.5;
  float fyC = fract(gy) - 0.5;
  float chk = mod(abs(ix + iy), 2.0);

  // Shrink each column smoothly toward its centre as it buries into the sand.
  float colXScale = 0.72 + 0.28 * shrink;
  float localCellW = cellW * colXScale;
  float localCellH = cellH * (0.76 + 0.24 * shrink);

  // Distance to cell border walls in uv units.
  float dWallX = (0.5 * colXScale - abs(fxC)) * cellW;
  float dWallY = (0.5 - abs(fyC)) * cellH;
  float dGridEdge = min(dWallX, dWallY);

  float tensionScale = 0.78 + 0.30 * clamp(p_tension, 0.1, 1.5);
  float cellMin = min(localCellW, localCellH);
  float wallW = max(0.035 * p_line * tensionScale * (0.42 + 0.58 * shrink), min(PIXEL * 0.75, cellMin * 0.16));
  float dWalls = max(dGridEdge - wallW, -dWallX - wallW * 0.2);

  // Outer perimeter frame along the real strip boundary (top, bottom, start, and unrolled front).
  float dBorder = abs(dStrip + wallW * 0.85) - wallW * 1.05;
  float dFrame = min(dWalls, dBorder);

  // Odd checker cells: filled woven straw mat with crisp warp ribs and central accent cross-tie.
  // Even checker cells: open sand pocket for bold checkerboard contrast at every scale.
  float pad = wallW + min(max(0.015, PIXEL * 0.45), cellMin * 0.10);
  vec2 matHalf = max(vec2(localCellW * 0.5 - pad, localCellH * 0.5 - pad), vec2(0.004)) * shrink;
  float dOddMat = sdBoxDune(vec2(fxC * cellW, fyC * cellH), matHalf, 0.018 * shrink);

  // Two woven straw warp ribs across the odd checker panel so it reads as woven mesh rather than a flat block.
  float ribY = abs(abs(fyC) - 0.22) * cellH;
  float ribW = max(0.018 * p_line * shrink, min(PIXEL * 0.65, cellMin * 0.11));
  float dOddRibs = ribY - ribW;

  // Bold central cross-tie / X-strap on odd panels painted in c2 accent.
  float diagU = abs(fxC * cellW - fyC * cellH) * 0.7071;
  float diagV = abs(fxC * cellW + fyC * cellH) * 0.7071;
  float strapW = max(0.023 * p_line * tensionScale * shrink, min(PIXEL * 0.72, cellMin * 0.12));
  float dStrap = max(min(diagU, diagV) - strapW, dOddMat + 0.01);

  // Fine subtle single cross-thread in even (open) pockets, only in smooth/soft themes so pixel stays clean checkerboard.
  float openThreadW = max(0.010 * p_line * shrink, 0.004);
  float dOpenThread = min(abs(fxC * cellW), abs(fyC * cellH)) - openThreadW;
  float mOpenThread = (PIXEL > 0.0 ? 0.0 : fillw(dOpenThread, 0.22) * (S > 0.5 ? 0.0 : 0.34)) * insideStrip * (1.0 - step(0.5, chk));

  // Corner lashing knots at every grid intersection (diamond tie painted in c2 accent).
  vec2 cornerOff = vec2((0.5 - abs(fxC)) * cellW, (0.5 - abs(fyC)) * cellH);
  float knotR = max(0.056 * p_line * (0.85 + 0.22 * p_tension) * shrink, min(PIXEL * 0.92, cellMin * 0.20));
  float dKnot = (cornerOff.x + cornerOff.y) * 0.7071 - knotR;

  float mFrame = fillw(dFrame, 0.08) * insideStrip;
  float mOddMat = fillw(dOddMat, 0.14) * insideStrip * step(0.5, chk);
  float mOddRibs = fillw(dOddRibs, 0.07) * mOddMat;
  float mStrap = fillw(dStrap, 0.07) * insideStrip * step(0.5, chk);
  float mKnot = fillw(dKnot, 0.09) * insideStrip;

  float freshSeat = exp(-behind * 6.0) * step(0.01, prog);
  // Subtle settling shimmer wave just before burial as the grid locks firmly into the dune.
  float settleGlint = exp(-abs(colAlong - (1.0 - U * 0.85)) * 6.5) * 0.24 * step(0.85, prog) * (1.0 - sink);

  // Compose colour layers with clean, bold separation of c0 (primary), c1 (secondary), c2 (accent).
  vec3 col = c1;
  float alpha = 0.0;

  if (mOpenThread > 0.001) {
    col = c1;
    alpha = mOpenThread;
  }

  if (mOddMat > 0.001) {
    float matA = mOddMat * (S > 0.5 ? 1.0 : 0.92);
    vec3 matCol = mix(c1, c0, 0.42 * mOddRibs);
    col = matCol;
    alpha = max(alpha, matA);
  }

  if (mStrap > 0.001) {
    col = mix(col, c2, mStrap);
    alpha = max(alpha, mStrap);
  }

  if (mFrame > 0.001) {
    vec3 frameCol = mix(c0, c2, clamp(0.35 * freshSeat + settleGlint, 0.0, 0.7));
    col = mix(col, frameCol, mFrame);
    alpha = max(alpha, mFrame);
  }

  if (mKnot > 0.001) {
    col = mix(col, c2, mKnot);
    alpha = max(alpha, mKnot);
  }

  // Soft-theme edge halo hugs the actual woven walls, filled checker mats, and knots (leaves open pockets crisp!).
  float dSolidBody = min(dFrame, min(dKnot, step(0.5, chk) > 0.5 ? dOddMat : 1.0));
  float bodyDist = max(max(dSolidBody, 0.0), dStrip);
  float meshGlow = (1.0 - S) * EDGE * 0.34 * halo(bodyDist, 0.065) * shrink;
  if (meshGlow > alpha) {
    col = mix(c0, c2, 0.45 * freshSeat);
    alpha = meshGlow;
  }

  // Apply theme ink outline on strip silhouette, knots, and cell walls (clipped inside strip).
  float inkD = min(dStrip, max(dStrip, min(dKnot, dFrame * 1.1)));
  col = inked(col, inkD);

  return vec4(col, clamp(alpha, 0.0, 1.0));
}
`,
});

/** Cylindrical roll of woven straw mesh unspooling across the dune. */
export const duneMeshRoll = defineShape({
  name: 'dune-mesh-roll',
  about:
    'A cylindrical roll of woven straw mesh that rotates and thins as it unspools. ' +
    'c0 paints the sunlit straw crest, c1 the shaded rolled layers, c2 the binding straps and coiled end-caps.',
  params: {
    /** Half-thickness of the roll along x in uv units, 0..0.85. */
    radius: 0.62,
    /** Accumulated spin angle in radians. */
    spin: 0,
    /** Strap tension crispness, 0.1..1.5. */
    tension: 0.65,
    /** 1 for flat themes, 0 for soft themes. */
    solid: 0,
    /** Line thickness scale. */
    line: 1,
  },
  thin: '',
  glsl: `
float sdBoxRoll(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  float r = clamp(p_radius, 0.0, 0.85);
  if (r <= 0.04) return vec4(0.0);

  float S = clamp(p_solid, 0.0, 1.0);
  float halfH = 0.86;
  float cornerR = min(r * 0.45, 0.14);
  float dCyl = sdBoxRoll(uv, vec2(r, halfH), cornerR);
  float body = fillw(dCyl, 0.55);

  if (body <= 0.002 && S > 0.5) return vec4(0.0);

  // Cylindrical curvature across x (-1 trailing edge .. +1 leading edge).
  float nx = clamp(uv.x / max(r, 0.01), -1.0, 1.0);
  float nz = sqrt(max(0.0, 1.0 - nx * nx));
  float theta = asin(nx);

  // Diagonal woven straw ribs rolling visibly across the cylinder surface as it turns.
  float ribPhase = theta * 3.0 - p_spin + uv.y * 2.2;
  float rib = 0.5 + 0.5 * sin(ribPhase * 3.2);
  float weft = 0.5 + 0.5 * sin(uv.y * 16.0 - ribPhase * 1.5);

  // Strong cylindrical 3D lighting: bright c0 sunlit top-front crest, deep c1 shaded rear layers.
  float shade = clamp(0.14 + 0.72 * nz + 0.30 * nx, 0.0, 1.0);
  float bandTone = S > 0.5
    ? step(0.40, shade + (rib - 0.5) * 0.32)
    : clamp(shade * (0.76 + 0.32 * rib) * (0.86 + 0.16 * weft), 0.0, 1.0);
  vec3 col = mix(c1, c0, bandTone);

  // Three bold binding straps wrapped around the cylinder in c2 accent.
  float strapW = max(0.056 * p_line * (0.85 + 0.18 * p_tension), PIXEL * 1.15);
  float dStrap0 = abs(uv.y) - strapW;
  float dStrap1 = abs(abs(uv.y) - 0.54) - strapW * 0.92;
  float dStraps = min(dStrap0, dStrap1);
  float mStraps = fillw(dStraps, 0.10);

  // Coiled straw end-caps protruding slightly at top & bottom of the roll.
  float dEndCap = (halfH - abs(uv.y)) - max(0.105 * p_line, PIXEL * 1.4);
  float mEndCap = fillw(dEndCap, 0.14);
  float spiral = 0.5 + 0.5 * sin(nx * 12.0 + p_spin * 0.8);
  vec3 capCol = mix(c1, c2, S > 0.5 ? step(0.44, spiral) : 0.32 + 0.58 * spiral);

  col = mix(col, capCol, mEndCap);
  col = mix(col, mix(c1, c2, clamp(0.40 + 0.60 * nz, 0.0, 1.0)), mStraps);

  // Crisp highlight crest along the leading rolling shoulder.
  float crest = smoothstep(0.32, 0.88, nx) * nz * (1.0 - mStraps);
  col = mix(col, c2, 0.42 * crest);

  col = inked(col, dCyl);

  float a = max(body, (1.0 - S) * EDGE * 0.45 * halo(max(dCyl, 0.0), 0.14));
  return vec4(col, clamp(a, 0.0, 1.0));
}
`,
});

/** Rows of plump stitched sandbags pinning the top and bottom edges of each mesh column. */
export const duneSandbagRow = defineShape({
  name: 'dune-sandbag-row',
  about:
    'Two rows of rounded stitched sandbags pinning the top and bottom edges of the checker mesh. ' +
    'c0 paints the sandbag cloth body, c1 the tied neck cuffs and anchor cords, c2 the sunlit top ridge and seams.',
  params: {
    /** Roll progress 0..1: sandbags drop into place as the roll passes each column. */
    progress: 1,
    /** Number of sandbag pairs along x (matches mesh columns). */
    cols: 5,
    /** Bulk scale of the sandbags, 0.5..1.7. */
    bagBulk: 1,
    /** End-of-effect sand settling wave shrink, 0..1. */
    sink: 0,
    /** 1 for flat themes, 0 for soft themes. */
    solid: 0,
  },
  thin: '',
  glsl: `
float sdBag(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  float sink = clamp(p_sink, 0.0, 1.0);
  if (sink >= 0.99) return vec4(0.0);

  float S = clamp(p_solid, 0.0, 1.0);
  float prog = clamp(p_progress, 0.0, 1.0);
  float xStart = -0.90;
  float xEnd = 0.90;
  float frontX = mix(xStart, xEnd, prog);

  float cols = max(2.0, floor(p_cols + 0.5));
  float cellW = (xEnd - xStart) / cols;

  float gx = (uv.x - xStart) / cellW;
  float ix = clamp(floor(gx), 0.0, cols - 1.0);
  float cx = xStart + (ix + 0.5) * cellW;

  // Match the column-by-column burial wave of the mesh strip so sandbags tuck in cleanly with their column.
  float colAlong = (ix + 0.5) / cols;
  float wavePos = mix(-0.22, 1.24, sink);
  float localSink = clamp((wavePos - colAlong) / 0.34, 0.0, 1.0);
  float shrink = clamp(1.0 - localSink, 0.0, 1.0);
  if (shrink <= (S > 0.5 ? 0.32 : 0.04)) return vec4(0.0);

  // Each sandbag drops right after the roll passes its column centre.
  float passed = clamp((frontX - (cx - 0.02)) * 4.8, 0.0, 1.0);
  if (passed <= 0.01) return vec4(0.0);

  // Snappy thump overshoot then settle snugly onto the grid edge.
  float pop = passed < 0.42
    ? (passed / 0.42) * 1.22
    : mix(1.22, 1.0, (passed - 0.42) / 0.58);
  float sc = pop * shrink;

  float rowSign = uv.y >= 0.0 ? 1.0 : -1.0;
  float h = hash21(vec2(ix + 1.3, rowSign * 2.7 + floor(PLAY * 47.0)));
  float bagY = rowSign * (0.76 + (h - 0.5) * 0.03);
  vec2 lp = vec2(uv.x - cx, uv.y - bagY);

  float bulk = clamp(p_bagBulk, 0.45, 1.75);
  // Keep a crisp visual gap between neighbouring sandbags so every pillow reads as an individual anchor bag.
  float bagW = min(cellW * 0.39, 0.165 * bulk) * sc;
  float bagH = (0.108 * (0.68 + 0.32 * bulk)) * sc;
  float bagR = min(bagH * 0.78, bagW * 0.58);

  float dBag = sdBag(lp, vec2(bagW, bagH), bagR);
  float body = fillw(dBag, 0.16);
  if (body <= 0.002 && S > 0.5) return vec4(0.0);

  // Bold cinched tie cord & knotted neck cuff at one end of each bag (alternating left/right).
  float tieDir = mod(ix + (rowSign > 0.0 ? 0.0 : 1.0), 2.0) > 0.5 ? 1.0 : -1.0;
  float cordX = tieDir * bagW * 0.46;
  float dCord = abs(lp.x - cordX) - max(0.026 * sc, PIXEL * 1.05);
  float mCord = fillw(dCord, 0.08) * body;

  // Rounded top ridge highlight (c2 primary) to give plump cushion volume.
  float crownY = lp.y - 0.20 * bagH;
  float dCrown = sdBag(vec2(lp.x - tieDir * bagW * 0.14, crownY), vec2(bagW * 0.46, bagH * 0.36), bagH * 0.28);
  float mCrown = fillw(dCrown, 0.12) * body;

  vec3 col = c0;
  col = mix(col, c2, mCrown * (S > 0.5 ? 1.0 : 0.90));
  col = mix(col, c1, mCord);

  col = inked(col, dBag);

  float a = max(body, (1.0 - S) * EDGE * 0.36 * halo(max(dBag, 0.0), 0.075) * sc);
  return vec4(col, clamp(a, 0.0, 1.0));
}
`,
});
