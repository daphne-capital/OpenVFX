import { defineShape } from '../core/index.ts';

// A projection of one bent frond. Work along the midrib so the cast leaflets stay
// attached while the tip waves. Their lengths and spacing differ on the two sides.
export const frondShade = defineShape({
  name: 'frond-shade',
  about: 'Cast shadow of a palm frond with a penumbra that widens towards the tip.',
  params: { root: 0, angle: 0, bend: 0.1, breadth: 1, blade: 1, blur: 1, tint: 0.2, phase: 0, weight: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 axis = vec2(cos(p_angle), sin(p_angle));
    vec2 delta = uv - vec2(-0.78, p_root);
    vec2 q = vec2(dot(delta, axis), dot(delta, vec2(-axis.y, axis.x)));
    float t = clamp(q.x / 1.56, 0.0, 1.0);
    q.y -= p_bend * t * (1.0 - t) * 4.0;
    float d = length(q - vec2(t * 1.56, 0.0)) - mix(0.035, 0.009, t);
    float side = sign(q.y);
    float h = abs(q.y);
    for (int i = 0; i < 8; ++i) {
      float n = float(i);
      float a = n / 7.0;
      float offset = sin(3.7 * n + p_phase + side);
      float base = 0.23 + 1.08 * a + 0.024 * side + 0.019 * offset;
      float span = (0.245 + 0.104 * sin(a * 4.1 + 0.6) - 0.093 * a + 0.035 * offset) * p_breadth;
      float f = clamp(h / span, 0.0, 1.0);
      float bow = f * (1.0 - f);
      float along = f * (0.19 + 0.125 * sin(3.2 * a) + 0.036 * offset) + 0.25 * bow;
      float width = (0.051 + 0.013 * offset) * (0.72 * (1.0 - f) + 2.35 * bow) * p_blade;
      float leaf = length(vec2((q.x - base - along) * 0.72, h - span * f)) - width;
      d = min(d, leaf);
    }
    float blur = p_blur * (0.009 + 0.038 * t);
    float body = fillw(d, 0.11);
    float fringe = halo(max(d, 0.0), blur);
    vec3 shade = mix(c1, c0, p_tint * (0.66 + 0.34 * t));
    vec3 edge = mix(shade, c0, 0.12);
    float mask = EDGE > 0.2 ? mix(body, fringe, 0.52) : fillw(d - blur * 0.085, 0.1);
    return vec4(mix(edge, shade, body), mask * p_weight);
  }`,
});
