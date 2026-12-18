import { defineShape } from '../core/index.ts';

// One stem with staggered, pointed leaves. Its local y coordinate follows the bow
// of the stem; each blade is measured in its own tilted frame from base to tip.
export const plantCast = defineShape({
  name: 'plant-cast',
  about: 'A bowed plant silhouette with alternating leaves and flecks of light caught in the shade.',
  params: {
    dx: 0.8, dy: 1.2, bow: 0.1, pairs: 3, spread: 0.3, blade: 0.12,
    depth: 0.5, softness: 0.04, dew: 0.3, phase: 0, beat: 0.5, calm: 0,
  },
  glsl: `float bladeDist(vec2 point, vec2 axis, float breadth, float curl) {
  float span = length(axis);
  vec2 along = axis / span;
  float t = dot(point, along) / span;
  float s = clamp(t, 0.0, 1.0);
  float arch = 4.0 * s * (1.0 - s);
  float across = dot(point, vec2(-along.y, along.x)) - curl * arch;
  float w = breadth * arch * (1.24 - 0.48 * s);
  return length(vec2(across, span * (t - s))) - w;
}
vec4 shape(vec2 uv) {
  vec2 stem = vec2(p_dx, p_dy);
  float len = length(stem);
  vec2 axis = stem / len;
  vec2 side = vec2(axis.y, -axis.x);
  vec2 root = vec2(-0.09, -0.36);
  vec2 point = uv - root;
  float t = clamp(dot(point, axis) / len, 0.0, 1.0);
  float bend = p_bow * 4.0 * t * (1.0 - t);
  float dist = length(point - stem * t - side * bend) - mix(0.023, 0.007, t);
  float light = 0.0;
  float band = 0.0;
  for (int i = 0; i < 7; ++i) {
    float n = float(i);
    float present = step(n, 2.0 * p_pairs);
    float signX = mod(n, 2.0) < 0.5 ? -1.0 : 1.0;
    float along = 0.17 + 0.65 * (floor(n * 0.5) + (signX + 1.0) * 0.115) / p_pairs;
    bool tip = n == 2.0 * p_pairs;
    if (tip) along = 0.80;
    vec2 origin = stem * along + side * (p_bow * 4.0 * along * (1.0 - along));
    float size = (1.14 - along * 0.42) * (0.94 + 0.09 * sin(n * 3.7 + p_phase));
    vec2 dir = axis * (0.11 + 0.14 * along) + side * signX * p_spread * size;
    if (tip) dir = axis * 0.34 - side * p_bow * 0.74;
    vec2 q = point - origin;
    float d = mix(4.0, bladeDist(q, dir, p_blade * size, signX * 0.032 * size), present);
    if (d < dist) band = signX * 0.5 + 0.5;
    dist = min(dist, d);
    // Dappled points stay on the ground, appearing in sequence along the spray.
    vec2 spot = q - dir * (0.47 + 0.12 * sin(n * 1.8 + p_phase));
    float wave = 0.5 + 0.5 * cos(12.56637 * U + 4.1 * n + p_phase);
    float twinkle = mix(wave * wave * wave, 0.32, p_calm);
    vec2 a = abs(spot);
    float star = min(a.x + 0.22 * a.y, a.y + 0.28 * a.x);
    float radius = p_dew * (0.002 + 0.012 * twinkle);
    light = max(light, present * fillw(star - radius, 0.04) * (0.25 + 0.75 * twinkle));
  }
  float shade = fillw(dist, 0.28);
  float edge = halo(max(dist, 0.0), p_softness);
  float coverage = mix(shade, edge, 0.46);
  vec3 pigment = mix(c0, c1, 0.14 + 0.44 * band);
  pigment = mix(pigment, c2, smoothstep(-0.055, 0.012, dist) * 0.44);
  vec3 rgb = pigment * p_depth * (1.1 - 0.27 * p_beat);
  return vec4(mix(rgb, c2, light), coverage);
}`,
});
