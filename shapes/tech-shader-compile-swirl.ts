// Custom shapes for tech.shader-compile-swirl: the outer rotating turnstile bezel frame and the N x N permutation
// tile grid where each tile carries a distinct ring pattern, spins up, and locks into its square seamlessly.
// All GLSL ES 3.00 and WGSL-portable. Every animated term reads U (0..1 per loop period) with integer cycles.
import { defineShape } from '../core/define.ts';

/**
 * Outer turnstile bezel & octagonal shader-compile chassis framing the permutation tile matrix:
 * slowly rotating outer calibration ring with recessed octagonal backplate, radial alignment ticks,
 * and four bold accent corner lock brackets.
 * c0: recessed chassis & outer ring track (secondary), c1: calibrated bezel arcs & inner frame (primary), c2: lock ticks & corner brackets (accent).
 */
export const compileTurnstileFrame = defineShape({
  name: 'compile-turnstile-frame',
  about: 'An octagonal shader-compile turnstile bezel with rotating calibration ticks and corner lock brackets.',
  params: {
    /** Outer radius of the turnstile ring in uv (0..0.9). */
    radius: 0.8,
    /** Integer rotations per loop period (0 for reduced motion). */
    turns: 1,
    /** Active sweep wave position (0..1 per period). */
    sweep: 0,
    /** Close scale multiplier (1 normal, 0 closed cleanly). */
    close: 1,
    /** 1 for flat/solid themes, 0 for soft themes. */
    solid: 0,
  },
  thin: '',
  glsl: `
float turnstileOct(vec2 p, float r) {
  vec2 q = abs(p);
  float boxD = max(q.x, q.y) - r;
  float diagD = (q.x + q.y) * 0.70710678 - r * 1.25;
  return max(boxD, diagD);
}
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float cl = clamp(p_close, 0.0, 1.0);
  if (cl <= 0.04) return vec4(0.0);

  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float R = p_radius * cl;
  if (R <= max(0.08, 1.0 * px)) return vec4(0.0);

  // Quarter-turn (90 deg) rotation per integer cycle matches 4-fold symmetry seamlessly.
  float spinAng = floor(p_turns + 0.5) * U * TURN * 0.25;
  vec2 ruv = rot2(spinAng) * uv;
  float r = length(uv);
  float ang = atan(ruv.y, ruv.x);

  // Roomy recessed octagonal backplate framing all N x N tiles even as corner tiles spin 45 deg.
  float plateR = R * 0.86;
  float dPlate = turnstileOct(uv, plateR);
  float plateBody = fill(dPlate);

  // Bold outer rotating calibration ring wide enough to hold saturated colour inside toon ink outlines.
  float ringR = R * 0.96;
  float ringW = max(0.058 * cl, 1.35 * PIXEL);
  float dRing = abs(r - ringR) - ringW * 0.5;
  float ringBody = fillw(dRing, 0.5);

  // 16 radial calibration ticks seated around the outer ring.
  float tickSector = fract((ang / TURN) * 16.0);
  float tickDist = abs(tickSector - 0.5) * (TURN * ringR / 16.0);
  float tickMask = step(tickDist, max(0.017, 0.8 * PIXEL)) * step(ringR - ringW * 0.95, r) * step(r, ringR + ringW * 0.95);

  // Four bold corner lock brackets framing the square lattice in vibrant c2 (accent).
  vec2 qp = abs(uv);
  float brkPos = R * 0.88;
  float brkLen = R * 0.3;
  float brkThick = max(0.064 * cl, 1.4 * PIXEL);
  float dH = max(abs(qp.y - brkPos) - brkThick * 0.5, abs(qp.x - (brkPos - brkLen * 0.5)) - brkLen * 0.5);
  float dV = max(abs(qp.x - brkPos) - brkThick * 0.5, abs(qp.y - (brkPos - brkLen * 0.5)) - brkLen * 0.5);
  float dBracket = min(dH, dV);
  float bracketBody = fillw(dBracket, 0.2);

  // Rotating bright calibration pulse arc sweeping round the outer ring once per period.
  float sweepAng = U * TURN + PLAY * TURN;
  float angDiff = cos(atan(uv.y, uv.x) - sweepAng);
  float sweepGlow = smoothstep(0.1, 0.92, angDiff);

  float dAll = min(min(dPlate, dRing), dBracket);
  float haloA = (1.0 - S) * EDGE * 0.4 * max(halo(max(dRing, 0.0), 0.1), halo(max(dBracket, 0.0), 0.08));

  // Crisp inner bevel border on the octagonal chassis.
  float bevel = stroke(dPlate + 0.025 * cl, max(0.013, 0.75 * PIXEL)) * plateBody;

  // Assemble colours cleanly using c0 (secondary chassis), c1 (primary bezel), c2 (accent brackets & sweep).
  vec3 col = mix(c0, c1, 0.08 + 0.12 * smoothstep(plateR * 0.45, plateR, r));
  col = mix(col, c1, bevel * 0.45);
  col = mix(col, mix(c1, c2, 0.42 + 0.56 * sweepGlow), ringBody);
  col = mix(col, c2, tickMask * 0.92);
  col = mix(col, c2, bracketBody);

  // Scale ink distance on thin outer brackets/ring so toon keeps a crisp thin line without swallowing their colour!
  float inkScale = max(1.0, 0.075 / max(ringW * 0.5, 1e-4));
  float inkD = min(dPlate, min(dRing, dBracket) * inkScale);

  float plateA = plateBody * mix(0.46, 0.96, S);
  float alpha = clamp(max(max(plateA, max(ringBody, bracketBody)), haloA), 0.0, 1.0);
  return vec4(inked(col, inkD), alpha);
}`,
});

