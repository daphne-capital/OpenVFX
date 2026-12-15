// Custom shapes for trail.scene-painter-flats:
// 1. painterLinenPanel: stretched theatre linen flat in a wooden stretcher frame taking a broad milky gesso sweep that dries matte and catches lamplight.
// 2. painterWideBrush: wide theatrical scene-painter sizing brush with wooden handle, riveted metal ferrule, and gesso-loaded bristles.
import { defineShape } from '../core/define.ts';

/** Stretched theatre linen panel in a timber frame receiving a wide glossy gesso sweep that dries to chalky matte. */
export const painterLinenPanel = defineShape({
  name: 'painter-linen-panel',
  about:
    'A stretched linen theatre flat in a mitered wooden stretcher frame: a broad milky band of hide size sweeps left to right, ' +
    'gleaming wet behind the brush before dulling to a chalky surface that catches studio lamplight. c0 gesso coat, c1 frame & raw linen, c2 wet sheen & lamplight.',
  params: {
    /** Left-to-right brush sweep progress across the linen panel, 0..1. */
    progress: 1,
    /** Drying transition from glossy wet (0) to chalky matte lamplight hold (1), 0..1. */
    dry: 0,
    /** Vertical breadth multiplier of the painted gesso band from sweepWidth, 0.45..1.65. */
    bandW: 1,
    /** Coat richness & bristle streak prominence from gessoThickness, 0.35..1.85. */
    thick: 1,
    /** Studio lamplight catch warmth from lampWarmth, 0.30..1.85. */
    lamp: 1,
    /** Clean end-of-effect geometric retract 0..1 (1 = full panel, 0 = tucked cleanly away). */
    vis: 1,
    /** 1 for flat themes (toon/pixel), 0 for soft themes. */
    solid: 0,
    /** Chunky line scale. */
    line: 1,
  },
  thin: '',
  glsl: `
float sdBoxFlat(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  float vis = clamp(p_vis, 0.0, 1.0);
  float S = clamp(p_solid, 0.0, 1.0);
  if (vis <= (S > 0.5 ? 0.24 : 0.02)) return vec4(0.0);

  vec2 q = vec2(uv.x * ASPECT, uv.y);
  float prog = clamp(p_progress, 0.0, 1.0);
  float dry = clamp(p_dry, 0.0, 1.0);
  float bandW = clamp(p_bandW, 0.45, 1.65);
  float thick = clamp(p_thick, 0.35, 1.85);
  float lamp = clamp(p_lamp, 0.30, 1.85);

  // Stretched theatre flat centered in isotropic space, with clean vertical-and-horizontal retract at exit.
  float halfY = 0.72 * (0.35 + 0.65 * vis);
  float halfX = (ASPECT * 0.86) * (0.35 + 0.65 * vis);
  float frameT = max(0.088 * p_line * (0.55 + 0.45 * vis), PIXEL * 1.15);

  float dOuter = sdBoxFlat(q, vec2(halfX, halfY), 0.045 * vis);
  float dCanvas = sdBoxFlat(q, vec2(max(0.04, halfX - frameT), max(0.04, halfY - frameT)), 0.02);

  // Mitered corner gusset joints on the wooden stretcher frame (classic theatre flat carpentry detail).
  vec2 cornerP = abs(q) - vec2(halfX - frameT * 0.5, halfY - frameT * 0.5);
  float dMiter = abs(cornerP.x - cornerP.y) - max(0.016 * p_line * vis, PIXEL * 0.65);

  // Subtle raw woven linen warp/weft grain inside the unprimed canvas.
  float weaveX = 0.5 + 0.5 * sin(q.x * 26.0 + PLAY * 6.2831853);
  float weaveY = 0.5 + 0.5 * sin(q.y * 26.0);
  float weave = 0.5 * (weaveX + weaveY);

  // Broad milky gesso band dragged from left frame edge (-innerX) to frontX.
  float innerX = max(0.05, halfX - frameT * 0.92);
  float innerY = max(0.05, halfY - frameT * 0.92);
  float frontX = mix(-innerX, innerX, prog);

  // Gentle organic bristle scallop along the top and bottom edges of the dragged paint band.
  float bandHalfH = min(innerY * 0.96, innerY * (0.34 + 0.34 * bandW));
  float edgeRipple = 0.022 * sin(q.x * 9.5 + PLAY * 6.2831853) * (0.6 + 0.4 * thick);
  float bandLen = max(0.005, (frontX - (-innerX)) * 0.5);
  float bandCx = 0.5 * (-innerX + frontX);
  float dBand = prog > 0.01
    ? max(sdBoxFlat(vec2(q.x - bandCx, q.y - edgeRipple), vec2(bandLen, bandHalfH), min(0.035, bandHalfH * 0.35)), dCanvas)
    : 1.0;

  // Longitudinal bristle ridge striations inside the freshly brushed hide-size band.
  float bristleCount = 5.0 + 4.0 * clamp(bandW, 0.5, 1.5);
  float bristleWave = 0.5 + 0.5 * sin((q.y / max(bandHalfH, 0.05)) * bristleCount * 3.14159265 + 0.4 * sin(q.x * 4.0));
  float bristleRidge = smoothstep(0.45, 0.85, bristleWave) * clamp(0.42 + 0.42 * thick, 0.2, 1.0);

  // Glossy wet sheen zone right behind the moving brush that gradually dulls as dry climbs from 0 to 1.
  float behind = max(0.0, frontX - q.x);
  float wetFresh = exp(-behind * (1.8 + 1.2 * dry)) * (1.0 - 0.78 * dry) * step(0.02, prog);
  float wetStreak = smoothstep(0.55, 0.92, sin(q.x * 5.2 - q.y * 6.8 + 1.2)) * wetFresh * (0.55 + 0.45 * thick);

  // Warm studio lamplight pool that wakes across the chalky primed flat once dry > 0.25!
  float lampCatch = dry * clamp(0.40 + 0.45 * lamp, 0.2, 1.0);
  float lampGrad = clamp(1.0 - length((q - vec2(innerX * 0.12, innerY * 0.10)) / vec2(innerX * 1.15, innerY * 1.25)), 0.0, 1.0);
  float lampGlow = lampGrad * lampCatch;

  float mOuter = fillw(dOuter, 0.12);
  float mCanvas = fillw(dCanvas, 0.10) * mOuter;
  float mMiter = fillw(dMiter, 0.055) * mOuter * (1.0 - mCanvas);
  float mBand = fillw(dBand, 0.085) * mCanvas;

  vec3 frameCol = c1 * (S > 0.5 ? 0.78 : 0.72);
  vec3 rawLinen = mix(c1, c2, 0.14 + 0.08 * weave);

  vec3 col = frameCol;
  float alpha = 0.0;

  if (mOuter > 0.001) {
    col = mix(frameCol, c2, 0.25 * mMiter);
    alpha = max(alpha, mOuter);
  }
  if (mCanvas > 0.001) {
    col = mix(col, rawLinen, mCanvas);
    alpha = max(alpha, mCanvas);
  }
  if (mBand > 0.001) {
    // Base milky gesso coat in c0 (primary), streaked with bristle texture, gleaming c2 wet sheen, then holding warm lamplight!
    vec3 gessoBase = mix(c0, c1, 0.18 * (1.0 - bristleRidge));
    vec3 wetCol = mix(gessoBase, c2, clamp(0.45 * wetFresh + 0.55 * wetStreak + 0.22 * bristleRidge * wetFresh, 0.0, 0.95));
    vec3 dryCol = mix(c0, c2, clamp(0.24 + 0.58 * lampGlow + 0.16 * bristleRidge, 0.0, 0.88));
    vec3 bandCol = mix(wetCol, dryCol, dry);
    col = mix(col, bandCol, mBand * (S > 0.5 ? 1.0 : 0.92));
    alpha = max(alpha, mBand);
  }

  // Soft-theme warm studio halo along the freshly painted band and frame rim.
  float rimGlow = (1.0 - S) * EDGE * clamp(0.26 * (0.5 + 0.5 * lamp), 0.12, 0.52) * halo(max(min(dOuter, dBand), 0.0), 0.09) * vis;
  if (rimGlow > alpha) {
    col = mix(c0, c2, 0.45 * lampCatch);
    alpha = rimGlow;
  }

  float inkD = min(dOuter, max(dOuter, min(dCanvas * 1.35, dBand * 1.45)));
  col = inked(col, inkD);

  return vec4(col, clamp(alpha, 0.0, 1.0));
}
`,
});

