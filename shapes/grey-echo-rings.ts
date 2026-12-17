import { defineShape } from '../core/define.ts';

export const greyEchoRings = defineShape({
  name: 'grey-echo-rings',
  about: 'A shaded screen, soft troughs and bright concentric crests with a rolling bevel.',
  params: { layer: 0, count: 4, radius: 1.14, width: 0.052, stagger: 0.4, polish: 0.48, still: 0, tint: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv * vec2(ASPECT, 1.0);
    float r = length(q);
    float baseLuma = c0.r * 0.2126 + c0.g * 0.7152 + c0.b * 0.0722;
    float lowLuma = c1.r * 0.2126 + c1.g * 0.7152 + c1.b * 0.0722;
    float highLuma = c2.r * 0.2126 + c2.g * 0.7152 + c2.b * 0.0722;
    vec3 base = mix(vec3(0.34 + 0.34 * baseLuma), c0, p_tint);
    vec3 low = mix(vec3(0.06 + 0.17 * lowLuma), c1, p_tint);
    vec3 high = mix(vec3(0.78 + 0.22 * highLuma), c2, p_tint);
    if (p_layer < 0.5) {
      float edge = smoothstep(0.05, 1.65, r);
      return vec4(mix(base, low, edge * 0.76), 1.0);
    }
    float a = 0.0;
    vec3 rgb = low;
    vec2 axis = rot2(PLAY * 3.14 + (1.0 - p_still) * U * 0.85) * vec2(1.0, 0.0);
    float reflection = abs(dot(q / max(r, 0.001), axis));
    for (int i = 0; i < 6; i++) {
      float present = step(float(i) + 0.5, p_count);
      float index = float(i) / (p_count - 1.0);
      float age = clamp((U - index * p_stagger) / (1.0 - p_stagger), 0.0, 1.0);
      float travel = age * (1.65 - 0.65 * age);
      float radius = mix(0.025 + p_radius * travel, (0.74 - 0.55 * index) * p_radius, p_still);
      float life = present * mix(smoothstep(0.0, 0.12, age) * (1.0 - smoothstep(0.3, 0.91, age)), 0.86, p_still);
      float w = max(p_width * (1.0 - 0.46 * age * (1.0 - p_still)), 1.45 * PIXEL);
      float d = r - radius;
      if (p_layer < 1.5) {
        float trough = halo(abs(d + w * 0.92), w * 1.8);
        float glow = halo(abs(d - w * 0.68), w * 1.45);
        float cover = life * max(0.7 * trough, 0.4 * glow);
        if (cover > a) {
          rgb = mix(low, high, smoothstep(-0.6, 0.5, d / w));
          a = cover;
        }
      } else {
        float cover = life * fillw(abs(d) - 0.5 * w, w * 0.32);
        if (cover > a) {
          float bevel = smoothstep(-0.46, 0.4, d / w);
          float gleam = smoothstep(0.72, 1.0, reflection);
          float groove = 1.0 - smoothstep(0.02, 0.16, abs(d / w + 0.12));
          float shine = mix(0.94, 0.16 + 0.72 * bevel + 0.54 * gleam - 0.29 * groove, p_polish);
          rgb = mix(low, high, min(1.0, shine));
          a = cover;
        }
      }
    }
    return vec4(rgb, a);
  }`,
});
