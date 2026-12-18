import { defineShape } from '../core/index.ts';

// Project the visible hemisphere into the ball's own frame. The channels and
// their travelling highlights share coordinates, even when the ball stretches.
export const ballSeams = defineShape({
  name: 'ball-seams',
  about: 'A panelled spinning ball with recessed channels and paired lights running along them.',
  params: { layer: 0, spin: 0, tilt: 0, phase: 0, width: 0.045, length: 0.38, bow: 0.48 },
  glsl: `
float chase(float angle, float phase) {
  float behind = fract((phase - angle) / 3.141593);
  float trail = 1.0 - smoothstep(0.0, p_length, behind);
  float tip = 1.0 - smoothstep(0.024, 0.078, min(behind, 1.0 - behind));
  return max(tip, 0.82 * trail);
}
vec4 shape(vec2 uv) {
  vec2 xy = uv / 0.78;
  float edge = length(uv) - 0.78;
  float z = sqrt(max(0.0, 1.0 - dot(xy, xy)));
  vec3 n = vec3(xy, z);
  float key = dot(n, vec3(-0.46, 0.62, 0.63));
  float rim = 1.0 - smoothstep(0.0, 0.38, z);
  if (p_layer < 0.5) {
    float arc = 0.5 + 0.5 * cos(3.0 * atan(xy.y, xy.x + 0.0001) - p_phase);
    float aura = halo(abs(edge), 0.19) * (0.28 + 0.6 * arc);
    if (EDGE < 0.2) aura = stroke(edge, 0.04 + 0.065 * arc) * smoothstep(0.25, 0.6, arc);
    return vec4(mix(c0, c1, arc), aura);
  }
  vec2 axis = vec2(cos(p_tilt), sin(p_tilt));
  vec2 q = vec2(dot(xy, axis), dot(xy, vec2(-axis.y, axis.x)));
  float angle = p_spin + (PLAY - 0.5) * 1.8;
  float ct = cos(angle), st = sin(angle);
  float h = 0.93 * q.y + 0.36756 * z;
  float depth = 0.93 * z - 0.36756 * q.y;
  vec3 v = vec3(q.x * ct + depth * st, h, depth * ct - q.x * st);
  float bow = abs(v.x) - p_bow - 0.72 * v.y * v.y;
  vec3 dist = vec3(abs(v.x), abs(v.y), abs(bow) / (1.0 + 0.7 * abs(v.y)));
  float d = min(dist.x, min(dist.y, dist.z));
  float w = max(p_width, PIXEL * 1.15);
  float inside = fillw(edge, 0.16);
  if (p_layer < 1.5) {
    float lit = smoothstep(-0.45, 0.98, key);
    if (EDGE < 0.2) lit = 0.28 + 0.45 * step(0.22, key) + 0.27 * step(0.84, key);
    float sidePanel = smoothstep(-0.035, 0.035, bow);
    vec3 leather = mix(c1, c0, lit * (0.93 - 0.46 * sidePanel)) * (0.45 + 0.42 * lit);
    leather = mix(leather, c2, 0.3 * rim + 0.25 * smoothstep(0.93, 1.0, key));
    leather *= 1.0 - 0.69 * stroke(d, 2.35 * w);
    return vec4(inked(leather, edge), inside);
  }
  if (p_layer < 2.5) {
    float narrow = stroke(d, 0.83 * w);
    vec3 line = mix(c1, c0, 0.4 + 0.6 * narrow);
    return vec4(line, inside * stroke(d, 1.34 * w));
  }
  float a = atan(v.y, v.z + 0.0001);
  float b = atan(v.x, v.z + 0.0001);
  vec3 run = vec3(chase(a, p_phase), chase(b, -p_phase + 0.9), chase(a, p_phase + 1.65 + sign(v.x) * 0.47));
  vec3 light = run * vec3(halo(dist.x, w * 3.4), halo(dist.y, w * 3.4), halo(dist.z, w * 3.4));
  float glow = max(light.x, max(light.y, light.z));
  float head = max(run.x * stroke(dist.x, w * 1.42), max(run.y * stroke(dist.y, w * 1.42), run.z * stroke(dist.z, w * 1.42)));
  float coverage = max(head, glow);
  if (EDGE < 0.2) coverage = step(0.34, coverage);
  float peak = max(head, glow * 0.98);
  vec3 hot = mix(c0, c1, smoothstep(0.3, 0.86, peak));
  vec3 glint = max(c2, 1.65 * c0 + 0.65 * c1);
  return vec4(mix(hot, glint, smoothstep(0.65, 0.9, peak)), coverage * inside);
}`,
});
