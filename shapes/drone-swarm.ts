import { defineShape } from '../core/define.ts';

/** A recessed funnel with two bright spiral ridges running into its throat. */
export const slipWell = defineShape({
  name: 'swarm-slip-well',
  about: 'A spiralling tunnel of light foreshortened by the gate.',
  params: { turn: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = atan(uv.y, uv.x + 0.0001) + p_turn;
  float ridge = 0.5 + 0.5 * cos(a * 2.0 + 12.0 * r);
  float wave = smoothstep(0.67, 0.98, ridge) * smoothstep(0.12, 0.56, r);
  float d = r - 0.73;
  vec3 well = mix(c0, c1, 0.7 * r * r) * (0.22 + 0.78 * smoothstep(0.08, 0.73, r));
  well = mix(well, c2, 0.76 * wave * smoothstep(0.12, 0.5, r));
  well = mix(well, c1, 0.78 * smoothstep(0.55, 0.72, r));
  return vec4(inked(well, d), fill(d));
}`,
});

export const slipRim = defineShape({
  name: 'swarm-slip-rim',
  about: 'An unbroken hot lip with an outer race of orbiting slotted plates.',
  params: { turn: 0, band: 0.09 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = atan(uv.y, uv.x + 0.0001) + p_turn;
  float lip = abs(r - 0.715) - p_band * 0.5;
  float plate = max(abs(r - 0.85) - 0.029, (0.18 - cos(a * 6.0)) * 0.13);
  float d = min(lip, plate);
  float shine = 1.0 - smoothstep(0.0, p_band * 0.55, abs(r - 0.71));
  vec3 col = mix(c0, c1, shine);
  col = mix(col, c2, smoothstep(0.79, 0.82, r));
  float haze = EDGE * 0.68 * halo(max(lip, 0.0), 0.17);
  return vec4(col, max(fillw(d, 0.12), haze));
}`,
});

/** Seen in three-quarter view: two pairs of swept booms, spinning discs and a gimballed eye. */
export const scoutDrone = defineShape({
  name: 'swarm-scout-drone',
  about: 'A four-rotor scout with a faceted cowling and a luminous forward camera.',
  params: { rotor: 0, wake: 1.2 },
  glsl: `float boom(vec2 p, vec2 a, vec2 b) {
  vec2 v = b - a;
  return length(p - a - v * clamp(dot(p - a, v) / dot(v, v), 0.0, 1.0)) - 0.085;
}
vec4 shape(vec2 uv) {
  uv.x = uv.x * (1.0 + 0.5 * p_wake) - 0.5 * p_wake;
  vec2 p = vec2(abs(uv.x), uv.y);
  float arms = min(boom(p, vec2(0.18, 0.08), vec2(0.48, 0.38)),
                   boom(p, vec2(0.17, -0.07), vec2(0.63, -0.22)));
  vec2 pod = p - (p.y > 0.12 ? vec2(0.48, 0.4) : vec2(0.63, -0.2));
  float hub = max(abs(pod.x) - 0.085, abs(pod.y) - 0.113);
  float blade = length((pod - vec2(0.0, 0.108)) * vec2(0.27, 1.0)) - 0.078;
  float shell = max(abs(uv.y) - 0.22, max(p.x - 0.33, p.x + 0.62 * abs(uv.y - 0.045) - 0.405));
  vec2 lens = uv - vec2(0.092, -0.135);
  float eye = length(lens);
  float d = min(min(arms, hub), min(blade, min(shell, eye - 0.2)));
  vec3 paint = mix(c0, c1, 0.72 * step(0.025, uv.y) + 0.16);
  paint = mix(paint, c1, fillw(hub, 0.12));
  float spin = 0.5 + 0.5 * cos(p_rotor + 15.0 * pod.x);
  paint = mix(paint, mix(c1, c2, 0.32 + 0.68 * spin), fillw(blade, 0.09));
  paint = mix(paint, c0, fillw(eye - 0.19, 0.2));
  paint = mix(paint, c2, fillw(eye - 0.112, 0.1));
  float thrust = clamp((-uv.x - 0.23) / (0.6 + p_wake), 0.0, 1.0);
  float jet = max(abs(uv.y - 0.02) - 0.105 * (1.0 - thrust), max(uv.x + 0.21, -uv.x - 0.83 - p_wake));
  float hull = fillw(d, 0.15);
  vec3 plume = mix(c2, c1, thrust);
  return vec4(mix(plume, inked(paint, d * 1.35), hull), max(hull, fillw(jet, 0.1)));
}`,
});
