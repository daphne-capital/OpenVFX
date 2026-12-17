import { defineShape } from '../core/define.ts';

export const windCrown = defineShape({
  name: 'wind-crown',
  about: 'A leafy crown with scalloped edges and patches of sunlight across the upper boughs.',
  params: { roll: 0, tilt: 0, flip: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2((uv.x - p_tilt * uv.y) * p_flip, uv.y);
  float r = p_roll;
  float top = length(q - vec2(0.04 + 0.04*r, 0.39)) - 0.46;
  float left = length(q - vec2(-0.31, 0.12 + 0.04*r)) - 0.43;
  float right = length(q - vec2(0.33, 0.02 - 0.04*r)) - 0.42;
  float foot = length(q - vec2(0.02, -0.28)) - 0.49;
  float base = length(q - vec2(-0.34, -0.26)) - 0.34;
  float d = min(min(top, left), min(right, min(foot, base)));
  float shade = min(length(q - vec2(-0.30, -0.53)), length(q - vec2(0.33, -0.44))) - 0.47;
  float sun = min(length(q - vec2(0.13, 0.08)), length(q - vec2(-0.37, -0.05))) - 0.43;
  vec3 paint = mix(c1 * 0.68, c0, smoothstep(-0.02, 0.04, shade + 0.04*r));
  paint = mix(paint, c2, smoothstep(-0.02, 0.05, sun + 0.05*r) * smoothstep(0.08, 0.3, q.y));
  return vec4(inked(paint, d), fill(d));
}`,
});

// The nearest lights are found by horizontal position. Only three neighbours on
// either side need testing, even with the largest horizontal swing.
export const windingFireflies = defineShape({
  name: 'winding-fireflies',
  about: 'A winding chain of lights with warm cores, each pulsing at a different phase.',
  params: { count: 9, angle: 0, force: 1, lag: 0.5, curl: 0.45, spark: 0.14 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 point = uv * vec2(4.1, 1.95);
  float nearest = floor((point.x / 6.6 + 0.5) * (p_count - 1.0) + 0.5);
  float distanceToLight = 10.0;
  float tint = 0.0;
  for (int i = -3; i <= 3; i++) {
    float index = clamp(nearest + float(i), 0.0, p_count - 1.0);
    float s = index / (p_count - 1.0);
    float phase = p_angle - 6.2831853 * s * p_lag;
    vec2 centre = vec2(6.6 * (s - 0.5) + 0.16 * p_force * sin(phase),
                       p_curl * sin(12.566371 * s + 0.6 * p_force * cos(phase)));
    float radius = p_spark * (1.0 + 0.21 * p_force * sin(p_angle + index * 2.4));
    float d = length(point - centre) / max(radius, 0.001);
    if (d < distanceToLight) {
      distanceToLight = d;
      tint = fract(index * 0.5) * 2.0;
    }
  }
  float d = distanceToLight - 0.8;
  vec3 paint = mix(c2, mix(c0, c1, tint), smoothstep(0.1, 0.7, distanceToLight));
  float a = max(fill(d), EDGE * 0.38 * halo(max(0.0, d), 0.52));
  return vec4(inked(paint, d), a);
}`,
});
