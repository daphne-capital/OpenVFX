import { defineShape } from '../core/define.ts';

export const lensStrip = defineShape({
  name: 'glass-lens-strip',
  about: 'A bowed optical strip with cut ends, a shifting thin film and a double reflection.',
  params: { layer: 0, ratio: 5, bevel: 0.16, bow: 0.12, phase: 0, front: 0, band: 0.08, slant: 0.11 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y + p_bow * (2.0*x*x - 0.88);
  // Measure the chamfers in lens heights, not fractions of the long axis.
  vec2 edge = vec2((abs(x) - 0.94) * p_ratio, abs(y) - 0.69 + 0.105*x*x);
  float cut = (edge.x + edge.y + 0.29) * 0.7071;
  float d = max(max(edge.x, edge.y), cut);
  float slope = x - p_slant * y + 0.032 * y*y;
  float ray = slope - p_front;
  if (p_layer < 0.5) {
    float facing = edge.x > edge.y ? sign(x) : sign(y);
    float facet = smoothstep(-p_bevel, -0.02, d);
    vec3 rim = mix(c0, c1, 0.52 + 0.43 * facing * (2.0*facet - 1.0));
    float gleam = smoothstep(0.3, 0.95, cos(8.0*x + 2.5*y - 3.0*p_phase));
    rim = mix(rim, c2, gleam * facet * 0.94);
    return vec4(inked(rim, d), fillw(d, 0.23));
  }
  float inside = d + p_bevel;
  if (p_layer < 1.5) {
    // The coating changes hue with the viewing angle, fastest near the shoulders.
    float wave = fract(p_phase - 0.34*slope + 0.14*y*y - 0.075*y);
    vec3 film = mix(c0, c1, smoothstep(0.0, 0.32, wave));
    film = mix(film, c2, smoothstep(0.34, 0.63, wave));
    film = mix(film, c0, smoothstep(0.68, 1.0, wave));
    float horizon = smoothstep(0.07, 0.11, y + 0.12*x*x);
    float focus = 1.0 - smoothstep(0.0, 0.12, abs(y + 0.31 - 0.04*x));
    film *= 0.68 + 0.29*horizon + 0.36*focus;
    return vec4(film, fillw(inside, 0.17));
  }
  float pair = min(abs(ray) - p_band, abs(ray + 1.7*p_band) - 0.23*p_band);
  float line = abs(inside + 0.08) - 0.051;
  float streak = max(line, abs(x + 0.38*y - 0.23*p_front) - 0.47);
  if (PIXEL > 0.0) streak = 1.0;
  float shine = min(max(pair, inside), streak);
  vec3 reflection = mix(c1, c0, 0.42 + 0.58*smoothstep(-0.32, 0.42, y));
  float glint = smoothstep(-0.38, 0.28, ray/p_band) * smoothstep(-0.55, -0.04, y);
  return vec4(mix(reflection, c2 * 1.55, glint * step(pair, streak)), fillw(shine, 0.1));
}`,
});
