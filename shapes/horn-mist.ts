import { defineShape } from '../core/define.ts';

/** Side view of a coiled hunting horn. The centre of the bell is at (0.69, 0). */
export const mistHorn = defineShape({
  name: 'mist-horn',
  about: 'A wound brass tube, narrow mouthpiece and flared bell with a rolled lip.',
  params: { bell: 0.46 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y;
  float h = p_bell;
  // The air follows the high pipe around the outside of the coil, then back into the bell.
  vec2 a = vec2(x - clamp(x, -0.83, -0.24), y - 0.34);
  vec2 b = vec2(max(x + 0.24, 0.0), y);
  float bend = max(abs(length(b) - 0.34), -x - 0.24);
  vec2 c = vec2(x - clamp(x, -0.57, -0.24), y + 0.34);
  vec2 e = vec2(min(x + 0.57, 0.0), y + 0.17);
  float turn = max(abs(length(e) - 0.17), x + 0.57);
  float tube = min(min(length(a), bend), min(length(c), turn)) - 0.067;
  float mouth = max(abs(x + 0.84) - 0.083, abs(y - 0.34) - (0.088 - 0.42 * (x + 0.84)));
  float pipe = min(mouth, tube);
  float s = clamp((x + 0.57) / 1.26, 0.0, 1.0);
  float radius = 0.06 + (h - 0.06) * (0.19 * s + 0.81 * pow(s, 4.5));
  float flare = max(abs(y) - radius, max(-0.57 - x, x - 0.69));
  float collar = max(abs(x + 0.18) - 0.044, abs(y) - radius - 0.034);
  vec2 rim = vec2((x - 0.69) / 0.175, y / h);
  float lip = (length(rim) - 1.0) * 0.24;
  float d = min(min(pipe, collar), min(flare, lip));
  vec3 metal = mix(c1, c0, smoothstep(0.0, 0.059, -pipe));
  float line = y / radius;
  float bright = 1.0 - smoothstep(0.04, 0.29, abs(line - 0.4));
  vec3 shell = mix(c1, c0, 0.2 + 0.8 * smoothstep(-0.75, 0.22, line));
  shell = mix(shell, c2, bright * 0.93);
  if (flare < 0.0) metal = shell;
  if (collar < 0.0 || mouth < 0.0) metal = mix(c0, c2, 0.65);
  float throat = length(rim - vec2(0.045, 0.0));
  vec3 inside = mix(c1, c0, 0.45 * smoothstep(0.28, 0.88, throat) + 0.23 * max(-rim.y, 0.0));
  vec3 edge = mix(c0, c2, smoothstep(-0.8, 0.5, rim.y));
  if (lip < 0.0) metal = mix(inside, edge, smoothstep(0.71, 0.82, throat));
  return vec4(inked(metal, d * 2.8), fillw(d, 0.16));
}`,
});
