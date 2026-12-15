// Focus brackets: four thin corner brackets with outer secondary bevels and subtle inner cardinal ticks.
// The opening runs once on T. The repeating breath reads U for a seamless loop.
import { defineShape } from '../core/define.ts';

export const focusBrackets = defineShape({
  name: 'focus-brackets',
  about:
    'Four corner focus brackets (c0) with delicate outer corner bevels (c2) and mid-side precision ticks (c1). ' +
    'span is the half-size in uv units; pass solid 1 for hard-edged flat themes.',
  params: {
    span: 0.56,
    opening: 0.333333,
    travel: 0.22,
    arm: 0.34,
    thick: 0.052,
    ticks: 0.16,
    breath: 0.014,
    solid: 0,
  },
  glsl: `vec4 focusOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float pulse = 0.5 - 0.5 * cos(TURN * U);
  float intro = clamp(1.0 - T / p_opening, 0.0, 1.0);
  float R = p_span + p_travel * intro * intro * intro - p_breath * pulse;
  float L = R * clamp(p_arm, 0.12, 0.85);
  float hw = p_thick * 0.5;
  float hwSolid = max(hw, max(0.85 * px, 0.8 * PIXEL));
  float on = step(mix(0.0001, 0.004, S), hw);
  vec2 q = abs(uv);

  // Main four L-corner brackets (c0).
  float minArm = max(0.0, R - L);
  vec2 bh = vec2(q.x - clamp(q.x, minArm, R), q.y - R);
  vec2 bv = vec2(q.x - R, q.y - clamp(q.y, minArm, R));
  float dMain = min(length(bh), length(bv)) - mix(hw, hwSolid, S);

  // Delicate outer companion corner bevels (c2), tucked just outside each corner.
  float R2 = min(R + mix(hw, hwSolid, S) * 2.2 + 0.028, 0.985 - hwSolid);
  float L2 = L * 0.6;
  float minArm2 = max(0.0, R2 - L2);
  float hw2 = mix(hw * 0.74, max(hw * 0.74, max(0.75 * px, 0.75 * PIXEL)), S);
  vec2 eh = vec2(q.x - clamp(q.x, minArm2, R2), q.y - R2);
  vec2 ev = vec2(q.x - R2, q.y - clamp(q.y, minArm2, R2));
  float dEcho = min(length(eh), length(ev)) - hw2;

  // Four calm cardinal poise ticks along the horizontal and vertical midpoints (c1).
  float tLen = R * clamp(p_ticks, 0.0, 0.35);
  float tOuter = max(0.0, R - 0.015);
  float tInner = max(0.0, tOuter - tLen);
  vec2 tx = vec2(q.x - clamp(q.x, tInner, tOuter), q.y);
  vec2 ty = vec2(q.x, q.y - clamp(q.y, tInner, tOuter));
  float dTick = min(length(tx), length(ty)) - hw2;

  // Keep soft halos strictly inside the quad so edges never clip.
  float edgeFade = 1.0 - smoothstep(0.82, 0.97, max(q.x, q.y));
  float detail = max(hw * 3.0, 0.05);

  float echoA = max(fillw(dEcho, detail), (1.0 - S) * EDGE * 0.55 * halo(max(dEcho, 0.0), hw * 2.6 + 0.03) * edgeFade) * on;
  float tickA = max(fillw(dTick, detail), (1.0 - S) * EDGE * 0.65 * halo(max(dTick, 0.0), hw * 2.6 + 0.03) * edgeFade) * on * step(0.01, p_ticks);
  float mainA = max(fillw(dMain, detail), (1.0 - S) * EDGE * 0.75 * halo(max(dMain, 0.0), hw * 3.2 + 0.04) * edgeFade) * on;

  // On flat themes keep ink outline thin relative to the stroke so brackets stay vivid and colourful.
  float inkScale = max(1.0, 0.095 / max(hwSolid, 1e-4));
  vec3 echoC = inked(c2, dEcho * inkScale);
  vec3 tickC = inked(c1, dTick * inkScale);
  float hotCore = (1.0 - S) * EDGE * (1.0 - clamp(abs(dMain + hw) / max(hw, 0.001), 0.0, 1.0));
  vec3 mainC = inked(mix(c0, c1, hotCore * 0.38), dMain * inkScale);

  vec4 col = vec4(echoC, echoA * mix(0.84, 1.0, S));
  col = focusOver(vec4(tickC, tickA * mix(0.9, 1.0, S)), col);
  col = focusOver(vec4(mainC, mainA), col);
  return col;
}`,
});

export const focusPulse = defineShape({
  name: 'focus-pulse',
  about: 'An inward focus wave with a solid edge down to one art pixel.',
  params: { radius: 0.75, width: 0.07 },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float r = length(uv) - p_radius;
  float w = max(0.5 * p_width, 0.68 * px);
  float inkD = (abs(r) - w) * max(1.0, 0.11 / w);
  return vec4(inked(mix(c1, c0, step(0.0, r)), inkD), stroke(r, w) * step(0.005, p_width));
}`,
});

export const focusGlints = defineShape({
  name: 'focus-glints',
  about: 'A pair of short horizontal star glints aligned with the eyes.',
  params: { flash: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(vec2((abs(uv.x) * 0.95 - 0.25) / 0.34, uv.y * 2.0));
  float edge = min(q.x + q.y * 3.4, q.y + q.x * 3.4);
  float r = min(length(q) * 2.2, edge);
  float d = r - p_flash * 0.84;
  float star = max(fillw(d, 0.35), EDGE * halo(max(d, 0.0), p_flash * 0.54 + 0.001));
  return vec4(mix(c0, c1, smoothstep(0.18, 0.85, r)), star * step(0.025, p_flash));
}`,
});
