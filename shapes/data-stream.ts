// Procedural falling columns of cyber glyphs for data streams and hacking terminals.
// Loops seamlessly over U in 0..1 when `speed` and `flick` are whole numbers; reads PLAY (never SEED or T).
// Columns can be partitioned into disjoint lane slices (`laneMin`..`laneMax`) so background, foreground and accent
// parts sit in clean, non-overlapping vertical channels while remaining independently restylable.
// In flat themes (`solid >= 0.5`), tail fade and closing wipe shrink glyphs at full alpha so toon shows no grey
// ghosts and pixel shows no checkerboard dither.
import { defineShape } from '../core/define.ts';

export const dataGlyphs = defineShape({
  name: 'data-glyphs',
  about: 'Ordered columns of falling digital glyphs with bright heads, fading tails, periodic character flicks and column pauses.',
  params: {
    /** Number of columns across the quad. */
    cols: 12,
    /** Number of glyph rows down the quad. */
    rows: 16,
    /** Share of columns in this slice that are active, 0..1. */
    density: 0.78,
    /** Whole-cycle fall speed multiplier per loop period. */
    speed: 2,
    /** Tail length as a share of the quad height, 0.1..0.95. */
    tail: 0.58,
    /** Character changes per loop period (whole number; 0 holds glyphs still). */
    flick: 6,
    /** Pause-and-restart strength on a subset of columns, 0..1. */
    pause: 0.85,
    /** Disjoint column lane slice minimum (0..1) so layered parts never collide horizontally. */
    laneMin: 0,
    /** Disjoint column lane slice maximum (0..1). */
    laneMax: 1,
    /** Glyph scale inside its cell (0.5..1.05): smaller for background depth columns. */
    glyphScale: 0.96,
    /** 1 for flat themes (shrinks glyphs at solid alpha), 0 for soft themes (smooth alpha fade and head bloom). */
    solid: 0,
    /** Standing strength 1, animated to 0 during close to shrink/drain glyphs cleanly on stop(). */
    wipe: 1,
  },
  glsl: `float dgBox(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return max(d.x, d.y);
}

// Structured 7-stroke cyber character SDF inside local cell coords q in -1..1.
float dgGlyph(vec2 q, float id, float st) {
  float k = floor(mod(id, 16.0));
  float hTop = step(0.45, fract(sin(k * 12.9898 + 1.1) * 43758.5453));
  float hMid = step(0.48, fract(sin(k * 78.233 + 2.3) * 43758.5453));
  float hBot = step(0.52, fract(sin(k * 39.425 + 3.7) * 43758.5453));
  float vLeft = step(0.55, fract(sin(k * 93.117 + 4.9) * 43758.5453));
  float vRight = step(0.50, fract(sin(k * 27.619 + 5.3) * 43758.5453));
  float vMid = step(0.62, fract(sin(k * 61.841 + 6.1) * 43758.5453));
  float diag = step(0.70, fract(sin(k * 45.332 + 7.4) * 43758.5453));

  float hasH = clamp(hTop + hMid + hBot, 0.0, 1.0);
  hTop = max(hTop, 1.0 - hasH);
  float hasV = clamp(vLeft + vRight + vMid, 0.0, 1.0);
  vRight = max(vRight, 1.0 - hasV);

  float d = 10.0;
  float dTop = dgBox(q - vec2(0.0, 0.48), vec2(0.44, st));
  float dMid = dgBox(q - vec2(0.0, 0.00), vec2(0.40, st));
  float dBot = dgBox(q - vec2(0.0, -0.48), vec2(0.44, st));
  float dLeft = dgBox(q - vec2(-0.36, 0.08), vec2(st, 0.46));
  float dRight = dgBox(q - vec2(0.36, -0.04), vec2(st, 0.54));
  float dVert = dgBox(q, vec2(st, 0.56));
  float dDiag = max(abs(q.x * 0.72 + q.y * 0.52) - st * 1.1, dgBox(q, vec2(0.44, 0.52)));

  d = min(d, mix(10.0, dTop, hTop));
  d = min(d, mix(10.0, dMid, hMid));
  d = min(d, mix(10.0, dBot, hBot));
  d = min(d, mix(10.0, dLeft, vLeft));
  d = min(d, mix(10.0, dRight, vRight));
  d = min(d, mix(10.0, dVert, vMid));
  d = min(d, mix(10.0, dDiag, diag));
  return d;
}

vec4 shape(vec2 uv) {
  float cols = max(3.0, floor(p_cols + 0.5));
  float rows = max(4.0, floor(p_rows + 0.5));
  float wipe = clamp(p_wipe, 0.0, 1.0);
  if (wipe <= 0.005) return vec4(c0, 0.0);

  // Keep glyph area cleanly inside the quad so glow never clips on quad edges.
  vec2 inner = uv / 0.90;
  if (abs(inner.x) > 1.0 || abs(inner.y) > 1.0) return vec4(c0, 0.0);

  vec2 grid = (inner * 0.5 + 0.5) * vec2(cols, rows);
  float col = floor(grid.x);
  float row = floor(grid.y);
  vec2 fuv = fract(grid) * 2.0 - 1.0;

  // Deterministic modulo-4 lane assignment shared across parts so backStream, columns and accents occupy disjoint
  // columns and every part is guaranteed at least one column even at the narrowest grid or lowest density.
  float playTag = floor(PLAY * 89.0);
  float colKey = mod(col + 13.0, 97.0);
  float lane = (mod(col + floor(PLAY * 12.0), 4.0) + 0.5) * 0.25;
  if (lane < p_laneMin || lane >= p_laneMax) return vec4(c0, 0.0);

  // Density filter inside this column's lane slice (keep the first cycle of 4 columns active so parts never go empty).
  float groupIdx = floor(col * 0.25);
  float colPresence = groupIdx < 0.5 ? 0.0 : hash21(vec2(colKey, playTag + 1.5));
  if (colPresence > p_density) return vec4(c0, 0.0);

  // Per-column whole-number fall speed (mix of odd and even cycles per 3 s loop) so columns travel at distinct speeds
  // and never all synchronize at half-period, while still wrapping identically at U=0 and U=1.
  float spdRand = hash21(vec2(colKey, playTag + 2.5));
  float baseSpd = floor(p_speed + 0.5);
  float colCycles = baseSpd > 0.5 ? baseSpd + floor(spdRand * 2.99) : 0.0;
  float colOffset = hash21(vec2(colKey, playTag + 3.5));

  // About 30% of columns pause smoothly mid-fall and restart, remaining 100% periodic.
  float pauseFlag = step(0.68, hash21(vec2(colKey, playTag + 4.5))) * clamp(p_pause, 0.0, 1.0);
  float pauseShift = hash21(vec2(colKey, playTag + 5.5));
  float phaseRaw = U * colCycles + colOffset;
  float phaseFlow = phaseRaw - pauseFlag * (0.92 / 6.2831853) * sin(6.2831853 * (phaseRaw - pauseShift));

  // Distance behind the falling column head (0 at head, increasing upward along the trailing tail).
  float ahead = fract((row + 0.5) / rows + phaseFlow);
  float tailLen = clamp(p_tail * (0.72 + 0.44 * hash21(vec2(colKey, playTag + 6.5))), 0.14, 0.94);
  if (ahead > tailLen) return vec4(c0, 0.0);

  float rowStep = 1.0 / rows;
  float isHead = 1.0 - smoothstep(rowStep * 0.65, rowStep * 1.35, ahead);
  float tailNorm = clamp(ahead / max(tailLen, 0.05), 0.0, 1.0);
  float strength = (1.0 - tailNorm) * (1.0 - 0.3 * tailNorm);

  // Top-to-bottom drain factor during close: rows near the top vanish first while lower rows finish draining.
  float rowNorm = (row + 0.5) / rows;
  float localWipe = clamp((wipe * 1.45) - rowNorm * 0.45, 0.0, 1.0);
  if (localWipe <= 0.01) return vec4(c0, 0.0);

  // Periodic character flicking as glyphs fall (integer ticks per loop keeps seamlessness).
  float cellRand = hash21(vec2(colKey, mod(row + 29.0, 97.0) + playTag * 0.13));
  float flickN = floor(p_flick + 0.5);
  float tick = flickN > 0.5 ? floor(mod(U * flickN + cellRand * flickN, flickN)) : 0.0;
  float glyphId = floor(hash21(vec2(mod(col * 7.0 + tick * 3.0, 97.0), mod(row * 11.0 + playTag, 97.0))) * 16.0);

  float isFlat = step(0.5, p_solid);
  float baseScale = clamp(p_glyphScale, 0.45, 1.05);
  float gScale = mix(
    baseScale * mix(0.84, 1.0, strength) * clamp(localWipe * 1.2, 0.0, 1.0),
    baseScale * clamp((0.36 + 0.84 * strength) * localWipe, 0.0, 1.0),
    isFlat
  );
  if (isFlat > 0.5 && gScale < 0.34) return vec4(c0, 0.0);

  vec2 q = fuv / max(gScale, 0.08);
  float pxCell = PIXEL * max(cols, rows) * 0.65;
  float st = max(0.165, pxCell * 0.95);
  float d = dgGlyph(q, glyphId, st);

  float covSoft = fillw(d * 0.38, 0.22);
  float covFlat = step(d, 0.0);
  float glyphCov = mix(covSoft, covFlat, isFlat);

  // Crisp bright halo around each column's leading glyph in soft themes, feathered inside the cell so no tile seam shows.
  float cellFeather = 1.0 - smoothstep(0.55, 0.98, length(fuv));
  float headHalo = (1.0 - isFlat) * EDGE * 0.72 * isHead * halo(max(d, 0.0), 0.34) * cellFeather * localWipe;
  float borderFade = mix(
    (1.0 - smoothstep(0.86, 0.99, abs(inner.x))) * (1.0 - smoothstep(0.86, 0.99, abs(inner.y))),
    1.0,
    isFlat
  );

  float tailAlpha = mix(clamp(strength * 1.48, 0.0, 1.0), 1.0, isHead);
  float aSoft = max(glyphCov * tailAlpha * localWipe, headHalo) * borderFade;
  float aFlat = covFlat;
  float alpha = mix(aSoft, aFlat, isFlat);
  if (alpha <= 0.004) return vec4(c0, 0.0);

  vec3 tailRgb = mix(c0, c1, smoothstep(0.2, 0.95, tailNorm));
  vec3 rgb = mix(tailRgb, c2, isHead);
  vec3 outRgb = isFlat > 0.5 ? inked(rgb, d * 1.6) : rgb;
  return vec4(outRgb, alpha);
}`,
});
