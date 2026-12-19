import { defineShape } from '../core/define.ts';

// Coordinates in the plane of the sprig: x crosses the stalk and y runs up it.
export const foldingLeaves = defineShape({
  name: 'folding-leaves',
  about: 'Paired, ribbed leaf blades folding up a stalk and their oblique projection.',
  params: { layer: 0, pairs: 3, breadth: 0.14, spread: 1.22, fold: 0.82, clock: 0, lag: 0.23, cast: 0.36, swing: 0, seed: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 axis = vec2(0.55, 0.83516);
  vec2 across = vec2(axis.y, -axis.x);
  vec2 q = vec2(dot(uv, across) + 0.17, dot(uv, axis) + 0.58);
  bool shade = p_layer < 0.5;
  // The stalk rises from the surface. Its projection meets the real stem at the foot.
  float h = clamp(q.y, 0.0, 1.0);
  float bend = 0.055 * h * (1.0 - h) * 4.0 + p_swing * h;
  float stalk = length(vec2(q.x - bend - (shade ? p_cast * h : 0.0), q.y - h)) - mix(0.029, 0.015, h);
  if (p_layer > 0.5 && p_layer < 1.5) {
    vec3 stem = mix(c1, c0, 0.5 + 0.5 * h);
    stem = mix(stem, c2, 0.7 * smoothstep(0.0, 0.012, bend - q.x));
    return vec4(inked(stem, stalk * 5.0), fillw(stalk, 0.14));
  }
  float d = shade ? stalk - 0.004 : 2.0;
  vec3 paint = c0;
  for (int i = 0; i < 7; i++) {
    float index = float(i);
    float pair = floor(index * 0.5);
    bool tip = index == 2.0 * p_pairs;
    float activeLeaf = step(index, 2.0 * p_pairs);
    float side = mod(index, 2.0) * 2.0 - 1.0;
    float rank = pair / max(p_pairs - 1.0, 1.0);
    float jitter = fract(p_seed + index * 0.618) - 0.5;
    float base = 0.16 + 0.152 * (3.0 - p_pairs);
    float y = tip ? 1.0 : base + (0.79 - base) * rank + side * 0.023 + jitter * 0.023;
    float x = 0.22 * y * (1.0 - y) + p_swing * y;
    float t = p_clock - p_lag * (y + 0.1 * side);
    float closed = p_fold * smoothstep(0.04, 0.33, t) * (1.0 - smoothstep(0.46, 0.78, t));
    float angle = tip ? 0.1 + jitter * 0.25 : side * (p_spread - rank * 0.19 + jitter * 0.13) * (1.0 - closed * 0.72);
    vec2 dir = vec2(sin(angle), cos(angle));
    float blade = (tip ? 0.43 : 0.56 - 0.105 * rank) * (1.0 + 0.1 * jitter);
    vec2 local = q - vec2(x, y);
    // Project the lifted tip farther across the ground than the joint.
    if (shade) {
      local.x -= p_cast * y;
      dir.x += p_cast * (dir.y * 0.44 + 0.43 * closed);
    }
    float along = dot(local, dir) / max(dot(dir, dir), 0.09);
    float s = clamp(along / blade, 0.0, 1.0);
    float arch = 4.0 * s * (1.0 - s);
    float v = dot(local, vec2(dir.y, -dir.x)) / length(dir) - side * 0.031 * arch;
    float span = p_breadth * (blade / 0.55) * (1.0 - 0.71 * closed);
    float edge = span * arch * (1.18 - 0.45 * s) * (1.0 + sign(v) * 0.18 * closed);
    float leaf = mix(2.0, max(abs(v) - edge, max(-along, along - blade)), activeLeaf);
    if (leaf < d) {
      d = leaf;
      if (!shade) {
        float face = smoothstep(-0.003, 0.003, v);
        vec3 deep = mix(c1, c0, 0.18 + 0.43 * s);
        vec3 sun = mix(c0, c2, 0.23 + 0.53 * s + 0.17 * closed);
        paint = mix(sun, deep, face);
        float ribs = abs(fract((s - 0.19 * abs(v) / span) * 4.0 + 0.5) - 0.5);
        float vein = (1.0 - smoothstep(0.032, 0.087, ribs)) * smoothstep(0.0, 0.04, edge - abs(v));
        float spine = fillw(abs(v) - 0.013 * (1.0 - s), 0.065);
        paint = mix(paint, c2, max(0.68 * vein, 0.92 * spine));
      }
    }
  }
  if (shade) {
    vec3 shadow = mix(c1, c0, 0.12 + 0.15 * h) * (0.28 + 0.17 * h);
    return vec4(shadow, fillw(d, mix(0.13, 0.34, smoothstep(0.0, 0.04, stalk))));
  }
  return vec4(inked(paint, d * 3.8), fillw(d, 0.18));
}`,
});
