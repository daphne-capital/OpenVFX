// A scrap of paper for cut-and-paste lettering: a torn-edged rectangle with a curled corner and a dab of glue beside it.
import { defineShape } from '../core/define.ts';

/**
 * A torn scrap of paper. `w` and `h` are its half-width and half-height as fractions of the quad's half-size. `tear`
 * roughens the cut edge (0 is a clean cut). `curl` lifts its top-right corner into a folded flap showing the
 * underside (0 lies flat, 1 a large flap). `glue` is a dab of glue spread past its bottom-left corner (0 none).
 * c0 is the paper, c1 its underside and a stripe of another page across its top, c2 the glue.
 */
export const scrap = defineShape({
  name: 'scrap',
  about: 'A torn paper scrap with a curled corner and a dab of glue: c0 paper, c1 underside and page stripe, c2 glue.',
  params: { w: 0.7, h: 0.78, tear: 0.5, curl: 0.5, glue: 0, stripe: 0.5 },
  glsl: `float boxD(vec2 q, vec2 hs) {
  vec2 e = abs(q) - hs;
  return length(max(e, 0.0)) + min(max(e.x, e.y), 0.0);
}
vec4 shape(vec2 uv) {
  vec2 hs = vec2(p_w, p_h);
  vec2 n = vec2(0.7071068);
  float f = dot(hs, n) * (1.0 - 0.6 * p_curl);
  float s = dot(uv, n) - f;
  float rough = p_tear * 0.07 * (vnoise(uv * 6.0 + SEED * 17.0) - 0.5) * 2.0 + p_tear * 0.02 * (vnoise(uv * 19.0 + SEED * 5.0) - 0.5);
  float d = boxD(uv, hs) + rough;
  bool flap = false;
  if (p_curl > 0.001) {
    // The corner past the fold line is folded back over the paper: it is cut off there and its underside shows on the paper.
    d = max(d, s);
    flap = s < 0.0 && boxD(uv - 2.0 * n * s, hs) < 0.0;
  }
  vec2 gc = vec2(-p_w * 0.78, -p_h * 0.8);
  float gd = length((uv - gc) * vec2(1.0, 1.25)) - p_glue * 0.28 * (1.0 + 0.2 * sin(atan(uv.y - gc.y, uv.x - gc.x) * 3.0 + SEED * 9.0));
  float paperA = fill(d);
  float glueA = p_glue > 0.01 ? fill(gd) : 0.0;
  float band = step(p_h * (1.0 - 0.5 * p_stripe) - 0.05 * hash21(vec2(SEED, 3.0)), uv.y) * step(0.001, p_stripe);
  vec3 paper = mix(c0, c1, band * 0.55);
  vec3 col = flap ? c1 : paper;
  float a = max(paperA, glueA);
  vec3 rgb = paperA >= glueA ? inked(col, d) : inked(c2, gd);
  return vec4(rgb, a);
}`,
});
