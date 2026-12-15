// Shapes for shield.firewall-lattice-flare: a flat hexagonal courtyard grid and a rising 2.5D cluster of
// interlocking hexagonal basalt columns with bright locking seams.
import { defineShape } from '../core/define.ts';

/**
 * Flat hexagonal courtyard grid laid on the ground beneath the rising firewall.
 * c0: cell fill / secondary tone, c1: grid line / accent tone, c2: hot core wave & vertices.
 */
export const courtyardHexGrid = defineShape({
  name: 'firewall-courtyard-grid',
  about:
    'A flat hexagonal courtyard grid that illuminates cell by cell from the centre and retracts cleanly: c0 tile ' +
    'tint, c1 bright hex seams, c2 origin pulse.',
  params: {
    /** Hexagons across the courtyard width. */
    cells: 7,
    /** Outward reveal radius, 0..1.25. */
    reveal: 1,
    /** Inward shutdown progress, 0..1 (1 is fully gone). */
    retract: 0,
    /** Radial energy wave position across the grid, 0..1.4. */
    wave: 0.4,
    /** Line thickness multiplier (scale by theme chunk). */
    line: 1,
    /** Glow & tile brightness multiplier. */
    glow: 1,
    /** 1 for flat/solid themes (no translucent smudges), 0 for soft themes. */
    solid: 0,
  },
  thin: 'line',
  glsl: `
vec4 fwHexGrid(vec2 p) {
  const vec2 r = vec2(1.0, 1.7320508);
  vec2 h = r * 0.5;
  vec2 a = mod(p, r) - h;
  vec2 b = mod(p - h, r) - h;
  vec2 gv = dot(a, a) < dot(b, b) ? a : b;
  vec2 id = p - gv;
  vec2 q = abs(gv);
  float edgeD = 0.5 - max(dot(q, vec2(0.5, 0.8660254)), q.x);
  return vec4(edgeD, id.x, id.y, length(gv));
}

vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  // In pixel themes, keep cells slightly larger so each hex border spans solid art pixels without breaking into dots.
  float cells = max(3.0, floor((PIXEL > 0.0 ? p_cells * 0.68 : p_cells) + 0.5));
  vec2 q = vec2(uv.x, uv.y / max(ASPECT, 0.25));
  float scale = cells * 0.52;
  vec4 hx = fwHexGrid(q * scale);
  float edgeD = hx.x / scale;
  vec2 cellNorm = vec2(hx.y / scale, (hx.z / scale) * max(ASPECT, 0.25));

  // Hexagonal courtyard boundary footprint (wider along x than y).
  vec2 fp = abs(cellNorm);
  float cellDist = max(fp.x * 0.86 + fp.y * 0.50, fp.y * 1.02);
  float inFootprint = step(cellDist, 0.90);

  // Cell-by-cell reveal outward from centre, and clean outer-inward retract at shutdown.
  float cellRnd = hash21(floor(hx.yz * 2.0 + 0.5) + floor(PLAY * 83.0) * 0.17);
  float revThresh = cellDist + cellRnd * 0.07;
  float revOn = S > 0.5
    ? step(revThresh, p_reveal)
    : smoothstep(revThresh - 0.07, revThresh + 0.02, p_reveal);
  float retCut = 1.04 - p_retract * 1.24 - cellRnd * 0.07;
  float retOn = S > 0.5
    ? step(cellDist, retCut)
    : smoothstep(retCut + 0.07, retCut - 0.02, cellDist);
  float cellOn = inFootprint * revOn * retOn * step(0.005, p_reveal) * step(p_retract, 0.992);

  // Radial wave lighting up seams and tiles as the barrier energises.
  float wBand = 1.0 - smoothstep(0.0, 0.26, abs(cellDist - p_wave));
  float glowK = clamp(p_glow, 0.25, 2.2);

  // Hex seam lines (in uv units). On pixel/flat themes keep lines crisp and unbroken until cell retract cuts them off.
  float thinEnd = 1.0 - 0.55 * clamp((p_retract - 0.6) / 0.4, 0.0, 1.0);
  float lw = (0.011 + 0.004 * glowK) * p_line * thinEnd;
  float wSolid = max(lw, max(0.85 * px, 0.9 * PIXEL));
  float lineSoft = max(stroke(edgeD, lw), EDGE * 0.72 * glowK * halo(max(edgeD, 0.0), lw * 2.6 + 0.012));
  float lineFlat = (PIXEL > 0.0
    ? stroke(edgeD, wSolid)
    : 1.0 - smoothstep(wSolid - px * 0.55, wSolid + px * 0.55, abs(edgeD)));
  float lineCov = mix(lineSoft, lineFlat, S);

  // Interior tile wash: subtle luminous courtyard pad on soft themes, crisp inner hex flash on flat themes during pulse.
  float padD = (0.28 - hx.x) / scale;
  float padFlat = fillw(padD, 0.2) * step(0.28, wBand) * step(p_retract, 0.55);
  float tileSoft = (0.12 + 0.24 * wBand) * clamp(0.55 + 0.4 * glowK, 0.3, 1.2) * (1.0 - smoothstep(0.65, 0.92, cellDist));
  float tileCov = mix(tileSoft, padFlat * 0.95, S);

  float a = clamp(max(lineCov, tileCov), 0.0, 1.0) * cellOn;
  float rimSoft = mix(1.0 - smoothstep(0.76, 0.96, max(abs(uv.x), abs(uv.y))), 1.0, S);
  a *= rimSoft;

  vec3 tileCol = mix(c0, c1, 0.35 * wBand);
  vec3 lineCol = mix(c1, c2, clamp(0.22 + 0.65 * wBand + 0.14 * (glowK - 1.0), 0.0, 1.0));
  vec3 rgb = mix(tileCol, lineCol, clamp(lineCov * 1.15, 0.0, 1.0));
  return vec4(rgb, a);
}`,
});

