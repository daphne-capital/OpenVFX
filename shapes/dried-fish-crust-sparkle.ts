import { defineShape } from '../core/index.ts';

// The back and belly meet in a narrow tail stock. Keep the same coordinates for
// the cured skin and its salt so a game can replace the fish independently.
export const curedFlank = defineShape({
  name: 'cured-flank',
  about: 'A fork-tailed dried fish with a cut gill, scored flank and ridged fins.',
  params: { depth: 0.34, cuts: 5 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x;
    float y = uv.y - 0.043 * sin(4.1 * x);
    float s = clamp((x + 0.89) / 1.55, 0.0, 1.0);
    float h = p_depth * (0.16 + 0.96 * pow(max(0.0, sin(s * 3.14159)), 0.76) * (1.21 - 0.73 * s));
    float grain = vnoise(vec2(x * 34.0, y * 75.0) + PLAY * 6.0);
    float body = max(abs(y) - h + 0.018 * (grain - 0.5), max(-0.89 - x + 0.54 * abs(y), x - 0.66));
    float tail = max(max(0.56 - x, abs(y) - 0.049 - 0.84 * (x - 0.56)), x - 0.75 - 0.58 * abs(y));
    float fin = max(abs(x + 0.04 + 0.4 * y) * 0.52 + abs(y - p_depth * 0.87) - p_depth * 0.43, -y);
    float d = min(body, min(tail, fin));
    float t = y / h;
    float cheek = x + 0.53 + 0.15 * t * t;
    float scoring = fract((x + 0.44 + 0.32 * y + 0.055 * t * t) * p_cuts);
    float cut = max(abs(scoring - 0.5) / p_cuts - 0.03, max(abs(t - 0.02) - 0.68, max(-0.46 - x, x - 0.48)));
    vec3 skin = mix(c1, c0, 0.09 + 0.62 * smoothstep(-0.88, 0.64, t) + 0.24 * grain);
    skin *= 0.71 + 0.29 * grain;
    skin = mix(skin, c2, 0.8 * smoothstep(0.54, 0.68, -t));
    skin = mix(skin, c2, 0.87 * fillw(cut, 0.13));
    skin = mix(skin, c1 * 0.32, fillw(min(abs(cheek) - 0.014, max(cut + 0.005, scoring - 0.5)), 0.08));
    float rays = sin(43.0 * y / max(0.45, 2.8 * (x - 0.45)));
    if (body > 0.0) skin = mix(c1, c2, 0.47 + 0.31 * rays);
    float eye = length(vec2(x + 0.708, y - 0.064));
    skin = mix(skin, c2, fillw(eye - 0.069, 0.13));
    skin = mix(skin, c1 * 0.18, fillw(eye - 0.041, 0.08));
    skin = mix(skin, c1 * 0.27, fillw(max(abs(y + 0.048 + 0.12 * (x + 0.82)) - 0.011, x + 0.76), 0.09));
    return vec4(inked(skin, d), fillw(d, 0.22));
  }`,
});

export const brineCrystals = defineShape({
  name: 'brine-crystals',
  about: 'Irregular angular salt grains that brighten in a passing band of light.',
  params: { depth: 0.34, grains: 13, grit: 0.26, sweep: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x;
    float y = uv.y - 0.043 * sin(4.1 * x);
    vec2 grid = vec2(x - 0.24 * y, y) * p_grains;
    vec2 id = floor(grid);
    float salt = hash21(id + PLAY * 9.0);
    vec2 q = fract(grid) - 0.5 + vec2(salt - 0.5, hash21(id + 3.7) - 0.5) * 0.41;
    float band = 1.0 - smoothstep(0.0, 0.3, abs(x - p_sweep + 0.28 * y));
    float r = p_grit * (0.36 + 0.84 * salt) * (0.85 + 0.38 * band);
    float crystal = max(abs(q.x) + 0.52 * abs(q.y), abs(q.y) - 0.28 * q.x) - r;
    float edge = length(vec2((x + 0.06) / 0.55, y / (p_depth * 0.69))) - 1.0;
    float d = max(crystal / p_grains, 0.2 * edge);
    vec3 face = mix(c1 * 0.44, c0, smoothstep(-0.12, 0.04, q.y - 0.34 * q.x));
    return vec4(mix(face, c2, 0.35 + 0.65 * band), fillw(d, 0.042));
  }`,
});

export const saltGlint = defineShape({
  name: 'salt-glint',
  about: 'A pinprick reflection with four tapered rays and a small bright heart.',
  params: { stretch: 1.32, cx: 0, cy: 0, ray: 0.2 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = abs(uv - vec2(p_cx, p_cy)) * vec2(p_stretch, 1.0) / max(0.00001, p_ray);
    float d = (q.x + q.y + 8.0 * q.x * q.y - 0.9) / (1.0 + 6.0 * max(q.x, q.y));
    float heart = 1.0 - smoothstep(0.08, 0.49, length(q));
    return vec4(mix(c0, c1, heart), fillw(d, 0.44));
  }`,
});
