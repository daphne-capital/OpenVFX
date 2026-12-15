import { defineShape } from '../core/define.ts';

/**
 * A heavy curtain hung from the top of its quad (y = 0.9), seen from the front, lifting from a weighted hem. `hem` is
 * where the hem is (-1 at the floor of the quad, 0.9 at the top, where nothing is left; it may go a little past); `scallop` drags the hem up
 * unevenly between the folds; `folds` is the number of deep folds and `depth` how dark they are. The hem is trimmed with
 * a band and a fringe in the third colour.
 */
export const stageCurtain = defineShape({
  name: 'stage-curtain',
  about: 'A velvet curtain with deep vertical folds, lifting from its hem, with a trimmed, fringed hem edge.',
  params: { hem: -0.95, scallop: 0, folds: 5, depth: 0.7, sway: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x, y = uv.y;
  float top = 0.9;
  float wave = 0.5 + 0.5 * cos(x * p_folds * 3.14159 + p_sway);
  float hem = min(p_hem + p_scallop * wave, top + 0.12);
  float dCloth = max(max(y - top, hem - y), abs(x) - 0.97);
  // The fringe: short teeth hanging below the hem.
  float tooth = abs(fract(x * 11.0) - 0.5) / 11.0 - 0.016;
  float dFringe = max(max(y - hem + 0.01, hem - 0.1 - y), max(max(tooth, abs(x) - 0.97), y - top));
  float d = min(dCloth, dFringe);
  // Folds: deep bands that lean a little with the height; a flat style draws three steps of shade.
  float f = x * p_folds * 3.14159 + p_sway + 0.25 * sin(y * 3.0 + p_sway);
  float s = 0.5 + 0.5 * cos(f);
  if (EDGE < 0.2) s = min(floor(s * 3.0), 2.0) / 2.0;
  vec3 rgb = mix(c1, c0, mix(1.0, s, p_depth));
  // The gathered cloth is darker near the top, where it hangs from the rod.
  rgb = mix(rgb, c1, 0.35 * smoothstep(0.35, 0.9, y));
  // The hem trim: a band of the third colour just above the hem edge.
  float band = 1.0 - smoothstep(-0.004, 0.004, y - hem - 0.07);
  float inFringe = step(hem - 0.1, y) * step(y, hem + 0.01);
  rgb = mix(rgb, c2, max(band * step(hem, y), 0.0) * 0.95);
  rgb = mix(rgb, c2, inFringe * step(y, hem) * 1.0);
  return vec4(inked(rgb, d), fill(d));
}`,
});
