import { defineShape } from '../core/define.ts';

export const calmDepth = defineShape({
  name: 'calm-depth',
  about: 'Light from the surface falls away into a darker column of water.',
  params: { depth: 1.5, light: 1, palette: 0, brightness: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float h = clamp(0.5 + 0.5 * uv.y, 0.0, 1.0);
    float light = pow(h, p_depth) * (1.0 - 0.3 * uv.x * uv.x);
    float tint = smoothstep(0.0, 0.95, h);
    vec3 water = mix(c1, c0, 0.38 + 0.57 * tint);
    water = mix(water, c2, 0.18 * light);
    water *= 0.19 + p_light * (0.14 * h + 0.33 * light);
    // Custom colours describe the depths, the mid-water and the sunlit ceiling directly.
    vec3 bands = mix(c1, c0, smoothstep(0.18, 0.56, h));
    bands = mix(bands, c2, smoothstep(0.58, 0.94, h));
    bands *= 0.72 + 0.19 * light * p_light;
    return vec4(mix(water, bands, p_palette) * p_brightness, 1.0);
  }`,
});

export const calmShafts = defineShape({
  name: 'calm-shafts',
  about: 'Narrow ripples in a bright opening cast a spreading fan of sunbeams through water.',
  params: { count: 6, tilt: 0.3, drift: 1, depth: 1.5 },
  glsl: `vec4 shape(vec2 uv) {
    float z = clamp(0.5 - uv.y * 0.5, 0.0, 1.0);
    float t = p_drift * U;
    float x = (uv.x * ASPECT + p_tilt * z) / (1.0 + 0.85 * z);
    float a = x * p_count + PLAY * 6.0;
    float lens = sin(a * 2.8 + t + 1.2 * sin(a * 1.3 - t));
    float narrow = sin(a * 6.1 - t + 0.7 * sin(a * 4.1 + t));
    float ray = smoothstep(-0.45, 1.25, lens + 0.38 * narrow);
    float fan = exp(-1.9 * x * x - z * (1.6 + p_depth));
    return vec4(mix(c0, c1, 0.22 + 0.3 * ray), fan * (0.16 + 0.84 * ray));
  }`,
});

export const calmSurface = defineShape({
  name: 'calm-surface',
  about: 'Foreshortened bands of glints seen through a gently moving water surface.',
  params: { drift: 1, spread: 0.24 },
  glsl: `vec4 shape(vec2 uv) {
    float z = (1.0 - uv.y) * 0.5 / p_spread;
    float t = U * p_drift;
    vec2 q = vec2(uv.x * ASPECT * 5.0, z * 9.0) + PLAY * 7.0;
    float warp = vnoise(q * 0.93 + vec2(t, 0.0));
    float crest = vnoise(q * vec2(1.4, 2.0) - vec2(t, warp));
    float wave = sin(q.y * 3.0 + warp * 8.0 + 1.8 * sin(q.x * 2.6 - t));
    float shine = smoothstep(0.1, 1.0, wave) * smoothstep(0.18, 0.74, crest);
    float veil = (1.0 - smoothstep(0.0, 1.0, z)) * (1.0 - 0.66 * uv.x * uv.x);
    return vec4(mix(c0, c1, 0.7 * shine), veil * (0.09 + 0.91 * shine));
  }`,
});
