import { defineShape } from '../core/define.ts';

// The ribs radiate from below the hinge. Their peaks also cut the scallops in the lip.
const fan = `
  vec2 v = uv - vec2(0.0, -0.8);
  float a = atan(v.x, max(0.001, v.y));
  float rib = 0.5 + 0.5 * cos(a * 3.88 * p_ribs);
  float rim = length((uv - vec2(0.0, 0.09)) * vec2(0.95, 1.0)) - 0.716 - 0.058 * sqrt(rib);
  float side = (abs(uv.x) - 1.045 * v.y) * 0.69;
  float wing = max(abs(uv.x) + 0.28 * (uv.y + 0.66) - 0.352, abs(uv.y + 0.574) - 0.1);
  float d = min(wing, max(max(rim, side), -uv.y - 0.7));`;

export const scallopValve = defineShape({
  name: 'scallop-valve', about: 'A hinged fan shell with raised flutes, growth rings and a travelling pearl reflection.',
  params: { ribs: 9, lustre: -1 },
  glsl: `vec4 shape(vec2 uv) {${fan}
  float reach = length(v);
  float crest = smoothstep(0.06, 0.9, rib) * smoothstep(0.09, 0.57, reach);
  float terrace = smoothstep(0.025, 0.05, abs(fract(reach * 4.2 + 0.1 * rib) - 0.5));
  float pearl = smoothstep(0.63, 1.0, rib) * (0.18 + 0.36 * smoothstep(0.36, 1.42, reach));
  float beam = 1.0 - smoothstep(0.015, 0.19, abs(reach - p_lustre - 0.16 * uv.x));
  vec3 col = mix(c1, c0, (0.18 + 0.8 * crest) * (0.84 + 0.16 * terrace));
  col = mix(col, c2, clamp(pearl + beam * (0.26 + 0.58 * crest) + 0.47 * stroke(rim + 0.095, 0.032), 0.0, 1.0));
  return vec4(inked(col, d), fillw(d, 0.14));
}`,
});

export const shellPowder = defineShape({
  name: 'shell-powder', about: 'Granular coating with a ragged edge left by the teeth of a moving brush.',
  params: { ribs: 9, edge: 1, grain: 14, offset: 0 },
  glsl: `vec4 shape(vec2 uv) {${fan}
  vec2 q = uv * p_grain + vec2(p_offset, 3.4);
  float sand = vnoise(q);
  float grit = hash21(floor(q * 2.4));
  float bank = vnoise(q * 0.32);
  float limit = p_edge - uv.y + (sand - 0.5) * 0.125 + 0.02 * sin(uv.x * 49.0);
  float coat = max(d + 0.08 - 0.13 * (bank - 0.5), -limit);
  vec3 col = mix(c1, c0, 0.18 + 0.54 * bank + 0.21 * sand);
  col = mix(col, c2, 0.27 * step(0.89, grit) + 0.14 * smoothstep(0.52, 0.78, sand));
  return vec4(col, fillw(coat, 0.09));
}`,
});

export const dustingBrush = defineShape({
  name: 'dusting-brush', about: 'Angled round handle, crimped metal collar and a broad, flexing skirt of bristles.',
  params: { width: 0.81, bend: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 base = vec2(0.055, 0.01);
  vec2 axis = vec2(0.57, 0.76);
  float t = clamp(dot(uv - base, axis) / dot(axis, axis), 0.0, 1.0);
  float wood = length(uv - base - t * axis) - 0.115 - 0.04 * cos(6.283 * t);
  float collar = max(abs(uv.x - uv.y * 0.43) - 0.32 + 0.38 * uv.y, abs(uv.y + 0.045) - 0.155);
  float f = clamp((-uv.y - 0.14) / 0.6, 0.0, 1.0);
  float w = mix(0.351, p_width, f * (0.78 + 0.22 * f));
  float strand = (uv.x + 0.066 * (1.0 - f) - p_bend * f * f) / w;
  float lines = fract(8.5 * strand + 0.5);
  float tooth = smoothstep(0.34, 0.49, abs(lines - 0.5));
  float ends = -uv.y - 0.755 + 0.062 * tooth + 0.085 * strand * strand;
  float hair = max(max((abs(strand) - 1.0) * w, ends), uv.y + 0.135);
  float d = min(wood, min(collar, hair));
  vec3 col = mix(c1, c0, 0.7 + 0.3 * sin(t * 4.0));
  if (hair < wood) col = mix(c0, c2, (0.18 + 0.74 * f) * (1.0 - 0.75 * tooth));
  if (collar < 0.0) col = mix(c1, c2, 0.24 + 0.55 * stroke(uv.y + 0.13, 0.046) + 0.2 * stroke(uv.x + 0.13, 0.08));
  return vec4(inked(col, d), fillw(d, 0.1));
}`,
});
