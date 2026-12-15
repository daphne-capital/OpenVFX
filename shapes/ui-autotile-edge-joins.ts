// Custom shapes for ui.autotile-edge-joins:
// 1. autotileWallPair: two adjacent editor wall tiles whose shared inner seam dissolves into one unified border.
// 2. autotileStitchSeam: luminous stitch line and cross-stitch weld ticks zipping corner-to-corner and swelling.
// 3. autotileCornerCaps: crisp editor corner brackets and top/bottom seam junction caps locking the new contour.
import { defineShape } from '../core/define.ts';

/** Two adjacent autotile wall blocks that morph from separate squares into one merged 2x1 border shape. */
export const autotileWallPair = defineShape({
  name: 'autotile-wall-pair',
  about:
    'Two side-by-side level-editor wall tiles: the right tile snaps beside the left tile and their shared inner wall ' +
    'dissolves from top to bottom into one unified rounded border. c0 paints the wall border contour, c1 the masonry tile fill, c2 inner bevel accents.',
  params: {
    /** Stitch zip progress 0..1 from top corner to bottom corner. */
    zip: 0,
    /** Border merge & settle amount 0..1 (0 = two separate tiles, 1 = one seamless 2x1 wall block). */
    merge: 0,
    /** New right-hand tile snap-in scale/drop 0..1. */
    snap: 1,
    /** Corner bevel radius as fraction of tile half-height, 0.06..0.42. */
    bevel: 0.24,
    /** Border stroke scale from seamWidth, 0.45..1.85. */
    borderW: 1,
    /** Clean exit hollow-out and shrink 0..1 (1 = fully visible, 0 = gone). */
    vis: 1,
    /** 1 for flat styles (toon/pixel), 0 for soft styles. */
    solid: 0,
    /** Chunky line scale for hard-edged themes. */
    line: 1,
  },
  thin: '',
  glsl: `
float sdBoxTile(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  float vis = clamp(p_vis, 0.0, 1.0);
  float S = clamp(p_solid, 0.0, 1.0);
  if (vis <= (S > 0.5 ? 0.24 : 0.02)) return vec4(0.0);

  // Isotropic coordinates where 1 unit in x equals 1 unit in y, so tiles are exact 1:1 squares and bevels are circular.
  vec2 q = vec2(uv.x * ASPECT, uv.y);
  float zip = clamp(p_zip, 0.0, 1.0);
  float merge = clamp(p_merge, 0.0, 1.0);
  float snap = clamp(p_snap, 0.0, 1.0);

  float halfY = 0.6667;
  float tileHalfW = halfY;
  float halfX = halfY * 2.0;
  float r = clamp(p_bevel, 0.05, 0.44) * halfY;

  // Newly placed right tile drops down crisply into alignment beside the existing left tile.
  float rightOffset = (1.0 - snap) * 0.24;
  float rightScale = mix(0.82, 1.0, snap);

  // Separate tile SDFs (left = old tile, right = newly placed tile).
  vec2 pLeft = q - vec2(-tileHalfW, 0.0);
  vec2 pRight = (q - vec2(tileHalfW, rightOffset)) / max(rightScale, 0.1);
  float gap = mix(0.042, 0.0, merge);
  float dLeft = sdBoxTile(pLeft, vec2(tileHalfW - gap, halfY), r);
  float dRight = sdBoxTile(pRight, vec2(tileHalfW - gap, halfY), r) * rightScale;
  float dSeparate = min(dLeft, dRight);

  // Unified merged 2x1 wall tile SDF.
  float dMerged = sdBoxTile(q, vec2(halfX, halfY), r);

  // Local top-to-bottom blend driven by the moving stitch front so the inner wall dissolves right as the stitch passes.
  float seamY = mix(halfY + 0.10, -halfY - 0.10, zip);
  float passed = clamp((q.y - seamY) / 0.28, 0.0, 1.0);
  float localMerge = clamp(max(merge, passed * 0.92), 0.0, 1.0);
  float dTile = mix(dSeparate, dMerged, localMerge);

  // Uniform outer wall border stroke (shrinks cleanly to 0 at end of play).
  float borderVis = clamp(vis / 0.62, 0.0, 1.0);
  float bw = max(0.068 * p_line * (0.72 + 0.28 * p_borderW) * borderVis, PIXEL * 1.15);
  float dBorder = abs(dTile + bw * 0.55) - bw * 0.55;

  // Geometric centre-outward hollow-out during exit so flat themes NEVER fade into a translucent grey/beige ghost!
  float hollow = clamp((1.0 - vis) / 0.52, 0.0, 1.0);
  float dCut = hollow > 0.01
    ? sdBoxTile(q, vec2(halfX, halfY) * (hollow * 0.96), r * hollow)
    : 1.0;
  float dFillGeom = hollow > 0.01 ? max(dTile, -dCut) : dTile;
  float fillAlive = hollow >= 0.96 ? 0.0 : 1.0;

  // Inner recessed wall bevel cavity and masonry course groove.
  float inset = bw * 1.35 + 0.042;
  float dInner = dTile + inset;
  float dBevelRing = abs(dInner + 0.020) - max(0.022 * p_line * borderVis, PIXEL * 0.80);
  float dCourse = max(abs(q.y) - max(0.018 * p_line * borderVis, PIXEL * 0.72), dInner + 0.035);

  // Subtle vertical tile-grid tick marks centred on each tile's top and bottom face.
  float dTileTickX = abs(abs(q.x) - tileHalfW) - max(0.018 * p_line * borderVis, PIXEL * 0.72);
  float dTileTickY = abs(q.y) - (halfY - bw * 1.9);
  float dTick = max(max(dTileTickX, -dTileTickY), dTile + 0.015);

  float mFill = fillw(dFillGeom, 0.14) * fillAlive;
  float mInner = fillw(max(dInner, hollow > 0.01 ? -dCut : -1.0), 0.12) * fillAlive;
  float mBorder = fillw(dBorder, 0.08);
  float mBevel = fillw(dBevelRing, 0.07) * mFill;
  float mCourse = fillw(dCourse, 0.07) * mInner;
  float mTick = fillw(dTick, 0.065) * mFill;

  vec3 col = c1;
  float alpha = 0.0;

  // Recessed tile interior fill: crisp 100% solid in flat themes, clean translucent masonry in soft themes.
  if (mFill > 0.001) {
    float fillA = mFill * (S > 0.5 ? 1.0 : 0.76);
    col = c1;
    alpha = max(alpha, fillA);
  }

  if (mCourse > 0.001) {
    col = mix(col, c2, mCourse * (S > 0.5 ? 0.85 : 0.55));
    alpha = max(alpha, mCourse * (S > 0.5 ? 1.0 : 0.85));
  }

  if (mBevel > 0.001) {
    col = mix(col, c2, mBevel * (S > 0.5 ? 1.0 : 0.88));
    alpha = max(alpha, mBevel * (S > 0.5 ? 1.0 : 0.92));
  }

  if (mTick > 0.001) {
    col = mix(col, c2, mTick);
    alpha = max(alpha, mTick);
  }

  // Bold unified outer wall border in c0 primary.
  if (mBorder > 0.001) {
    col = mix(col, c0, mBorder);
    alpha = max(alpha, mBorder);
  }

  // Soft-theme outer contour halo hugs ONLY the tile border (keeps exterior spotless).
  float rimGlow = (1.0 - S) * EDGE * 0.34 * halo(max(dBorder, 0.0), 0.095) * borderVis;
  if (rimGlow > alpha) {
    col = c0;
    alpha = rimGlow;
  }

  // Theme ink outline on tile silhouette and outer border (scaled as bw thins so the receding border keeps its colour).
  float inkGeom = fillAlive > 0.5 ? min(dFillGeom, dBorder) : dBorder * max(1.0, 0.095 / max(bw, 0.01));
  col = inked(col, inkGeom);

  return vec4(col, clamp(alpha, 0.0, 1.0));
}
`,
});

