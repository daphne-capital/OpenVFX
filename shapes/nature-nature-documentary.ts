// The time-lapse blossom's shape (nature.nature-documentary): a ring of petals that peel open one after another in
// stepped jumps and fold shut again, seen from the front. Everything reads `day` (0..1 across one compressed day, which
// the effect animates and may speed up and slow down), never U or T, so the loop closes: at day 0 and day 1 it is a bud.
import { defineShape } from '../core/define.ts';

/**
 * The blossom. c0 is the petals' body, c1 the light near their roots, c2 the shade some petals take. `n` petals (5 to 12),
 * `bloom` how far they spread when open (0.5 to 1), `steps` how many stepped jumps each petal takes to open (2 to 10),
 * `stag` how far apart in the day the petals start (0.05 to 0.4), `day` the compressed day.
 */
export const budBloom = defineShape({
  name: 'bud-bloom',
  about: 'A front view of a flower head: n petals (5..12) that open one after another in `steps` stepped jumps as `day` runs 0..1 and shut again, a closed bud at both ends. c0 petal, c1 root light, c2 shade. bloom 0.5..1 spread, stag 0.05..0.4 spacing of the petals in time. Radius about 0.85 of the quad when open.',
  params: { n: 8, bloom: 1, steps: 5, stag: 0.2, day: 0 },
  glsl: `float ease3(float x) {
  float t = clamp(x, 0.0, 1.0);
  return t * t * (3.0 - 2.0 * t);
}
// Signed distance to petal k of n, and (in .y) how open it is.
vec2 petalAt(vec2 uv, float k, float n) {
  float phi = 6.2831853 * k / n + 1.5707963;
  float c = cos(phi), s = sin(phi);
  vec2 p = vec2(c * uv.x + s * uv.y, -s * uv.x + c * uv.y);
  float f = mod(k, n) / n;
  float opening = ease3((p_day - 0.1 - p_stag * f) / 0.3);
  float closing = ease3((p_day - 0.66 - p_stag * f) / 0.22);
  float o = opening * (1.0 - closing);
  float q = floor(o * p_steps + 0.5) / p_steps;
  o = mix(o, q, 0.85);
  float len = mix(0.3, 0.3 + 0.55 * p_bloom, o);
  float wd = mix(0.2, clamp(3.1416 * len * 0.85 / n, 0.1, 0.36), o) * (1.0 - 0.4 * smoothstep(0.0, 1.0, p.x / len));
  float mid = len * 0.5;
  float e = length(vec2((p.x - mid) / mid, p.y / max(wd, 0.02))) - 1.0;
  return vec2(e * min(mid, max(wd, 0.02)), o);
}
vec4 shape(vec2 uv) {
  float n = clamp(floor(p_n + 0.5), 5.0, 12.0);
  float ang = atan(uv.y, uv.x) - 1.5707963;
  float kf = ang / (6.2831853 / n);
  float k0 = floor(kf + 0.5);
  float dmin = 1.0;
  float who = 0.0;
  for (int j = 0; j < 3; j++) {
    float k = mod(k0 + float(j) - 1.0 + n, n);
    vec2 pd = petalAt(uv, k0 + float(j) - 1.0, n);
    float better = step(pd.x, dmin);
    dmin = mix(dmin, pd.x, better);
    who = mix(who, k, better);
  }
  float r = length(uv);
  float v = hash21(vec2(who, 3.1));
  float shade = mix(0.0, 0.45, step(0.5, v)) * mix(1.0, 0.0, step(0.5, EDGE) * 0.3);
  vec3 rgb = mix(c1, c0, smoothstep(0.02, 0.6, r));
  rgb = mix(rgb, c2, shade);
  return vec4(inked(rgb, dmin), fill(dmin));
}`,
});
