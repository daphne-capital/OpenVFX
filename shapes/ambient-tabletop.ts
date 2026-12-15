// A die and the stepped peg tower it tumbles down, for tabletop effects. Both draw in the effect's own units: the
// tower reads the quad's size, so the numbers it is given are places in the effect, relative to the quad's centre.
import { defineShape } from '../core/define.ts';

/**
 * A die: a rounded cube face with pips. c0 is the body, c1 the pips, c2 the rim and the underside shading. `face` is
 * the number of pips, 1 to 6. The die sits inside the quad so that it can turn without being clipped: its half-width is 0.72 of the quad half-size.
 */
export const die = defineShape({
  name: 'ambient-die',
  about: 'A rounded die face: c0 body, c1 pips, c2 rim. face is the pip count, 1 to 6.',
  params: { face: 5 },
  glsl: `vec4 shape(vec2 uv) {
  float f = floor(clamp(p_face, 1.0, 6.0) + 0.5);
  vec2 q = uv;
  float d = length(max(abs(q) - vec2(0.52), 0.0)) + min(max(abs(q).x - 0.52, abs(q).y - 0.52), 0.0) - 0.2;
  float pd = 1e3;
  float off = 0.3;
  float r = 0.115;
  float odd = step(0.5, mod(f, 2.0));
  pd = min(pd, mix(1e3, length(q) - r, odd));
  float two = step(1.5, f);
  pd = min(pd, mix(1e3, length(q - vec2(-off, off)) - r, two));
  pd = min(pd, mix(1e3, length(q - vec2(off, -off)) - r, two));
  float four = step(3.5, f);
  pd = min(pd, mix(1e3, length(q - vec2(off, off)) - r, four));
  pd = min(pd, mix(1e3, length(q - vec2(-off, -off)) - r, four));
  float six = step(5.5, f);
  pd = min(pd, mix(1e3, length(q - vec2(-off, 0.0)) - r, six));
  pd = min(pd, mix(1e3, length(q - vec2(off, 0.0)) - r, six));
  float rim = smoothstep(-0.14, -0.07, d);
  vec3 body = mix(c0 * (0.82 + 0.18 * (q.y * 0.5 + 0.5)), c2, rim * 0.55);
  vec3 col = mix(body, c1, fillw(pd, 0.2));
  return vec4(inked(col, d), fill(d));
}`,
});

/**
 * A tower of steps going down to the right, a peg on each step's corner and a tray at its foot. Places are in effect
 * units, relative to the quad's centre. c0 is the steps, c1 the pegs, c2 the tray.
 */
export const pegTower = defineShape({
  name: 'ambient-peg-tower',
  about: 'Stepped tower with a peg on each step and a tray at its foot: c0 steps, c1 pegs, c2 tray. All places in units from the quad centre.',
  params: { n: 5, x0: 0, sp: 0.8, top: 0, sh: 0.45, floor: -2, pr: 0.13, tx0: 1, tx1: 3 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 P = uv * SIZE;
  float S = SIZE.y;
  float n = floor(p_n + 0.5);
  float ds = 1e3;
  float dp = 1e3;
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    float on = step(fi + 0.5, n);
    float cx = p_x0 + fi * p_sp;
    float top = p_top - fi * p_sh;
    vec2 hb = vec2(p_sp * 0.5, (top - p_floor) * 0.5);
    vec2 q = abs(P - vec2(cx, (top + p_floor) * 0.5)) - hb;
    float b = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
    ds = min(ds, mix(1e3, b, on));
    float pg = length(P - vec2(cx, top + p_pr * 0.35)) - p_pr;
    dp = min(dp, mix(1e3, pg, on));
  }
  vec2 th = vec2((p_tx1 - p_tx0) * 0.5, 0.11);
  vec2 qt = abs(P - vec2((p_tx0 + p_tx1) * 0.5, p_floor - th.y)) - th;
  float dt = length(max(qt, 0.0)) + min(max(qt.x, qt.y), 0.0);
  float dAll = min(dt, min(ds, dp)) / S;
  float band = step(0.5, fract((P.y - p_floor) / (p_sh * 0.5)));
  vec3 col = c2;
  col = mix(col, mix(c0, mix(c0, c2, 0.75) * 0.85, band), fillw(ds / S, 0.08));
  col = mix(col, c1, fillw(dp / S, 0.05));
  return vec4(inked(col, dAll), fillw(dAll, 0.08));
}`,
});