/**
 * Rising 2.5D cluster of hexagonal basalt columns arranged in 3 interlocking honeycomb depth rows.
 * mode = 0 draws the 3D faceted column bodies (c0 top/left, c1 shaded right facet, c2 bevel highlight).
 * mode = 1 draws the glowing interlocking seams with exact hidden-surface occlusion (c0 seam, c1 hot lock flash, c2 bloom tint).
 */
export const basaltHexWall = defineShape({
  name: 'firewall-basalt-wall',
  about:
    'Three interlocking rows of 2.5D hexagonal basalt columns rising from a courtyard grid and locking together with ' +
    'bright seams. mode 0 draws column bodies, mode 1 draws occluded interlocking seams.',
  params: {
    /** 0: column bodies, 1: interlocking seams. */
    mode: 0,
    /** Hex columns across the middle row (4..11). */
    cells: 7,
    /** Elapsed time in seconds since the wall started rising. */
    age: 0.4,
    /** Total seconds the rise-and-lock wave takes (inversely proportional to riseSpeed). */
    riseSpan: 0.56,
    /** End-of-effect retraction progress, 0..1. */
    retract: 0,
    /** Seam fade/thinning at shutdown, 0..1 (lags slightly behind column retract so seams stay lit longest). */
    seamRetract: 0,
    /** Seam thickness multiplier. */
    seam: 1,
    /** Glow and highlight intensity multiplier. */
    glow: 1,
    /** Standing seam pulse sweep position (-1..2; < -1 disables in reduced motion). */
    sweep: -2,
    /** 1 for flat/solid themes, 0 for soft themes. */
    solid: 0,
    /** Theme chunk multiplier for crisp lines in toon/pixel. */
    chunk: 1,
    /** 1 for reduced-motion calm stagger, 0 for normal wave stagger. */
    calm: 0,
  },
  thin: '',
  glsl: `
vec4 fwOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}

vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float isSeam = step(0.5, p_mode);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float cells = max(3.0, floor(p_cells + 0.5));
  float wallHalf = 0.80;
  float colW = (2.0 * wallHalf) / cells;
  // Foreshortened hexagonal cap half-height in uv.y, matched to quad aspect.
  float hh = clamp(0.22 * colW * max(ASPECT, 0.4), 0.044, 0.145);
  float yFloor = -0.45;
  float glowK = clamp(p_glow, 0.3, 2.2);
  float riseSpan = max(p_riseSpan, 0.08);
  float playTag = floor(PLAY * 97.0) * 0.13;

  // Parity shift so every integer cellCount is symmetric left-to-right.
  float midShift = mod(cells + 1.0, 2.0) * 0.5;
  float sideShift = 0.5 - midShift;

  vec4 acc = vec4(0.0);
  float outerD = 10.0;

  // Painter's order: back row (r = 2), middle row (r = 1), front row (r = 0).
  for (int idx = 0; idx < 3; idx++) {
    int r = 2 - idx;
    float shift = (r == 1) ? midShift : sideShift;
    float maxIdx = (r == 1) ? (cells - 1.0) * 0.5 : (cells - 2.0) * 0.5;
    float fx = uv.x / colW - shift;
    float col = floor(fx + 0.5);
    float dx = fx - col; // strictly in [-0.5, +0.5]
    float colPos = col + shift;

    if (abs(colPos) <= maxIdx + 0.05) {
      float xc = colPos * colW;
      float normX = clamp(abs(xc) / max(wallHalf, 1e-4), 0.0, 1.0);
      float hRnd = hash21(vec2(col + 19.3, float(r) * 11.7 + playTag));

      // Architectural basalt bastion silhouette: bold organ-pipe arch across 3 stepped depth tiers.
      float arch = 1.0 - 0.42 * normX * normX;
      float rowScale = (r == 2) ? 1.08 : ((r == 1) ? 0.76 : 0.44);
      float maxH = 1.06 * arch * rowScale * (0.84 + 0.28 * hRnd);

      // Push-up wave from centre outward with slight basalt irregularity (calmer in reduced motion).
      float stagger = mix(0.46 * normX + 0.10 * float(2 - r) * 0.5 + 0.14 * hRnd, 0.16 * normX, p_calm);
      float delay = stagger * riseSpan;
      float cDur = 0.42 * riseSpan;
      float uRise = clamp((p_age - delay) / max(cDur, 0.03), 0.0, 1.0);
      float easeRise = 1.0 - pow(1.0 - uRise, 3.0);

      // Clean retraction from outer edges inward at shutdown.
      float retParam = mix(p_retract, p_seamRetract, isSeam);
      float rDel = (1.0 - normX) * 0.26 + float(r) * 0.05;
      float uRet = clamp((retParam - rDel) / 0.62, 0.0, 1.0);
      float easeRet = uRet * uRet;

      // Track body height to occlude back-row seams accurately behind front columns.
      float uRetBody = clamp((p_retract - rDel) / 0.62, 0.0, 1.0);
      float bodyH = maxH * easeRise * (1.0 - uRetBody * uRetBody);
      float curH = maxH * easeRise * (1.0 - easeRet);

      float minH = max(0.014, 1.5 * px);
      if (curH > minH) {
        float yBase = yFloor + (float(r) - 1.0) * (1.48 * hh);
        float yTop = yBase + curH;

        // Exact 2.5D foreshortened hexagonal top cap SDF.
        float ly = (uv.y - yTop) / hh;
        float dCapNorm = max(abs(dx) * 2.0, abs(dx) + abs(ly)) - 1.0;
        float capUnit = min(0.5 * colW, hh);
        float dCap = dCapNorm * capUnit;

        // Faceted vertical prism shaft below the cap's front V-edge.
        float vOffset = hh * (1.0 - abs(dx));
        float yShaftTop = yTop - vOffset;
        float yShaftBot = yBase - vOffset;
        float dShaftX = (abs(dx) - 0.5) * colW;
        float dShaftY = max(uv.y - yShaftTop, yShaftBot - uv.y);
        float dShaft = max(dShaftX, dShaftY);
        float dCol = min(dCap, dShaft);

        // Lock-in flash when column snaps to full height, plus steady standing glow.
        float lockAge = p_age - (delay + cDur);
        float lockFlash = step(0.0, lockAge) * exp(-lockAge * 6.5) * (1.0 - smoothstep(0.0, 0.2, retParam));
        float locked = smoothstep(0.68, 1.0, uRise);
        float sweepWave = p_sweep > -1.2
          ? (1.0 - smoothstep(0.0, 0.30, abs(uv.x - p_sweep))) * locked * (1.0 - retParam)
          : 0.0;

        float colCov = fillw(dCol, 0.14);
        outerD = min(outerD, dCol);

        if (isSeam < 0.5) {
          // ---- MODE 0: 3D BASALT HEX COLUMN BODIES ----
          // Keep faces richly coloured & faceted so the glowing seams pop crisply without white-out.
          float capCov = fillw(dCap, 0.12);
          float hGrad = clamp((uv.y - yShaftBot) / max(curH, 0.05), 0.0, 1.0);
          float isRight = smoothstep(-0.025, 0.025, dx);

          // Left face: primary (c0) with subtle vertical cooling; Right face: secondary (c1) deeper basalt facet.
          float depthShade = float(r) * 0.10;
          vec3 leftFace = mix(c0, c1, clamp(0.18 + depthShade - 0.14 * hGrad, 0.0, 0.65));
          vec3 rightFace = mix(c1, c0, clamp(0.12 * hGrad + 0.04 * glowK - depthShade * 0.4, 0.0, 0.45));
          vec3 shaftCol = mix(leftFace, rightFace, isRight);

          // Crisp vertical front bevel highlight + brief lock sheen (restrained so faces never blow out white).
          float ridge = 1.0 - smoothstep(0.0, 0.14, abs(dx));
          float lift = (0.08 + 0.10 * glowK) * (1.0 - 0.45 * S);
          shaftCol = mix(shaftCol, c2, clamp(ridge * 0.16 * glowK + hGrad * lift * 0.3 + lockFlash * 0.22, 0.0, 0.62));

          // Hexagonal top cap: crisp primary catching top light, flashing toward c2 on lock and sweep.
          float capEdge = smoothstep(-0.60, 0.0, dCapNorm);
          vec3 capCol = mix(c0, c2, clamp(0.14 + 0.16 * glowK * capEdge + 0.28 * lockFlash + 0.20 * sweepWave, 0.0, 0.72));

          vec3 colRgb = mix(shaftCol, capCol, capCov);
          float baseFade = mix(0.74 + 0.24 * hGrad, 1.0, S);
          float bodyA = colCov * baseFade;
          float capHalo = (1.0 - S) * EDGE * 0.14 * glowK * halo(max(dCol, 0.0), 0.035);
          float layerA = clamp(max(bodyA, capHalo), 0.0, 1.0);
          acc = fwOver(vec4(colRgb, layerA), acc);
        } else {
          // ---- MODE 1: INTERLOCKING BRIGHT SEAMS (OCCLUDED BY FRONT COLUMNS) ----
          float occCov = (bodyH > minH) ? colCov : 0.0;
          acc.a *= (1.0 - occCov * 0.96);

          // Seam thickness scales with p_seam, chunk, and thins cleanly away during shutdown.
          // On flat themes keep seams crisp and full-weight until late retraction, then snap off cleanly without hairlines.
          float shutThin = mix(1.0 - smoothstep(0.42, 0.96, uRet), step(uRet, 0.78), S);
          float sw = (0.0095 + 0.0032 * glowK) * p_seam * p_chunk * (0.74 + 0.26 * locked + 0.34 * lockFlash) * shutThin;
          float swSolid = max(sw, max(0.88 * px, 1.05 * PIXEL));
          float seamAlive = step(mix(0.001, 0.65 * px, S), sw) * step(0.02, shutThin);

          // 1. Hex top-cap perimeter seam (all 6 sides of the locking hexagon).
          float dRim = abs(dCap);
          // 2. Vertical neighbour interlock seams along |dx| = 0.5, bounded to shaft height.
          float dJointX = abs(abs(dx) - 0.5) * colW;
          float dJoint = max(dJointX, max(uv.y - (yShaftTop + 0.14 * hh), yShaftBot - uv.y));
          // 3. Central front bevel seam & base courtyard weld (slightly finer).
          float dRidge = max(abs(dx) * colW, max(uv.y - yShaftTop, yShaftBot - uv.y));
          float dWeld = max(abs(uv.y - yShaftBot), (abs(dx) - 0.5) * colW);

          float dMain = min(dRim, dJoint);
          float dSub = min(dRidge, dWeld);

          // Tight, jewel-sharp glowing seam halo on soft themes; bold solid seam lines on flat/pixel themes.
          float mainSoft = max(stroke(dMain, sw), EDGE * 0.78 * glowK * halo(max(dMain, 0.0), sw * 2.3 + 0.009));
          float mainFlat = (PIXEL > 0.0
            ? stroke(dMain, swSolid)
            : 1.0 - smoothstep(swSolid - px * 0.55, swSolid + px * 0.55, dMain));
          float mainCov = mix(mainSoft, mainFlat, S) * seamAlive;

          float subSw = sw * 0.58;
          float subSoft = max(stroke(dSub, subSw), EDGE * 0.36 * glowK * halo(max(dSub, 0.0), subSw * 1.9 + 0.006)) * 0.56;
          float subFlat = (PIXEL > 0.0
            ? 0.0
            : 1.0 - smoothstep(swSolid * 0.68 - px * 0.55, swSolid * 0.68 + px * 0.55, dSub)) * step(0.75 * px, subSw);
          float subCov = mix(subSoft, subFlat, S) * seamAlive;

          // Steady bright seams once locked, flaring hot at lock and standing sweep.
          float litBoost = mix(0.45 + 0.52 * locked + 0.36 * lockFlash + 0.30 * sweepWave, 1.0, S);
          float seamA = clamp(max(mainCov, subCov) * litBoost, 0.0, 1.0);

          // Crisp hot core filament inside the accent seam, clearly visible on both dark and light backdrops.
          float coreLine = stroke(dMain, max(sw * 0.44, 0.48 * PIXEL)) * seamAlive;
          float hotMix = clamp(coreLine * (0.48 + 0.32 * locked) + 0.58 * lockFlash + 0.42 * sweepWave, 0.0, 1.0);
          vec3 seamCol = mix(mix(c2, c0, 0.80), c1, hotMix);
          seamCol = mix(c0, seamCol, clamp(mainCov * 1.1 + 0.25, 0.0, 1.0));

          acc = fwOver(vec4(seamCol, seamA), acc);
        }
      }
    }
  }

  // On outlined flat themes (toon), ink the outer bastion silhouette for columns (never thin seams).
  vec3 finalRgb = isSeam < 0.5 ? inked(acc.rgb, outerD * 1.35) : acc.rgb;
  return vec4(finalRgb, clamp(acc.a, 0.0, 1.0));
}`,
});
