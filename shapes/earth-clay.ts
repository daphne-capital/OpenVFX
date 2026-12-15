// Shapes for clay and soft ground that takes a mark and slowly gives it back. Use them with space: 'ground'.
import { defineShape } from '../core/define.ts';

/**
 * A hand pressed into clay: the dent of a palm with four fingers and a thumb, a raised lip round its edge, and
 * up to six wrinkles pushed up around the print. `dent` draws the hollow in c0, `lip` the raised edge in c1 and
 * `ridge` the wrinkles in c2, so one layer draws the dent and another layer the ridges from the same print.
 */
export const clayPrint = defineShape({
  name: 'clay-print',
  about: 'A hand print in clay: the palm and finger dent in c0, a raised lip round it in c1 and up to six wrinkles in c2, every second one in c1. dent, lip and ridge are strengths 0..1; spread moves the wrinkles away from the print.',
  params: { dent: 1, lip: 1, ridge: 1, ridges: 4, spread: 0.5, lipw: 0.022, ridgew: 0.014 },
  thin: 'ridgew',
  glsl: `float ell(vec2 p, vec2 r) {
  return (length(p / r) - 1.0) * min(r.x, r.y);
}
float printD(vec2 q) {
  float d = ell(q - vec2(0.0, -0.1), vec2(0.34, 0.36));
  for (int i = 0; i < 4; i++) {
    float t = float(i) / 3.0;
    d = min(d, ell(q - vec2(mix(-0.25, 0.27, t), 0.3 + 0.14 * sin(3.14159 * t)), vec2(0.07, 0.15)));
  }
  return min(d, ell(q - vec2(-0.43, 0.0), vec2(0.13, 0.07)));
}
vec4 shape(vec2 uv) {
  float k = 1.7;
  float d = printD(uv * k) / k;
  float dentA = fill(d) * step(0.001, p_dent);
  // The ink outline is a fixed share of the quad: scaled, it stays a thin edge on the small fingers.
  vec3 col = inked(c0, d * 3.5);
  float a = dentA * p_dent;
  float lip = stroke(d - 1.6 * p_lipw, p_lipw) * p_lip;
  col = mix(col, c1, lip);
  a = max(a, lip);
  float rid = 0.0;
  float odd = 0.0;
  for (int i = 0; i < 6; i++) {
    float on = step(float(i) + 0.5, p_ridges);
    float at = 4.5 * p_lipw + p_spread * 0.055 * float(i + 1);
    float s = stroke(d - at, p_ridgew * (1.0 - 0.1 * float(i))) * on;
    rid = max(rid, s);
    odd = max(odd, s * mod(float(i), 2.0));
  }
  rid *= p_ridge;
  col = mix(col, mix(c2, c1, odd), rid);
  return vec4(col, max(a, rid));
}`,
});