/** Wide theatrical scene-painter priming brush loaded with wet milky gesso sweeping across the linen flat. */
export const painterWideBrush = defineShape({
  name: 'painter-wide-brush',
  about:
    'A wide scene-painter flat brush angled across the canvas: sculpted wooden handle, riveted metal ferrule, ' +
    'and wide splayed bristles dipped in milky hide size. c0 gesso-loaded bristles, c1 wooden handle, c2 riveted ferrule & wet tip.',
  params: {
    /** Entry/lift geometric scale 0..1. */
    scale: 1,
    /** Vertical breadth matching sweepWidth, 0.45..1.65. */
    brushW: 1,
    /** Bristle wet load & flex from gessoThickness, 0.35..1.85. */
    load: 1,
    /** 1 for flat themes, 0 for soft themes. */
    solid: 0,
    /** Line/chunk multiplier. */
    line: 1,
  },
  thin: '',
  glsl: `
float sdBoxBrush(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  float sc = clamp(p_scale, 0.0, 1.0);
  float S = clamp(p_solid, 0.0, 1.0);
  if (sc <= (S > 0.5 ? 0.24 : 0.02)) return vec4(0.0);

  vec2 q = vec2(uv.x * ASPECT, uv.y) / sc;
  float bw = clamp(0.42 + 0.34 * p_brushW, 0.42, 0.86);
  float load = clamp(p_load, 0.35, 1.85);

  // Bristle head drags along -x (trailing left) while metal ferrule and sculpted wooden painter handle extend right (+x).
  float dBristles = sdBoxBrush(q - vec2(-0.56, 0.0), vec2(0.28, bw), 0.055);
  float bristleTipMask = clamp((-0.52 - q.x) / 0.28, 0.0, 1.0);
  float bristleLines = 0.5 + 0.5 * sin(q.y * 22.0);

  // Riveted metal ferrule collar clamping the bristles (c2 accent).
  float dFerrule = sdBoxBrush(q - vec2(-0.22, 0.0), vec2(0.11, bw * 0.94), 0.032);
  float dRivet = length(vec2(q.x + 0.22, abs(q.y) - bw * 0.52)) - 0.038;

  // Sculpted wooden painter handle with classic ergonomic waist and rounded pommel + hang-hole!
  float hx = clamp((q.x + 0.11) / 0.92, 0.0, 1.0);
  float waist = 1.0 - 0.58 * sin(hx * 3.14159265 * 0.72) + 0.18 * smoothstep(0.55, 0.95, hx);
  float handleHalfH = max(0.08, bw * 0.46 * waist);
  float dHandleOuter = sdBoxBrush(q - vec2(0.36, 0.0), vec2(0.48, handleHalfH), min(0.095, handleHalfH * 0.88));
  float dHangHole = length(q - vec2(0.70, 0.0)) - 0.042;
  float dHandle = max(dHandleOuter, -dHangHole);

  float dAll = min(dBristles, min(dFerrule, dHandle));

  float mBristles = fillw(dBristles, 0.10);
  float mFerrule = fillw(dFerrule, 0.085);
  float mRivet = fillw(dRivet, 0.06) * mFerrule;
  float mHandle = fillw(dHandle, 0.10);

  vec3 col = c1;
  float alpha = 0.0;

  if (mHandle > 0.001) {
    col = c1;
    alpha = max(alpha, mHandle);
  }
  if (mBristles > 0.001) {
    // Raw bristle base shading cleanly into thick milky gesso at the dragging tip!
    vec3 rawBristle = mix(c1, c0, 0.38 + 0.34 * bristleLines);
    vec3 gessoTip = mix(c0, c2, 0.35 + 0.25 * clamp(load * 0.6, 0.0, 1.0));
    col = mix(col, mix(rawBristle, gessoTip, smoothstep(0.15, 0.85, bristleTipMask)), mBristles);
    alpha = max(alpha, mBristles);
  }
  if (mFerrule > 0.001) {
    col = mix(col, mix(c2, c1, 0.28 * mRivet), mFerrule);
    alpha = max(alpha, mFerrule);
  }

  float brushGlow = (1.0 - S) * EDGE * 0.34 * halo(max(dAll, 0.0), 0.10) * sc;
  if (brushGlow > alpha) {
    col = mix(c0, c2, 0.45);
    alpha = brushGlow;
  }

  col = inked(col, dAll);
  return vec4(col, clamp(alpha, 0.0, 1.0));
}
`,
});