/**
 * N x N permutation tile grid: each tile sits in its own socket, carries a distinct procedural ring pattern
 * (split ring, turbine triple-ring, keyway double-ring, crosshair quad-ring, eccentric ring, diamond-ring),
 * spins smoothly for an exact integer number of rotations during its staggered turnstile window, flashes crisp
 * c2/core as it locks into its square, and holds steady for `lockFrac` of the 2 s cycle.
 * c0: settled compiled ring glyph & tile rim (primary), c1: recessed tile backing plate (secondary), c2: spinning active glyph & lock flash (accent).
 */
export const permutationTileGrid = defineShape({
  name: 'permutation-tile-grid',
  about: 'An N x N lattice of small ring-patterned shader tiles that spin up in turn and lock seamlessly into their squares.',
  params: {
    /** Grid size N along each axis (2..5, rounded to a whole number; 4 = 16 tiles). */
    gridN: 4,
    /** Half-extent of the tile grid inside the quad in uv (0..0.85). */
    span: 0.6,
    /** Whole rotations each tile spins during its active compile window (1..4, rounded). */
    spinTurns: 2,
    /** Share of each loop period a tile stays locked steady (0.1..0.8). */
    lockFrac: 0.42,
    /** Line weight multiplier for the ring permutation glyphs (0.4..1.8). */
    detail: 1,
    /** 1 enables tile spinning; 0 holds calm pulse for reduced motion. */
    animate: 1,
    /** Close scale multiplier (1 normal, 0 closed cleanly). */
    close: 1,
    /** 1 for flat/solid themes, 0 for soft themes. */
    solid: 0,
    /** Specular boost on lock flash (1 normal, 0 pure c0/c2 on own-part recolour). */
    specBoost: 1,
  },
  thin: '',
  glsl: `
float tileBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float cl = clamp(p_close, 0.0, 1.0);
  if (cl <= 0.14) return vec4(0.0);

  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float span = p_span * cl;
  float N = clamp(floor(p_gridN + 0.5), 2.0, 5.0);
  float uvPerLocal = span / N;
  // Clean cutoff before tiles collapse into microscopic ink hashes during flat-theme release (still visible at 96px pixel).
  if (uvPerLocal <= max(0.036, 0.55 * px)) return vec4(0.0);

  vec2 gUv = (uv / max(span, 1e-4)) * 0.5 + 0.5;
  if (gUv.x < 0.0 || gUv.x > 1.0 || gUv.y < 0.0 || gUv.y > 1.0) return vec4(0.0);

  vec2 cellCoord = gUv * N;
  vec2 cellId = clamp(floor(cellCoord), vec2(0.0), vec2(N - 1.0));
  vec2 local = fract(cellCoord) * 2.0 - 1.0;

  float idx = cellId.y * N + cellId.x;
  float total = N * N;
  float seedHash = hash21(cellId + vec2(floor(PLAY * 37.0), floor(PLAY * 19.0)));

  // Spiral turnstile stagger around grid centre so tiles spin & lock in a sweeping wave!
  vec2 centeredId = cellId - vec2((N - 1.0) * 0.5);
  float cellAngle = atan(centeredId.y, centeredId.x) / TURN + 0.5;
  float cellRad = length(centeredId) / max(N * 0.72, 1.0);
  float phase = fract(cellAngle + cellRad * 0.35 + idx / (total * 3.0));

  float lockFrac = clamp(p_lockFrac, 0.1, 0.8);
  float spinDur = max(0.16, 1.0 - lockFrac);
  float tCycle = fract(U + phase);
  float isSpinning = step(tCycle, spinDur);
  float spinU = clamp(tCycle / spinDur, 0.0, 1.0);
  float spinEase = spinU * spinU * (3.0 - 2.0 * spinU);
  float spinDir = mod(cellId.x + cellId.y, 2.0) < 0.5 ? 1.0 : -1.0;
  float wholeTurns = max(1.0, floor(p_spinTurns + 0.5));
  float tileAngle = p_animate * isSpinning * spinDir * spinEase * wholeTurns * TURN;

  float lockAge = clamp((tCycle - spinDur) / max(0.08, lockFrac), 0.0, 1.0);
  float lockFlash = (1.0 - isSpinning) * exp(-lockAge * 4.8);
  float tileScale = mix(1.0 + 0.04 * lockFlash, 0.84 + 0.08 * cos(spinU * TURN), isSpinning * p_animate);

  vec2 rp = rot2(tileAngle) * (local / max(tileScale, 0.25));
  float cellHalf = 0.82;
  float dTile = tileBox(rp, vec2(cellHalf), 0.15);
  float dTileUv = dTile * uvPerLocal;

  float tileBody = fillw(dTileUv, 0.36);
  float tileHalo = (1.0 - S) * EDGE * 0.42 * halo(max(dTileUv, 0.0), 0.045 * cl);

  // Crisp tile border rim.
  float rimW = max(0.013, 0.8 * PIXEL);
  float tileRim = stroke(dTileUv + rimW * 0.85, rimW * 0.7) * tileBody;

  // Six distinct procedural ring permutation motifs across the lattice.
  float pr = length(rp);
  float pa = atan(rp.y, rp.x);
  float motif = mod(idx + floor(seedHash * 5.0), 6.0);
  float ringR = 0.45 + 0.07 * sin(idx * 1.9);
  float strokeW = (0.115 + 0.068 * clamp(p_detail, 0.3, 1.8)) * uvPerLocal;
  float minW = max(strokeW, 0.88 * PIXEL);

  float dMainRing = abs(pr - ringR) * uvPerLocal;
  float gapMask = 1.0;
  float innerGlyph = 0.0;
  if (motif < 0.5) {
    gapMask = step(0.28, abs(sin(pa)));
    innerGlyph = fillw((pr - 0.19) * uvPerLocal, 0.25);
  } else if (motif < 1.5) {
    gapMask = step(-0.15, cos(pa * 3.0));
    innerGlyph = stroke(abs(pr - 0.22) * uvPerLocal, minW * 0.78);
  } else if (motif < 2.5) {
    gapMask = step(-0.72, cos(pa - 0.6));
    innerGlyph = stroke(abs(pr - 0.22) * uvPerLocal, minW * 0.8);
  } else if (motif < 3.5) {
    gapMask = step(0.22, abs(sin(pa * 2.0)));
    float crossD = min(abs(rp.x), abs(rp.y));
    innerGlyph = stroke(crossD * uvPerLocal, minW * 0.72) * step(pr, ringR * 0.92);
  } else if (motif < 4.5) {
    float dEcc = abs(length(rp - vec2(0.11, 0.06)) - 0.23) * uvPerLocal;
    innerGlyph = stroke(dEcc, minW * 0.82);
  } else {
    float diamD = abs((abs(rp.x) + abs(rp.y)) * 0.7071 - 0.46) * uvPerLocal;
    dMainRing = min(dMainRing, diamD);
    innerGlyph = fillw((pr - 0.17) * uvPerLocal, 0.25);
  }

  float ringInk = stroke(dMainRing, minW * 0.88) * gapMask;
  float glyph = clamp(max(ringInk, innerGlyph), 0.0, 1.0) * tileBody;

  // High-contrast tile colouring:
  // - Settled locked tiles: crisp c0 (primary) body & ring pattern framed by recessed c1 (secondary).
  // - Spinning & freshly locked tiles: vibrant c2 (accent) face highlight, border & ring glyph so all three
  //   colour roles shine vividly across neon, toon and pixel on both dark and light backdrops!
  float activeAmt = max(isSpinning * (0.68 + 0.32 * sin(spinU * 3.14159265)), lockFlash);
  vec3 settledFace = mix(c1, c0, 0.54 * (1.0 - glyph * 0.75));
  vec3 activeFace = mix(c1, c2, 0.42 + 0.24 * lockFlash);
  vec3 faceCol = mix(settledFace, activeFace, clamp(activeAmt, 0.0, 1.0));
  vec3 lockedGlyphCol = mix(mix(c0, c2, 0.28), c2, S * 0.58);
  vec3 activeGlyphCol = mix(c2, mix(c2, vec3(1.0), 0.22 * p_specBoost), clamp(lockFlash * 0.8, 0.0, 1.0));
  vec3 glyphCol = mix(lockedGlyphCol, activeGlyphCol, clamp(activeAmt, 0.0, 1.0));

  vec3 tileCol = mix(faceCol, glyphCol, clamp(glyph * 0.96, 0.0, 1.0));
  tileCol = mix(tileCol, mix(c0, c2, clamp(activeAmt + 0.25, 0.0, 1.0)), tileRim * 0.85);

  // Scale ink outline width smoothly relative to tile size so tiles never turn into dark blobs at 5x5 or on close.
  float inkD = dTileUv * max(1.0, 0.095 / max(uvPerLocal * 0.5, 1e-4));
  float alpha = clamp(max(tileBody, tileHalo), 0.0, 1.0);
  return vec4(inked(tileCol, inkD), alpha);
}`,
});
