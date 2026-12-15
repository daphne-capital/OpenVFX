// Custom shapes for ui.achievement-unlock-banner: a lacquered bevelled unlock plaque, a sculpted crested badge emblem,
// and a diagonal metallic glint sweep clipped to the plaque silhouette.
import { defineShape } from '../core/define.ts';

const ROUND_BOX_GLSL = `
float uabRoundBox(vec2 p, vec2 b, float r) {
  vec2 k = abs(p) - b + r;
  return length(max(k, 0.0)) + min(max(k.x, k.y), 0.0) - r;
}`;

export const unlockPlaque = defineShape({
  name: 'unlock-plaque',
  about:
    'A lacquered horizontal achievement plaque: c0 bevelled metallic frame and nameplate title bar, ' +
    'c1 deep lacquered recessed body with glossy upper sheen, c2 inner pinstripe border and subtitle accent.',
  params: {
    /** Corner rounding radius in vertical uv units. */
    bevel: 0.14,
    /** Outer metallic border width in vertical uv units. */
    border: 0.09,
    /** Horizontal position of the badge center in uv.x (-1..1), so nameplate bars sit cleanly to its right. */
    badgeX: -0.62,
    /** Glossy upper lacquer highlight strength, 0..1. */
    gloss: 0.72,
    /** 1 for flat themes (no see-through wash or soft halo); 0 for soft themes. */
    solid: 0,
    /** Brief metallic rim brighten pulse, 0..1. */
    pulse: 0,
  },
  glsl: `${ROUND_BOX_GLSL}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float asp = max(ASPECT, 0.6);
  vec2 q = vec2(uv.x * asp, uv.y);
  // Generous quad margin (0.28 in uv units) so soft halos, smooth edges and pixel-grid snapping never clip on the quad border.
  vec2 halfBox = vec2(asp - 0.28, 0.72);
  float d = uabRoundBox(q, halfBox, p_bevel);
  float body = fill(d);

  float px = max(PIXEL, 0.7071 * length(fwidth(q)));
  // Keep border to a crisp 1-art-pixel rim in pixel art so it never crowds out the lacquered c1 interior.
  float borderW = max(p_border, 0.85 * PIXEL);

  // Rich lacquered recessed body in c1 (secondary), deep enough for contrast while keeping strong c1 colour presence.
  float gradY = smoothstep(-halfBox.y, halfBox.y, q.y);
  vec3 lacq = c1 * mix(0.54, 0.92, gradY);

  // Glossy upper lacquer curved reflection band across the top half of the plaque face.
  float horizon = 0.06 + 0.04 * sin(q.x * 1.15);
  float glossBand = mix(smoothstep(horizon - 0.04, horizon + 0.05, q.y), step(horizon, q.y), S);
  float glossFade = 1.0 - smoothstep(0.36, 0.68, q.y);
  vec3 glossCol = mix(c1 * 1.16, mix(c1, c0, 0.22) * 1.18, 0.45);
  float glossAmt = p_gloss * glossBand * mix(0.36 + 0.40 * glossFade, 0.36, S);
  vec3 face = mix(lacq, glossCol, clamp(glossAmt, 0.0, 1.0));

  // Crisp inner pinstripe groove in c2 (accent), drawn when resolution has room so low-res pixel art keeps a clean c1 recess.
  float insetOff = borderW + 0.055;
  float dPin = abs(d + insetOff) - 0.020;
  float pinA = fillw(dPin, 0.25) * step(d, -borderW * 0.6) * step(PIXEL, 0.07);
  face = mix(face, c2, pinA * 0.95);

  // Right-side vertical accent tab in c2 (accent), skipped at low pixel resolution to keep clean lacquer breathing room.
  float dCornerTab = uabRoundBox(q - vec2(halfBox.x - borderW - 0.14, 0.0), vec2(0.04, halfBox.y * 0.42), 0.02);
  face = mix(face, c2, fillw(dCornerTab, 0.22) * 0.88 * step(PIXEL, 0.07));

  // Decorative engraved nameplate bars on the right half (beside the badge emblem).
  float textLeft = p_badgeX * asp + 0.72;
  float textRight = halfBox.x - borderW - 0.26;
  float span = max(0.30, textRight - textLeft);

  // Upper title bar in bright c0 (primary): 1 art-pixel tall in pixel art so c1 lacquer surrounds it cleanly.
  float bar1W = span * 0.42;
  float dBar1 = uabRoundBox(q - vec2(textLeft + bar1W, 0.18), vec2(bar1W, max(0.088, 0.52 * PIXEL)), 0.042);
  float bar1A = fillw(dBar1, 0.25);
  face = mix(face, c0 * mix(0.95, 1.15, gradY), bar1A * 0.96);

  // Lower subtitle bar in c2 (accent), shorter with a companion milestone pip.
  float bar2W = span * 0.28;
  float dBar2 = uabRoundBox(q - vec2(textLeft + bar2W, -0.17), vec2(bar2W, max(0.066, 0.50 * PIXEL)), 0.032);
  float bar2A = fillw(dBar2, 0.25);
  face = mix(face, c2, bar2A * 0.96);

  float pipX = textLeft + bar2W * 2.0 + 0.16;
  float dPip = uabRoundBox(q - vec2(pipX, -0.17), vec2(max(0.064, 0.50 * PIXEL), max(0.064, 0.50 * PIXEL)), 0.028);
  float pipA = fillw(dPip, 0.22) * step(pipX + 0.09, textRight);
  face = mix(face, c0, pipA * 0.95);

  // Outer bevelled metallic frame border in c0 (primary), brightening subtly on landing and glint pass.
  float outerBand = 1.0 - fillw(d + borderW, 0.28);
  vec3 rimCol = c0 * mix(0.84, 1.18, gradY);
  rimCol = mix(rimCol, rimCol * 1.24 + c2 * 0.14, clamp(p_pulse, 0.0, 1.0) * 0.55);
  vec3 rgb = mix(face, rimCol, clamp(outerBand, 0.0, 1.0));

  // Soft outer rim glow on soft themes only; fades completely to 0 well inside the 0.28 quad margin.
  float haloA = (1.0 - S) * EDGE * (0.44 + 0.28 * p_pulse) * halo(max(d, 0.0), 0.16) * step(0.5 * px, 0.16);
  float a = max(body, haloA);
  vec3 outRgb = mix(c0, inked(rgb, d), body);
  return vec4(outRgb, clamp(a, 0.0, 1.0));
}`,
});

