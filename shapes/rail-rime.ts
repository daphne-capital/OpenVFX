import { defineShape } from '../core/define.ts';

export const railRime = defineShape({
  name: 'rail-rime',
  about: 'Paired split rails with grain, studs, a leading frost lip and forked needles.',
  params: { spacing: 0.29, thickness: 0.1, travel: 0.57, clusters: 10, needles: 0.21, strength: 1, layer: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, uv.y - 0.055 * uv.x);
  float row = step(0.0, q.y);
  float y = q.y + (1.0 - 2.0 * row) * p_spacing;
  float h = p_thickness;
  float rail = max(abs(q.x) - 0.94, abs(y) - h);
  float postX = abs(q.x) - 0.71;
  float post = max(abs(postX) - 0.092, abs(q.y + 0.06) - p_spacing - 0.26);
  vec2 seed = vec2(PLAY * 9.0, row * 5.0);
  if (p_layer < 0.5) {
    vec2 wood = rail < 0.0 ? vec2(q.x, y) : vec2(q.y, postX);
    float grain = vnoise(wood * vec2(5.0, 68.0) + seed);
    float bevel = smoothstep(0.18, 0.5, wood.y / h);
    vec3 timber = mix(c0, c2, bevel) * (0.25 + 0.39 * grain + 0.33 * bevel);
    if (rail >= 0.0) timber = c1 * (0.2 + 0.42 * grain + 0.15 * bevel);
    float nail = length(vec2(postX, y));
    timber = mix(timber, c1 * 0.45, fillw(nail - 0.033, 0.035));
    timber = mix(timber, c2, fillw(nail - 0.016, 0.02));
    float d = min(rail, post);
    return vec4(inked(timber, d), fillw(d, 0.11));
  }
  float front = -0.98 + 2.3 * (U - 0.035 - (1.0 - row) * 0.06) / p_travel;
  float edge = vnoise(vec2(q.x * 35.0, row) + seed);
  float top = h + 0.018 + 0.045 * edge;
  if (p_layer < 1.5) {
    float frost = vnoise(q * vec2(17.0, 26.0) + seed);
    float reach = front - q.x - 0.17 * (1.0 - frost);
    float depth = h * (0.55 + 1.4 * frost) * min(1.2, p_strength);
    float d = max(max(abs(q.x) - 0.95, -reach), max(y - top, h - depth - y));
    vec3 ice = mix(c0, c1, smoothstep(-h, h, y));
    ice = mix(ice, c2, max(smoothstep(top - 0.14, top - 0.03, y), 1.0 - smoothstep(0.0, 0.12, reach)));
    return vec4(ice, fillw(d, 0.09));
  }
  float pitch = 1.84 / p_clusters;
  float i = floor((q.x + 0.92) / pitch);
  float root = (i + 0.5) * pitch - 0.92;
  float rnd = hash21(vec2(i, row) + seed);
  float grow = smoothstep(0.0, 0.25, front - root);
  float len = min(p_needles * (0.60 + 0.45 * rnd), mix(p_spacing - h, 0.36, row)) * grow;
  float t = y - h;
  float x = abs(q.x - root - t * (rnd - 0.5) * 0.13);
  float shaft = max(x - 0.028 * (1.0 - t / max(len, 0.001)), t - len);
  float fork = min(abs(t - x * 1.2 - len * 0.3), abs(t - x * 1.4 - len * 0.59));
  float forks = max(fork - 0.016, x - min(0.38 * pitch, len * 0.5 - t * 0.28));
  float d = max(-t, min(shaft, forks));
  float mask = grow * step(0.0, i) * step(i + 0.5, p_clusters);
  vec3 ice = mix(c0, c1, rnd);
  return vec4(mix(ice, c2, smoothstep(0.35 * len, len + 0.001, t)), fillw(d, 0.035) * mask);
}`,
});
