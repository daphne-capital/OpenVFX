import { defineShape } from '../core/define.ts';

export const pendantCord = defineShape({
  name: 'pendant-cord',
  about: 'Up to four hanging cables in one strip, each ending at its own socket.',
  params: { a: 0, b: 0, c: 0, d: 0, count: 4, gauge: 0.08, neck: 0.25, retract: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float slot = (uv.x + 1.0) * 0.5 * p_count;
  float x = 2.0 * fract(slot) - 1.0;
  float y = slot < 2.0 ? (slot < 1.0 ? p_a : p_b) : (slot < 3.0 ? p_c : p_d);
  float base = y + p_neck * p_retract;
  float top = mix(y, 0.87, p_retract);
  float cap = smoothstep(top - 0.06, top - 0.05, uv.y);
  float w = max(0.53 * p_count * PIXEL / ASPECT, p_gauge);
  float d = max(0.25 * (abs(x) - w * (1.0 + 0.85 * cap)), max(uv.y - top, base - uv.y));
  vec3 cable = mix(c0 * 0.78, c1, 0.12 + 0.36 * smoothstep(-w, w, x) + 0.24 * cap);
  return vec4(inked(cable, d * 5.0), fillw(d, 0.027));
}`,
});

export const pendantGlass = defineShape({
  name: 'pendant-glass',
  about: 'A pear-shaped glass envelope, threaded socket, and a curved reflection on the shoulder.',
  params: { heat: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, uv.y + 0.25);
  float r = length(q);
  float shoulder = abs(q.x) - (0.245 + 0.325 * (1.0 - smoothstep(0.12, 0.86, q.y)));
  float glass = min(r - 0.59, max(shoulder, abs(q.y - 0.48) - 0.39));
  float socket = max(abs(uv.x) - 0.29, abs(uv.y - 0.73) - 0.18);
  float lip = max(abs(uv.x) - 0.33, abs(uv.y - 0.56) - 0.046);
  float d = min(glass, min(socket, lip));
  float rim = smoothstep(-0.12, -0.035, glass);
  float lit = p_heat * (1.0 - 0.42 * smoothstep(0.18, 0.64, r));
  vec3 shell = mix(c1 * 0.48, c0, 0.17 + 0.83 * lit);
  shell = mix(shell, c2, 0.43 * lit * (1.0 - smoothstep(0.08, 0.52, r)));
  shell = mix(shell, mix(c0, c1, 0.55), rim * 0.94);
  float glint = stroke(r - 0.467, 0.078) * smoothstep(0.31, 0.41, -q.x) * smoothstep(-0.09, 0.1, q.y);
  shell = mix(shell, c2, glint);
  float ridge = smoothstep(0.12, 0.52, cos((uv.y - uv.x * 0.09) * 57.0));
  vec3 brass = mix(c1 * 0.43, c0, 0.08 + 0.31 * ridge + 0.18 * (1.0 - abs(uv.x) * 3.0));
  vec3 bulb = mix(shell, brass, fillw(min(socket, lip), 0.12));
  q.x = abs(q.x);
  float stem = max(abs(q.x - 0.225 + q.y * 0.19) - 0.022, abs(q.y - 0.36) - 0.385);
  float wire = max(abs(q.y + 0.18 + 0.078 * cos(27.0 * q.x)) - (0.052 + 0.024 * p_heat), q.x - 0.24);
  float join = max(abs(q.x - 0.225) - 0.035, abs(q.y + 0.12) - 0.145);
  float wireD = min(wire - 0.027, min(join, stem));
  vec3 coil = mix(c1 * 0.33, mix(c0, c2, p_heat), fillw(wire, 0.065));
  bulb = mix(bulb, coil, fillw(wireD, 0.08));
  return vec4(inked(bulb, d), fillw(d, 0.32));
}`,
});

export const pendantRadiance = defineShape({
  name: 'pendant-radiance',
  about: 'Light around each filament, drawn as short tapered rays in flat styles.',
  params: { heat: 1, inner: 0.34 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  if (EDGE < 0.2) {
    float angle = atan(uv.y, abs(uv.x) + 0.0001);
    float spoke = cos(10.0 * angle);
    float reach = p_inner + (0.13 + 0.32 * p_heat) * (0.86 + 0.14 * cos(5.0 * angle));
    float d = max(max(p_inner - r, r - reach), (0.74 - spoke) * 0.15 + (r - p_inner) * 0.056);
    return vec4(mix(c1, c0, 0.46 * p_heat), fillw(d, 0.1));
  }
  float light = max(0.0, 1.0 - r);
  vec3 radiance = mix(c0, c1, 0.76 * r);
  return vec4(mix(radiance, c2, 0.52 * smoothstep(0.23, 0.81, r)), light * light * (0.18 + 0.82 * p_heat));
}`,
});
