import { defineShape } from '../core/define.ts';

export const thornDrop = defineShape({
  name: 'thorn-drop',
  about: 'Hanging water with a narrow contact neck, an inverted band of sky and a lower caustic.',
  params: { sun: 0, sweep: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, uv.y + 0.16);
  float neck = smoothstep(0.05, 1.04, q.y);
  vec2 lens = vec2(q.x * (1.22 + neck * 1.35), q.y * (1.0 - neck * 0.31));
  float d = length(lens) - 0.73;
  float horizon = smoothstep(-0.23, 0.06, -q.y + 0.32*q.x + 0.4*q.x*q.x);
  vec3 water = mix(c1, c0, 0.14 + 0.78*horizon);
  float rim = smoothstep(-0.16, -0.025, d);
  water = mix(water, c2, rim * (0.46 + 0.29*q.y));
  vec2 focus = (q - vec2(0.12, -0.43)) * vec2(1.0, 1.7);
  focus.y -= q.x*q.x * 1.45;
  water = mix(water, c2, fillw(length(focus) - 0.205, 0.17) * 0.87);
  vec2 spec = q - vec2(-0.22 + p_sweep, 0.26);
  spec.x -= spec.y * 0.48;
  float sun = fillw(length(spec * vec2(1.3, 0.88)) - 0.145 - p_sun * 0.075, 0.14);
  float pin = fillw(length(q - vec2(-0.35, -0.005)) - 0.06, 0.08);
  water = mix(water, c2, max(sun, pin));
  return vec4(inked(water, d), fillw(d, 0.6));
}`,
});

export const thornGlint = defineShape({
  name: 'thorn-glint',
  about: 'A needle of sunlight with a short crossed pair of rays and a bright central point.',
  params: { breadth: 0.205 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv) * vec2(1.32, 1.0);
  float r = length(q);
  float ray = min(q.x, q.y) - p_breadth * pow(max(0.0, 1.0 - r), 3.0);
  float d = max(ray, r - 0.93);
  float a = fillw(d, 0.13);
  float bloom = halo(r, 0.54) * EDGE;
  return vec4(mix(c0, c1, smoothstep(0.06, 0.56, r)), max(a, bloom));
}`,
});
