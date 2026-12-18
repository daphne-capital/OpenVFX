import { defineShape } from '../core/define.ts';

export const servingTray = defineShape({
  name: 'serving-tray',
  about: 'A recessed serving tray with rolled edges, cutout ears and brushed metal reflections.',
  params: { rim: 0.08, sheen: 0 },
  glsl: `float trayBox(vec2 q, vec2 halfSize, float r) {
  vec2 d = abs(q) - halfSize + r;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
}
vec4 shape(vec2 coords) {
  vec2 uv = coords * vec2(1.12, 0.68);
  float shell = trayBox(uv, vec2(0.86, 0.54), 0.125);
  vec2 ear = vec2(abs(uv.x) - 0.866, uv.y);
  float grip = max(trayBox(ear, vec2(0.118, 0.234), 0.075), -trayBox(ear, vec2(0.068, 0.168), 0.044));
  float d = min(shell, grip);
  float well = shell + p_rim;
  float stripe = uv.x - 0.38 * uv.y - p_sheen;
  float reflection = 1.0 - smoothstep(0.06, 0.34, abs(stripe));
  float brush = 0.5 + 0.5 * sin(uv.y * 320.0 + uv.x * 3.0);
  vec3 enamel = mix(c1, c0, 0.18 + 0.17 * uv.y + 0.18 * reflection + 0.025 * brush);
  enamel *= 0.52 + 0.32 * smoothstep(0.0, 0.14, -well);
  vec3 metal = mix(c0, c2, 0.52 + 0.38 * sin(6.0 * uv.x - 3.0 * uv.y + p_sheen));
  metal *= 0.64 + 0.36 * smoothstep(-0.52, 0.15, uv.y);
  metal = mix(metal, c2, 0.85 * stroke(shell + 0.019, 0.015));
  metal = mix(metal, c1 * 0.44, 0.9 * stroke(well - 0.014, 0.022));
  vec3 rgb = mix(metal, enamel, fillw(well, 0.12));
  return vec4(inked(rgb, d * 3.0), fillw(d, 0.14));
}`,
});

export const placeSetting = defineShape({
  name: 'place-setting',
  about: 'A flared flatware handle ending in a slotted fork, scooped spoon or rounded butter blade.',
  params: { utensil: 0, shine: 0 },
  glsl: `float flatware(vec2 q) {
  float stem = length(vec2(q.x, q.y - clamp(q.y, -0.80, 0.37))) - (0.051 + 0.051 * smoothstep(0.04, 0.76, -q.y));
  float head;
  if (p_utensil < 0.5) {
    vec2 bowl = (q - vec2(0.0, 0.56)) / vec2(0.24, 0.342);
    head = (length(bowl) - 1.0) * 0.24;
  } else if (p_utensil < 1.5) {
    float y = clamp(q.y, 0.27, 0.89);
    float radius = 0.195 - 0.115 * (1.0 - smoothstep(0.26, 0.46, y));
    head = max(abs(q.x) - radius, abs(q.y - 0.58) - 0.31);
    float slot = min(abs(abs(q.x) - 0.132), abs(q.x));
    head = max(head, 0.034 - length(vec2(slot, min(q.y - 0.52, 0.0))));
  } else {
    vec2 blade = q - vec2(0.046, 0.40);
    blade.y -= clamp(blade.y, -0.28, 0.32);
    head = length(blade) - 0.149;
    head = max(head, -q.x - 0.066);
  }
  return min(stem, head);
}
vec4 shape(vec2 uv) {
  float d = flatware(uv);
  float shadow = flatware(uv - vec2(0.038, -0.048));
  float band = uv.x + 0.17 * uv.y - p_shine;
  float gleam = 1.0 - smoothstep(0.018, 0.10, abs(band));
  float contrast = 1.0 - smoothstep(0.34, 0.63, (c0.r + c0.g + c0.b) / 3.0);
  vec3 reflected = c2 * 0.92 + c1 * 0.70;
  vec3 polish = mix(c0, mix(reflected, vec3(dot(reflected, vec3(0.333))), 0.56), contrast);
  vec3 silver = mix(c1, polish, 0.74 + 0.22 * sin(uv.x * 23.0 + 1.0));
  if (p_utensil < 0.5) {
    vec2 bowl = (uv - vec2(0.0, 0.56)) / vec2(0.24, 0.342);
    vec3 scoop = mix(c1, polish, smoothstep(-0.72, 0.76, bowl.x - bowl.y));
    silver = mix(silver, scoop, fillw((length(bowl) - 0.80) * 0.24, 0.13));
  }
  silver = mix(silver, polish, 0.88 * gleam);
  silver = mix(silver, c2, 0.84 * stroke(abs(uv.y + 0.54) - 0.054, 0.031));
  silver = mix(silver, polish, stroke(d + 0.022, 0.016));
  vec3 rgb = mix(c1 * 0.25, inked(silver, d * 3.5), fillw(d, 0.10));
  return vec4(rgb, fillw(min(d, shadow), 0.10));
}`,
});
