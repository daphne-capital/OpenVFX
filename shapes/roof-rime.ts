import { defineShape } from '../core/define.ts';

export const tiledPitch = defineShape({
  name: 'tiled-pitch',
  about: 'A slope of staggered slate shingles with a round ridge and a projecting fascia.',
  params: { courses: 5, reveal: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float v = (0.5 - uv.y) / 0.9;
  float x = uv.x / (0.67 + 0.23 * clamp(v, 0.0, 1.0));
  float row = v * p_courses;
  float tile = (x + 1.0) * 4.5 + 0.5 * mod(floor(row), 2.0);
  float a = abs(fract(tile) * 2.0 - 1.0);
  float b = fract(row) + 0.08 * a * a;
  float cut = max(abs(x) - 1.0, abs(v - 0.5) - 0.5);
  float ridge = max(abs(uv.x) - 0.712, abs(uv.y - 0.51) - 0.055);
  float eave = max(abs(uv.x) - 0.92, abs(uv.y + 0.43) - 0.058);
  float reveal = max(abs(uv.x) - 0.94 * p_reveal, abs(uv.y) - 0.61 * sqrt(max(p_reveal, 0.0)));
  float d = max(min(cut, min(ridge,eave)), reveal);
  float light = 0.17 + 0.12 * hash21(vec2(floor(tile), floor(row))) + 0.18 * b;
  vec3 slate = mix(c0, c1, light) * (0.42 + 0.2 * v);
  slate *= 1.0 - 0.56 * max(smoothstep(0.85, 1.0, a), smoothstep(0.86, 0.99, b));
  if (ridge <= 0.0 || eave <= 0.0) {
    float lip = ridge <= 0.0 ? uv.y - 0.51 : uv.y + 0.43;
    slate = mix(c0 * 0.44, c2 * 0.78, smoothstep(-0.022, 0.055, lip));
    if (ridge <= 0.0 && fract(uv.x * 5.0) < 0.07) slate *= 0.5;
  }
  return vec4(inked(slate, d * 2.2), fillw(d, 0.12));
}`,
});

export const frostFrond = defineShape({
  name: 'frost-frond',
  about: 'A split crystal vein with mirrored tiers of tapered barbs, each growing its own small forks.',
  params: { width: 0.04, lean: 0, spread: 0.18, front: 1, tiers: 4 },
  glsl: `vec4 shape(vec2 uv) {
  float y = 0.48 - uv.y;
  float x = uv.x - p_lean * (y - 0.47);
  float w = p_width;
  float mainD = max(abs(x) - w * (1.0 - 0.72 * y), max(y - p_front, -y));
  float d = mainD;
  float reach = y;
  for (int i = 0; i < 6; i++) {
    float k = float(i);
    float root = 0.06 + k * 0.68 / p_tiers;
    float seed = hash21(vec2(SEED * 12.0 + sign(x), k));
    float len = p_spread * (0.74 + 0.32 * seed) * (0.8 + 0.3 * root);
    vec2 branch = vec2(abs(x), (y - root) / ASPECT);
    float along = dot(branch, vec2(0.8, 0.6));
    float side = dot(branch, vec2(-0.6, 0.8));
    float s = clamp(along / len, 0.0, 1.0);
    float bark = max(abs(side) - w * (0.86 - 0.82 * s), max(-along, along - len));
    float twig = abs(side) - 0.65 * (along - 0.36 * len);
    float fork = max(abs(twig) - 0.44 * w, max(0.36 * len - along, along - 0.76 * len));
    float age = root + (along * 0.85 + abs(side)) * ASPECT;
    float line = max(min(bark, fork), age - p_front) + 2.0 * step(p_tiers, k);
    if (line < d) {
      reach = age;
      d = line;
    }
  }
  vec3 tint = mix(c0, c1, smoothstep(-w, w, x));
  if (d < mainD) tint = mix(c0, c1, 0.32 + 0.5 * step(0.0,x));
  float polish = 1.0 - smoothstep(0.0, 0.1, abs(p_front - reach));
  vec3 ice = mix(tint, c2, max(polish, 0.7 * (1.0 - smoothstep(0.0, w * 0.5, abs(x)))));
  return vec4(ice, fillw(d, 0.052));
}`,
});
