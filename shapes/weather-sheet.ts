// A sheet of falling water: a tall band of streaks that run downward, for waterfalls and spills.
import { defineShape } from '../core/define.ts';

/**
 * A falling sheet. The water leaves the lip at uv.y = lip (a little below the quad's top, so the sheet never meets the quad's edge there) and vanishes at the quad's bottom. The sheet
 * is `width` wide at the top (a share of the quad's half-width) and spreads a little as it falls. Streaks run down it:
 * `cells` is a whole number of streak cycles per layer period (the loop closes only for a whole number), `rows` how
 * many streaks tall it is. A soft style fades the sheet out toward its foot and softens its sides; a flat one narrows
 * it to a point instead, so nothing is half-see-through. `keep` is how much of the fall still runs: below 1 the sheet
 * dries up from the lip downward. Colour: c0 the body of the water, c1 its streaks, c2 its brightest glints.
 */
export const sheet = defineShape({
  name: 'weather-sheet',
  about: 'A tall sheet of streaked falling water that spreads and vanishes toward its foot; it dries up from the top when keep falls below 1.',
  params: { width: 0.6, widen: 0.35, rows: 3, cells: 3, keep: 1, lip: 0.95 },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  float soft = clamp((EDGE - 0.2) * 5.0, 0.0, 1.0);
  float yy = (p_lip - uv.y) / (p_lip + 1.0);
  float below = step(0.0, yy);
  yy = max(yy, 0.0);
  float w = p_width * (1.0 + p_widen * yy);
  w *= 1.0 - (1.0 - soft) * smoothstep(0.65, 1.0, yy);
  float col = floor((uv.x / max(w, 0.001) * 0.5 + 0.5) * 13.0);
  float h = hash21(vec2(col, 3.0));
  float s = sin(6.2831853 * (uv.y * (1.1 + 0.6 * h) * p_rows + U * p_cells + h * 6.0));
  float streak = mix(step(0.3, s), smoothstep(-0.3, 0.9, s), soft);
  float cut = 1.02 - p_keep;
  float keep = mix(step(cut, yy), smoothstep(cut - 0.04, cut + 0.14, yy), soft);
  keep = max(keep, step(0.999, p_keep));
  float side = 1.0 - soft * 0.6 * smoothstep(0.5, 1.0, abs(uv.x) / max(w, 0.001));
  float foot = 1.0 - soft * smoothstep(0.62, 1.0, yy);
  float a = fill(abs(uv.x) - w) * keep * side * foot * below;
  float hi = smoothstep(0.82, 1.0, s) * mix(0.8, 0.5, soft);
  return vec4(mix(mix(c0, c1, streak * 0.85), c2, hi), a);
}`,
});