/** Luminous stitch seam line with cross-stitch weld rungs that zips down x=0, swells, then settles cleanly. */
export const autotileStitchSeam = defineShape({
  name: 'autotile-stitch-seam',
  about:
    'A line of light stitching from top corner to bottom corner along the shared vertical tile edge, thickening into ' +
    'a weld pulse with cross-stitch bars before settling into the merged border. c0 seam body, c1 cross-stitch glow, c2 bright spine.',
  params: {
    /** Stitch zip progress from top (+halfY) to bottom (-halfY), 0..1. */
    zip: 1,
    /** Thickening swell factor during weld, 0..1. */
    swell: 0.5,
    /** Width multiplier from seamWidth, 0.45..1.85. */
    seamW: 1,
    /** Glow & cross-stitch reach from stitchGlow, 0.35..1.85. */
    glowAmt: 1,
    /** Number of cross-stitch weld rungs along the seam, 2..9. */
    stitches: 5,
    /** Settled shrink factor 0..1 (1 = active seam, 0 = tucked into borders). */
    vis: 1,
    /** 1 for flat styles, 0 for soft styles. */
    solid: 0,
    /** Chunky line scale. */
    line: 1,
  },
  thin: '',
  glsl: `
float sdSegBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  float vis = clamp(p_vis, 0.0, 1.0);
  float S = clamp(p_solid, 0.0, 1.0);
  if (vis <= (S > 0.5 ? 0.24 : 0.02)) return vec4(0.0);

  float zip = clamp(p_zip, 0.0, 1.0);
  if (zip <= 0.01) return vec4(0.0);

  vec2 q = vec2(uv.x * ASPECT, uv.y);
  float halfY = 0.6667;
  float yTop = halfY;
  float yBot = mix(yTop, -halfY, zip);
  float segH = max(0.012, (yTop - yBot) * 0.5);
  float yMid = 0.5 * (yTop + yBot);

  float swell = clamp(p_swell, 0.0, 1.0);
  float glowAmt = clamp(p_glowAmt, 0.30, 1.90);
  float baseHalfW = (0.036 + 0.068 * swell) * clamp(p_seamW, 0.4, 2.0) * p_line * vis;
  float lineHalfW = max(baseHalfW, PIXEL * 1.0);

  // Subtle bulge in the middle of the weld before settling into the border.
  float yNorm = clamp((q.y - yBot) / max(yTop - yBot, 0.02), 0.0, 1.0);
  float bulge = 0.72 + 0.28 * sin(yNorm * 3.14159265);
  float wLocal = lineHalfW * mix(1.0, bulge, swell);

  float dMain = sdSegBox(vec2(q.x, q.y - yMid), vec2(wLocal, segH), min(wLocal, 0.04));

  // Hot inner spine inside the seam.
  float spineW = max(wLocal * 0.44, PIXEL * 0.65);
  float dSpine = sdSegBox(vec2(q.x, q.y - yMid), vec2(spineW, max(0.006, segH - 0.025)), spineW * 0.5);

  // Cross-stitch horizontal weld rungs spaced evenly along the shared edge, bold enough to read in toon & pixel!
  float count = max(2.0, floor(p_stitches + 0.5));
  float span = halfY * 1.66;
  float stepY = span / count;
  float gy = (halfY * 0.83 - q.y) / stepY;
  float idx = clamp(floor(gy), 0.0, count - 1.0);
  float rungY = halfY * 0.83 - (idx + 0.5) * stepY;

  float rungPass = clamp((rungY - yBot) / 0.14, 0.0, 1.0);
  float rungLen = (0.14 + 0.13 * swell) * (0.65 + 0.42 * glowAmt) * vis * rungPass;
  float rungThk = max(0.030 * p_line * (0.78 + 0.26 * p_seamW) * vis * rungPass, PIXEL * 0.90);
  float dRung = rungPass > 0.05
    ? sdSegBox(vec2(q.x, q.y - rungY), vec2(rungLen, rungThk), min(rungThk * 0.75, 0.022))
    : 1.0;

  // Top & bottom junction lock bridges that stay bright longest as the seam settles into the new border.
  float bridgeW = (0.22 + 0.12 * glowAmt) * vis;
  float bridgeH = max(0.046 * p_line * (0.72 + 0.28 * p_seamW) * vis, PIXEL * 1.05);
  float dTopBridge = sdSegBox(vec2(q.x, q.y - halfY), vec2(bridgeW, bridgeH), bridgeH * 0.45);
  float botReady = clamp((zip - 0.86) / 0.14, 0.0, 1.0);
  float dBotBridge = botReady > 0.02
    ? sdSegBox(vec2(q.x, q.y + halfY), vec2(bridgeW * botReady, bridgeH * botReady), bridgeH * 0.45 * botReady)
    : 1.0;
  float dBridges = min(dTopBridge, dBotBridge);

  float mMain = fillw(dMain, 0.08);
  float mSpine = fillw(dSpine, 0.06);
  float mRung = fillw(dRung, 0.07);
  float mBridge = fillw(dBridges, 0.08);

  vec3 col = c0;
  float alpha = 0.0;

  if (mRung > 0.001) {
    col = c1;
    alpha = max(alpha, mRung);
  }
  if (mMain > 0.001) {
    col = mix(col, c0, mMain);
    alpha = max(alpha, mMain);
  }
  if (mBridge > 0.001) {
    col = mix(col, c1, mBridge);
    alpha = max(alpha, mBridge);
  }
  if (mSpine > 0.001) {
    col = mix(col, c2, mSpine);
    alpha = max(alpha, mSpine);
  }

  float dAll = min(min(dMain, dRung), dBridges);
  float haloR = 0.08 + 0.085 * glowAmt * (0.4 + 0.6 * swell);
  float seamGlow = (1.0 - S) * EDGE * clamp(0.36 * glowAmt, 0.14, 0.72) * halo(max(dAll, 0.0), haloR) * vis;
  if (seamGlow > alpha) {
    col = mix(c0, c1, 0.45);
    alpha = seamGlow;
  }

  // Scale rung distance into inked() so thin cross-stitch bars keep bright c1 colour inside a crisp hairline outline.
  float rungInkD = dRung * max(1.0, 0.08 / max(rungThk, 0.01));
  float seamInkD = min(min(dMain, dBridges), rungInkD);
  col = inked(col, seamInkD);
  return vec4(col, clamp(alpha, 0.0, 1.0));
}
`,
});

