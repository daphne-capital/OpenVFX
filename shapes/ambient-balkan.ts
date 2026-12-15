// Shape of ambient.balkan: a leather belt with heavy bells hanging from it, each swinging a beat behind the one before.
import { defineShape } from '../core/define.ts';

/**
 * A leather belt seen from the front with bells hanging on straps. The bell at position i swings by
 * `swing` radians, `stride` whole times every layer period (an integer, so a loop joins up), `ripple` of a swing
 * later than the bell before it: the sway rolls down the belt. `part` 0 draws the belt (leather in c1, stitching in
 * c2), 1 the bells (brass in c0, clappers in c2). The quad is 2 high and `ASPECT` times that wide; the belt spans
 * `reach` of the half width, sagging by `sag` in the middle. `bell` is a bell's radius, held under the spacing.
 */
export const bellBelt = defineShape({
  name: 'bell-belt',
  about: 'A leather belt with bells on straps that swing in a ripple down its length: part 0 is the belt, part 1 the bells.',
  params: { part: 0, bells: 5, bell: 0.2, hang: 0.16, swing: 0.5, ripple: 0.12, stride: 2, sag: 0.1, reach: 0.82, thick: 0.15 },
  glsl: `vec4 lay(vec4 base, vec3 c, float a) {
  float na = a + base.a * (1.0 - a);
  return vec4((c * a + base.rgb * base.a * (1.0 - a)) / max(na, 0.0001), na);
}
vec4 shape(vec2 uv) {
  float A = ASPECT;
  vec2 q = uv * vec2(A, 1.0);
  float tau = 6.2831853;
  float bx = p_reach * A;
  float beat = tau * U * p_stride;
  // The hip: the belt rises and falls a little with each step.
  float hip = 0.025 * sin(beat);
  float y0 = 0.3 + hip;
  vec4 acc = vec4(0.0);
  float hot = 0.0;
  if (p_part < 0.5) {
    float sx = clamp(q.x / bx, -1.0, 1.0);
    float yb = y0 - p_sag * (1.0 - sx * sx);
    float dBelt = max(abs(q.y - yb) - p_thick * 0.5, abs(q.x) - bx);
    vec3 rgb = c1 * (0.8 + 0.4 * smoothstep(-p_thick * 0.5, p_thick * 0.5, q.y - yb));
    // A gleam of the second colour rolls along the leather once a step.
    float gx = (fract(U * p_stride) * 2.0 - 1.0) * (bx + 0.3);
    rgb = mix(rgb, c0, 0.35 * (1.0 - smoothstep(0.0, 0.3, abs(q.x - gx))));
    // Stitching along the lower edge.
    float st = step(0.5, fract(q.x * 9.0)) * step(abs(q.y - (yb - p_thick * 0.28)), p_thick * 0.07);
    rgb = mix(rgb, c2, st);
    acc = lay(acc, inked(rgb, dBelt), fillw(dBelt, 0.3));
    return acc;
  }
  float space = 2.0 * bx / max(p_bells, 1.0);
  float r = min(p_bell, space * 0.5);
  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    float on = step(fi + 0.5, p_bells);
    float px = -bx + space * (fi + 0.5);
    float sx = px / bx;
    vec2 pivot = vec2(px, y0 - p_sag * (1.0 - sx * sx) - p_thick * 0.3);
    // A heavy bell swings a beat behind the hip, and each one a little later than its neighbour.
    float th = p_swing * sin(beat - tau * p_ripple * fi);
    vec2 d = q - pivot;
    vec2 lp = vec2(cos(th) * d.x - sin(th) * d.y, sin(th) * d.x + cos(th) * d.y);
    float dStrap = max(abs(lp.x) - 0.022, max(lp.y, -lp.y - p_hang - r * 0.4));
    vec2 bc = lp - vec2(0.0, -p_hang - r * 0.95);
    float dDome = max(length(bc) - r, -bc.y - r * 0.3);
    float dLip = max(abs(bc.x) - r * 1.25, abs(bc.y + r * 0.5) - r * 0.2);
    float dBell = min(dDome, dLip);
    float dClap = length(lp - vec2(0.0, -p_hang - r * 0.95 - r * 0.9)) - r * 0.22;
    float shade = 0.72 + 0.4 * (0.5 - 0.5 * clamp(bc.x / r, -1.0, 1.0));
    vec3 bRgb = c0 * shade;
    bRgb = mix(bRgb, c2 * 0.95, step(bc.y, -r * 0.3));
    acc = lay(acc, c2 * 0.6, fillw(dStrap, 0.3) * on);
    acc = lay(acc, inked(c2, dClap), fillw(dClap, 0.3) * on);
    acc = lay(acc, inked(bRgb, dBell), fillw(dBell, 0.3) * on);
  }
  return acc;
}`,
});
