import { defineShape } from '../core/define.ts';

// The centre of the glass, not the mounting plate, is the play anchor.
export const sconce = defineShape({
  name: 'wall-lamp-bracket',
  about: 'A bolted wall plate, hooked arm and spun metal reflector with a rolled lip.',
  params: { brim: 0.49, gleam: -0.32 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 b = uv - vec2(-0.79, 0.34);
  vec2 q = abs(b) - vec2(0.066, 0.31);
  float plate = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.045;
  float bolt = length(vec2(b.x, abs(b.y) - 0.252)) - 0.031;
  vec2 a = uv - vec2(-0.34, 0.415);
  float hook = max(abs(length(a) - 0.34) - 0.053, -a.y);
  float neck = max(abs(uv.x) - 0.055, abs(uv.y - 0.38) - 0.042);
  float socket = max(abs(uv.x) - 0.143, abs(uv.y - 0.345) - 0.088);
  float mount = min(min(plate, hook), min(neck, socket));
  float rim = length(vec2(max(0.0, abs(uv.x) - p_brim), uv.y - 0.038)) - 0.044;
  float h = clamp((uv.y - 0.04) / 0.265, 0.0, 1.0);
  float w = mix(p_brim, 0.145, h * (1.32 - 0.32 * h));
  float hood = max((abs(uv.x) - w) * 0.6, abs(uv.y - 0.1725) - 0.1325);
  float d = min(mount, min(hood, rim));
  float polish = abs(uv.x / w - p_gleam);
  float reflection = 1.0 - smoothstep(0.09, 0.36, polish);
  vec3 steel = mix(c0 * 0.38, c0, smoothstep(-0.1, 0.1, b.x));
  steel = mix(steel, c1, 0.76 * fillw(bolt, 0.1));
  steel = mix(steel, c1, 0.52 * fillw(abs(hook + 0.024) - 0.013, 0.08));
  vec3 shade = mix(c0 * 0.52, c1, 0.12 + 0.32 * h + 0.52 * reflection);
  steel = mix(steel, shade, fillw(hood, 0.24));
  steel = mix(steel, mix(c1, c2, 0.75 * reflection), fillw(rim, 0.12));
  return vec4(inked(steel, d * 1.9), fillw(d, 0.22));
}`,
});

export const sconceCast = defineShape({
  name: 'wall-lamp-cast',
  about: 'Light slipping out from under the shade in a widening fan with a curved foot.',
  params: { mouth: 0.26, spread: 0.73, focus: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
  float t = clamp(-uv.y, 0.0, 1.0);
  float w = mix(p_mouth, p_spread, t);
  float x = uv.x / w;
  float foot = t + 0.19 * x * x - 0.91;
  float d = max(uv.y, max(abs(uv.x) - w, foot));
  float ray = abs(x - p_focus);
  float lobe = 1.0 - smoothstep(0.14, 0.78, ray);
  vec3 light = mix(c1, c0, clamp(1.0 - t + 0.26 * lobe, 0.0, 1.0));
  light = mix(light, c2, lobe * (1.0 - smoothstep(0.04, 0.66, t)));
  if (EDGE < 0.2) {
    float band = step(0.53, ray) + step(0.82, ray);
    light = mix(c0, c1, 0.16 + 0.33 * band);
    light = mix(light, c2, 0.46 * step(ray + 0.42 * t, 0.54) * step(t + ray * ray, 0.53));
    return vec4(light, fillw(d, 0.26));
  }
  float wash = (1.0 - smoothstep(0.66, 1.02, abs(x))) * (1.0 - smoothstep(0.21, 0.94, t));
  return vec4(light, fillw(d, 0.28) * wash * (0.46 + lobe * 0.25));
}`,
});
