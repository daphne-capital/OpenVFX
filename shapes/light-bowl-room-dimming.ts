import { defineShape } from '../core/define.ts';

export const supperRoom = defineShape({
  name: 'supper-room',
  about: 'A vaulted alcove with panelled walls and a tabletop reflecting the light from its centre.',
  params: { lamps: 4, depth: 0.86, wave: 0.1, dusk: 0, spill: 0.35 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, uv.y - 0.11);
  float wall = max(abs(q.x) - 0.91, max(-q.y - 0.67, length(vec2(q.x, max(q.y, 0.0) * 1.3)) - 0.91));
  float top = max(abs(uv.x) - 0.95 + 0.25 * max(uv.y + 0.63, 0.0), abs(uv.y + 0.55) - 0.25);
  float d = min(wall, top);
  float x = 0.5 + uv.x / 1.82;
  float local = fract(x * p_lamps) - 0.5;
  float strength = 1.0 - p_depth * smoothstep(0.0, 0.32, p_dusk - p_wave * x);
  float panel = 1.0 - smoothstep(0.37, 0.43, abs(local));
  float wash = 1.0 - smoothstep(0.15, 0.59, abs(local) / max(0.26, 1.05 - uv.y));
  vec3 rgb = mix(c0, c1, 0.16 + 0.37 * panel);
  rgb = mix(rgb, c2, 0.82 * wash * smoothstep(0.54, 0.84, 1.0 - uv.y));
  rgb *= 0.28 + strength * (0.47 + 0.23 * wash);
  float reflection = length(vec2(uv.x, (uv.y + 0.48) * 4.4));
  vec3 table = mix(c0, c2, 0.62) * (0.23 + 0.43 * strength);
  table = mix(table, c2, (0.22 + 0.41 * strength) * (1.0 - smoothstep(0.04, p_spill, reflection)));
  table *= 1.0 - 0.6 * smoothstep(0.62, 0.64, -uv.y);
  table += c1 * 0.45 * fillw(abs(uv.y + 0.635) - 0.014, 0.1);
  rgb = mix(rgb, table, fillw(top, 0.24));
  return vec4(inked(rgb, d), fillw(d, 0.25));
}`,
});

export const supperPendant = defineShape({
  name: 'supper-pendant',
  about: 'A brass pendant with a suspended bell shade and a lamp that fades inside it.',
  params: { power: 1, width: 0.3, drop: 0.36 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(0.0, p_drop);
  float w = p_width;
  float cord = max(abs(q.x) - 0.021, -q.y);
  cord = max(cord, uv.y - 0.94);
  float shade = max(abs(q.x) - w + q.y * 0.74, abs(q.y - w * 0.39) - w * 0.39);
  float bulb = length(q) - w * 0.57;
  float d = min(cord, min(bulb, shade));
  vec3 metal = mix(c0, c1, 1.0 - smoothstep(0.01, w, abs(q.x + 0.22 * w)));
  vec3 rgb = mix(c2 * p_power, metal * (0.26 + 0.67 * p_power), fillw(min(cord, shade), 0.12));
  rgb += c1 * p_power * fillw(abs(q.y - 0.01) - 0.025, 0.12) * 0.36;
  return vec4(inked(rgb, d * 2.0), fillw(d, 0.18));
}`,
});

export const supperBowl = defineShape({
  name: 'supper-bowl',
  about: 'A fluted ceramic bowl with a raised foot, a rolled lip and a bright elliptical surface.',
  params: { depth: 0.62, glow: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y;
  float foot = max(abs(x) - 0.36, abs(y - 0.026) - 0.089);
  float lip = (length(vec2(x, (y - p_depth) * 3.8)) - 0.91) * 0.35;
  float cup = max(y - p_depth, length(vec2(x, (y - p_depth) * 0.91 / p_depth)) - 0.87);
  float d = min(min(cup, lip), foot);
  float flutes = 0.5 + 0.5 * cos(26.0 * x / (0.7 + max(y, 0.0)));
  vec3 rgb = mix(c0, c1, clamp(y / p_depth * 0.69 + 0.17 * flutes - 0.13 * x, 0.0, 1.0));
  rgb = mix(rgb, c1, fillw(foot, 0.1));
  rgb = mix(rgb, c1 * p_glow, fillw(lip, 0.15));
  rgb = mix(rgb, (c2 + c1 * 1.08) * p_glow, fillw(lip + 0.053, 0.15));
  rgb += c1 * 0.63 * fillw(lip + 0.12, 0.12);
  return vec4(inked(rgb, d), fillw(d, 0.25));
}`,
});
