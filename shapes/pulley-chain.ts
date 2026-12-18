import { defineShape } from '../core/define.ts';

/** A relieved wheel: the windows between the arms really are open. */
export const sheave = defineShape({
  name: 'pulley-sheave',
  about: 'Spoked sheave with a machined flange and a rivet at each spoke foot.',
  params: { phase: 0, count: 7, rim: 0.17 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = atan(uv.x, uv.y + 0.00001);
  float sector = 6.2831853 / p_count;
  float theta = mod(a - p_phase + 0.5 * sector, sector) - 0.5 * sector;
  vec2 v = r * vec2(sin(theta), cos(theta));
  float inner = 0.94 - p_rim;
  float flange = max(r - 0.94, inner - r);
  float arm = max(abs(v.x) - (0.102 - 0.054 * v.y + 0.11 * smoothstep(inner - 0.15, inner, v.y)), r - inner - 0.04);
  float d = min(flange, arm);
  float key = dot(uv, vec2(-0.6, 0.8));
  vec3 rgb = mix(c1, c0, 0.26 + 0.42 * step(0.0, v.x) + 0.22 * key);
  rgb = mix(rgb, c1, 1.0 - smoothstep(0.0, 0.035, inner - r));
  float bevel = smoothstep(0.87, 0.91, r) + 0.8 * (1.0 - smoothstep(0.0, 0.027, abs(r - inner - 0.025)));
  rgb = mix(rgb, mix(c0, c2, smoothstep(-0.4, 0.8, key)), clamp(bevel, 0.0, 1.0));
  vec2 pin = v - vec2(0.0, inner + p_rim * 0.53);
  rgb = mix(rgb, c2, fillw(length(pin) - 0.039, 0.04));
  return vec4(inked(rgb, d * 2.8), fillw(d, 0.14));
}`,
});

export const chainGuides = defineShape({
  name: 'pulley-guides',
  about: 'Two chamfered guide mouths covering the ends of the running chain.',
  params: { radius: 0.6, pitch: 0.26 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(abs(uv.x) - p_radius, uv.y + 0.945 - 0.10 * p_pitch) / p_pitch;
  vec2 b = abs(q) - vec2(0.54, 0.17);
  float d = max(max(b.x, b.y), (b.x + b.y + 0.095) * 0.707);
  vec3 rgb = mix(c1, c0, smoothstep(-0.19, 0.15, q.y));
  rgb = mix(rgb, c2, smoothstep(0.06, 0.12, q.y));
  rgb = mix(rgb, c1, 1.0 - smoothstep(0.025, 0.055, abs(abs(q.x) - 0.35)));
  return vec4(inked(rgb, d * 1.4), fillw(d * p_pitch, p_pitch * 0.2));
}`,
});

export const pulleyAxle = defineShape({
  name: 'pulley-axle',
  about: 'Fixed hex nut seated on a raised bearing collar.',
  params: { tilt: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float d = r - 0.93;
  float a = atan(uv.y, uv.x + 0.00001) - p_tilt;
  float bolt = r * cos(mod(a + 0.523599, 1.047198) - 0.523599);
  float key = 0.5 + 0.5 * dot(uv, vec2(-0.6, 0.8));
  vec3 rgb = mix(c1, c0, key);
  rgb = mix(rgb, c2, smoothstep(0.77, 0.87, r) * key);
  rgb = mix(rgb, c1, fillw(r - 0.7, 0.3));
  rgb = mix(rgb, mix(c0, c2, key), fillw(bolt - 0.51, 0.2));
  rgb = mix(rgb, c1, fillw(r - 0.22, 0.15));
  return vec4(inked(rgb, d), fillw(d, 0.4));
}`,
});

/** Unwrap both tangent runs and the crown into one distance along the chain.
 * A broad hollow link and a narrow edge-on link occupy each repeat. */
export const pulleyLinks = defineShape({
  name: 'pulley-links',
  about: 'Alternating steel eyes and cross links seated along a semicircular track.',
  params: { radius: 0.6, pitch: 0.26, travel: 0, gauge: 0.105, mark: 4 },
  glsl: `vec4 shape(vec2 uv) {
  float bend = atan(uv.x, max(0.00001, uv.y));
  float s = (bend * p_radius - sign(uv.x) * min(0.0, uv.y)) / p_pitch - p_travel;
  float h = (length(vec2(uv.x, max(uv.y, 0.0))) - p_radius) / p_pitch;
  float x = mod(s + 1.0, 2.0) - 1.0;
  vec2 eye = vec2(max(abs(x) - 0.31, 0.0), h);
  float tube = length(eye) - 0.313;
  float stock = max(p_gauge, 0.54 * PIXEL / p_pitch);
  float face = abs(tube) - stock;
  vec2 bar = vec2(max(0.0, 0.55 - abs(x)), h);
  float edge = length(bar) - stock * 1.06;
  float d = min(face, edge) * p_pitch;
  float tag = 1.0 - step(0.5, mod(floor(0.5 * s + 0.5), p_mark));
  vec3 metal = mix(c0, c1, tag);
  float line = tube / p_gauge;
  float gleam = 1.0 - smoothstep(0.0, 0.72, abs(line - 0.27));
  float key = 0.55 + 0.45 * cos(bend + 0.7);
  vec3 rgb = mix(metal * 0.53, metal, smoothstep(-0.93, -0.2, line));
  rgb = mix(rgb, c2, key * gleam * 0.79);
  vec3 crossLink = mix(c1, c2, 0.68 * (1.0 - smoothstep(0.0, 0.9, abs(h / p_gauge - 0.25))));
  rgb = mix(rgb, crossLink, fillw(edge * p_pitch, p_pitch * 0.14));
  float limit = abs(min(0.0, uv.y)) - (0.945 - 0.1 * p_pitch);
  d = max(d, limit);
  return vec4(inked(rgb, d * 1.7 / p_pitch), fillw(d, p_pitch * 0.16));
}`,
});
