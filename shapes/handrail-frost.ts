import { defineShape } from '../core/define.ts';

// Distance to the centreline of a continuous bent tube, mirrored at the middle.
export const bentHandrail = defineShape({
  name: 'bent-handrail',
  about: 'A polished round grip with swept elbows, sockets and two mounting feet.',
  params: { bore: 0.076, drop: 0.46, neutral: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(abs(uv.x), uv.y);
  vec2 bend = q - vec2(0.665, -0.155);
  float side = bend.x < 0.0 ? q.y : (bend.y > 0.0 ? length(bend) - 0.155 : q.x - 0.82);
  float r = p_bore;
  float socket = smoothstep(p_drop - 0.13, p_drop - 0.12, -q.y);
  float tube = max(abs(side) - r * (1.0 + socket * 0.32), -q.y - p_drop);
  vec2 foot = abs(q - vec2(0.82, -p_drop)) - vec2(r * 1.72, 0.022);
  float base = length(max(foot, vec2(0.0))) + min(max(foot.x, foot.y), 0.0) - 0.012;
  float d = min(tube, base);
  float t = side / (r * (1.0 + socket * 0.32));
  float spec = 1.0 - smoothstep(0.06, 0.29, abs(t - 0.47));
  float bounce = 1.0 - smoothstep(0.04, 0.19, abs(t + 0.72));
  float seam = 1.0 - smoothstep(0.004, 0.016, abs(q.y + p_drop - 0.119));
  float shade = 0.22 + 0.36 * smoothstep(-0.35, 0.22, t) + 0.37 * spec + 0.29 * bounce;
  shade *= 1.0 - 0.53 * seam;
  if (base < tube) shade = 0.19 + 0.62 * smoothstep(-0.006, 0.024, q.y + p_drop);
  vec3 steel = mix(c1, c0, smoothstep(0.26, 0.56, shade)) * (0.56 + 0.44 * smoothstep(0.08, 0.46, shade));
  steel = mix(steel, c2, smoothstep(0.56, 0.96, shade));
  float luma = 0.299 * steel.r + 0.587 * steel.g + 0.114 * steel.b;
  return vec4(inked(mix(steel, vec3(luma), p_neutral * 0.94), d * 3.8), fillw(d, r));
}`,
});

export const frostSeam = defineShape({
  name: 'handrail-frost-seam',
  about: 'A broken crystalline skin and a bright advancing vein over the crown of a tube.',
  params: { bore: 0.076, front: 0, phase: 0.5, coat: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float grit = vnoise(vec2(uv.x * 39.0, p_phase * 12.0));
  float wave = vnoise(vec2(uv.x * 9.0, p_phase * 4.0));
  float y = uv.y - p_bore * (0.58 + (wave - 0.5) * 0.47);
  float x = (uv.x + 0.735) / 1.47;
  float gap = p_front - x;
  float w = p_bore * p_coat * (0.31 + 0.48 * grit) * smoothstep(0.0, 0.13, gap);
  float d = max(abs(y) - w, max(max(-x, x - 1.0), -gap) * 1.47);
  float grain = vnoise(vec2(uv.x * 74.0, uv.y * 90.0 + p_phase));
  float facet = smoothstep(-0.55, 0.65, y / max(w, 0.001) + grain - 0.5);
  vec3 ice = mix(c1, c0, facet);
  float vein = 1.0 - smoothstep(0.005, 0.018, abs(y + w * (grit - 0.6)));
  ice = mix(ice, c2, max(vein, 1.0 - smoothstep(0.0, 0.08, gap)));
  return vec4(inked(ice, d * 6.0), fillw(d, 0.035));
}`,
});

export const rimeFern = defineShape({
  name: 'handrail-rime-fern',
  about: 'A tapered crystal spine sprouts paired barbs, then small forks on the outer barbs.',
  params: { lean: 0.2, growth: 1, lower: 1, weight: 1, fan: 1, shine: 0 },
  glsl: `float needle(vec2 q, vec2 a, vec2 b, float w) {
  vec2 axis = b - a;
  float t = clamp(dot(q - a, axis) / dot(axis, axis), 0.0, 1.0);
  return length(q - a - t * axis) - w * (1.0 - 0.80 * t);
}
vec4 shape(vec2 uv) {
  float relativeY = uv.y * 1.45 + 0.32;
  bool top = relativeY >= 0.0;
  vec2 q = vec2(uv.x, abs(relativeY)) * (top ? 1.0 : 1.61);
  q.x -= q.y * (top ? p_lean : p_lean + 0.08);
  float w = 0.124 * p_weight;
  float stem = needle(q, vec2(0.0), vec2(0.0, 1.64), w);
  float d = stem;
  for (int i = 0; i < 3; i++) {
    float j = float(i);
    float run = (0.49 - j * 0.103) * p_fan;
    vec2 v = vec2(abs(q.x), q.y + (q.x < 0.0 ? 0.086 : 0.0));
    vec2 root = vec2(0.0, 0.27 + 0.37 * j);
    vec2 end = root + vec2(run, 0.53 - j * 0.062);
    d = min(d, needle(v, root, end, w * 0.77));
    vec2 joint = mix(root, end, 0.54);
    d = min(d, needle(v, joint, joint + vec2(run * 0.08, 0.27 - j * 0.052), w * 0.56));
  }
  float edge = 1.72 * (top ? p_growth : p_lower) - q.y - 0.26 * abs(q.x);
  d = max(d, -edge);
  vec3 rgb = mix(c1, c0, smoothstep(-0.025, 0.024, q.x));
  rgb = mix(rgb, top ? c2 : c1, max(1.0 - smoothstep(-0.023, 0.013, stem), p_shine * (1.0 - smoothstep(0.0, 0.24, edge))));
  return vec4(inked(rgb, d * 3.3), fillw(d, 0.095));
}`,
});