export const unlockBadge = defineShape({
  name: 'unlock-badge',
  about:
    'A sculpted achievement medallion emblem: c0 metallic bevelled rim, c2 rich enamel inner disc, ' +
    'and c1 crisp five-point central star crest.',
  params: {
    /** Outer radius of the medallion in uv units (leaves 0.28 margin for soft halos and ink). */
    radius: 0.72,
    /** Outer metallic rim thickness in uv units. */
    rim: 0.13,
    /** Central five-point star radius in uv units. */
    star: 0.40,
    /** Enamel specular highlight strength, 0..1. */
    gloss: 0.62,
    /** 1 for flat themes (opaque, no soft halo); 0 for soft themes. */
    solid: 0,
    /** Brief metallic highlight flash when the glint crosses the badge, 0..1. */
    flash: 0,
  },
  glsl: `
float uabStar5(vec2 p, float r, float rf) {
  const vec2 k1 = vec2(0.809016994375, -0.587785252292);
  const vec2 k2 = vec2(-k1.x, k1.y);
  p.x = abs(p.x);
  p -= 2.0 * max(dot(k1, p), 0.0) * k1;
  p -= 2.0 * max(dot(k2, p), 0.0) * k2;
  p.x = abs(p.x);
  p.y -= r;
  vec2 ba = rf * vec2(-k1.y, k1.x) - vec2(0.0, 1.0);
  float h = clamp(dot(p, ba) / dot(ba, ba), 0.0, r);
  return length(p - ba * h) * sign(p.y * ba.x - p.x * ba.y);
}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float r = length(uv);
  float R = p_radius;
  // Subtle eight-facet scalloped crest rim.
  float ang = atan(uv.y, uv.x);
  float scallop = 0.022 * cos(ang * 8.0);
  float dOuter = r - (R + scallop);
  float body = fill(dOuter);

  float rimW = max(p_rim, 1.15 * PIXEL);
  float innerR = max(0.14, R - rimW);
  float dInner = r - innerR;
  float innerA = fillw(dInner, 0.35);

  // Outer metallic bevelled ring in c0 (primary).
  float gradY = smoothstep(-R, R, uv.y);
  vec3 rimCol = c0 * mix(0.82, 1.18, gradY);

  // Rich enamel face in c2 (accent), with subtle depth & upper specular gloss.
  vec3 enamel = c2 * mix(0.72, 1.08, gradY);
  float sheenMask = mix(
    smoothstep(0.05, 0.30, uv.y - 0.14 * uv.x) * (1.0 - smoothstep(0.55, 0.85, r / innerR)),
    step(0.14, uv.y) * step(r, innerR * 0.84) * 0.42,
    S
  );
  enamel = mix(enamel, mix(c2, c1, 0.38), clamp(sheenMask * p_gloss, 0.0, 1.0));

  // Inner metallic ring ridge separating rim and enamel.
  float dBead = abs(dInner + 0.018) - max(0.022, 0.7 * PIXEL);
  float beadA = fillw(dBead, 0.25) * step(PIXEL, 0.1);

  vec3 rgb = mix(rimCol, enamel, innerA);
  rgb = mix(rgb, mix(c0, c1, 0.35), beadA * 0.8);

  // Central five-point achievement star emblem in c1 (core), upright (+y tip).
  float dStar = uabStar5(vec2(uv.x, uv.y + 0.02), p_star, 0.46);
  float starA = fillw(dStar, 0.3);
  float starEdge = fillw(dStar - max(0.034, 0.8 * PIXEL), 0.28) * (1.0 - starA) * step(PIXEL, 0.1);
  rgb = mix(rgb, c0 * 0.62, starEdge * 0.72);
  rgb = mix(rgb, c1, starA);

  // Controlled metallic highlight boost on glint pass without blowing out the star silhouette.
  rgb = mix(rgb, mix(c1, c0, 0.35), clamp(p_flash, 0.0, 1.0) * 0.36);

  // Soft outer halo on soft themes only; fades completely inside the 0.28 margin.
  float haloA = (1.0 - S) * EDGE * (0.40 + 0.30 * p_flash) * halo(max(dOuter, 0.0), 0.16);
  float a = max(body, haloA);
  vec3 outRgb = mix(mix(c0, c1, 0.35 * p_flash), inked(rgb, dOuter), body);
  return vec4(outRgb, clamp(a, 0.0, 1.0));
}`,
});