/** Crisp autotile corner brackets and seam junction caps locking onto the unified 2x1 border. */
export const autotileCornerCaps = defineShape({
  name: 'autotile-corner-caps',
  about:
    'Editor corner cap brackets at the four outer corners and diamond join nodes at the top and bottom of the shared seam. ' +
    'c0 paints the cap brackets, c1 the outer highlight edge, c2 the inner corner socket.',
  params: {
    /** Outer corner bracket pop-in & settle scale, 0..1. */
    outerPop: 1,
    /** Bottom junction lock progress (0 until stitch reaches bottom corner, then 1). */
    botLock: 0,
    /** Size scale from stitchGlow, 0.35..1.85. */
    capScale: 1,
    /** Corner bevel radius matching autotileWallPair, 0.06..0.42. */
    bevel: 0.24,
    /** 1 for flat styles, 0 for soft styles. */
    solid: 0,
    /** Line thickness multiplier. */
    line: 1,
  },
  thin: '',
  glsl: `
float sdCapBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  float pop = clamp(p_outerPop, 0.0, 1.0);
  float S = clamp(p_solid, 0.0, 1.0);
  if (pop <= (S > 0.5 ? 0.26 : 0.02)) return vec4(0.0);

  vec2 q = vec2(uv.x * ASPECT, uv.y);
  float halfY = 0.6667;
  float halfX = halfY * 2.0;
  float cs = (0.74 + 0.32 * clamp(p_capScale, 0.3, 1.9)) * pop;

  // Four symmetric outer L-brackets hugging the 4 corners of the merged 2x1 wall tile with equal X/Y arm thickness.
  vec2 ap = abs(q);
  float push = (1.0 - pop) * 0.09;
  vec2 cp = ap - vec2(halfX + push, halfY + push);
  float armL = 0.24 * cs;
  float armT = max(0.048 * p_line * cs, PIXEL * 1.05);

  float dArmH = sdCapBox(cp - vec2(-armL * 0.5, 0.0), vec2(armL * 0.5, armT), armT * 0.35);
  float dArmV = sdCapBox(cp - vec2(0.0, -armL * 0.5), vec2(armT, armL * 0.5), armT * 0.35);
  float dOuterBracket = min(dArmH, dArmV);

  // Two symmetric diamond seam-junction caps locking onto (0, +halfY) and (0, -halfY).
  float nodeR = max(0.105 * p_line * cs, PIXEL * 1.25);
  vec2 topP = q - vec2(0.0, halfY);
  float dTopNode = (abs(topP.x) + abs(topP.y)) * 0.7071 - nodeR;

  float botScale = clamp(p_botLock, 0.0, 1.0) * cs;
  vec2 botP = q - vec2(0.0, -halfY);
  float botR = max(0.105 * p_line * botScale, PIXEL * 1.25 * step(0.2, botScale));
  float dBotNode = botScale > 0.04 ? (abs(botP.x) + abs(botP.y)) * 0.7071 - botR : 1.0;

  float dNodes = min(dTopNode, dBotNode);
  float dAll = min(dOuterBracket, dNodes);

  // Inner cutout pip inside the seam junction diamonds for c2 contrast.
  float dInnerTop = (abs(topP.x) + abs(topP.y)) * 0.7071 - nodeR * 0.44;
  float dInnerBot = botScale > 0.04 ? (abs(botP.x) + abs(botP.y)) * 0.7071 - botR * 0.44 : 1.0;
  float dInner = min(dInnerTop, dInnerBot);

  float mBracket = fillw(dOuterBracket, 0.075);
  float mNode = fillw(dNodes, 0.08);
  float mInner = fillw(dInner, 0.065);

  vec3 col = c0;
  float alpha = 0.0;

  if (mBracket > 0.001) {
    col = c0;
    alpha = max(alpha, mBracket);
  }
  if (mNode > 0.001) {
    col = mix(col, c1, mNode);
    alpha = max(alpha, mNode);
  }
  if (mInner > 0.001) {
    col = mix(col, c2, mInner);
    alpha = max(alpha, mInner);
  }

  float capGlow = (1.0 - S) * EDGE * 0.36 * halo(max(dAll, 0.0), 0.085) * pop;
  if (capGlow > alpha) {
    col = c0;
    alpha = capGlow;
  }

  col = inked(col, dAll);
  return vec4(col, clamp(alpha, 0.0, 1.0));
}
`,
});
