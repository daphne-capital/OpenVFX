import { defineShape } from '../core/define.ts';

/** A socket head on a turned washer. The same key light catches both bevels. */
export const socketHead = defineShape({
  name: 'socket-head',
  about: 'Hex bolt with recessed drive, chamfered flats and a moving reflection on its washer.',
  params: { socket: 0.26, angle: 0.9, sweep: 0.2 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  vec2 n = uv / max(r, 0.001);
  vec2 key = vec2(cos(p_angle), sin(p_angle));
  float shine = abs(dot(n, key));
  float lathe = 0.5 + 0.5 * cos(172.0 * r);
  vec3 washer = mix(c1 * 0.42, c0, 0.14 + 0.58 * pow(shine, 4.0) + 0.11 * lathe);
  washer = mix(washer, c2, pow(shine, 19.0) * 0.74);
  washer = mix(washer, c1 * 0.35, stroke(r - 0.84, 0.023));
  washer = mix(washer, mix(c1, c2, 0.5 + 0.5 * n.y), stroke(r - 0.899, 0.038));
  vec2 q = uv - vec2(0.0, 0.043);
  vec2 a = abs(q);
  float h = max(a.y, dot(a, vec2(0.8660254, 0.5)));
  vec2 normal = a.y > 1.732051 * a.x ? vec2(0.0, sign(q.y)) : sign(q) * vec2(0.8660254, 0.5);
  float lit = 0.5 + 0.5 * dot(normal, key);
  float wall = max(abs(uv.y + 0.048), 0.8660254 * a.x + 0.5 * abs(uv.y + 0.048));
  vec3 metal = mix(washer, c1 * (0.24 + 0.44 * lit), fillw(min(h, wall) - 0.638, 0.08));
  vec3 bevel = mix(c1 * 0.47, c2, lit * lit);
  metal = mix(metal, bevel, fillw(h - 0.614, 0.1));
  float band = dot(q, vec2(0.83, -0.56)) - p_sweep;
  vec3 face = mix(c1, c0, 0.52 + 0.33 * q.y + 0.13 * q.x);
  face = mix(face, c2, 0.66 * (1.0 - smoothstep(0.025, 0.155, abs(band))));
  face = mix(face, c2, 0.36 * stroke(band + 0.19, 0.038));
  metal = mix(metal, face, fillw(h - 0.517, 0.1));
  metal = mix(metal, c2, 0.77 * stroke(h - 0.517, 0.023));
  metal = mix(metal, mix(c2, c1, lit), fillw(h - p_socket - 0.042, 0.06));
  metal = mix(metal, c1 * (0.18 + 0.44 * (1.0 - lit)), fillw(h - p_socket, 0.06));
  metal = mix(metal, c1 * 0.23, fillw(h - p_socket * 0.72, 0.05));
  return vec4(inked(metal, r - 0.93), fillw(r - 0.93, 0.16));
}`,
});
