import { defineShape } from '../core/define.ts';

export const toastCup = defineShape({
  name: 'toast-cup',
  about: 'A fluted drinking cup with a hollow handle, rolled lip and a cap of froth.',
  params: { side: 1, tilt: 0.3, foam: 0.13 },
  glsl: `float toastBox(vec2 q, vec2 b, float r) {
  vec2 d = abs(q) - b + r;
  return length(max(d, vec2(0.0))) + min(max(d.x, d.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  vec2 v = vec2(uv.x * p_side, uv.y);
  float cs = cos(p_tilt), sn = sin(p_tilt);
  vec2 q = vec2(dot(v, vec2(cs, sn)), dot(v, vec2(-sn, cs)));
  float x = abs(q.x);
  float wall = 0.355 + 0.045 * q.y;
  float body = toastBox(q + vec2(0.0, 0.04), vec2(wall, 0.515), 0.065);
  float handle = abs(toastBox(q - vec2(0.455, 0.005), vec2(0.224, 0.30), 0.15)) - 0.069;
  float base = toastBox(q + vec2(0.0, 0.523), vec2(0.38, 0.071), 0.05);
  float lip = toastBox(q - vec2(0.0, 0.465), vec2(0.425, 0.065), 0.05);
  float froth = length(q - vec2(-0.215, 0.515)) - p_foam;
  froth = min(froth, length(q - vec2(-0.02, 0.55)) - 1.25 * p_foam);
  froth = min(froth, length(q - vec2(0.187, 0.507)) - 1.07 * p_foam);
  froth = min(froth, toastBox(q - vec2(0.0, 0.518), vec2(0.337, 0.069), 0.066));
  float drip = toastBox(q - vec2(-0.21, 0.445), vec2(0.066, p_foam * 1.26), 0.061);
  float head = min(min(lip, froth), drip);
  float d = min(min(body, handle), min(head, base));
  vec3 paint = mix(c1, c0, fillw(x - wall + 0.085, 0.32));
  float flute = toastBox(vec2(abs(q.x) - 0.175, q.y + 0.062), vec2(0.04, 0.304), 0.038);
  paint = mix(paint, mix(c0, c2, 0.52), fillw(flute, 0.16));
  float gem = x + 0.64 * abs(q.y + 0.06);
  paint = mix(paint, c1, fillw(gem - 0.134, 0.22));
  paint = mix(paint, c2, fillw(gem - 0.079, 0.16));
  paint = mix(mix(c1, c0, fillw(handle + 0.035, 0.19)), paint, fillw(body, 0.32));
  paint = mix(paint, c1, fillw(base, 0.23));
  paint = mix(paint, c2, fillw(base + 0.034, 0.12));
  paint = mix(paint, c1, fillw(head - 0.032, 0.16));
  paint = mix(paint, c2, fillw(head, 0.23));
  return vec4(inked(paint, d), fillw(d, 0.34));
}`,
});
