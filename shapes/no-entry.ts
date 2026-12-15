// Ground-projected prohibited sign and outer caution collar shapes for placement-denied UI markers.
import { defineShape } from '../core/define.ts';

/**
 * A prohibited / no-entry sign: a circle with a diagonal bar running top-left to bottom-right.
 * c0 colours the circle rim (and subtle soft-theme inner pool); c1 adds a hot inner core sheen in soft themes;
 * c2 colours the diagonal bar when barTint is 1 (used when recoloured so multi-colour lists visibly tint the bar).
 */
export const noEntrySign = defineShape({
  name: 'no-entry-sign',
  about: 'A circle with a diagonal slash bar across it, inked in flat themes and softly lit in glow themes.',
  params: { radius: 0.78, width: 0.14, fill: 0.16, bloom: 1, hot: 0.75, barTint: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float r = length(uv);
  float rawHw = p_width * 0.5;
  float hw = max(rawHw, 0.75 * PIXEL);
  float shown = step(0.75 * px, rawHw);

  float dRim = abs(r - p_radius) - hw;
  float diag = abs(uv.x + uv.y) * 0.70710678;
  float dBar = max(diag - hw * 0.92, r - p_radius);
  float dSign = min(dRim, dBar);

  float softEdge = smoothstep(0.15, 0.4, EDGE);
  // Measure edge softness against the stroke width so neon tubes stay crisp instead of blurring out.
  float body = fillw(dSign, max(hw * 2.0, 0.11)) * shown;
  float glowHalo = softEdge * p_bloom * 0.55 * halo(max(dSign, 0.0), hw * 2.2 + 0.04) * (1.0 - smoothstep(0.86, 1.0, r)) * shown;
  float pool = p_fill * softEdge * fill(r - p_radius) * (0.4 + 0.6 * smoothstep(0.0, max(p_radius, 0.001), r)) * shown;
  float cover = max(body, max(glowHalo, pool));

  float barMask = 1.0 - smoothstep(-0.015, 0.015, dBar - dRim);
  vec3 barCol = mix(c0, c2, p_barTint);
  vec3 baseCol = mix(c0, barCol, barMask);
  float coreLine = softEdge * p_hot * (1.0 - smoothstep(0.0, max(hw * 0.75, 0.001), dSign + hw));
  vec3 litCol = mix(baseCol, c1, coreLine * 0.7);

  // Scale distance for thin bands so toon ink stays a crisp border rather than swallowing the colour.
  float inkDist = dSign * max(1.0, 0.06 / max(hw, 0.0001));
  vec3 bodyCol = inked(litCol, inkDist);
  vec3 outCol = mix(c0, bodyCol, clamp(body / max(cover, 0.0001), 0.0, 1.0));
  return vec4(outCol, cover);
}`,
});

/**
 * A segmented circular caution collar made of evenly spaced rounded arc brackets around a ground footprint.
 * Uses exact Euclidean distance to each arc so strokes stay smooth and crisp at every angle and pixel size.
 */
export const hazardCollar = defineShape({
  name: 'hazard-collar',
  about: 'Evenly spaced rounded arc brackets framing a circular ground spot.',
  params: { radius: 0.84, width: 0.08, count: 4, duty: 0.44, turn: 0.7854, bloom: 0.75 },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float r = length(uv);
  float rawHw = p_width * 0.5;
  float hw = max(rawHw, 0.75 * PIXEL);
  float shown = step(0.75 * px, rawHw);

  float segs = max(p_count, 1.0);
  float sector = 6.2831853 / segs;
  float ang = atan(uv.y, uv.x) - p_turn;
  float local = mod(ang + sector * 0.5, sector) - sector * 0.5;
  float absA = abs(local);
  float halfSpan = sector * 0.5 * clamp(p_duty, 0.12, 0.88);
  float clampedA = min(absA, halfSpan);

  vec2 pt = vec2(r * cos(absA), r * sin(absA));
  vec2 arcPt = vec2(p_radius * cos(clampedA), p_radius * sin(clampedA));
  float dArc = length(pt - arcPt) - hw;

  float softEdge = smoothstep(0.15, 0.4, EDGE);
  float body = fillw(dArc, max(hw * 2.2, 0.1)) * shown;
  float glowHalo = softEdge * p_bloom * 0.45 * halo(max(dArc, 0.0), hw * 2.0 + 0.035) * (1.0 - smoothstep(0.88, 1.0, r)) * shown;
  float cover = max(body, glowHalo);

  float coreLine = softEdge * 0.55 * (1.0 - smoothstep(0.0, max(hw * 0.75, 0.001), dArc + hw));
  vec3 litCol = mix(c0, c1, coreLine);
  float inkDist = dArc * max(1.0, 0.06 / max(hw, 0.0001));
  vec3 bodyCol = inked(litCol, inkDist);
  vec3 outCol = mix(c0, bodyCol, clamp(body / max(cover, 0.0001), 0.0, 1.0));
  return vec4(outCol, cover);
}`,
});
