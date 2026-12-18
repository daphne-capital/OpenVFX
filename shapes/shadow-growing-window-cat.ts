import { defineShape } from '../core/define.ts';

export const catWindow = defineShape({
  name: 'cat-window',
  about: 'Arched frosted glass or its stepped sill, side lights and fanlight tracery.',
  params: { trim: 0, rail: 0.034, beams: 3, glint: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(abs(uv.x), uv.y);
  float arch = max(length(vec2(q.x, max(q.y - 0.08, 0.0))) - 0.79, -0.83 - q.y);
  if (p_trim < 0.5) {
    float slant = q.y - 0.58 * uv.x + p_glint;
    float streak = 1.0 - smoothstep(0.05, 0.14, abs(slant - 0.47));
    streak += 0.65 * (1.0 - smoothstep(0.008, 0.045, abs(slant - 0.69)));
    float depth = smoothstep(0.21, 1.03, length(vec2(uv.x + 0.16, q.y - 0.09)));
    vec3 glass = mix(c0, c1, 0.16 + 0.84 * depth);
    float spill = 1.0 - smoothstep(0.0, 0.87, length(uv + vec2(0.17, 0.16)));
    glass = mix(glass, c2, 0.58 * spill + 0.32 * streak + 0.13 * smoothstep(0.48, 0.83, q.y));
    return vec4(glass, fillw(arch, 0.15));
  }
  float rim = abs(arch) - p_rail * 1.45;
  float post = abs(q.x - 0.635);
  float crossbar = abs(q.y - 0.558);
  vec2 fan = vec2(q.x, max(0.0, q.y - 0.558));
  float stepAngle = 3.141593 / (p_beams + 1.0);
  float angle = atan(fan.x, fan.y + 0.0001);
  float ray = clamp(round(angle / stepAngle + 0.5 * (p_beams - 1.0)), 0.0, p_beams - 1.0);
  float spoke = abs(sin(angle - stepAngle * (ray - 0.5 * (p_beams - 1.0)))) * length(fan);
  float divider = min(crossbar - p_rail, mix(post - p_rail * 0.67, spoke - p_rail * 0.56, step(0.558, q.y)));
  float sill = max(q.x - 0.918, abs(q.y + 0.851) - 0.049);
  float lip = max(q.x - 0.853, abs(q.y + 0.907) - 0.029);
  float d = min(min(sill, lip), min(rim, max(arch, divider)));
  float bevel = max(1.0 - smoothstep(0.005, 0.019, abs(arch + 0.94 * p_rail)),
                    1.0 - smoothstep(0.005, 0.017, abs(q.y + 0.821)));
  vec3 trim = mix(c0, c1, 0.36 * smoothstep(-0.81, 0.9, q.y) + 0.23 * step(0.0, arch)) * 0.44;
  return vec4(inked(mix(trim, c2, bevel * 0.76), d * 4.0), fillw(d, 0.12));
}`,
});

export const windowCatShade = defineShape({
  name: 'window-cat-shade',
  about: 'A seated cat projected from its paws, with a turning head and hooked tail.',
  params: { growth: 1, ear: 0.27, curl: 0.5, tilt: 0, blur: 0.025, side: 1 },
  glsl: `float catLine(vec2 q, vec2 a, vec2 b) {
  vec2 v = b - a;
  return length(q - a - v * clamp(dot(q - a, v) / dot(v, v), 0.0, 1.0));
}
float catOval(vec2 q, vec2 r) {
  return (length(q / r) - 1.0) * min(r.x, r.y);
}
vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x * p_side, uv.y + 0.817) / max(0.001, p_growth);
  q.x += 0.105;
  float chest = catOval(q - vec2(-0.036, 0.44), vec2(0.215, 0.427));
  float haunch = catOval(q - vec2(0.032, 0.21), vec2(0.316, 0.26));
  float paw = catOval(q - vec2(-0.181, 0.046), vec2(0.165, 0.061));
  float d = min(min(chest, haunch), paw);
  vec2 h = rot2(p_tilt) * (q - vec2(-0.063, 0.902));
  h.x = abs(h.x);
  float head = catOval(h, vec2(0.314, 0.257));
  vec2 tip = vec2(0.278, 0.126 + p_ear);
  float ear = max(max((h.x - tip.x) * 0.99 + (h.y - tip.y) * 0.1,
                      dot(h - tip, normalize(vec2(-p_ear, 0.218)))), 0.036 - h.y);
  d = min(d, min(head, ear));
  float whisker = min(catLine(h, vec2(0.21, -0.049), vec2(0.444, -0.018)),
                      catLine(h, vec2(0.208, -0.073), vec2(0.426, -0.124)));
  d = min(d, whisker - 0.011);
  vec2 prev = vec2(0.215, 0.106);
  for (int i = 1; i <= 8; i++) {
    float t = float(i) * 0.125;
    float a = 4.32 * t;
    vec2 pos = vec2(0.215 + 0.428 * sin(a * 0.66) + 0.056 * t,
                    0.106 + p_curl * (1.0 - cos(a)) * 0.5 - 0.055 * sin(a));
    d = min(d, catLine(q, prev, pos) - (0.076 - 0.031 * t));
    prev = pos;
  }
  float edge = max(0.001, p_blur);
  float coverage = max(fillw(d * p_growth, 0.08), EDGE * 0.52 * halo(max(0.0, d), edge));
  float penumbra = smoothstep(-edge * 1.55, edge * 0.55, d);
  vec3 shade = mix(c0, c1, 0.65 - 0.22 * penumbra) * (0.14 + 0.24 * penumbra + 0.035 * q.y);
  return vec4(shade, coverage * fillw(-uv.y - 0.829, 0.08));
}`,
});
