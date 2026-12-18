import { defineShape } from '../core/define.ts';

// Project from narrow gaps in a bough to wider, more widely spaced patches below.
export const sunbreak = defineShape({
  name: 'sunbreak',
  about: 'Sloping sun shafts with split edges, or their foreshortened footprints on the forest floor.',
  params: { count: 4, breadth: 1, slant: 0.7, fan: 1, energy: 1, heat: 1, ground: 0, sway: 0, amber: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float down = (0.8 - uv.y) / 1.58;
  float power = p_energy;
  float soft = step(0.2, EDGE);
  float strength = 0.0;
  float haze = 0.0;
  float glint = 0.0;
  for (int i = 0; i < 6; ++i) {
    float n = float(i);
    if (n < p_count) {
      float seed = hash21(vec2(n + 0.41, PLAY));
      float lane = (n / (p_count - 1.0) - 0.5) * 2.0;
      float reach = 0.90 + 0.09 * seed;
      float t = mix(down, reach, p_ground);
      float axis = p_slant * (t - 0.5) + lane * (0.21 + t * 0.24 * p_fan);
      axis += 0.06 * (seed - 0.5) + p_sway * (0.3 + t);
      float width = (0.043 + 0.086 * seed) * (0.70 + t * 0.99) * p_breadth;
      width *= (1.0 + 0.36 * p_ground) * mix(sqrt(power) * smoothstep(0.0, 0.22, power), 0.55 + 0.45 * power, soft);
      float x = (uv.x - axis) / max(0.001, width);
      float top = 0.02 + 0.09 * seed;
      float end = reach * mix(0.48 + 0.52 * smoothstep(0.0, 0.48, power), 1.0, soft);
      float edge = max(top - down, down - end);
      float side = abs(x) - 0.8;
      float cut = abs(x + 0.39 + 0.09 * p_sway) - 0.085;
      float body = max(side, -cut);
      float satellite = abs(x - 1.15) - 0.095;
      float dist = max(min(body, satellite) * width, edge);
      float oval = length(vec2(x, (down - reach) * 39.0 / max(power, 0.05))) - smoothstep(0.38, 0.76, power);
      dist = mix(dist, oval * 0.035, p_ground);
      float face = fillw(dist, 0.13);
      float mist = halo(max(dist, 0.0), 0.055 + 0.04 * seed);
      float light = smoothstep(top - 0.09, top + 0.17, down) * (1.0 - smoothstep(0.29, 1.07, down));
      float band = 0.48 + 0.52 * exp(-3.9 * x * x);
      float value = mix(face, (0.56 * face + 0.44 * mist) * band * mix(light, 1.0, p_ground), soft);
      strength = max(strength, value);
      haze = max(haze, mist * light);
      glint = max(glint, face * smoothstep(0.55, 0.95, band));
    }
  }
  float warmth = clamp(0.28 + 0.56 * down + 0.14 * p_ground, 0.0, 1.0);
  vec3 shade = mix(c1, c1 * c1 * c1 * c1, p_amber);
  vec3 sun = mix(c0, shade, mix(warmth, 0.84, p_amber));
  sun = mix(sun, c2, 0.23 * glint + 0.06 * (1.0 - warmth));
  vec3 lightColor = mix(c2, sun, p_heat);
  float a = mix(strength, (strength + 0.16 * haze) * power, soft);
  float fringe = max(abs(uv.x), abs(uv.y));
  a *= 1.0 - smoothstep(0.92, 1.0, fringe);
  return vec4(lightColor * mix(0.56 + 0.44 * power, 1.0, soft), a);
}`,
});

export const sunBough = defineShape({
  name: 'sun-bough',
  about: 'A forked branch bearing paired, pointed leaves with a sunlit rim.',
  params: { bend: 0, spread: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float along = (uv.x + 0.92) / 1.77;
  float stem = uv.y + 0.23 * sin(3.8 * along) - p_bend * along;
  float d = max(abs(stem) - (0.062 - 0.048 * along), max(-along, along - 1.0));
  float vein = 0.0;
  for (int i = 0; i < 7; ++i) {
    float n = float(i);
    float s = 0.10 + 0.126 * n;
    float side = mod(n, 2.0) * 2.0 - 1.0;
    float h = hash21(vec2(n, PLAY));
    vec2 start = vec2(-0.92 + 1.77 * s, -0.23 * sin(3.8 * s) + p_bend * s);
    vec2 stemDir = vec2(0.13 + 0.08 * h, side * (0.51 + 0.22 * h)) * p_spread;
    vec2 q = uv - start;
    float l = clamp(dot(q, stemDir) / dot(stemDir, stemDir), 0.0, 1.0);
    d = min(d, length(q - stemDir * l) - (0.023 - l * 0.014));
    for (int j = 0; j < 3; ++j) {
      float k = float(j);
      vec2 leaf = q - stemDir * (0.18 + 0.24 * k);
      vec2 dir = vec2(k == 1.0 ? -0.13 : 0.17, side * (0.16 + 0.09 * k)) * p_spread;
      float u = dot(leaf, dir) / dot(dir, dir);
      float v = (leaf.x * dir.y - leaf.y * dir.x) / length(dir);
      float contour = abs(v) - 0.124 * p_spread * (1.0 - 4.0 * (u - 0.5) * (u - 0.5));
      d = min(d, contour);
      vein = max(vein, step(0.0, v) * fillw(contour, 0.08));
    }
  }
  vec3 foliage = mix(c0 * 0.29, c1 * 0.54, vein);
  return vec4(mix(foliage, c2, 0.65 * smoothstep(-0.024, 0.0, d)), fillw(d, 0.12));
}`,
});
