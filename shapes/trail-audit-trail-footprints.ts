// Shapes for trail.audit-trail-footprints: a pale data-world tile grid, a glowing footprint, and a step-lock stamp.
import { defineShape } from '../core/define.ts';

/**
 * A pale stylised data-world square-tile grid mat in world units. Tiles reveal ahead of the logged step wave and
 * clear tile-by-tile from the oldest step toward the walker. Flat themes draw crisp thin tile seams and corner
 * ticks with zero translucent smudge.
 */
export const auditTileGrid = defineShape({
  name: 'audit-tile-grid',
  about: 'A square-tile data-world grid mat whose tiles illuminate along a logged step wave and clear behind it.',
  params: { cols: 8, head: 1.2, tail: -1.2, line: 0.028, reveal: 1 },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  if (p_reveal <= 0.02) return vec4(0.0);
  vec2 sz = max(SIZE, vec2(0.05));
  vec2 wp = uv * sz;

  // Rounded floor mat boundary in world units
  float rad = min(0.18, min(sz.x, sz.y) * 0.25);
  vec2 mq = abs(wp) - max(sz - vec2(rad + 0.04), vec2(0.01));
  float dMat = length(max(mq, 0.0)) + min(max(mq.x, mq.y), 0.0) - rad;
  float inside = fillw(dMat / sz.y, 0.45);

  // Square tiles in world units (same pitch on x and y)
  float cols = max(p_cols, 1.0);
  float pitch = (2.0 * sz.x) / cols;
  vec2 g = wp / pitch + vec2(0.5 * cols, 0.5);
  vec2 cellId = floor(g);
  vec2 f = fract(g) - 0.5;
  float cellUvX = ((cellId.x + 0.5) / cols) * 2.0 - 1.0;

  // Tile reveal ahead of head and tile-by-tile clearing behind tail
  float ahead = smoothstep(p_head + 0.32, p_head - 0.02, cellUvX);
  float behind = smoothstep(p_tail - 0.08, p_tail + 0.2, cellUvX);
  float cellPresent = clamp(ahead * behind, 0.0, 1.0) * p_reveal;

  float litHead = smoothstep(p_head + 0.14, p_head - 0.08, cellUvX);
  float litTail = smoothstep(p_tail - 0.04, p_tail + 0.18, cellUvX);
  float cellLit = clamp(litHead * litTail, 0.0, 1.0) * p_reveal;

  // Crisp uniform-thickness grid seams & corner ticks in world units
  vec2 edgeW = (0.5 - abs(f)) * pitch;
  float seam = min(edgeW.x, edgeW.y);
  float tickArm = pitch * 0.17;
  float dTick = min(max(edgeW.x, edgeW.y - tickArm), max(edgeW.y, edgeW.x - tickArm));

  float lw = p_line * 0.5;
  float seamCov = stroke(seam / sz.y, lw / sz.y) * inside;
  float tickCov = stroke(dTick / sz.y, (lw * 1.45) / sz.y) * inside;
  float borderCov = stroke(dMat / sz.y, (lw * 1.15) / sz.y);

  if (EDGE < 0.2) {
    float showCell = step(0.35, cellPresent);
    float activeTile = step(0.42, cellLit);
    float lines = max(seamCov, tickCov * activeTile) * showCell;
    float edgeMask = step(p_tail - 0.02, uv.x) * step(uv.x, p_head + 0.28) * step(0.35, p_reveal);
    float cover = max(lines, borderCov * edgeMask);
    // Unlit tile seams stay in secondary (c0); active logged tile corner ticks and borders highlight in accent (c1)
    vec3 col = mix(c0, c1, activeTile * (0.28 + 0.65 * tickCov));
    return vec4(col, cover);
  }

  // Soft themes: delicate pale bevelled tile floor + glowing seams under active steps
  vec2 padQ = (abs(f) - vec2(0.4)) * pitch;
  float dPad = length(max(padQ, 0.0)) + min(max(padQ.x, padQ.y), 0.0) - pitch * 0.04;
  float padFill = fillw(dPad / sz.y, 0.25) * inside;

  float baseFill = inside * cellPresent * (0.14 + 0.18 * cellLit * padFill);
  float lineAlpha = max(seamCov * cellPresent * (0.4 + 0.42 * cellLit), tickCov * cellLit * 0.85);
  float rimAlpha = borderCov * clamp(smoothstep(p_head + 0.34, p_head - 0.02, uv.x) * smoothstep(p_tail - 0.08, p_tail + 0.2, uv.x), 0.0, 1.0) * p_reveal * 0.58;
  float cover = clamp(max(baseFill, max(lineAlpha, rimAlpha)), 0.0, 1.0);

  vec3 tileRgb = mix(c0, c1, 0.14 + 0.46 * cellLit);
  vec3 seamRgb = mix(mix(c0, c2, 0.3), mix(c1, c2, 0.55), cellLit);
  float lineShare = clamp(max(lineAlpha, rimAlpha) / max(cover, 0.001), 0.0, 1.0);
  vec3 rgb = mix(tileRgb, seamRgb, lineShare * 0.85);
  return vec4(rgb, cover);
}`,
});

/**
 * A stylised glowing data-world footprint pointing along +x, with compact rounded heel, crisp arch waist gap,
 * sculpted forefoot & big-toe curve, hot core interior, and accent timestamp stamp marks.
 */
export const auditFootprint = defineShape({
  name: 'audit-footprint',
  about: 'A glowing stylised footprint pointing along +x, with heel, arch gap, sculpted sole and accent stamp.',
  params: { side: 1, glow: 1, shrink: 1 },
  thin: '',
  glsl: `float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / max(k, 0.0001), 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}
