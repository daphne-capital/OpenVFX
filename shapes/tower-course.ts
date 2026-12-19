import { defineShape } from '../core/define.ts';

// Each hinged section carries its own masonry and the matching course of a continuous fault.
export const towerCourse = defineShape({
  name: 'tower-course',
  about: 'A battlement, shaft or plinth with dressed stone, recessed arrow slit and a climbing fissure.',
  params: { tier: 1, side: 1, grain: 0, split: 0, travel: 0, vein: 0.04, margin: 1.2 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(p_side, 1.0) * p_margin;
  float y = q.y;
  float level = y * 0.5 + 0.5;
  float x = abs(q.x);
  float battlement = step(1.5, p_tier);
  float foot = 1.0 - step(0.5, p_tier);
  float ledge = max(foot * step(y, -0.55), battlement * step(0.08, y));
  float lip = max(foot * step(y, -0.79), battlement * step(0.32, y));
  float span = 0.72 + 0.115 * ledge + 0.11 * lip;
  float wall = max(x - span, abs(y) - 0.995);
  float notch = max(abs(x - 0.34) - 0.157, 0.56 - y);
  if (p_tier > 1.5) wall = max(wall, -notch);

  // The fault returns to the mortar joint at either end, so neighbouring courses line up.
  float k = level * 6.0;
  float i = floor(k);
  float a = (hash21(vec2(i, p_grain)) - 0.5) * 0.58;
  float b = (hash21(vec2(i + 1.0, p_grain)) - 0.5) * 0.58;
  float seam = mix(a, b, fract(k)) * min(1.0, min(level, 1.0 - level) * 6.0) - 0.17;
  float junction = (hash21(vec2(2.0, p_grain)) - 0.5) * 0.58 - 0.17;
  float fork = abs(q.x - (junction + (level - 0.33333) * 1.62 + 0.07 * sin(3.14159 * k)));
  float branch = max(fork, max(0.33333 - level, level - 0.88) * 3.0);
  float fault = min(abs(q.x - seam), branch * 1.75);
  float edge = max(fault - p_vein, level - p_travel);
  float split = min(p_split - fault, p_travel - level);
  wall = max(wall, split - 0.018);
  float row = level * 3.0;
  float column = (q.x + 0.72) * 1.39 + 0.5 * mod(floor(row), 2.0);
  vec2 joint = abs(fract(vec2(column, row)) - 0.5);
  float mortar = max(joint.x, joint.y);
  float noise = hash21(floor(vec2(column, row)) + p_grain);
  vec3 rock = mix(c0, c1, 0.18 + 0.42 * noise);
  rock = mix(rock, c2, 0.24 * step(0.58, noise));
  rock *= 0.82 + 0.18 * step(q.x, 0.32) - 0.27 * step(0.41, q.x);
  rock = mix(rock, c2, 0.52 * step(0.81, fract(row)));
  rock *= 1.0 - 0.54 * smoothstep(0.445, 0.49, mortar);
  if (ledge > 0.5 && lip < 0.5) rock = mix(c1 * 0.54, c2, 0.22);
  if (p_tier > 0.5) {
    vec2 arch = vec2(q.x - 0.13, y + 0.29 * battlement);
    float slit = max(abs(arch.x) - 0.103, max(-arch.y - 0.34, arch.y + 1.4 * abs(arch.x) - 0.32));
    rock = mix(rock, c2, fillw(slit - 0.048, 0.16));
    rock = mix(rock, 0.18 * c1, fillw(slit, 0.13));
  }
  float rim = max(fault - p_split - p_vein, level - p_travel);
  rock = mix(rock, c1 * 0.12, fillw(rim - 0.035, 0.11));
  rock = mix(rock, c2 * 1.28, fillw(edge, 0.09));
  return vec4(inked(rock, wall), fillw(wall, 0.23));
}`,
});