export const unlockGlint = defineShape({
  name: 'unlock-glint',
  about:
    'A diagonal metallic glint sweeping across the lacquered plaque silhouette: c0 blazing core band, ' +
    'c1 luminous accent fringe and trailing hairline, c2 soft lacquer sheen.',
  params: {
    /** Corner rounding radius matching unlockPlaque. */
    bevel: 0.14,
    /** Sweep center along isotropic x coordinate. */
    pos: 0,
    /** Width of the primary diagonal metallic glint band. */
    width: 0.26,
    /** Diagonal slant factor (dx per dy). */
    tilt: 0.58,
    /** 1 for flat themes (opaque crisp sheen bands, no alpha ghost); 0 for soft themes. */
    solid: 0,
  },
  glsl: `${ROUND_BOX_GLSL}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float asp = max(ASPECT, 0.6);
  vec2 q = vec2(uv.x * asp, uv.y);
  vec2 halfBox = vec2(asp - 0.28, 0.72);
  float dBox = uabRoundBox(q, halfBox, p_bevel);
  float mask = fill(dBox);

  // Diagonal sweep coordinate centered at p_pos.
  float diag = q.x - q.y * p_tilt - p_pos;
  float w = max(p_width, 1.6 * PIXEL);

  // Main specular band and crisp trailing companion hairline.
  float dMain = abs(diag) - w * 0.44;
  float dSub = abs(diag + w * 0.92) - max(w * 0.14, 0.8 * PIXEL);

  float mainCore = fillw(dMain, 0.22);
  float subCore = fillw(dSub, 0.20);
  float softGlow = (1.0 - S) * (0.65 * halo(max(dMain, 0.0), w * 1.1) + 0.30 * halo(max(dSub, 0.0), w * 0.55));

  float bandA = mix(clamp(max(mainCore, subCore * 0.85) + softGlow, 0.0, 1.0), clamp(max(mainCore, subCore), 0.0, 1.0), S);
  float a = mask * bandA;

  float centerHot = 1.0 - smoothstep(0.0, w * 0.38, abs(diag));
  vec3 bandCol = mix(c2, c1, clamp(max(subCore, halo(max(dMain, 0.0), w * 0.7)), 0.0, 1.0));
  bandCol = mix(bandCol, c0, clamp(centerHot * (0.72 + 0.28 * S) + mainCore * 0.42, 0.0, 1.0));

  return vec4(bandCol, clamp(a, 0.0, 1.0));
}`,
});