vec4 shape(vec2 uv) {
  if (p_shrink <= 0.05) return vec4(0.0);
  float s = p_side >= 0.0 ? 1.0 : -1.0;
  vec2 q = vec2(uv.x, uv.y * s) / p_shrink;

  // Compact rounded heel pad (back)
  vec2 hp = q - vec2(-0.54, -0.05);
  float dHeel = length(vec2(hp.x * 0.94, hp.y * 0.9)) - 0.235;

  // Sculpted forefoot ball + big-toe sweep + outer toes (front), cleanly separated by arch gap
  vec2 b0 = q - vec2(0.16, -0.01);
  float dBall = length(vec2(b0.x * 0.86, b0.y * 0.82)) - 0.29;
  vec2 t1 = q - vec2(0.59, 0.19);
  float dToe1 = length(vec2(t1.x * 0.94, t1.y * 0.95)) - 0.165;
  vec2 t2 = q - vec2(0.51, -0.11);
  float dToe2 = length(vec2(t2.x * 0.9, t2.y * 0.9)) - 0.16;
  float dFore = smin(dBall, smin(dToe1, dToe2, 0.13), 0.1);

  float dFoot = min(dHeel, dFore) * p_shrink;
  float body = fillw(dFoot, 0.42);

  // Hot inner core + vivid accent timestamp heel pip & forefoot audit bar
  float inner = fillw(dFoot + 0.095 * p_shrink, 0.36) * (0.28 + 0.72 * p_glow);
  float dPip = (length(q - vec2(-0.54, -0.05)) - 0.125) * p_shrink;
  vec2 bq = abs(q - vec2(0.22, 0.01));
  float dBar = max(bq.x - 0.085, bq.y - 0.21) * p_shrink;
  float stamp = fillw(min(dPip, dBar), 0.24) * body;

  vec3 base = mix(c0, c1, inner * 0.7);
  vec3 stamped = mix(base, c2, stamp * 0.94);
  vec3 filledRgb = inked(stamped, dFoot * max(1.3, 0.38 / max(p_shrink, 0.25)));

  if (EDGE < 0.2) {
    return vec4(filledRgb, body);
  }

  float edgeFade = 1.0 - smoothstep(0.84, 1.0, length(uv));
  float bloom = EDGE * (0.38 + 0.54 * p_glow) * halo(max(dFoot, 0.0), 0.26) * edgeFade;
  float cover = max(body, bloom);
  vec3 haloRgb = mix(c0, c1, 0.35 * p_glow);
  vec3 rgb = mix(haloRgb, filledRgb, clamp(body / max(cover, 0.001), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});

/**
 * A crisp geometric tile-lock corner bracket frame with a timestamp beacon dot that snaps onto each logged step.
 */
export const auditStepStamp = defineShape({
  name: 'audit-step-stamp',
  about: 'Corner lock brackets and a timestamp beacon dot marking a logged footprint.',
  params: { radius: 0.72, width: 0.11, bracket: 0.46, dot: 0.14 },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float w = p_width * 0.5;
  if (w < 0.003) return vec4(0.0);
  if (EDGE < 0.2 && w < 0.65 * px) return vec4(0.0);

  vec2 q = abs(uv) - vec2(p_radius);
  float dBox = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
  float cut = min(abs(uv.x), abs(uv.y)) - p_radius * (1.0 - p_bracket);
  float dBracket = max(abs(dBox) - max(w, 0.7 * PIXEL), -cut);

  float dDot = length(uv - vec2(0.0, p_radius * 0.94)) - max(p_dot, 0.85 * PIXEL);
  float hasDot = step(0.01, p_dot);
  float d = hasDot > 0.5 ? min(dBracket, dDot) : dBracket;

  float solid = fillw(d, 0.32);
  float edgeFade = 1.0 - smoothstep(0.86, 1.0, length(uv));
  float bloom = EDGE * 0.52 * halo(max(d, 0.0), p_width * 1.8 + 0.05) * edgeFade;
  float cover = EDGE < 0.2 ? solid : max(solid, bloom);

  float isDot = hasDot * (1.0 - smoothstep(-0.01, 0.01, dDot - dBracket));
  vec3 base = mix(c0, c1, 0.2 + 0.55 * isDot);
  float inkD = d * max(1.0, 0.14 / max(w, 0.001));
  vec3 rgb = mix(c0, inked(base, inkD), clamp(solid / max(cover, 0.001), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});
