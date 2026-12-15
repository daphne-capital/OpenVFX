// Updraft shapes: a breathing floor ring with slowly turning inner wind-vane arcs, and a soft rising air column sheen
// for soft-light themes. Both repeat seamlessly every period from U and PLAY.
import { defineShape } from '../core/define.ts';

/**
 * A breathing floor ring for an updraft: an outer wind rim in c0 (hot c2 centre on soft themes) and slowly turning
 * curved wind-vane arcs in c1 on an inner ring. Solid and cleanly coloured in flat themes; softly glowing in neon.
 */
export const updraftRing = defineShape({
  name: 'updraft-ring',
  about: 'A floor wind ring: breathing outer rim in c0 and slowly turning curved wind-vane arcs in c1.',
  params: { radius: 0.76, width: 0.11, inner: 0.48, arcW: 0.08, vanes: 3, turn: 1, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float rw = max(p_width, PIXEL * 1.5);
  float aw = max(p_arcW, PIXEL * 1.4);
  float dRim = abs(r - p_radius) - rw * 0.5;

  float vanes = max(1.0, floor(p_vanes + 0.5));
  float cell = 6.2831853 / vanes;
  float rot = 6.2831853 * (U * p_turn + PLAY);
  float a = mod(atan(uv.y, uv.x) - rot + 6.2831853 * 4.0, cell) - 0.5 * cell;
  float halfArc = cell * 0.28;
  float ca = abs(a);
  float ac = min(ca, halfArc);
  float dArc = length(r * vec2(cos(ca), sin(ca)) - p_inner * vec2(cos(ac), sin(ac))) - aw * 0.5;

  float rimA = fill(dRim);
  float arcA = fill(dArc);
  float solidA = max(rimA, arcA);
  float rimGlow = halo(max(dRim, 0.0), rw * 1.5 + 0.045);
  float arcGlow = halo(max(dArc, 0.0), aw * 1.4 + 0.04);
  float haloA = EDGE * p_bloom * 0.46 * max(rimGlow, 0.75 * arcGlow) * (1.0 - smoothstep(0.88, 1.0, r));
  float cover = max(solidA, haloA);

  // Only the outer rim takes the theme's ink outline; the thinner inner wind-vane arcs stay pure c1 so flat themes
  // show crisp secondary colour instead of turning all ink.
  float hot = EDGE * (1.0 - clamp(abs(r - p_radius) / max(rw * 0.5, 0.001), 0.0, 1.0));
  vec3 rimCol = inked(mix(c0, c2, hot * 0.6), dRim);
  vec3 arcCol = mix(c1, c2, EDGE * 0.25);
  float pickArc = smoothstep(-0.015, 0.015, dRim - dArc);
  vec3 bodyCol = mix(rimCol, arcCol, pickArc);
  vec3 glowCol = mix(c0, c1, smoothstep(p_radius, p_inner, r));
  return vec4(mix(glowCol, bodyCol, clamp(solidA / max(cover, 0.0001), 0.0, 1.0)), cover);
}`,
});

/**
 * A faint, soft rising curtain of air for soft-light themes. Smoothly fades at all four edges and scrolls rising
 * breeze bands seamlessly every period.
 */
export const updraftColumn = defineShape({
  name: 'updraft-column',
  about: 'A soft vertical column of rising air bands fading at the sides and top. Use on soft-light themes behind streaks.',
  params: { cycles: 1, sway: 0.45, sheen: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float ex = exp(-uv.x * uv.x * 3.4) * (1.0 - smoothstep(0.62, 1.0, abs(uv.x)));
  float ey = smoothstep(-1.0, -0.5, uv.y) * (1.0 - smoothstep(0.18, 1.0, uv.y));
  float cyc = max(1.0, floor(p_cycles + 0.5));
  float w1 = 0.5 + 0.5 * cos(6.2831853 * (uv.y * 1.25 - U * cyc + PLAY) + uv.x * 2.4 * p_sway);
  float w2 = 0.5 + 0.5 * cos(6.2831853 * (uv.y * 2.0 - U * cyc * 2.0 + PLAY * 1.7) - uv.x * 3.2 * p_sway);
  float bands = 0.42 + 0.36 * w1 + 0.22 * w2;
  float a = clamp(ex * ey * bands * p_sheen, 0.0, 1.0);
  vec3 col = mix(c1, c0, smoothstep(-0.7, 0.35, uv.y));
  col = mix(col, c2, 0.38 * w2 * smoothstep(-0.4, 0.5, uv.y));
  return vec4(col, a);
}`,
});
