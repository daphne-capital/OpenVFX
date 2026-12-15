// Shape for the blush swipe: a rounded cheek with a warm wash that is deepest at its apple and softens toward its edge.
import { defineShape } from '../core/define.ts';

/**
 * A cheek: a slightly wide oval of colour, `radius` across (a share of the quad's half-size), with its apple, the
 * deepest spot, at the centre. `edge` is how far the wash softens toward its rim (0 a clean edge, 1 a wash that fades
 * from the centre) and `depth` how deep the colour is: in soft themes it is the wash's opacity, in flat themes (which
 * cannot be see-through) the size of the apple, drawn as a second solid colour. c0 is the wash, c1 the apple.
 */
export const cheekWash = defineShape({
  name: 'cheek-wash',
  about: 'A warm wash on a rounded cheek, deepest at its apple (c1) and softening into c0 toward the rim; depth sets how deep.',
  params: { radius: 0.7, edge: 0.2, depth: 0.7, px: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(0.88, 1.0);
  float r = length(q);
  float d = r - p_radius;
  float soft = clamp(EDGE * 1.2, 0.0, 1.0);
  float cel = 1.0 - smoothstep(0.1, 0.4, EDGE);
  float w = 0.012 + p_edge * p_radius * 0.9 * soft;
  float cover = 1.0 - smoothstep(-w, 0.0, d);
  cover = mix(cover, step(d, 0.0), step(0.5, p_px));
  float apple = 1.0 - smoothstep(0.0, p_radius * (0.45 + 0.4 * p_depth), r);
  float level = mix(1.0, (0.3 + 0.6 * p_depth) * (0.6 + 0.4 * apple), soft);
  float core = mix(apple, step(r, p_radius * (0.25 + 0.3 * p_depth)), cel);
  vec3 col = mix(c0, c1, core);
  col = mix(col, inked(col, d), cel);
  return vec4(col, cover * level);
}`,
});
