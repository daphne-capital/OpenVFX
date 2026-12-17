import { defineShape } from '../core/define.ts';

export const liftingVeil = defineShape({
  name: 'leaf-lifting-veil',
  about: 'A wind-combed bank of mist with a rolling, eroding lower edge.',
  params: { phase: 0, fullness: 1, curl: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv * vec2(1.12, 1.38);
    vec2 field = vec2(uv.x * 3.6 - p_phase, uv.y * 6.5 + 0.38 * p_phase) + SEED * 11.0;
    float swell = vnoise(field * 0.62) - 0.5;
    field.y += 1.4 * swell;
    float detail = vnoise(field * 1.85 + 0.45 * p_phase) - 0.5;
    float roll = (0.43 * swell + 0.17 * detail) * p_curl;
    float d = length(q) - 0.91 * p_fullness - roll * p_fullness;
    d = max(d, length(uv) - 0.93);
    float fold = q.y * 0.38 + roll + 0.11 * sin(field.x * 2.7 + field.y);
    vec3 low = mix(c0, c2, 0.28);
    vec3 high = mix(c1, c2, 0.56);
    vec3 col = mix(low, high, smoothstep(-0.31, 0.18, fold));
    col = mix(col, c2, smoothstep(0.03, 0.42, fold));
    if (EDGE < 0.2) {
      col = mix(low, high, step(-0.13, fold));
      col = mix(col, c2, step(0.16, fold));
      return vec4(inked(col, d), fill(d));
    }
    float haze = smoothstep(-0.12, 0.43, -d + 0.12 * detail);
    return vec4(inked(col, d), fill(d) * haze);
  }`,
});

export const foldedBlade = defineShape({
  name: 'leaf-folded-blade',
  about: 'A bowed pointed leaf with a narrow petiole, folded faces and herringbone veins.',
  params: { tipX: 0, tipY: 0.8, girth: 0.16, arch: 0.15, vein: 1 },
  glsl: `vec4 shape(vec2 uv) {
    uv.y += 0.54;
    vec2 axis = vec2(p_tipX, p_tipY);
    float len = max(length(axis), 0.001);
    vec2 dir = axis / len;
    float t = dot(uv, dir) / len;
    float along = clamp(t, 0.0, 1.0);
    float x = dot(uv, vec2(-dir.y, dir.x)) - p_arch * along * (1.0 - along) * 4.0;
    float blade = clamp((along - 0.17) / 0.83, 0.0, 1.0);
    float width = p_girth * pow(max(0.0, sin(3.14159 * blade)), 0.78) * (1.34 - 0.61 * blade);
    float rib = 0.022 * (1.0 - along);
    float d = max(abs(x) - max(width, rib), max(-t, t - 1.0) * len);
    float side = smoothstep(-0.006, 0.006, x);
    vec3 leaf = mix(c0, c1, side * 0.88);
    leaf = mix(leaf, c2, blade * blade * 0.39);
    float branch = abs(fract(blade * 5.0 - abs(x) * 4.0) - 0.5);
    float veins = (1.0 - smoothstep(0.035, 0.12, branch)) * smoothstep(0.015, 0.055, width - abs(x));
    float midrib = 1.0 - smoothstep(rib * 0.42, rib + 0.004, abs(x));
    leaf = mix(leaf, c2, p_vein * max(midrib, 0.54 * veins));
    return vec4(inked(leaf, d * 2.1), fillw(d, 0.14));
  }`,
});
